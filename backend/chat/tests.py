import os
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from chat.models import ChatMessage, ChatSession, Quiz
from chat.serializers import ChatMessageSerializer
from chat.services.agent_service import AgentService
from chat.services.chat_service import ChatService
from chat.services.level4_service import Level4Service
from chat.services.llm_provider import LLMProvider
from documents.models import Document, DocumentChunk
from subjects.models import ExamSchedule, Subject, SubjectEnrollment
from users.models import User


class ChatServiceTests(TestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            email="student.chat@example.com",
            password="student12345",
            role=User.Role.STUDENT,
        )
        self.subject = Subject.objects.create(
            subject_code="CS102",
            subject_name="Data Structures",
            credits=3,
        )
        self.session = ChatSession.objects.create(
            user=self.student,
            subject=self.subject,
            title="Data Structures Session",
        )
        ChatMessage.objects.create(
            session=self.session,
            sender=ChatMessage.Sender.USER,
            content="Khái niệm stack là gì?",
            metadata={},
        )
        ChatMessage.objects.create(
            session=self.session,
            sender=ChatMessage.Sender.BOT,
            content="Stack là cấu trúc dữ liệu LIFO.",
            metadata={},
        )

    @patch("chat.services.chat_service.Level4Service.should_use_exam_schedule_tool", return_value=False)
    @patch("chat.services.chat_service.Level4Service.should_generate_quiz", return_value=False)
    @patch("chat.services.chat_service.Level4Service.hybrid_search")
    @patch("chat.services.chat_service.LLMProvider.generate_response_with_metadata")
    def test_send_message_uses_session_history_for_memory(
        self,
        mock_generate_response,
        mock_hybrid_search,
        _mock_should_generate_quiz,
        _mock_should_use_exam_schedule_tool,
    ):
        mock_hybrid_search.return_value = [
            {
                "content": "Stack sử dụng nguyên tắc Last-In-First-Out.",
                "similarity": 0.92,
                "metadata": {"document_title": "Chapter 2", "page_number": 10},
            }
        ]
        mock_generate_response.return_value = {
            "content": "Stack có thao tác push/pop.",
            "provider": "openai",
            "model": "gpt-4o-mini",
            "used_fallback": False,
            "fallback_reason": None,
        }

        result = ChatService.send_message(
            self.student,
            self.session,
            "Nó có ưu điểm gì?",
            provider="openai",
            model="gpt-4o-mini",
        )

        self.assertTrue("Nguồn:" in result["content"] or "Nguon:" in result["content"])
        self.assertEqual(len(result["sources"]), 1)
        self.assertEqual(result["tool_used"], "knowledge_search")

        called_history = mock_generate_response.call_args.kwargs["history"]
        self.assertEqual(called_history[0]["content"], "Khái niệm stack là gì?")
        self.assertEqual(called_history[1]["content"], "Stack là cấu trúc dữ liệu LIFO.")
        self.assertEqual(called_history[2]["content"], "Nó có ưu điểm gì?")
        self.assertEqual(mock_generate_response.call_args.kwargs["provider"], "openai")
        self.assertEqual(mock_generate_response.call_args.kwargs["model"], "gpt-4o-mini")

    @patch("chat.services.chat_service.Level4Service.should_use_exam_schedule_tool", return_value=False)
    @patch("chat.services.chat_service.Level4Service.should_generate_quiz", return_value=False)
    @patch("chat.services.chat_service.LLMProvider.generate_response_with_metadata")
    def test_send_message_supports_general_chat_sessions(
        self,
        mock_generate_response,
        _mock_should_generate_quiz,
        _mock_should_use_exam_schedule_tool,
    ):
        general_session = ChatSession.objects.create(
            user=self.student,
            subject=None,
            title="General Chat",
        )
        mock_generate_response.return_value = {
            "content": "Xin chao",
            "provider": "gemini",
            "model": "gemini-2.5-flash",
            "used_fallback": False,
            "fallback_reason": None,
        }

        result = ChatService.send_message(
            self.student,
            general_session,
            "Hôm nay thời tiết thế nào?",
            provider="gemini",
            model="gemini-2.5-flash",
        )

        self.assertEqual(result["content"], "Xin chao")
        self.assertEqual(mock_generate_response.call_args.kwargs["context_chunks"], [])

    @patch("chat.services.chat_service.Level4Service.should_use_exam_schedule_tool", return_value=False)
    @patch("chat.services.chat_service.Level4Service.should_generate_quiz", return_value=False)
    @patch("chat.services.chat_service.Level4Service.hybrid_search")
    @patch("chat.services.chat_service.LLMProvider.generate_response_with_metadata")
    def test_send_message_omits_warning_for_global_fallback_context(
        self,
        mock_generate_response,
        mock_hybrid_search,
        _mock_should_generate_quiz,
        _mock_should_use_exam_schedule_tool,
    ):
        mock_hybrid_search.return_value = [
            {
                "content": "Neural network la mo hinh hoc may.",
                "similarity": 0.84,
                "metadata": {
                    "document_title": "ML Intro",
                    "page_number": 4,
                    "retrieval_scope": "global_fallback",
                },
            }
        ]
        mock_generate_response.return_value = {
            "content": "Neural network duoc dung de hoc bieu dien dac trung.",
            "provider": "openai",
            "model": "gpt-4o-mini",
            "used_fallback": False,
            "fallback_reason": None,
        }

        result = ChatService.send_message(
            self.student,
            self.session,
            "Neural network la gi?",
            provider="openai",
            model="gpt-4o-mini",
        )

        self.assertEqual(result["content"], "Neural network duoc dung de hoc bieu dien dac trung.")
        self.assertNotIn("Luu y:", result["content"])

    @patch("chat.services.chat_service.Level4Service.should_use_exam_schedule_tool", return_value=False)
    @patch("chat.services.chat_service.Level4Service.should_generate_quiz", return_value=False)
    @patch("chat.services.chat_service.Level4Service.hybrid_search")
    @patch("chat.services.chat_service.LLMProvider.generate_response_with_metadata")
    def test_send_message_adds_document_and_line_source_for_upload_chunks(
        self,
        mock_generate_response,
        mock_hybrid_search,
        _mock_should_generate_quiz,
        _mock_should_use_exam_schedule_tool,
    ):
        mock_hybrid_search.return_value = [
            {
                "content": "Stack la cau truc du lieu LIFO.",
                "similarity": 0.92,
                "metadata": {"document_title": "Chapter 2", "page_number": 10, "chunk_index": 4},
            }
        ]
        mock_generate_response.return_value = {
            "content": "Stack có tính LIFO.",
            "provider": "openai",
            "model": "gpt-4o-mini",
            "used_fallback": False,
            "fallback_reason": None,
        }

        result = ChatService.send_message(
            self.student,
            self.session,
            "Stack la gi?",
            provider="openai",
            model="gpt-4o-mini",
        )

        self.assertIn("Nguồn: Chapter 2 - trang 10", result["content"])

    @patch("chat.services.chat_service.Level4Service.should_use_exam_schedule_tool", return_value=True)
    @patch("chat.services.chat_service.Level4Service.get_exam_schedule_answer")
    @patch("chat.services.chat_service.LLMProvider.generate_response")
    def test_send_message_uses_exam_schedule_tool(self, mock_llm, mock_exam_tool, _mock_should_use_exam_schedule_tool):
        mock_exam_tool.return_value = {
            "content": "Lịch thi hiện tại của môn học này:\n- Thi cuối kỳ: 15/06/2026, 08:00 - 10:00, phòng A101",
            "sources": [{"source_type": "sql_exam_schedule", "exam_schedule_id": 1}],
            "tool_used": "sql_exam_schedule",
        }

        result = ChatService.send_message(self.student, self.session, "Lịch thi cuối kỳ là bao giờ?")

        self.assertIn("Lịch thi", result["content"])
        self.assertEqual(result["sources"][0]["source_type"], "sql_exam_schedule")
        self.assertEqual(result["tool_used"], "exam_schedule_lookup")
        mock_llm.assert_called_once()

    @patch("chat.services.chat_service.Level4Service.should_use_exam_schedule_tool", return_value=True)
    @patch("chat.services.chat_service.Level4Service.get_exam_schedule_answer_for_user")
    @patch("chat.services.chat_service.LLMProvider.generate_response")
    def test_send_message_uses_exam_schedule_tool_in_general_chat(
        self,
        mock_llm,
        mock_exam_tool,
        _mock_should_use_exam_schedule_tool,
    ):
        general_session = ChatSession.objects.create(
            user=self.student,
            subject=None,
            title="General Chat",
        )
        mock_exam_tool.return_value = {
            "content": "Lịch thi hiện tại của các môn bạn đang học:\n- CS101 · Final: 15/06/2026, 08:00 - 10:00, phòng A101",
            "sources": [{"source_type": "sql_exam_schedule", "exam_schedule_id": 2}],
            "tool_used": "sql_exam_schedule",
        }

        result = ChatService.send_message(self.student, general_session, "Tôi có lịch thi nào không?")

        self.assertIn("Lịch thi", result["content"])
        self.assertEqual(result["tool_used"], "exam_schedule_lookup")
        mock_exam_tool.assert_called_once_with(self.student)
        mock_llm.assert_called_once()

    @patch("chat.services.chat_service.Level4Service.should_use_exam_schedule_tool", return_value=False)
    @patch("chat.services.chat_service.Level4Service.should_generate_quiz", return_value=True)
    @patch("chat.services.chat_service.Level4Service.hybrid_search")
    @patch("chat.services.chat_service.Level4Service.generate_quiz_questions")
    def test_send_message_generates_quiz_from_chat(
        self,
        mock_generate_quiz_questions,
        mock_hybrid_search,
        _mock_should_generate_quiz,
        _mock_should_use_exam_schedule_tool,
    ):
        mock_hybrid_search.return_value = [
            {
                "content": "Stack dùng nguyên lý LIFO",
                "similarity": 0.95,
                "metadata": {"document_title": "Chapter 2", "page_number": 10},
            }
        ]
        mock_generate_quiz_questions.return_value = [
            {
                "question": "Stack là gì?",
                "options": ["A. LIFO", "B. FIFO", "C. Tree", "D. Graph"],
                "correct_option": "A",
                "explanation": "Stack theo LIFO",
            }
        ]

        result = ChatService.send_message(
            self.student,
            self.session,
            "Hãy tạo cho tôi 1 câu hỏi trắc nghiệm về chương 2",
        )

        self.assertIn("Quiz ID", result["content"])
        self.assertIn("quiz", result)
        self.assertTrue(Quiz.objects.filter(id=result["quiz"]["id"]).exists())
        self.assertEqual(result["tool_used"], "quiz_generator")


