import re
import os
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeoutError
from typing import Dict, List
import requests

from django.db.models import Q

from chat.services.embedding_service import EmbeddingService
from chat.services.llm_provider import LLMProvider
from documents.models import DocumentChunk
from documents.models import Document
from chat.models import Quiz
from subjects.models import ExamSchedule, Subject, SubjectEnrollment


class Level4Service:
    EXAM_SCHEDULE_PATTERNS = [
        r"\blịch thi\b",
        r"\blich thi\b",
        r"\bthi cuối kỳ\b",
        r"\bthi cuoi ky\b",
        r"\bthi cuối kì\b",
        r"\bthi cuoi ki\b",
        r"\bngày thi\b",
        r"\bngay thi\b",
        r"\bgiờ thi\b",
        r"\bgio thi\b",
        r"\bexam schedule\b",
    ]
    QUIZ_PATTERNS = [
        r"\btr[ắa]c nghi[ệe]m\b",
        r"\bquiz\b",
        r"\bt[ạa]o.*c[âa]u h[ỏo]i\b",
        r"\b[0-9]+\s*c[âa]u h[ỏo]i\b",
    ]

    @classmethod
    def should_use_exam_schedule_tool(cls, message: str) -> bool:
        lowered = (message or "").strip().lower()
        return any(re.search(pattern, lowered) for pattern in cls.EXAM_SCHEDULE_PATTERNS)

    @classmethod
    def should_generate_quiz(cls, message: str) -> bool:
        lowered = (message or "").strip().lower()
        return any(re.search(pattern, lowered) for pattern in cls.QUIZ_PATTERNS)

    @staticmethod
    def get_exam_schedule_answer(subject_id: int) -> Dict:
        schedules = ExamSchedule.objects.filter(subject_id=subject_id, is_active=True).order_by("exam_date", "start_time")
        return Level4Service._format_exam_schedule_answer(
            schedules=schedules,
            empty_message="Hiện chưa có lịch thi cho môn học này trong hệ thống quản trị.",
            heading="Lịch thi hiện tại của môn học này:",
        )

    @staticmethod
    def get_exam_schedule_answer_for_user(user) -> Dict:
        schedules = ExamSchedule.objects.filter(subject__students=user, is_active=True).order_by("exam_date", "start_time")
        return Level4Service._format_exam_schedule_answer(
            schedules=schedules,
            empty_message="Hiện chưa có lịch thi nào cho các môn bạn đang học.",
            heading="Lịch thi hiện tại của các môn bạn đang học:",
        )

    @staticmethod
    def _format_exam_schedule_answer(schedules, empty_message: str, heading: str) -> Dict:
        if not schedules.exists():
            return {
                "content": empty_message,
                "sources": [],
                "tool_used": "sql_exam_schedule",
            }

        lines = [heading]
        sources = []
        for schedule in schedules[:10]:
            date_str = schedule.exam_date.strftime("%d/%m/%Y")
            time_str = f"{schedule.start_time.strftime('%H:%M')} - {schedule.end_time.strftime('%H:%M')}"
            room = schedule.room or "Chưa cập nhật phòng"
            subject_code = schedule.subject.subject_code
            subject_name = schedule.subject.subject_name
            lines.append(f"- {subject_code} · {subject_name} · {schedule.title}: {date_str}, {time_str}, phòng {room}")
            sources.append(
                {
                    "source_type": "sql_exam_schedule",
                    "exam_schedule_id": schedule.id,
                    "subject_code": subject_code,
                    "subject_name": subject_name,
                    "title": f"{subject_code} · {schedule.title}",
                    "exam_date": date_str,
                }
            )

        return {"content": "\n".join(lines), "sources": sources, "tool_used": "sql_exam_schedule"}

    @staticmethod
    def extract_quiz_request(message: str) -> Dict:
        lowered = (message or "").lower()
        number_match = re.search(r"(\d+)\s*c[âa]u", lowered)
        num_questions = int(number_match.group(1)) if number_match else 5
        num_questions = max(1, min(num_questions, 20))

        chapter_match = re.search(r"ch[ưu]ơng\s*([a-z0-9]+)", lowered)
        chapter = chapter_match.group(1) if chapter_match else ""
        return {"num_questions": num_questions, "chapter": chapter}

    @staticmethod
    def hybrid_search(query: str, subject_id: int | None, top_k: int = 5) -> List[Dict]:
        if subject_id is None:
            return []

        semantic_results = Level4Service._semantic_search_with_timeout(
            query=query,
            top_k=max(top_k, 3),
            filter_dict={"subject_id": subject_id},
        )
        keyword_results = Level4Service.keyword_search(query=query, subject_id=subject_id, top_k=max(top_k, 3))
        merged = Level4Service._merge_hybrid_results(semantic_results, keyword_results, top_k=top_k)
        if merged:
            return merged

        allow_global_fallback = os.getenv("HYBRID_GLOBAL_FALLBACK_ENABLED", "true").strip().lower() != "false"
        if not allow_global_fallback:
            return []

        semantic_fallback = Level4Service._semantic_search_with_timeout(
            query=query,
            top_k=max(top_k, 3),
            filter_dict=None,
        )
        keyword_fallback = Level4Service.keyword_search(query=query, subject_id=None, top_k=max(top_k, 3))
        fallback_merged = Level4Service._merge_hybrid_results(semantic_fallback, keyword_fallback, top_k=top_k)
        for item in fallback_merged:
            metadata = item.get("metadata") or {}
            metadata["retrieval_scope"] = "global_fallback"
            item["metadata"] = metadata
        return fallback_merged

    @staticmethod
    def database_search(query: str, subject_id: int | None, user=None, top_k: int = 5) -> List[Dict]:
        subject_ids = Level4Service._resolve_subject_ids(subject_id=subject_id, user=user)
        if not subject_ids:
            return []

        query_lower = (query or "").strip().lower()
        terms = [term.strip().lower() for term in re.split(r"\W+", query or "") if term.strip()]
        results: List[Dict] = []

        def score_text(text: str) -> float:
            lowered = (text or "").lower()
            if not lowered:
                return 0.0
            if not terms:
                return 0.2
            hits = sum(lowered.count(term) for term in terms)
            return min(hits / max(len(terms), 1), 1.0)

        def matches_any(keywords: List[str]) -> bool:
            return any(keyword in query_lower for keyword in keywords)

        def push_result(content: str, metadata: Dict, source_type: str, force_include: bool = False) -> None:
            similarity = score_text(content)
            if similarity <= 0 and terms and not force_include:
                return
            item_metadata = dict(metadata)
            item_metadata["source_type"] = source_type
            results.append(
                {
                    "content": content,
                    "metadata": item_metadata,
                    "similarity": similarity if similarity > 0 else (0.35 if force_include else 0.0),
                }
            )

        subjects = Subject.objects.filter(id__in=subject_ids, is_active=True).order_by("subject_code")[:top_k]
        for subject in subjects:
            if not matches_any([
                "tín chỉ",
                "tin chi",
                "credit",
                "môn",
                "subject",
                "học kỳ",
                "hoc ky",
                "semester",
                "năm học",
                "nam hoc",
                "academic year",
                "giảng viên",
                "giang vien",
                "teacher",
                "giáo viên",
                "giao vien",
                "mã môn",
                "ma mon",
                "subject code",
                "tên môn",
                "ten mon",
            ]):
                continue
            teachers = ", ".join(subject.teachers.values_list("full_name", flat=True)[:5]) or "Chưa phân công"
            content = (
                f"Subject DB: {subject.subject_code} - {subject.subject_name}. "
                f"Description: {subject.description or 'Không có mô tả'}. "
                f"Credits: {subject.credits}. Semester: {subject.semester}. "
                f"Academic year: {subject.academic_year}. Lifecycle: {subject.lifecycle_status}. "
                f"Teachers: {teachers}."
            )
            push_result(
                content,
                {
                    "document_title": f"{subject.subject_code} - {subject.subject_name}",
                    "page_number": "N/A",
                    "subject_id": subject.id,
                    "retrieval_scope": "database_subject",
                },
                "database_subject",
                force_include=True,
            )

        schedules = ExamSchedule.objects.filter(subject_id__in=subject_ids, is_active=True).order_by("exam_date", "start_time")[:top_k]
        for schedule in schedules:
            if not matches_any([
                "lịch thi",
                "lich thi",
                "thi",
                "exam",
                "room",
                "phòng",
                "phong",
                "ngày thi",
                "ngay thi",
                "giờ thi",
                "gio thi",
            ]):
                continue
            date_str = schedule.exam_date.strftime("%d/%m/%Y")
            time_str = f"{schedule.start_time.strftime('%H:%M')} - {schedule.end_time.strftime('%H:%M')}"
            content = (
                f"Exam DB: {schedule.subject.subject_code} - {schedule.subject.subject_name}. "
                f"{schedule.title}. Type: {schedule.exam_type}. Date: {date_str}. Time: {time_str}. "
                f"Room: {schedule.room or 'Chưa cập nhật'}. Notes: {schedule.notes or 'Không có ghi chú'}."
            )
            push_result(
                content,
                {
                    "document_title": f"{schedule.subject.subject_code} - {schedule.title}",
                    "page_number": "N/A",
                    "subject_id": schedule.subject_id,
                    "exam_schedule_id": schedule.id,
                    "retrieval_scope": "database_exam_schedule",
                },
                "database_exam_schedule",
                force_include=True,
            )

        documents = Document.objects.filter(subject_id__in=subject_ids, is_active=True).select_related("subject").order_by("-created_at")[: max(top_k * 2, 6)]
        for document in documents:
            if not matches_any([
                "tài liệu",
                "tai lieu",
                "document",
                "slide",
                "slides",
                "lecture",
                "bài giảng",
                "bai giang",
                "note",
                "ghi chú",
                "ghi chu",
                "đề thi",
                "de thi",
            ]):
                continue
            content = (
                f"Document DB: {document.title}. "
                f"Subject: {document.subject.subject_code} - {document.subject.subject_name}. "
                f"Type: {document.file_type}. Description: {document.description or 'Không có mô tả'}."
            )
            push_result(
                content,
                {
                    "document_title": document.title,
                    "page_number": "N/A",
                    "subject_id": document.subject_id,
                    "document_id": document.id,
                    "retrieval_scope": "database_document",
                },
                "database_document",
                force_include=True,
            )

        if user is not None:
            quizzes = (
                Quiz.objects.select_related("subject")
                .filter(subject_id__in=subject_ids, is_active=True)
                .order_by("-created_at")[:top_k]
            )
            for quiz in quizzes:
                if not matches_any([
                    "quiz",
                    "trắc nghiệm",
                    "trac nghiem",
                    "câu hỏi",
                    "cau hoi",
                    "multiple choice",
                ]):
                    continue
                content = (
                    f"Quiz DB: {quiz.title}. Subject: {quiz.subject.subject_code} - {quiz.subject.subject_name}. "
                    f"Chapter: {quiz.chapter or 'N/A'}. Questions: {len(quiz.questions or [])}."
                )
                push_result(
                    content,
                    {
                        "document_title": f"{quiz.subject.subject_code} - {quiz.title}",
                        "page_number": "N/A",
                        "subject_id": quiz.subject_id,
                        "quiz_id": quiz.id,
                        "retrieval_scope": "database_quiz",
                    },
                    "database_quiz",
                    force_include=True,
                )

        results.sort(key=lambda item: item.get("similarity", 0.0), reverse=True)
        if terms:
            filtered = [item for item in results if float(item.get("similarity") or 0.0) > 0]
            if filtered:
                return filtered[:top_k]

        return results[:top_k]

    @staticmethod
    def _resolve_subject_ids(subject_id: int | None, user=None) -> List[int]:
        if subject_id is not None:
            return [subject_id]

        if user is None or not getattr(user, "is_authenticated", False):
            return []

        if getattr(user, "is_superuser", False):
            return list(Subject.objects.filter(is_active=True).values_list("id", flat=True)[:20])

        role = getattr(user, "role", None)
        if role == getattr(getattr(user, "Role", None), "STUDENT", None) or str(role) == "STUDENT":
            return list(
                SubjectEnrollment.objects.filter(student=user, status=SubjectEnrollment.EnrollmentStatus.ACTIVE)
                .values_list("subject_id", flat=True)
                .distinct()
            )

        if role == getattr(getattr(user, "Role", None), "TEACHER", None) or str(role) == "TEACHER":
            return list(user.teaching_subjects.filter(is_active=True).values_list("id", flat=True).distinct())

        return []

    @staticmethod
    def _semantic_search_with_timeout(query: str, top_k: int, filter_dict: Dict | None) -> List[Dict]:
        semantic_enabled = (os.getenv("HYBRID_SEMANTIC_ENABLED", "true").strip().lower() != "false")
        if not semantic_enabled:
            return []

        semantic_timeout_sec = float(os.getenv("HYBRID_SEMANTIC_TIMEOUT_SEC", "6"))
        executor = ThreadPoolExecutor(max_workers=1)
        future = executor.submit(
            EmbeddingService.search_similar,
            query=query,
            top_k=top_k,
            filter_dict=filter_dict,
        )
        try:
            return future.result(timeout=semantic_timeout_sec) or []
        except FutureTimeoutError:
            return []
        except Exception:
            return []
        finally:
            executor.shutdown(wait=False, cancel_futures=True)

    @staticmethod
    def _merge_hybrid_results(semantic_results: List[Dict], keyword_results: List[Dict], top_k: int) -> List[Dict]:
        combined = {}
        for item in semantic_results:
            key = item.get("chroma_id") or f"sem::{item.get('metadata', {}).get('document_id')}::{item.get('metadata', {}).get('page_number')}"
            combined[key] = {
                "content": item.get("content", ""),
                "metadata": item.get("metadata", {}),
                "semantic_score": float(item.get("similarity", 0.0)),
                "keyword_score": 0.0,
                "chroma_id": item.get("chroma_id"),
            }

        for item in keyword_results:
            key = item.get("chroma_id") or f"kw::{item.get('metadata', {}).get('document_id')}::{item.get('metadata', {}).get('page_number')}"
            existing = combined.get(key)
            if existing:
                existing["keyword_score"] = max(existing["keyword_score"], float(item.get("keyword_score", 0.0)))
                if not existing["content"]:
                    existing["content"] = item.get("content", "")
            else:
                combined[key] = {
                    "content": item.get("content", ""),
                    "metadata": item.get("metadata", {}),
                    "semantic_score": 0.0,
                    "keyword_score": float(item.get("keyword_score", 0.0)),
                    "chroma_id": item.get("chroma_id"),
                }

        merged = []
        for value in combined.values():
            hybrid_score = (0.7 * value["semantic_score"]) + (0.3 * value["keyword_score"])
            merged.append(
                {
                    "content": value["content"],
                    "metadata": value["metadata"],
                    "similarity": hybrid_score,
                    "hybrid_score": hybrid_score,
                    "semantic_score": value["semantic_score"],
                    "keyword_score": value["keyword_score"],
                    "chroma_id": value["chroma_id"],
                }
            )
        merged.sort(key=lambda x: x["hybrid_score"], reverse=True)
        return merged[:top_k]

    @staticmethod
    def keyword_search(query: str, subject_id: int | None, top_k: int = 5) -> List[Dict]:
        terms = [term.strip().lower() for term in re.split(r"\W+", query or "") if term.strip()]
        if not terms:
            return []

        q_filter = Q()
        for term in terms:
            q_filter |= Q(content__icontains=term)

        chunks = DocumentChunk.objects.select_related("document").filter(is_active=True)
        if subject_id is not None:
            chunks = chunks.filter(document__subject_id=subject_id)
        chunks = chunks.filter(q_filter)[:100]

        results = []
        for chunk in chunks:
            text_lower = (chunk.content or "").lower()
            hit_count = sum(text_lower.count(term) for term in terms)
            keyword_score = min(hit_count / max(len(terms), 1), 1.0)
            metadata = {
                "document_id": chunk.document_id,
                "document_title": chunk.document.title,
                "page_number": chunk.page_number or "N/A",
                "chunk_index": chunk.chunk_index,
                "subject_id": chunk.document.subject_id,
            }
            results.append(
                {
                    "content": chunk.content,
                    "keyword_score": keyword_score,
                    "metadata": metadata,
                    "chroma_id": chunk.chroma_id,
                }
            )
        results.sort(key=lambda x: x["keyword_score"], reverse=True)
        return results[:top_k]

    @staticmethod
    def generate_quiz_questions(
        topic: str,
        context_chunks: List[Dict],
        num_questions: int,
        provider: str | None = None,
        model: str | None = None,
    ) -> List[Dict]:
        return LLMProvider.generate_quiz(
            topic=topic,
            context_chunks=context_chunks,
            num_questions=num_questions,
            provider=provider,
            model=model,
        )

    @staticmethod
    def web_search(query: str, top_k: int = 3) -> List[Dict]:
        """Search web for information using DuckDuckGo or similar."""
        try:
            # Try using DuckDuckGo API (free, no key required)
            search_url = "https://api.duckduckgo.com/"
            params = {
                "q": query,
                "format": "json",
                "no_html": 1,
                "skip_disambig": 1,
            }
            response = requests.get(search_url, params=params, timeout=5)
            response.raise_for_status()
            data = response.json()

            results = []

            # Add abstract result if available
            if data.get("AbstractText"):
                results.append(
                    {
                        "content": data["AbstractText"],
                        "metadata": {
                            "source_type": "web_search",
                            "source_title": data.get("AbstractSource", "Web"),
                            "source_url": data.get("AbstractURL", ""),
                        },
                        "similarity": 0.95,
                    }
                )

            # Add related topics if available
            if data.get("RelatedTopics"):
                for topic in data.get("RelatedTopics", [])[:top_k]:
                    if isinstance(topic, dict) and topic.get("Text"):
                        results.append(
                            {
                                "content": topic["Text"],
                                "metadata": {
                                    "source_type": "web_search",
                                    "source_title": topic.get("Name", "Web"),
                                    "source_url": topic.get("URL", ""),
                                },
                                "similarity": 0.85,
                            }
                        )

            return results[:top_k] if results else []

        except Exception as e:
            print(f"Web search error: {e}")
            return []
