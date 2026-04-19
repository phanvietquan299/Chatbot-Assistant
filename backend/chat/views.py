import json
import os
import time

from django.http import StreamingHttpResponse
from django.db.models import Avg, Count, Max
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet

from chat.models import AIModelConfig, ChatMessage, ChatSession, Quiz, QuizAttempt
from chat.quiz_serializers import QuizAttemptSerializer, QuizSerializer
from chat.serializers import AIModelConfigSerializer, ChatMessageSerializer, ChatSessionSerializer
from chat.services.chat_service import ChatService
from chat.services.embedding_service import EmbeddingService
from chat.services.level4_service import Level4Service
from documents.models import Document, DocumentChunk
from documents.tasks import process_document_task
from subjects.models import Subject, SubjectEnrollment
from users.models import User
from users.permissions import IsAdmin, IsAdminOrTeacher


class ChatFlowMixin:
    @staticmethod
    def _owned_sessions_queryset(request):
        if not request.user or not request.user.is_authenticated:
            return ChatSession.objects.none()

        return ChatSession.objects.filter(user=request.user)

    def _resolve_session(self, request, message):
        session_id = request.data.get("session_id")
        if session_id:
            try:
                session_id = int(session_id)
            except (TypeError, ValueError):
                return None, False, Response({"error": "session_id must be an integer"}, status=400)

            session = self._owned_sessions_queryset(request).filter(id=session_id).first()
            if not session:
                return None, False, Response({"error": "This session does not belong to you"}, status=400)
            return session, False, None

        subject_code = request.data.get("subject_code")
        subject = None
        if subject_code:
            subject = Subject.objects.filter(subject_code=subject_code).first()
            if not subject:
                return None, False, Response({"error": "Subject not found"}, status=404)

        session_data = {
            "title": message[:40] + "..." if len(message) > 40 else message,
        }

        if subject is not None:
            session_data["subject"] = subject

        if not request.user or not request.user.is_authenticated:
            return None, False, Response({"error": "Authentication required"}, status=401)

        session_data["user"] = request.user

        return ChatSession.objects.create(**session_data), True, None


class ChatSessionViewSet(ModelViewSet):
    serializer_class = ChatSessionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            ChatSession.objects.select_related("subject", "user")
            .filter(user=self.request.user)
            .annotate(message_count=Count("messages"), last_message_at=Max("messages__created_at"))
            .order_by("-updated_at", "-id")
        )
    

class ChatMessageViewSet(ModelViewSet):
    serializer_class = ChatMessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = ChatMessage.objects.select_related("session", "session__user").filter(session__user=self.request.user)
        session_id = self.request.query_params.get("session_id")
        
        if session_id:
            queryset = queryset.filter(session_id=session_id).order_by("id")

        return queryset.order_by("id")
   
class HandleChatFlowViewSet(ChatFlowMixin, ModelViewSet):
    permission_classes = [IsAuthenticated]
    
    def create(self, request, *args, **kwargs):
        message = request.data.get("message")

        if not message:
            return Response({"error": "message is required"}, status=400)

        session, is_new_session, error_response = self._resolve_session(request, message)
        if error_response:
            return error_response

        result = ChatService.send_message(
            request.user,
            session,
            message,
            provider=request.data.get("provider"),
            model=request.data.get("model"),
        )

        response_data = {"reply": result.get("content", ""), "sources": result.get("sources", [])}
        if result.get("quiz"):
            response_data["quiz"] = result["quiz"]
        if result.get("provider"):
            response_data["provider"] = result["provider"]
        if result.get("model"):
            response_data["model"] = result["model"]
        if result.get("fallback_reason"):
            response_data["fallback_reason"] = result["fallback_reason"]
        if result.get("used_fallback") is not None:
            response_data["used_fallback"] = result["used_fallback"]
        if is_new_session:
            response_data["session_id"] = session.id
            response_data["session_title"] = session.title
            response_data["subject_id"] = session.subject_id

        return Response(response_data)


