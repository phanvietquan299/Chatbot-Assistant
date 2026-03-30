import os
import json
import re
from urllib import request as urllib_request
from typing import Dict, List


class LLMProvider:
    GEMINI_SUPPORTED_MODELS = {
        "gemini-2.5-flash",
        "gemini-2.5-pro",
        "gemini-flash-latest",
        "gemini-pro-latest",
        "gemini-2.0-flash",
        "gemini-2.0-flash-001",
        "gemini-2.0-flash-lite",
        "gemini-2.0-flash-lite-001",
    }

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
    def _provider_model_name(provider: str, model: str | None) -> str:
        normalized = (model or "").strip()
        if provider == "openai":
            if normalized and (normalized.startswith("gpt-") or normalized.startswith("o1") or normalized.startswith("o3")):
                return normalized
            return os.getenv("LLM_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
        if provider == "gemini":
            if normalized in {"gemini-pro", "gemini-pro-vision"}:
                return "gemini-2.5-flash"
            if normalized in LLMProvider.GEMINI_SUPPORTED_MODELS:
                return normalized
            default_model = os.getenv("GOOGLE_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
            return default_model if default_model in LLMProvider.GEMINI_SUPPORTED_MODELS else "gemini-2.5-flash"
        if provider in {"ollama", "local", "llama", "mistral"}:
            if normalized and normalized not in {"gpt-4o-mini", "gpt-4-turbo-preview", "gemini-1.5-flash", "gemini-1.5-pro"}:
                return normalized
            return os.getenv("OLLAMA_MODEL", "llama3.1").strip() or "llama3.1"
        return normalized

    @staticmethod
    def _format_fallback_message(provider: str, model_name: str, exc: Exception) -> str:
        error_text = str(exc).strip()
        lowered = error_text.lower()

        if provider == "openai" and ("insufficient_quota" in lowered or "quota" in lowered or "429" in lowered):
            return (
                f"Model {model_name} cua OpenAI khong tra loi duoc vi tai khoan API dang het quota/billing. "
                "Vui long kiem tra nap tien hoac doi sang Gemini/Local."
            )

        if provider == "gemini" and ("quota" in lowered or "429" in lowered or "resource exhausted" in lowered):
            return (
                f"Model {model_name} cua Gemini khong tra loi duoc vi tai khoan API dang het quota. "
                "Vui long kiem tra han muc hoac doi sang OpenAI/Local."
            )

        if provider in {"ollama", "local", "llama", "mistral"}:
            return (
                f"Model local {model_name} khong tra loi duoc vi dich vu Ollama/Local chua san sang. "
                "Kiem tra OLLAMA_BASE_URL va model da duoc pull chua."
            )

        return (
            f"Khong the goi model {model_name} cua {provider}. Dang tam thoi tra ve cau tra loi theo ngu canh."
        )

    @staticmethod
    def _run_response_generation(
        history: List[Dict[str, str]],
        message: str,
        context_chunks: List[Dict],
        provider: str | None = None,
        model: str | None = None,
    ) -> Dict[str, str | bool | None]:
        context_chunks = context_chunks or []
        selected_provider = LLMProvider._resolve_provider(provider)
        selected_model = LLMProvider._provider_model_name(selected_provider, model)

        result: Dict[str, str | bool | None] = {
            "content": "",
            "provider": selected_provider,
            "model": selected_model,
            "used_fallback": False,
            "fallback_reason": None,
        }

        if selected_provider == "openai":
            try:
                result["content"] = LLMProvider._generate_with_openai(history, message, context_chunks, model=selected_model)
                return result
            except Exception as exc:
                result["used_fallback"] = True
                result["fallback_reason"] = LLMProvider._format_fallback_message(selected_provider, selected_model, exc)
                if provider in {None, "", "auto", "contextual"} and os.getenv("GOOGLE_API_KEY", "").strip():
                    gemini_model = LLMProvider._provider_model_name("gemini", None)
                    try:
                        result["provider"] = "gemini"
                        result["model"] = gemini_model
                        result["content"] = LLMProvider._generate_with_gemini(history, message, context_chunks, model=gemini_model)
                        result["fallback_reason"] = None
                        result["used_fallback"] = False
                        return result
                    except Exception as gemini_exc:
                        result["fallback_reason"] = LLMProvider._format_fallback_message("gemini", gemini_model, gemini_exc)
                result["content"] = str(result["fallback_reason"])
                return result

        if selected_provider == "gemini":
            try:
                result["content"] = LLMProvider._generate_with_gemini(history, message, context_chunks, model=selected_model)
                return result
            except Exception as exc:
                result["used_fallback"] = True
                result["fallback_reason"] = LLMProvider._format_fallback_message(selected_provider, selected_model, exc)
                result["content"] = str(result["fallback_reason"])
                return result

        if selected_provider in {"ollama", "local", "llama", "mistral"}:
            try:
                result["content"] = LLMProvider._generate_with_ollama(history, message, context_chunks, model=selected_model)
                return result
            except Exception as exc:
                result["used_fallback"] = True
                result["fallback_reason"] = LLMProvider._format_fallback_message(selected_provider, selected_model, exc)
                result["content"] = str(result["fallback_reason"])
                return result

        result["content"] = LLMProvider._generate_contextual_response(message, context_chunks)
        result["used_fallback"] = True
        result["fallback_reason"] = "Provider contextual/auto khong co model LLM de goi, dang tra ve cau tra loi theo ngu canh."
        return result

    @staticmethod
    def generate_response(
        history: List[Dict[str, str]],
        message: str,
        context_chunks: List[Dict] | None = None,
        provider: str | None = None,
        model: str | None = None,
    ) -> str:
        return str(
            LLMProvider._run_response_generation(
                history=history,
                message=message,
                context_chunks=context_chunks or [],
                provider=provider,
                model=model,
            )["content"]
        )

    @staticmethod
    def generate_response_with_metadata(
        history: List[Dict[str, str]],
        message: str,
        context_chunks: List[Dict] | None = None,
        provider: str | None = None,
        model: str | None = None,
    ) -> Dict[str, str | bool | None]:
        return LLMProvider._run_response_generation(
            history=history,
            message=message,
            context_chunks=context_chunks or [],
            provider=provider,
            model=model,
        )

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
    def _generate_with_ollama(
        history: List[Dict[str, str]],
        message: str,
        context_chunks: List[Dict],
        model: str | None = None,
    ) -> str:
        base_url = (os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")).strip().rstrip("/")
        model_name = (model or os.getenv("OLLAMA_MODEL", "llama3.1")).strip() or "llama3.1"

        context_block = LLMProvider._build_context_block(context_chunks)
        conversation = LLMProvider._history_to_text(history[-8:])
        prompt = (
            "You are a university teaching assistant chatbot.\n"
            "Use the supplied context when it is relevant. If the context is insufficient, answer briefly and state that the answer is not grounded in uploaded documents.\n\n"
            f"{context_block}\n\nConversation:\n{conversation}\n\nUser question:\n{message}"
        )

        payload = json.dumps({
            "model": model_name,
            "prompt": prompt,
            "stream": False,
        }).encode("utf-8")

        req = urllib_request.Request(
            f"{base_url}/api/generate",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        with urllib_request.urlopen(req, timeout=60) as response:
            data = json.loads(response.read().decode("utf-8"))

        return (data.get("response") or "").strip()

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
            elif selected_provider in {"ollama", "local", "llama", "mistral"}:
                text = LLMProvider._generate_with_ollama([], prompt, context_chunks, model=model)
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