class LLMProviderTests(TestCase):
    @patch("chat.services.llm_provider.LLMProvider._generate_with_openai")
    def test_contextual_provider_prefers_openai_when_key_available(self, mock_openai):
        mock_openai.return_value = "OpenAI answer"
        with patch.dict(os.environ, {"LLM_PROVIDER": "contextual", "OPENAI_API_KEY": "test-key"}, clear=False):
            result = LLMProvider.generate_response(
                history=[],
                message="AI la gi?",
                context_chunks=[],
                provider=None,
                model="gpt-4o-mini",
            )
        self.assertEqual(result, "OpenAI answer")
        mock_openai.assert_called_once()


class AgentServiceTests(TestCase):
    @patch("chat.services.agent_service.LLMProvider.generate_response")
    def test_plan_uses_llm_tool_selection_when_json_is_returned(self, mock_generate_response):
        mock_generate_response.return_value = (
            '{"tool":"knowledge_search","reason":"Question is about course content","params":{"query":"stack là gì"}}'
        )

        plan = AgentService.plan(
            message="Giải thích stack",
            history=[],
            subject_id=15,
            provider="gemini",
            model="gemini-2.5-flash",
        )

        self.assertEqual(plan["tool"], "knowledge_search")
        self.assertEqual(plan["mode"], "llm")
        self.assertEqual(plan["params"]["query"], "stack là gì")

    @patch("chat.services.agent_service.LLMProvider.generate_response")
    @patch("chat.services.agent_service.Level4Service.should_use_exam_schedule_tool", return_value=True)
    def test_plan_falls_back_to_heuristics_when_llm_output_is_invalid(self, _mock_should_use_exam_schedule_tool, mock_generate_response):
        mock_generate_response.return_value = "I do not know"

        plan = AgentService.plan(
            message="Lịch thi cuối kỳ khi nào?",
            history=[],
            subject_id=15,
            provider="gemini",
            model="gemini-2.5-flash",
        )

        self.assertEqual(plan["tool"], "exam_schedule_lookup")
        self.assertEqual(plan["mode"], "heuristic")


