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
        selected_tool = str(route.get("tool") or "self_generate")
        tool_reason = str(route.get("reason") or "").strip()
        tool_mode = str(route.get("mode") or "").strip()
        tool_params = route.get("params") if isinstance(route.get("params"), dict) else {}

        top_k = int(os.getenv("RAG_TOP_K", "3"))
        selected_provider = (provider or os.getenv("LLM_PROVIDER", "contextual")).strip().lower()
        selected_model = (model or "").strip() or None
        attachment_chunks = ChatService._sanitize_attachment_context(attachment_context)
        is_exam_schedule_question = Level4Service.should_use_exam_schedule_tool(message)
        is_quiz_question = Level4Service.should_generate_quiz(message)
        is_internal_db_question = AgentService._looks_like_internal_database_question(message)

        if selected_tool not in {"knowledge_search", "database_lookup", "self_generate", "quiz_generator"}:
            selected_tool = "self_generate"
            tool_reason = tool_reason or "Unknown tool from planner. Fallback to self_generate."

        if is_exam_schedule_question and selected_tool != "database_lookup":
            selected_tool = "database_lookup"
            tool_reason = tool_reason or "Detected exam schedule intent and forced SQL database lookup."

        if is_internal_db_question and selected_tool not in {"database_lookup", "quiz_generator"}:
            selected_tool = "database_lookup"
            tool_reason = tool_reason or "Detected internal/structured course information and forced database lookup."

        if (
            selected_tool == "self_generate"
            and attachment_chunks
            and not is_internal_db_question
            and not is_quiz_question
        ):
            selected_tool = "knowledge_search"
            tool_reason = tool_reason or "Attachment context provided; grounded response forced through knowledge search."

        if selected_tool == "quiz_generator" and not is_quiz_question:
            selected_tool = "self_generate"
            tool_reason = tool_reason or "Quiz tool was skipped because the message is not a quiz request."

        if selected_tool == "database_lookup" and is_exam_schedule_question:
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
                    "tool_used": "database_lookup",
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
                "tool_used": "database_lookup",
                "tool_reason": tool_reason,
                "tool_mode": tool_mode,
                "tool_params": tool_params,
            }

        if selected_tool == "web_search":
            search_query = str(tool_params.get("query") or message).strip() or message
            web_chunks = Level4Service.web_search(query=search_query, top_k=3)
            sources = ChatService._extract_sources(web_chunks)

            generation = LLMProvider.generate_response_with_metadata(
                history=history,
                message=message,
                context_chunks=web_chunks,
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
                    "tool_used": "web_search",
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
                "tool_used": "web_search",
                "tool_reason": tool_reason,
                "tool_mode": tool_mode,
                "tool_params": tool_params,
            }

        if selected_tool == "quiz_generator" and session.subject_id and is_quiz_question:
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

        search_query = str(tool_params.get("query") or message).strip() or message
        llm_context_chunks: List[Dict] = attachment_chunks
        sources = ChatService._extract_sources(llm_context_chunks)

        if selected_tool == "knowledge_search":
            doc_chunks: List[Dict] = []
            if session.subject_id:
                doc_chunks = Level4Service.hybrid_search(query=search_query, top_k=top_k, subject_id=session.subject_id)
                doc_chunks = [
                    item
                    for item in doc_chunks
                    if (item.get("metadata") or {}).get("retrieval_scope") != "global_fallback"
                ]
                doc_chunks = ChatService._filter_relevant_chunks(doc_chunks)

            llm_context_chunks = attachment_chunks + doc_chunks
            sources = ChatService._extract_sources(llm_context_chunks)
        elif selected_tool == "database_lookup":
            db_chunks = Level4Service.database_search(
                query=search_query,
                subject_id=session.subject_id,
                user=user,
                top_k=max(top_k, 5),
            )
            llm_context_chunks = attachment_chunks + db_chunks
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
        min_score = float(os.getenv("RAG_SOURCE_MIN_SCORE", "0.2"))

        for item in context_chunks:
            metadata = item.get("metadata") or {}
            if metadata.get("retrieval_scope") == "global_fallback":
                continue
            similarity = item.get("similarity")
            if isinstance(similarity, (int, float)) and float(similarity) < min_score:
                continue

            document_title = metadata.get("document_title") or "Unknown document"
            page_number = metadata.get("page_number") or "N/A"
            if isinstance(page_number, str) and page_number.isdigit():
                page_number = int(page_number)
            chunk_index = metadata.get("chunk_index")
            line_number = None
            if page_number in {None, "N/A"} and chunk_index is not None:
                try:
                    line_number = int(chunk_index) + 1
                except (TypeError, ValueError):
                    line_number = None

            source_type = metadata.get("source_type") or metadata.get("retrieval_scope")
            key = (document_title, page_number, line_number, chunk_index, source_type)
            if key in seen:
                continue
            seen.add(key)
            sources.append(
                {
                    "document_title": document_title,
                    "page_number": page_number,
                    "line_number": line_number,
                    "chunk_index": chunk_index,
                    "similarity": item.get("similarity"),
                    "source_type": source_type,
                }
            )

        return sources

    @staticmethod
    def _append_citations(answer: str, sources: List[Dict]) -> str:
        if not sources:
            return answer

        citation_lines = []
        seen = set()

        for source in sources:
            title = str(source.get("document_title") or "").strip()
            page_number = source.get("page_number")
            line_number = source.get("line_number")
            chunk_index = source.get("chunk_index")

            key = (title, page_number, line_number, chunk_index)
            if not title or key in seen:
                continue
            seen.add(key)

            parts = [title]
            if isinstance(page_number, int):
                parts.append(f"trang {page_number}")
            elif isinstance(page_number, str) and page_number not in {"", "N/A"}:
                parts.append(f"trang {page_number}")
            if isinstance(line_number, int):
                parts.append(f"dong {line_number}")
            elif isinstance(chunk_index, int):
                parts.append(f"doan {chunk_index + 1}")

            citation_lines.append(f"- {' | '.join(parts)}")

        if not citation_lines:
            return answer

        return f"{answer}\n\nNguon chi tiet:\n" + "\n".join(citation_lines)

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

        min_score = float(os.getenv("RAG_CONTEXT_MIN_SCORE", "0.18"))
        prioritized = []
        for item in context_chunks:
            similarity = item.get("similarity")
            if isinstance(similarity, (int, float)) and float(similarity) >= min_score:
                prioritized.append(item)

        if prioritized:
            return prioritized

        return context_chunks[:3]
