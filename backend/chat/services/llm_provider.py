import os
import json
import re
from typing import Dict, List


class LLMProvider:
    @staticmethod
    def _resolve_provider(provider: str | None) -> str:
        requested = (provider or os.getenv("LLM_PROVIDER", "contextual")).strip().lower()
        has_openai = bool(os.getenv("OPENAI_API_KEY", "").strip())
        has_gemini = bool(os.getenv("GOOGLE_API_KEY", "").strip())

        if requested in {"", "auto", "contextual"}:
            if has_openai:
                return "openai"
            if has_gemini:
                return "gemini"
            return "contextual"

        return requested

    @staticmethod
    def generate_response(
        history: List[Dict[str, str]],
        message: str,
        context_chunks: List[Dict] | None = None,
        provider: str | None = None,
        model: str | None = None,
    ) -> str:
        context_chunks = context_chunks or []
        selected_provider = LLMProvider._resolve_provider(provider)

        if selected_provider == "openai":
            try:
                return LLMProvider._generate_with_openai(history, message, context_chunks, model=model)
            except Exception:
                return LLMProvider._generate_contextual_response(message, context_chunks)

        if selected_provider == "gemini":
            try:
                return LLMProvider._generate_with_gemini(history, message, context_chunks, model=model)
            except Exception:
                return LLMProvider._generate_contextual_response(message, context_chunks)

        return LLMProvider._generate_contextual_response(message, context_chunks)

    @staticmethod
    def _generate_with_openai(
        history: List[Dict[str, str]],
        message: str,
        context_chunks: List[Dict],
        model: str | None = None,
    ) -> str:
        from openai import OpenAI

        api_key = os.getenv("OPENAI_API_KEY", "").strip()
        model_name = (model or os.getenv("LLM_MODEL", "gpt-4o-mini")).strip() or "gpt-4o-mini"
        if not api_key:
            raise ValueError("OPENAI_API_KEY is not configured")

        client = OpenAI(api_key=api_key)
        context_block = LLMProvider._build_context_block(context_chunks)
        conversation = LLMProvider._history_to_text(history[-8:])
        prompt = (
            "You are a university teaching assistant chatbot.\n"
            "Answer based on the provided context whenever possible.\n"
            "If context is missing, still provide a concise general-knowledge answer and clearly state it is not grounded in uploaded documents.\n\n"
            f"{context_block}\n\nConversation:\n{conversation}\n\nUser question:\n{message}"
        )

        completion = client.chat.completions.create(
            model=model_name,
            temperature=0.2,
            messages=[
                {
                    "role": "system",
                    "content": "Give concise factual answers for students. Do not hallucinate sources.",
                },
                {"role": "user", "content": prompt},
            ],
        )
        content = completion.choices[0].message.content if completion.choices else ""
        return (content or "").strip()

    @staticmethod
    def _generate_with_gemini(
        history: List[Dict[str, str]],
        message: str,
        context_chunks: List[Dict],
        model: str | None = None,
    ) -> str:
        import google.generativeai as genai

        api_key = os.getenv("GOOGLE_API_KEY", "").strip()
        model_name = (model or os.getenv("GOOGLE_MODEL", "gemini-1.5-flash")).strip() or "gemini-1.5-flash"
        if not api_key:
            raise ValueError("GOOGLE_API_KEY is not configured")

        genai.configure(api_key=api_key)
        model = genai.GenerativeModel(model_name)

        context_block = LLMProvider._build_context_block(context_chunks)
        conversation = LLMProvider._history_to_text(history[-8:])
        prompt = (
            "You are a university teaching assistant chatbot.\n"
            "Use relevant context below when available.\n"
            "If not enough context exists, still provide a concise general-knowledge answer and clearly state it is not grounded in uploaded documents.\n\n"
            f"{context_block}\n\nConversation:\n{conversation}\n\nUser question:\n{message}"
        )

        response = model.generate_content(prompt)
        text = getattr(response, "text", "") or ""
        return text.strip()

    @staticmethod
    def _generate_contextual_response(message: str, context_chunks: List[Dict]) -> str:
        if not context_chunks:
            return (
                "Hien tai chua tim thay ngu canh lien quan trong kho tai lieu mon hoc nay. "
                "Ban hay hoi cu the hon theo ten mon hoc, chuong, hoac khai niem; "
                "hoac upload them tai lieu de chatbot tra loi chinh xac hon."
            )

        top_chunk = context_chunks[0]
        content = (top_chunk.get("content") or "").strip()
        if len(content) > 700:
            content = f"{content[:700]}..."

        return (
            "Minh da tim thay thong tin lien quan trong tai lieu da upload.\n\n"
            f"{content}\n\n"
            "Neu ban can, minh co the giai thich ky hon theo tung y nho."
        )

    @staticmethod
    def _build_context_block(context_chunks: List[Dict]) -> str:
        if not context_chunks:
            return "Context: (none)"

        lines = ["Context:"]
        for index, item in enumerate(context_chunks, start=1):
            metadata = item.get("metadata") or {}
            doc_title = metadata.get("document_title") or f"Document {index}"
            page_number = metadata.get("page_number") or "N/A"
            content = (item.get("content") or "").strip()
            if len(content) > 500:
                content = f"{content[:500]}..."
            lines.append(f"[{index}] {doc_title} | page {page_number}\n{content}")
        return "\n\n".join(lines)

    @staticmethod
    def _history_to_text(history: List[Dict[str, str]]) -> str:
        if not history:
            return "(empty)"
        return "\n".join(f"{msg.get('sender', 'UNKNOWN')}: {msg.get('content', '').strip()}" for msg in history)

    @staticmethod
    def generate_quiz(
        topic: str,
        context_chunks: List[Dict],
        num_questions: int = 5,
        provider: str | None = None,
        model: str | None = None,
    ) -> List[Dict]:
        selected_provider = (provider or os.getenv("LLM_PROVIDER", "contextual")).strip().lower()
        prompt = (
            "Create multiple-choice quiz questions in JSON.\n"
            f"Topic: {topic}\n"
            f"Number of questions: {num_questions}\n"
            "Output strictly as JSON array. "
            "Each item must include: question, options (list of 4 strings), correct_option (A/B/C/D), explanation.\n"
            f"{LLMProvider._build_context_block(context_chunks)}"
        )

        text = ""
        try:
            if selected_provider == "openai":
                text = LLMProvider._generate_with_openai([], prompt, context_chunks, model=model)
            elif selected_provider == "gemini":
                text = LLMProvider._generate_with_gemini([], prompt, context_chunks, model=model)
        except Exception:
            text = ""

        parsed = LLMProvider._parse_quiz_json(text)
        if parsed:
            return parsed[:num_questions]
        return LLMProvider._fallback_quiz(topic=topic, context_chunks=context_chunks, num_questions=num_questions)

    @staticmethod
    def _parse_quiz_json(raw_text: str) -> List[Dict]:
        if not raw_text:
            return []

        raw_text = raw_text.strip()
        candidates = [raw_text]
        match = re.search(r"\[[\s\S]*\]", raw_text)
        if match:
            candidates.append(match.group(0))

        for candidate in candidates:
            try:
                data = json.loads(candidate)
            except Exception:
                continue
            if not isinstance(data, list):
                continue
            normalized = []
            for item in data:
                if not isinstance(item, dict):
                    continue
                question = (item.get("question") or "").strip()
                options = item.get("options") or []
                correct_option = (item.get("correct_option") or "").strip().upper()
                explanation = (item.get("explanation") or "").strip()
                if question and isinstance(options, list) and len(options) >= 4 and correct_option in {"A", "B", "C", "D"}:
                    normalized.append(
                        {
                            "question": question,
                            "options": [str(opt).strip() for opt in options[:4]],
                            "correct_option": correct_option,
                            "explanation": explanation,
                        }
                    )
            if normalized:
                return normalized
        return []

    @staticmethod
    def _fallback_quiz(topic: str, context_chunks: List[Dict], num_questions: int) -> List[Dict]:
        context_lines = []
        for item in context_chunks[:max(num_questions, 1)]:
            content = (item.get("content") or "").strip()
            if content:
                context_lines.append(content.split(".")[0][:180].strip())

        if not context_lines:
            context_lines = [f"Kiến thức nền tảng về {topic}"] * num_questions

        questions = []
        for i in range(num_questions):
            seed = context_lines[i % len(context_lines)]
            questions.append(
                {
                    "question": f"[{i + 1}] Nội dung nào đúng nhất về: {seed}?",
                    "options": [
                        f"A. {seed}",
                        "B. Phát biểu sai về khái niệm",
                        "C. Khái niệm không liên quan",
                        "D. Không có đáp án nào đúng",
                    ],
                    "correct_option": "A",
                    "explanation": "Đáp án A bám sát nội dung được trích từ ngữ cảnh tài liệu.",
                }
            )
        return questions
