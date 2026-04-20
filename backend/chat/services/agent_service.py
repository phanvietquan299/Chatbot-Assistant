import json
import re
from typing import Dict, List

from chat.services.level4_service import Level4Service
from chat.services.llm_provider import LLMProvider


class AgentService:
    LESSON_CONTENT_PATTERNS = [
        r"\bkhai niem\b",
        r"\bkhái niệm\b",
        r"\bdinh nghia\b",
        r"\bđịnh nghĩa\b",
        r"\bgiai thich\b",
        r"\bgiải thích\b",
        r"\btom tat\b",
        r"\btóm tắt\b",
        r"\buu diem\b",
        r"\bưu điểm\b",
        r"\bnhuoc diem\b",
        r"\bnhược điểm\b",
        r"\bchuong\b",
        r"\bchương\b",
        r"\bbai\b",
        r"\bbài\b",
        r"\blecture\b",
        r"\bslides?\b",
        r"\bdocument\b",
        r"\btai lieu\b",
        r"\btài liệu\b",
    ]
    INTERNAL_DATABASE_PATTERNS = [
        r"\blịch thi\b",
        r"\blich thi\b",
        r"\blịch học\b",
        r"\blich hoc\b",
        r"\bthời khóa biểu\b",
        r"\bthoi khoa bieu\b",
        r"\bphòng\b",
        r"\bphong\b",
        r"\bmã môn\b",
        r"\bma mon\b",
        r"\btín chỉ\b",
        r"\btin chi\b",
        r"\bgiảng viên\b",
        r"\bgiang vien\b",
        r"\bgiáo viên\b",
        r"\bgiao vien\b",
        r"\bhọc kỳ\b",
        r"\bhoc ky\b",
        r"\bnăm học\b",
        r"\bnam hoc\b",
        r"\bdeadline\b",
        r"\bhạn nộp\b",
        r"\bhan nop\b",
        r"\bexam\b",
        r"\bschedule\b",
    ]

    TOOL_REGISTRY: Dict[str, Dict[str, str]] = {
        "knowledge_search": {
            "description": "Search subject knowledge using hybrid retrieval over the vector database and document keywords.",
            "when_to_use": "Use when the user asks about lesson content, definitions, explanations, summaries, or anything grounded in course documents.",
        },
        "database_lookup": {
            "description": "Query structured data from SQL/database-backed entities such as exam schedules, subjects, quizzes, and course administration information.",
            "when_to_use": "Use when the user asks for administrative or structured information that should come from database records.",
        },
        "quiz_generator": {
            "description": "Generate a multiple-choice quiz from the selected subject's knowledge base.",
            "when_to_use": "Use when the user asks to create a quiz, practice questions, multiple choice questions, or a question set for a chapter/topic.",
        },
        "web_search": {
            "description": "Search the web for current information, facts, and recent news.",
            "when_to_use": "Use when the user asks general knowledge questions that require current web information, public facts, or information not in course documents.",
        },
        "self_generate": {
            "description": "Generate a direct answer with the LLM without running retrieval tools.",
            "when_to_use": "Use when the question is generic and does not require document retrieval or database lookup.",
        },
    }

    @classmethod
    def plan(
        cls,
        message: str,
        history: List[Dict[str, str]],
        subject_id: int | None,
        provider: str | None = None,
        model: str | None = None,
    ) -> Dict[str, object]:
        llm_plan = cls._plan_with_llm(message=message, history=history, subject_id=subject_id, provider=provider, model=model)
        if llm_plan:
            return llm_plan

        return cls._heuristic_plan(message=message, subject_id=subject_id)

    @classmethod
    def _plan_with_llm(
        cls,
        message: str,
        history: List[Dict[str, str]],
        subject_id: int | None,
        provider: str | None,
        model: str | None,
    ) -> Dict[str, object]:
        tool_lines = []
        for name, info in cls.TOOL_REGISTRY.items():
            tool_lines.append(f"- {name}: {info['description']} When to use: {info['when_to_use']}")

        conversation = LLMProvider._history_to_text(history[-8:])
        prompt = (
            "You are a routing agent for a university chatbot.\n"
            "Choose exactly one tool from the registry and output JSON only.\n"
            "Return a single JSON object with keys: tool, reason, params.\n"
            "The params value must be an object. If a field is not needed, use an empty object.\n"
            "Valid tools: knowledge_search, database_lookup, quiz_generator, web_search, self_generate.\n\n"
            "Tool registry:\n"
            + "\n".join(tool_lines)
            + "\n\nRules:\n"
            "- Use database_lookup for administrative/structured information (exam schedule, room, date, enrollment-like facts).\n"
            "- Use quiz_generator only when the user wants a quiz or multiple-choice questions.\n"
            "- Use knowledge_search when the user asks lesson/content questions grounded in course documents.\n"
            "- Use web_search for general knowledge questions that require current web information (facts, news, public info).\n"
            "- Prefer web_search over self_generate for generic questions to ensure factual accuracy.\n"
            "- Only use self_generate when the question is clearly generic and LLM can answer without external info.\n"
            "- For quiz_generator, include params.question_count and params.chapter if available.\n"
            "- For knowledge_search/web_search, include params.query with refined search keywords.\n\n"
            "- In a subject chat, only choose self_generate when the question is clearly generic and not related to subject documents or internal database information.\n"
            "- Prefer self_generate for generic questions, current events, public facts, or questions that do not require document/database retrieval.\n"
            "- If subject_id is null, still use database_lookup for exam schedule questions.\n"
            "- If subject_id is null, prefer self_generate for generic questions and only use quiz_generator when the user clearly wants a quiz.\n"
            "- For quiz_generator, include params.question_count and params.chapter if available.\n"
            "- For knowledge_search, include params.query with a refined search query.\n\n"
            f"subject_id: {subject_id if subject_id is not None else 'null'}\n"
            f"conversation:\n{conversation}\n\n"
            f"user_message:\n{message}\n"
        )

        try:
            raw_output = LLMProvider.generate_response(
                history=[],
                message=prompt,
                context_chunks=[],
                provider=provider,
                model=model,
            )
        except Exception:
            return {}

        parsed = cls._parse_json_object(raw_output)
        if not parsed:
            return {}

        tool_name = str(parsed.get("tool") or "").strip()
        if tool_name not in cls.TOOL_REGISTRY:
            return {}

        params = parsed.get("params") if isinstance(parsed.get("params"), dict) else {}
        normalized: Dict[str, object] = {
            "tool": tool_name,
            "reason": str(parsed.get("reason") or "").strip(),
            "params": params,
            "mode": "llm",
        }

        if tool_name == "database_lookup" and not Level4Service.should_use_exam_schedule_tool(message) and not cls._looks_like_internal_database_question(message):
            normalized["tool"] = "self_generate"
            normalized["reason"] = "LLM chose database_lookup but message doesn't match internal info patterns; downgraded to self_generate."
            normalized["params"] = {}

        if tool_name == "knowledge_search":
            query = str(params.get("query") or message).strip() if params else message
            normalized["params"] = {"query": query}
        elif tool_name == "database_lookup":
            query = str(params.get("query") or message).strip() if params else message
            intent = str(params.get("intent") or "").strip() if params else ""
            normalized["params"] = {"query": query, "intent": intent}
        elif tool_name == "web_search":
            query = str(params.get("query") or message).strip() if params else message
            normalized["params"] = {"query": query}
        elif tool_name == "quiz_generator":
            question_count = cls._coerce_int(params.get("question_count") if params else None, default=5, minimum=1, maximum=20)
            chapter = str(params.get("chapter") or "").strip() if params else ""
            normalized["params"] = {"question_count": question_count, "chapter": chapter}
        else:
            normalized["params"] = {}

        return normalized

    @classmethod
    def _heuristic_plan(cls, message: str, subject_id: int | None) -> Dict[str, object]:
        if Level4Service.should_use_exam_schedule_tool(message):
            return {
                "tool": "database_lookup",
                "reason": "Heuristic fallback detected an exam schedule question and routed to database lookup.",
                "params": {"query": message, "intent": "exam_schedule"},
                "mode": "heuristic",
            }

        if cls._looks_like_internal_database_question(message):
            return {
                "tool": "database_lookup",
                "reason": "Heuristic fallback detected internal/structured course information and routed to database lookup.",
                "params": {"query": message, "intent": "internal_info"},
                "mode": "heuristic",
            }

        if subject_id and Level4Service.should_generate_quiz(message):
            quiz_request = Level4Service.extract_quiz_request(message)
            return {
                "tool": "quiz_generator",
                "reason": "Heuristic fallback detected a quiz generation request.",
                "params": {
                    "question_count": quiz_request["num_questions"],
                    "chapter": quiz_request["chapter"],
                },
                "mode": "heuristic",
            }

        if subject_id and cls._looks_like_lesson_content_question(message):
            return {
                "tool": "knowledge_search",
                "reason": "Heuristic fallback detected lesson/document-style question and searched documents.",
                "params": {"query": message},
                "mode": "heuristic",
            }

        return {
            "tool": "self_generate",
            "reason": "Heuristic fallback will generate answer without retrieval.",
            "params": {},
            "mode": "heuristic",
        }

    @staticmethod
    def _parse_json_object(raw_text: str) -> Dict[str, object] | None:
        if not raw_text:
            return None

        text = str(raw_text).strip()
        candidates = [text]
        first_brace = text.find("{")
        last_brace = text.rfind("}")
        if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
            candidates.append(text[first_brace : last_brace + 1])

        for candidate in candidates:
            try:
                parsed = json.loads(candidate)
            except Exception:
                continue
            if isinstance(parsed, dict):
                return parsed
        return None

    @staticmethod
    def _coerce_int(value: object, default: int, minimum: int, maximum: int) -> int:
        try:
            coerced = int(value)
        except (TypeError, ValueError):
            return default

        return max(minimum, min(coerced, maximum))

    @classmethod
    def _looks_like_lesson_content_question(cls, message: str) -> bool:
        lowered = (message or "").strip().lower()
        if not lowered:
            return False
        return any(re.search(pattern, lowered) for pattern in cls.LESSON_CONTENT_PATTERNS)

    @classmethod
    def _looks_like_internal_database_question(cls, message: str) -> bool:
        lowered = (message or "").strip().lower()
        if not lowered:
            return False
        return any(re.search(pattern, lowered) for pattern in cls.INTERNAL_DATABASE_PATTERNS)