class HandleChatStreamView(ChatFlowMixin, APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def _iter_reply_chunks(text, chunk_size=3):
        if not text:
            return

        for index in range(0, len(text), chunk_size):
            yield text[index:index + chunk_size]

    def post(self, request, *args, **kwargs):
        message = request.data.get("message")
        if not message:
            return Response({"error": "message is required"}, status=400)

        session, is_new_session, error_response = self._resolve_session(request, message)
        if error_response:
            return error_response

        result = ChatService.send_message(
            request.user,
            session,
            message,
            provider=request.data.get("provider"),
            model=request.data.get("model"),
        )
        reply = str(result.get("content") or "")
        sources = result.get("sources") or []
        quiz_data = result.get("quiz")
        provider_used = result.get("provider")
        model_used = result.get("model")

        initial_payload = {}
        if is_new_session:
            initial_payload = {"session_id": session.id, "session_title": session.title, "subject_id": session.subject_id}

        def stream_events():
            if initial_payload:
                yield "event: meta\n"
                yield f"data: {json.dumps(initial_payload, ensure_ascii=False)}\n\n"

            for token in self._iter_reply_chunks(reply):
                payload = {"token": token}
                yield "event: token\n"
                yield f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"
                time.sleep(0.01)

            done_payload = {"reply": reply, "sources": sources}
            if quiz_data:
                done_payload["quiz"] = quiz_data
            if provider_used:
                done_payload["provider"] = provider_used
            if model_used:
                done_payload["model"] = model_used
            if result.get("fallback_reason"):
                done_payload["fallback_reason"] = result["fallback_reason"]
            if result.get("used_fallback") is not None:
                done_payload["used_fallback"] = result["used_fallback"]
            yield "event: done\n"
            yield f"data: {json.dumps(done_payload, ensure_ascii=False)}\n\n"

        response = StreamingHttpResponse(stream_events(), content_type="text/event-stream")
        response["Cache-Control"] = "no-cache"
        response["X-Accel-Buffering"] = "no"
        return response


class VectorDBManagementView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrTeacher]

    def get(self, request):
        try:
            stats = self._build_stats()
        except Exception as exc:
            return Response({"error": f"Cannot read vector DB stats: {exc}"}, status=503)
        return Response(stats, status=200)

    def post(self, request):
        action = (request.data.get("action") or "").strip().lower()
        if action == "stats":
            return self.get(request)
        if action == "reindex_document":
            return self._reindex_document(request)
        if action == "delete_document_vectors":
            return self._delete_document_vectors(request)
        if action == "reindex_subject":
            return self._reindex_subject(request)

        return Response(
            {
                "error": "Unsupported action",
                "supported_actions": ["stats", "reindex_document", "delete_document_vectors", "reindex_subject"],
            },
            status=400,
        )

    @staticmethod
    def _can_manage_document(user, document):
        if user.is_superuser or user.role == User.Role.ADMIN:
            return True
        return document.subject.teachers.filter(id=user.id).exists()

    def _reindex_document(self, request):
        document_id = request.data.get("document_id")
        try:
            document_id = int(document_id)
        except (TypeError, ValueError):
            return Response({"error": "document_id must be an integer"}, status=400)

        document = Document.objects.select_related("subject").filter(id=document_id).first()
        if not document:
            return Response({"error": "Document not found"}, status=404)
        if not self._can_manage_document(request.user, document):
            return Response({"error": "You do not have permission to reindex this document"}, status=403)
        if not document.file:
            return Response({"error": "Document has no file to reindex"}, status=400)
        if not os.path.exists(document.file.path):
            return Response({"error": "Document file does not exist on disk"}, status=400)

        process_document_task.delay(document.id, document.file.path, reprocess=True)
        return Response(
            {
                "message": "Document reindex task queued",
                "document_id": document.id,
                "document_title": document.title,
            },
            status=202,
        )

    def _delete_document_vectors(self, request):
        document_id = request.data.get("document_id")
        try:
            document_id = int(document_id)
        except (TypeError, ValueError):
            return Response({"error": "document_id must be an integer"}, status=400)

        document = Document.objects.select_related("subject").filter(id=document_id).first()
        if not document:
            return Response({"error": "Document not found"}, status=404)
        if not self._can_manage_document(request.user, document):
            return Response({"error": "You do not have permission to delete vectors of this document"}, status=403)

        deleted = EmbeddingService.delete_document_chunks(document_id=document_id)
        if not deleted:
            return Response({"error": "Failed to delete vectors from ChromaDB"}, status=502)

        affected_rows = DocumentChunk.objects.filter(document_id=document_id, is_active=True).update(is_active=False)
        return Response(
            {
                "message": "Document vectors deleted",
                "document_id": document_id,
                "deactivated_db_chunks": affected_rows,
            },
            status=200,
        )

    def _reindex_subject(self, request):
        subject_id = request.data.get("subject_id")
        subject_code = request.data.get("subject_code")
        queryset = Document.objects.select_related("subject").filter(is_active=True)

        if subject_id:
            try:
                queryset = queryset.filter(subject_id=int(subject_id))
            except (TypeError, ValueError):
                return Response({"error": "subject_id must be an integer"}, status=400)
        if subject_code:
            queryset = queryset.filter(subject__subject_code=subject_code)

        if request.user.role == User.Role.TEACHER and not request.user.is_superuser:
            queryset = queryset.filter(subject__teachers=request.user)

        documents = list(queryset.distinct())
        if not documents:
            return Response({"message": "No documents found for reindex"}, status=404)

        queued_count = 0
        skipped = []
        for document in documents:
            if not document.file or not os.path.exists(document.file.path):
                skipped.append({"document_id": document.id, "reason": "missing_file"})
                continue
            process_document_task.delay(document.id, document.file.path, reprocess=True)
            queued_count += 1

        return Response(
            {
                "message": "Subject reindex requested",
                "queued_documents": queued_count,
                "skipped_documents": skipped,
            },
            status=202,
        )

    @staticmethod
    def _build_stats():
        vector_stats = EmbeddingService.get_collection_stats()
        active_chunks_queryset = DocumentChunk.objects.filter(is_active=True)
        active_document_ids = list(active_chunks_queryset.values_list("document_id", flat=True).distinct())
        total_active_documents = Document.objects.filter(is_active=True).count()

        return {
            "vector_db": vector_stats,
            "database": {
                "active_chunks": active_chunks_queryset.count(),
                "total_chunks": DocumentChunk.objects.count(),
                "documents_with_vectors": len(active_document_ids),
                "documents_without_vectors": max(total_active_documents - len(active_document_ids), 0),
            },
        }


