import os
from typing import Dict, List

from chat.models import ChatMessage, Quiz
from chat.services.level4_service import Level4Service
from chat.services.llm_provider import LLMProvider


class ChatService:
    @staticmethod
    def send_message(user, session, message, provider: str | None = None, model: str | None = None) -> Dict:
        ChatMessage.objects.create(
            session=session,
            sender=ChatMessage.Sender.USER,
            content=message,
            metadata={},
        )

        messages = ChatMessage.objects.filter(session=session).order_by("created_at", "id")
        history = [{"sender": m.sender, "content": m.content} for m in messages]

        top_k = int(os.getenv("RAG_TOP_K", "3"))
        selected_provider = (provider or os.getenv("LLM_PROVIDER", "contextual")).strip().lower()
        selected_model = (model or "").strip() or None

        if Level4Service.should_use_exam_schedule_tool(message):
            tool_result = Level4Service.get_exam_schedule_answer(subject_id=session.subject_id)
            bot_msg = ChatMessage.objects.create(
                session=session,
                sender=ChatMessage.Sender.BOT,
                content=tool_result["content"],
                metadata={
                    "provider": selected_provider,
                    "model": selected_model,
                    "top_k": top_k,
                    "sources": tool_result.get("sources", []),
                    "tool_used": tool_result.get("tool_used"),
                },
            )
            return {
                "content": bot_msg.content,
                "sources": tool_result.get("sources", []),
                "provider": selected_provider,
                "model": selected_model,
            }

        if Level4Service.should_generate_quiz(message):
            quiz_request = Level4Service.extract_quiz_request(message)
            quiz_topic = f"chuong {quiz_request['chapter']}" if quiz_request["chapter"] else message
            context_chunks = Level4Service.hybrid_search(
                query=quiz_topic,
                subject_id=session.subject_id,
                top_k=max(top_k, 6),
            )
            sources = ChatService._extract_sources(context_chunks)
            questions = Level4Service.generate_quiz_questions(
                topic=quiz_topic,
                context_chunks=context_chunks,
                num_questions=quiz_request["num_questions"],
                provider=selected_provider,
                model=selected_model,
            )
            quiz = Quiz.objects.create(
                subject=session.subject,
                title=f"Quiz on {quiz_topic[:80]}",
                description=f"Auto-generated quiz from chat session {session.id}",
                chapter=quiz_request["chapter"],
                questions=questions,
                is_generated=True,
                source_session=session,
                created_by=user if user and getattr(user, "is_authenticated", False) else None,
            )

            answer = (
                f"Minh da tao quiz gom {len(questions)} cau hoi cho ban. "
                f"Quiz ID: {quiz.id}. Ban co the nop bai qua endpoint /chat/quizzes/{quiz.id}/submit/."
            )
            answer_with_citations = ChatService._append_citations(answer, sources)
            bot_msg = ChatMessage.objects.create(
                session=session,
                sender=ChatMessage.Sender.BOT,
                content=answer_with_citations,
                metadata={
                    "provider": selected_provider,
                    "model": selected_model,
                    "top_k": top_k,
                    "sources": sources,
                    "tool_used": "quiz_generator",
                    "quiz_id": quiz.id,
                },
            )
            return {
                "content": bot_msg.content,
                "sources": sources,
                "quiz": {"id": quiz.id, "title": quiz.title, "questions": quiz.questions},
                "provider": selected_provider,
                "model": selected_model,
            }

        context_chunks = Level4Service.hybrid_search(
            query=message,
            top_k=top_k,
            subject_id=session.subject_id,
        )
        sources = ChatService._extract_sources(context_chunks)

        generation = LLMProvider.generate_response_with_metadata(
            history=history,
            message=message,
            context_chunks=context_chunks,
            provider=selected_provider,
            model=selected_model,
        )
        answer = str(generation.get("content") or "")
        actual_provider = str(generation.get("provider") or selected_provider)
        actual_model = generation.get("model") or selected_model
        fallback_reason = generation.get("fallback_reason")
        answer_with_citations = ChatService._append_citations(answer, sources)
        if ChatService._used_global_fallback_context(context_chunks):
            answer_with_citations = (
                "Luu y: mon hoc hien tai chua co ngu canh phu hop, he thong dang tham khao tu tai lieu khac trong kho.\n\n"
                f"{answer_with_citations}"
            )

        bot_msg = ChatMessage.objects.create(
            session=session,
            sender=ChatMessage.Sender.BOT,
            content=answer_with_citations,
            metadata={
                "provider": actual_provider,
                "model": actual_model,
                "top_k": top_k,
                "sources": sources,
                "fallback_reason": fallback_reason,
                "used_fallback": bool(generation.get("used_fallback")),
            },
        )

        return {
            "content": bot_msg.content,
            "sources": sources,
            "provider": actual_provider,
            "model": actual_model,
            "fallback_reason": fallback_reason,
            "used_fallback": bool(generation.get("used_fallback")),
        }

    @staticmethod
    def _extract_sources(context_chunks: List[Dict]) -> List[Dict]:
        seen = set()
        sources: List[Dict] = []

        for item in context_chunks:
            metadata = item.get("metadata") or {}
            document_title = metadata.get("document_title") or "Unknown document"
            page_number = metadata.get("page_number") or "N/A"
            key = (document_title, page_number)
            if key in seen:
                continue
            seen.add(key)
            sources.append(
                {
                    "document_title": document_title,
                    "page_number": page_number,
                    "similarity": round(float(item.get("similarity", 0.0)), 3),
                }
            )

        return sources

    @staticmethod
    def _append_citations(answer: str, sources: List[Dict]) -> str:
        if not sources:
            return answer

        citation_lines = ["Nguon tham khao:"]
        for source in sources:
            citation_lines.append(
                f"- {source['document_title']} (trang {source['page_number']}, do tuong dong {source['similarity']})"
            )
        return f"{answer}\n\n" + "\n".join(citation_lines)

    @staticmethod
    def _used_global_fallback_context(context_chunks: List[Dict]) -> bool:
        return any((item.get("metadata") or {}).get("retrieval_scope") == "global_fallback" for item in context_chunks)
