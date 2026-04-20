import os
from typing import Dict, List

from chat.models import ChatMessage, Quiz
from chat.services.agent_service import AgentService
from chat.services.level4_service import Level4Service
from chat.services.llm_provider import LLMProvider


class ChatService:
    @staticmethod
    def send_message(
        user,
        session,
        message,
        provider: str | None = None,
        model: str | None = None,
        attachment_context: List[Dict] | None = None,
    ) -> Dict:
        ChatMessage.objects.create(
            session=session,
            sender=ChatMessage.Sender.USER,
            content=message,
            metadata={},
        )

        messages = ChatMessage.objects.filter(session=session).order_by("created_at", "id")
        history = [{"sender": m.sender, "content": m.content} for m in messages]
        route = AgentService.plan(
            message=message,
            history=history,
            subject_id=session.subject_id,
            provider=provider,
            model=model,
        )
        selected_tool = str(route.get("tool") or "direct_answer")
        tool_reason = str(route.get("reason") or "").strip()
        tool_mode = str(route.get("mode") or "").strip()
        tool_params = route.get("params") if isinstance(route.get("params"), dict) else {}

        top_k = int(os.getenv("RAG_TOP_K", "3"))
        selected_provider = (provider or os.getenv("LLM_PROVIDER", "contextual")).strip().lower()
        selected_model = (model or "").strip() or None
        attachment_chunks = ChatService._sanitize_attachment_context(attachment_context)

        if selected_tool == "exam_schedule_lookup":
            if session.subject_id:
                tool_result = Level4Service.get_exam_schedule_answer(subject_id=session.subject_id)
            else:
                tool_result = Level4Service.get_exam_schedule_answer_for_user(user)
            bot_msg = ChatMessage.objects.create(
                session=session,
                sender=ChatMessage.Sender.BOT,
                content=tool_result["content"],
                metadata={
                    "provider": selected_provider,
                    "model": selected_model,
                    "top_k": top_k,
                    "sources": tool_result.get("sources", []),
                    "tool_used": selected_tool,
                    "tool_reason": tool_reason,
                    "tool_mode": tool_mode,
                    "tool_params": tool_params,
                },
            )
            return {
                "content": bot_msg.content,
                "sources": tool_result.get("sources", []),
                "provider": selected_provider,
                "model": selected_model,
                "tool_used": selected_tool,
                "tool_reason": tool_reason,
                "tool_mode": tool_mode,
                "tool_params": tool_params,
            }

        if selected_tool == "quiz_generator" and session.subject_id:
            quiz_request = {
                "num_questions": int(tool_params.get("question_count") or 5),
                "chapter": str(tool_params.get("chapter") or "").strip(),
            }
            quiz_topic = f"chuong {quiz_request['chapter']}" if quiz_request["chapter"] else message
            context_chunks = Level4Service.hybrid_search(query=quiz_topic, subject_id=session.subject_id, top_k=max(top_k, 6))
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
                    "tool_reason": tool_reason,
                    "tool_mode": tool_mode,
                    "tool_params": tool_params,
                },
            )
            return {
                "content": bot_msg.content,
                "sources": sources,
                "quiz": {"id": quiz.id, "title": quiz.title, "questions": quiz.questions},
                "provider": selected_provider,
                "model": selected_model,
                "tool_used": "quiz_generator",
                "tool_reason": tool_reason,
                "tool_mode": tool_mode,
                "tool_params": tool_params,
            }

        if selected_tool == "knowledge_search" and session.subject_id:
            search_query = str(tool_params.get("query") or message).strip() or message
            context_chunks = Level4Service.hybrid_search(query=search_query, top_k=top_k, subject_id=session.subject_id)
            llm_context_chunks = [
                item
                for item in context_chunks
                if (item.get("metadata") or {}).get("retrieval_scope") != "global_fallback"
            ]
            llm_context_chunks = ChatService._filter_relevant_chunks(llm_context_chunks)
            llm_context_chunks = attachment_chunks + llm_context_chunks
            sources = ChatService._extract_sources(llm_context_chunks)
        else:
            llm_context_chunks = attachment_chunks
            sources = ChatService._extract_sources(llm_context_chunks)

        generation = LLMProvider.generate_response_with_metadata(
            history=history,
            message=message,
            context_chunks=llm_context_chunks,
            provider=selected_provider,
            model=selected_model,
        )
        answer = str(generation.get("content") or "")
        actual_provider = str(generation.get("provider") or selected_provider)
        actual_model = generation.get("model") or selected_model
        fallback_reason = generation.get("fallback_reason")
        answer_with_citations = ChatService._append_citations(answer, sources)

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
                "tool_used": selected_tool,
                "tool_reason": tool_reason,
                "tool_mode": tool_mode,
                "tool_params": tool_params,
            },
        )

        return {
            "content": bot_msg.content,
            "sources": sources,
            "provider": actual_provider,
            "model": actual_model,
            "fallback_reason": fallback_reason,
            "used_fallback": bool(generation.get("used_fallback")),
            "tool_used": selected_tool,
            "tool_reason": tool_reason,
            "tool_mode": tool_mode,
            "tool_params": tool_params,
        }

    @staticmethod
    def _extract_sources(context_chunks: List[Dict]) -> List[Dict]:
        seen = set()
        sources: List[Dict] = []
        min_score = float(os.getenv("RAG_SOURCE_MIN_SCORE", "0.12"))

        for item in context_chunks:
            metadata = item.get("metadata") or {}
            if metadata.get("retrieval_scope") == "global_fallback":
                continue
            similarity = item.get("similarity")
            if isinstance(similarity, (int, float)) and float(similarity) < min_score:
                continue

            document_title = metadata.get("document_title") or "Unknown document"
            page_number = metadata.get("page_number") or "N/A"
            chunk_index = metadata.get("chunk_index")
            line_number = None
            if page_number in {None, "N/A"} and chunk_index is not None:
                try:
                    line_number = int(chunk_index) + 1
                except (TypeError, ValueError):
                    line_number = None

            key = (document_title, page_number, line_number)
            if key in seen:
                continue
            seen.add(key)
            sources.append(
                {
                    "document_title": document_title,
                    "page_number": page_number,
                    "line_number": line_number,
                }
            )

        return sources

    @staticmethod
    def _append_citations(answer: str, sources: List[Dict]) -> str:
        if not sources:
            return answer

        unique_sources = []
        seen_titles = set()

        for source in sources:
            title = str(source.get("document_title") or "").strip()
            if not title or title in seen_titles:
                continue
            seen_titles.add(title)
            page_number = source.get("page_number")
            line_number = source.get("line_number")
            if isinstance(page_number, int):
                unique_sources.append(f"{title} - trang {page_number}")
            elif isinstance(line_number, int):
                unique_sources.append(f"{title} - dòng {line_number}")
            else:
                unique_sources.append(title)

        if not unique_sources:
            return answer

        return f"{answer}\n\nNguồn: {', '.join(unique_sources)}"

    @staticmethod
    def _sanitize_attachment_context(attachment_context: List[Dict] | None) -> List[Dict]:
        if not isinstance(attachment_context, list):
            return []

        cleaned: List[Dict] = []
        for raw in attachment_context[:12]:
            if not isinstance(raw, dict):
                continue
            content = str(raw.get("content") or "").strip()
            if not content:
                continue
            metadata = raw.get("metadata") if isinstance(raw.get("metadata"), dict) else {}
            cleaned.append(
                {
                    "content": content,
                    "metadata": {
                        "document_title": metadata.get("document_title") or "Attachment",
                        "page_number": metadata.get("page_number") or "N/A",
                        "chunk_index": metadata.get("chunk_index"),
                        "source_type": "attachment",
                        "retrieval_scope": "attachment",
                    },
                    "similarity": raw.get("similarity", 1.0),
                }
            )
        return cleaned

    @staticmethod
    def _filter_relevant_chunks(context_chunks: List[Dict]) -> List[Dict]:
        if not context_chunks:
            return []

        min_score = float(os.getenv("RAG_CONTEXT_MIN_SCORE", "0.1"))
        prioritized = []
        for item in context_chunks:
            similarity = item.get("similarity")
            if isinstance(similarity, (int, float)) and float(similarity) >= min_score:
                prioritized.append(item)

        if prioritized:
            return prioritized

        return context_chunks[:3]