class AIModelConfigView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        config = AIModelConfig.objects.order_by("-updated_at").first()
        if not config:
            config = AIModelConfig.objects.create(provider=AIModelConfig.Provider.CONTEXTUAL)
        return Response(AIModelConfigSerializer(config).data, status=200)

    def put(self, request):
        config = AIModelConfig.objects.order_by("-updated_at").first()
        if not config:
            config = AIModelConfig.objects.create(provider=AIModelConfig.Provider.CONTEXTUAL)

        serializer = AIModelConfigSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save(updated_by=request.user)
        return Response(serializer.data, status=200)

    def patch(self, request):
        return self.put(request)


class AdminChatHistoryView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        try:
            limit = max(1, min(int(request.query_params.get("limit", 100)), 500))
        except (TypeError, ValueError):
            limit = 100

        sessions = (
            ChatSession.objects.select_related("user", "subject")
            .prefetch_related("messages")
            .order_by("-updated_at")[:limit]
        )

        rows = []
        for session in sessions:
            last_message = session.messages.order_by("-created_at").first()
            rows.append(
                {
                    "session_id": session.id,
                    "user_id": session.user_id,
                    "user_email": session.user.email if session.user else None,
                    "subject_id": session.subject_id,
                    "subject_code": session.subject.subject_code if session.subject else None,
                    "title": session.title,
                    "message_count": session.messages.count(),
                    "last_message": {
                        "sender": last_message.sender,
                        "content": last_message.content,
                        "created_at": last_message.created_at,
                    }
                    if last_message
                    else None,
                    "updated_at": session.updated_at,
                }
            )

        return Response({"count": len(rows), "results": rows}, status=200)