class Level4ServiceTests(TestCase):
    @patch("chat.services.level4_service.EmbeddingService.search_similar")
    def test_hybrid_search_falls_back_to_global_results(self, mock_search_similar):
        mock_search_similar.side_effect = [
            [],
            [
                {
                    "content": "Global context about AI.",
                    "similarity": 0.9,
                    "metadata": {"document_title": "General AI", "page_number": 2, "subject_id": 99},
                    "chroma_id": "doc_99_chunk_1",
                }
            ],
        ]
        with patch.dict(os.environ, {"HYBRID_GLOBAL_FALLBACK_ENABLED": "true"}, clear=False):
            results = Level4Service.hybrid_search(query="AI la gi", subject_id=15, top_k=3)

        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["metadata"]["retrieval_scope"], "global_fallback")


class ChatFlowAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin.chat@example.com",
            password="admin12345",
            role=User.Role.ADMIN,
        )
        self.teacher = User.objects.create_user(
            email="teacher.chat@example.com",
            password="teacher12345",
            role=User.Role.TEACHER,
        )
        self.student = User.objects.create_user(
            email="student.api@example.com",
            password="student12345",
            role=User.Role.STUDENT,
        )
        self.subject = Subject.objects.create(
            subject_code="AI101",
            subject_name="Introduction to AI",
            credits=3,
        )
        self.subject.teachers.add(self.teacher)
        SubjectEnrollment.objects.create(
            subject=self.subject,
            student=self.student,
            status=SubjectEnrollment.EnrollmentStatus.ACTIVE,
        )

    @patch("chat.views.ChatService.send_message")
    def test_handle_flow_supports_model_switch(self, mock_send_message):
        self.client.force_authenticate(user=self.student)
        mock_send_message.return_value = {"content": "Xin chao", "sources": []}

        response = self.client.post(
            reverse("handle-chat-flow"),
            {
                "subject_code": self.subject.subject_code,
                "message": "Giải thích AI",
                "provider": "gemini",
                "model": "gemini-1.5-flash",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("session_id", response.data)
        self.assertEqual(response.data["reply"], "Xin chao")
        self.assertEqual(mock_send_message.call_args.kwargs["provider"], "gemini")
        self.assertEqual(mock_send_message.call_args.kwargs["model"], "gemini-1.5-flash")

    @patch("chat.views.ChatService.send_message")
    def test_handle_flow_allows_general_chat_without_subject(self, mock_send_message):
        self.client.force_authenticate(user=self.student)
        mock_send_message.return_value = {"content": "Chao ban", "sources": []}

        response = self.client.post(
            reverse("handle-chat-flow"),
            {
                "message": "Chao chatbot",
                "provider": "gemini",
                "model": "gemini-1.5-flash",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("session_id", response.data)
        self.assertEqual(response.data["reply"], "Chao ban")
        session = ChatSession.objects.get(id=response.data["session_id"])
        self.assertIsNone(session.subject_id)

    @patch("chat.views.ChatService.send_message")
    def test_stream_endpoint_returns_sse_events(self, mock_send_message):
        self.client.force_authenticate(user=self.student)
        mock_send_message.return_value = {
            "content": "Xin chao cac ban",
            "sources": [{"document_title": "AI Slide", "page_number": 2, "similarity": 0.9}],
        }

        response = self.client.post(
            reverse("handle-chat-flow-stream"),
            {"subject_code": self.subject.subject_code, "message": "AI la gi?"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("text/event-stream", response["Content-Type"])

        stream_text = b"".join(response.streaming_content).decode("utf-8")
        self.assertIn("event: token", stream_text)
        self.assertIn("event: done", stream_text)
        self.assertIn("Xin chao cac ban", stream_text)

    def test_removed_student_cannot_chat_with_subject_code(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.delete(
            reverse("subject-management-remove-user", args=[self.subject.id]),
            {"student_id": self.student.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.client.force_authenticate(user=self.student)
        response = self.client.post(
            reverse("handle-chat-flow"),
            {
                "subject_code": self.subject.subject_code,
                "message": "Tôi còn được học môn này không?",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data["error"], "You are not enrolled in this subject")
    @patch("chat.views.EmbeddingService.get_collection_stats")
    def test_vector_db_manage_stats(self, mock_collection_stats):
        self.client.force_authenticate(user=self.admin)
        mock_collection_stats.return_value = {"collection_name": "documents", "total_chunks": 12}

        response = self.client.get(reverse("vector_db-manage"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["vector_db"]["total_chunks"], 12)
        self.assertIn("database", response.data)

    def test_chat_message_serializer_restores_inline_quiz(self):
        quiz = Quiz.objects.create(
            subject=self.subject,
            title="Inline Quiz",
            questions=[
                {
                    "question": "AI là gì?",
                    "options": ["A. Trí tuệ nhân tạo", "B. Database", "C. Network", "D. OS"],
                    "correct_option": "A",
                    "explanation": "Đáp án A đúng",
                }
            ],
            created_by=self.teacher,
            is_generated=True,
        )
        session = ChatSession.objects.create(user=self.student, subject=self.subject, title="Quiz session")
        message = ChatMessage.objects.create(
            session=session,
            sender=ChatMessage.Sender.BOT,
            content="Minh da tao quiz",
            metadata={"quiz_id": quiz.id},
        )

        serializer = ChatMessageSerializer(message, context={})
        data = serializer.data

        self.assertEqual(data["metadata"]["quiz"]["id"], quiz.id)
        self.assertEqual(data["metadata"]["quiz"]["title"], "Inline Quiz")

    @patch("chat.views.process_document_task.delay")
    def test_vector_db_manage_reindex_document(self, mock_delay):
        self.client.force_authenticate(user=self.admin)
        upload = SimpleUploadedFile("ai_notes.txt", b"AI basics", content_type="text/plain")
        document = Document.objects.create(
            subject=self.subject,
            uploaded_by=self.teacher,
            title="AI notes",
            file=upload,
            file_type=Document.DocumentType.REFERENCE,
        )

        response = self.client.post(
            reverse("vector_db-manage"),
            {"action": "reindex_document", "document_id": document.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        mock_delay.assert_called_once()

    @patch("chat.views.EmbeddingService.delete_document_chunks")
    def test_vector_db_manage_delete_vectors(self, mock_delete_document_chunks):
        self.client.force_authenticate(user=self.admin)
        mock_delete_document_chunks.return_value = True

        upload = SimpleUploadedFile("rag_notes.txt", b"RAG notes", content_type="text/plain")
        document = Document.objects.create(
            subject=self.subject,
            uploaded_by=self.teacher,
            title="RAG notes",
            file=upload,
            file_type=Document.DocumentType.REFERENCE,
        )
        chunk = DocumentChunk.objects.create(
            document=document,
            chunk_index=0,
            content="RAG pipeline",
            page_number=1,
            chroma_id="doc_chunk_1",
            is_active=True,
        )

        response = self.client.post(
            reverse("vector_db-manage"),
            {"action": "delete_document_vectors", "document_id": document.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        chunk.refresh_from_db()
        self.assertFalse(chunk.is_active)

    @patch("chat.views.Level4Service.hybrid_search")
    @patch("chat.views.Level4Service.generate_quiz_questions")
    def test_generate_quiz_endpoint(self, mock_generate_quiz_questions, mock_hybrid_search):
        self.client.force_authenticate(user=self.teacher)
        mock_hybrid_search.return_value = [
            {
                "content": "AI chapter 2 context",
                "similarity": 0.9,
                "metadata": {"document_title": "AI Lecture", "page_number": 5},
            }
        ]
        mock_generate_quiz_questions.return_value = [
            {
                "question": "AI là gì?",
                "options": ["A. Trí tuệ nhân tạo", "B. Cơ sở dữ liệu", "C. Mạng máy tính", "D. Bảo mật"],
                "correct_option": "A",
                "explanation": "Đúng theo định nghĩa AI.",
            }
        ]

        response = self.client.post(
            reverse("chat-quiz-generate"),
            {"subject_code": self.subject.subject_code, "chapter": "2", "num_questions": 1},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["question_count"], 1)

    @patch("chat.services.llm_provider.LLMProvider._generate_with_gemini")
    def test_gemini_quota_failure_returns_fallback_response(self, mock_generate_with_gemini):
        mock_generate_with_gemini.side_effect = Exception("429 RESOURCE_EXHAUSTED: quota exceeded")

        result = LLMProvider.generate_response_with_metadata(
            history=[],
            message="Hãy trả lời câu hỏi này",
            context_chunks=[],
            provider="gemini",
            model="gemini-2.5-pro",
        )

        self.assertTrue(result["used_fallback"])
        self.assertIn("Gemini", result["fallback_reason"])
        self.assertEqual(result["provider"], "gemini")

    def test_quiz_list_includes_attempt_state_for_students(self):
        quiz_done = Quiz.objects.create(
            subject=self.subject,
            title="Quiz Done",
            questions=[
                {
                    "question": "AI là gì?",
                    "options": ["A. Trí tuệ nhân tạo", "B. DB", "C. FE", "D. BE"],
                    "correct_option": "A",
                    "explanation": "A đúng",
                }
            ],
            created_by=self.teacher,
            is_generated=False,
        )
        quiz_pending = Quiz.objects.create(
            subject=self.subject,
            title="Quiz Pending",
            questions=[
                {
                    "question": "ML là gì?",
                    "options": ["A. Học máy", "B. Hệ điều hành", "C. Trình duyệt", "D. API"],
                    "correct_option": "A",
                    "explanation": "A đúng",
                }
            ],
            created_by=self.teacher,
            is_generated=False,
        )

        self.client.force_authenticate(user=self.student)
        self.client.post(
            reverse("chat-quiz-submit", kwargs={"pk": quiz_done.id}),
            {"answers": [{"question_index": 0, "selected_option": "A"}]},
            format="json",
        )

        response = self.client.get(reverse("chat-quiz-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        quizzes = {item["id"]: item for item in response.data}
        self.assertTrue(quizzes[quiz_done.id]["has_attempted"])
        self.assertFalse(quizzes[quiz_pending.id]["has_attempted"])

    def test_submit_quiz_attempt_endpoint(self):
        self.client.force_authenticate(user=self.teacher)
        quiz = Quiz.objects.create(
            subject=self.subject,
            title="Quiz AI",
            questions=[
                {
                    "question": "AI là gì?",
                    "options": ["A. Trí tuệ nhân tạo", "B. DB", "C. FE", "D. BE"],
                    "correct_option": "A",
                    "explanation": "A đúng",
                }
            ],
            created_by=self.teacher,
            is_generated=False,
        )

        self.client.force_authenticate(user=self.student)
        response = self.client.post(
            reverse("chat-quiz-submit", kwargs={"pk": quiz.id}),
            {"answers": [{"question_index": 0, "selected_option": "A"}]},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["correct_count"], 1)
        self.assertEqual(response.data["score"], 10.0)

    def test_quiz_attempts_summary_endpoint(self):
        quiz = Quiz.objects.create(
            subject=self.subject,
            title="Quiz AI Summary",
            questions=[
                {
                    "question": "AI là gì?",
                    "options": ["A. Trí tuệ nhân tạo", "B. DB", "C. FE", "D. BE"],
                    "correct_option": "A",
                    "explanation": "A đúng",
                }
            ],
            created_by=self.teacher,
            is_generated=False,
        )
        self.client.force_authenticate(user=self.student)
        self.client.post(
            reverse("chat-quiz-submit", kwargs={"pk": quiz.id}),
            {"answers": [{"question_index": 0, "selected_option": "A"}]},
            format="json",
        )

        self.client.force_authenticate(user=self.teacher)
        response = self.client.get(reverse("chat-quiz-attempts-summary", kwargs={"pk": quiz.id}))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["attempt_count"], 1)
