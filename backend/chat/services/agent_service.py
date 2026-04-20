import json
from typing import Dict, List

from chat.services.level4_service import Level4Service
from chat.services.llm_provider import LLMProvider


class AgentService:
    TOOL_REGISTRY: Dict[str, Dict[str, str]] = {
        "knowledge_search": {
            "description": "Search subject knowledge using hybrid retrieval over the vector database and document keywords.",
            "when_to_use": "Use when the user asks about lesson content, definitions, explanations, summaries, or anything grounded in course documents.",
        },
        "exam_schedule_lookup": {
            "description": "Query the exam schedule database for the selected subject.",
            "when_to_use": "Use when the user asks about exam dates, exam times, rooms, or final exam schedules.",
        },
        "quiz_generator": {
            "description": "Generate a multiple-choice quiz from the selected subject's knowledge base.",
            "when_to_use": "Use when the user asks to create a quiz, practice questions, multiple choice questions, or a question set for a chapter/topic.",
        },
        "direct_answer": {
            "description": "Answer directly without any tool call.",
            "when_to_use": "Use for small talk, generic questions, or when no tool is needed.",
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
            "Valid tools: knowledge_search, exam_schedule_lookup, quiz_generator, direct_answer.\n\n"
            "Tool registry:\n"
            + "\n".join(tool_lines)
            + "\n\nRules:\n"
            "- Use exam_schedule_lookup only for schedule/date/time/room questions about exams.\n"
            "- Use quiz_generator only when the user wants a quiz or multiple-choice questions.\n"
            "- Use knowledge_search when the user asks about lesson content grounded in documents.\n"
            "- Use direct_answer only when none of the tools add value.\n"
            "- If subject_id is null, still use exam_schedule_lookup for exam schedule questions.\n"
            "- If subject_id is null, prefer direct_answer for generic questions and only use quiz_generator when the user clearly wants a quiz.\n"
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

        if tool_name == "knowledge_search":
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
                "tool": "exam_schedule_lookup",
                "reason": "Heuristic fallback detected an exam schedule question.",
                "params": {},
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

        if subject_id:
            return {
                "tool": "knowledge_search",
                "reason": "Heuristic fallback routes subject questions through document retrieval.",
                "params": {"query": message},
                "mode": "heuristic",
            }

        return {
            "tool": "direct_answer",
            "reason": "Heuristic fallback determined no tool was required.",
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