class AdminQuizResultsView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        try:
            limit = max(1, min(int(request.query_params.get("limit", 200)), 1000))
        except (TypeError, ValueError):
            limit = 200

        attempts = (
            QuizAttempt.objects.select_related("quiz", "quiz__subject", "student")
            .order_by("-submitted_at")[:limit]
        )

        avg_score = attempts.aggregate(avg_score=Avg("score")).get("avg_score") or 0.0

        rows = [
            {
                "attempt_id": attempt.id,
                "quiz_id": attempt.quiz_id,
                "quiz_title": attempt.quiz.title,
                "subject_id": attempt.quiz.subject_id,
                "subject_code": attempt.quiz.subject.subject_code,
                "student_id": attempt.student_id,
                "student_email": attempt.student.email,
                "score": attempt.score,
                "total_questions": attempt.total_questions,
                "submitted_at": attempt.submitted_at,
            }
            for attempt in attempts
        ]

        return Response(
            {
                "count": len(rows),
                "average_score": round(float(avg_score), 2),
                "results": rows,
            },
            status=200,
        )


class QuizViewSet(ChatFlowMixin, ModelViewSet):
    serializer_class = QuizSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Quiz.objects.select_related("subject", "created_by", "source_session").filter(is_active=True)
        user = self.request.user
        subject_id = self.request.query_params.get("subject_id")
        if subject_id:
            queryset = queryset.filter(subject_id=subject_id)

        if user.is_superuser or user.role == User.Role.ADMIN:
            return queryset.order_by("-created_at")
        if user.role == User.Role.TEACHER:
            return queryset.filter(subject__teachers=user).order_by("-created_at").distinct()

        return queryset.filter(
            subject__enrollments__student=user,
            subject__enrollments__status=SubjectEnrollment.EnrollmentStatus.ACTIVE,
        ).order_by("-created_at").distinct()

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy"}:
            return [IsAuthenticated(), IsAdminOrTeacher()]
        if self.action in {"attempts_summary"}:
            return [IsAuthenticated(), IsAdminOrTeacher()]
        return [permission() for permission in self.permission_classes]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user, is_generated=False)

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated], url_path="generate")
    def generate(self, request):
        session_id = request.data.get("session_id")
        subject_code = request.data.get("subject_code")
        chapter = (request.data.get("chapter") or "").strip()
        topic = (request.data.get("topic") or "").strip()
        if not topic:
            topic = f"chuong {chapter}" if chapter else "on tap"
        num_questions = request.data.get("num_questions", 5)

        try:
            num_questions = int(num_questions)
        except (TypeError, ValueError):
            return Response({"error": "num_questions must be an integer"}, status=400)
        num_questions = max(1, min(num_questions, 20))

        source_session = None
        subject = None
        if session_id:
            try:
                session_id = int(session_id)
            except (TypeError, ValueError):
                return Response({"error": "session_id must be an integer"}, status=400)
            source_session = self._owned_sessions_queryset(request).filter(id=session_id).first()
            if not source_session:
                return Response({"error": "This session does not belong to you"}, status=400)
            subject = source_session.subject
        elif subject_code:
            subject = Subject.objects.filter(subject_code=subject_code).first()
        if not subject:
            return Response({"error": "subject_code or valid session_id is required"}, status=400)

        if request.user.role == User.Role.STUDENT:
            is_enrolled = SubjectEnrollment.objects.filter(
                subject=subject,
                student=request.user,
                status=SubjectEnrollment.EnrollmentStatus.ACTIVE,
            ).exists()
            if not is_enrolled:
                return Response({"error": "You are not enrolled in this subject"}, status=403)

        if request.user.role == User.Role.TEACHER and not request.user.is_superuser:
            if not subject.teachers.filter(id=request.user.id).exists():
                return Response({"error": "Teacher can only generate quiz for assigned subjects"}, status=403)

        provider = request.data.get("provider")
        model = request.data.get("model")
        query = f"{topic} {chapter}".strip()
        context_chunks = Level4Service.hybrid_search(query=query, subject_id=subject.id, top_k=8)
        questions = Level4Service.generate_quiz_questions(
            topic=query or topic,
            context_chunks=context_chunks,
            num_questions=num_questions,
            provider=provider,
            model=model,
        )
        quiz = Quiz.objects.create(
            subject=subject,
            title=(request.data.get("title") or f"Quiz {subject.subject_code} - {chapter or topic}").strip(),
            description=(request.data.get("description") or f"Auto-generated quiz for {chapter or topic}").strip(),
            chapter=chapter,
            questions=questions,
            is_generated=True,
            created_by=request.user,
            source_session=source_session,
        )

        return Response(QuizSerializer(quiz).data, status=201)

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated], url_path="submit")
    def submit(self, request, pk=None):
        quiz = self.get_object()
        if request.user.role != User.Role.STUDENT:
            return Response({"error": "Only students can submit quiz attempts"}, status=403)

        is_enrolled = SubjectEnrollment.objects.filter(
            subject=quiz.subject,
            student=request.user,
            status=SubjectEnrollment.EnrollmentStatus.ACTIVE,
        ).exists()
        if not is_enrolled:
            return Response({"error": "You are not enrolled in this subject"}, status=403)

        answers = request.data.get("answers")
        if not isinstance(answers, list):
            return Response({"error": "answers must be a list"}, status=400)

        question_map = {index: question for index, question in enumerate(quiz.questions or [])}
        correct_count = 0
        graded_answers = []
        for item in answers:
            if not isinstance(item, dict):
                continue
            idx = item.get("question_index")
            selected = (item.get("selected_option") or "").strip().upper()
            if idx is None or idx not in question_map:
                continue
            question = question_map[idx]
            correct_option = (question.get("correct_option") or "").strip().upper()
            is_correct = selected == correct_option
            if is_correct:
                correct_count += 1
            graded_answers.append(
                {
                    "question_index": idx,
                    "selected_option": selected,
                    "correct_option": correct_option,
                    "is_correct": is_correct,
                }
            )

        total_questions = len(question_map)
        score = round((correct_count / total_questions) * 10, 2) if total_questions else 0.0
        attempt = QuizAttempt.objects.create(
            quiz=quiz,
            student=request.user,
            answers=graded_answers,
            score=score,
            total_questions=total_questions,
            metadata={"correct_count": correct_count},
        )

        data = QuizAttemptSerializer(attempt).data
        data["correct_count"] = correct_count
        return Response(data, status=201)

    @action(detail=True, methods=["get"], permission_classes=[IsAuthenticated], url_path="attempts-summary")
    def attempts_summary(self, request, pk=None):
        quiz = self.get_object()
        if request.user.role == User.Role.STUDENT:
            attempts = quiz.attempts.select_related("student").filter(student=request.user)
        else:
            if request.user.role == User.Role.TEACHER and not request.user.is_superuser:
                if not quiz.subject.teachers.filter(id=request.user.id).exists():
                    return Response({"error": "You do not have permission to view this report"}, status=403)
            attempts = quiz.attempts.select_related("student").all()

        stats = attempts.aggregate(avg_score=Avg("score"))
        rows = []
        for attempt in attempts:
            rows.append(
                {
                    "attempt_id": attempt.id,
                    "student_id": attempt.student_id,
                    "student_email": attempt.student.email,
                    "score": attempt.score,
                    "total_questions": attempt.total_questions,
                    "submitted_at": attempt.submitted_at,
                }
            )

        return Response(
            {
                "quiz_id": quiz.id,
                "quiz_title": quiz.title,
                "subject_id": quiz.subject_id,
                "attempt_count": attempts.count(),
                "avg_score": round(float(stats.get("avg_score") or 0.0), 2),
                "attempts": rows,
            },
            status=200,
        )
