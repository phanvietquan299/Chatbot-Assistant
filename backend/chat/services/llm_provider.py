import os
import json
import re
import logging
from urllib import request as urllib_request
from typing import Dict, List

logger = logging.getLogger(__name__)


class LLMProvider:
    GEMINI_SUPPORTED_MODELS = {
        "gemini-2.5-flash",
        "gemini-2.5-pro",
    }

    @staticmethod
    def _resolve_provider(provider: str | None) -> str:
        runtime_config = LLMProvider._load_runtime_config()
        if provider is None and runtime_config.get("provider"):
            provider = str(runtime_config["provider"])

        requested = (provider or os.getenv("LLM_PROVIDER", "contextual")).strip().lower()
        has_openai = bool(os.getenv("OPENAI_API_KEY", "").strip())
        has_groq = bool(os.getenv("GROQ_API_KEY", "").strip())
        has_gemini = bool(os.getenv("GOOGLE_API_KEY", "").strip())

        if requested in {"", "auto", "contextual"}:
            if has_openai:
                return "openai"
            if has_groq:
                return "groq"
            if has_gemini:
                return "gemini"
            return "contextual"

        return requested

    @staticmethod
    def _provider_model_name(provider: str, model: str | None) -> str:
        runtime_config = LLMProvider._load_runtime_config()
        if model is None and runtime_config.get("model"):
            model = str(runtime_config["model"])

        normalized = (model or "").strip()
        if provider == "openai":
            if normalized and (normalized.startswith("gpt-") or normalized.startswith("o1") or normalized.startswith("o3")):
                return normalized
            return os.getenv("LLM_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
        if provider == "gemini":
            if normalized and (
                normalized in LLMProvider.GEMINI_SUPPORTED_MODELS
                or normalized in {"gemini-pro", "gemini-pro-vision"}
                or normalized.startswith("gemini-")
            ):
                return normalized
            default_model = os.getenv("GOOGLE_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
            return default_model
        if provider == "groq":
            if normalized:
                return normalized
            return os.getenv("GROQ_MODEL", "llama-3.1-8b-instant").strip() or "llama-3.1-8b-instant"
        if provider in {"ollama", "local", "llama", "mistral"}:
            if normalized and normalized not in {"gpt-4o-mini", "gpt-4-turbo-preview", "gemini-1.5-flash", "gemini-1.5-pro"}:
                return normalized
            return os.getenv("OLLAMA_MODEL", "llama3.1").strip() or "llama3.1"
        return normalized

    @staticmethod
    def _is_groq_openai_oss_model(model_name: str | None) -> bool:
        normalized = (model_name or "").strip().lower()
        return normalized.startswith("openai/gpt-oss-")

    @staticmethod
    def _load_runtime_config() -> Dict[str, str | float | int | bool | None]:
        defaults: Dict[str, str | float | int | bool | None] = {
            "provider": None,
            "model": None,
            "temperature": float(os.getenv("LLM_TEMPERATURE", "0.2")),
            "max_tokens": int(os.getenv("LLM_MAX_TOKENS", "1024")),
        }

        try:
            from chat.models import AIModelConfig

            config = AIModelConfig.objects.filter(is_active=True).order_by("-updated_at").first()
            if not config:
                return defaults

            return {
                "provider": config.provider,
                "model": config.model or None,
                "temperature": float(config.temperature),
                "max_tokens": int(config.max_tokens),
            }
        except Exception:
            return defaults

    @staticmethod
    def _gemini_model_candidates(primary_model: str | None) -> List[str]:
        candidates: List[str] = []

        def add_candidate(model_name: str | None, allow_any: bool = False) -> None:
            normalized = (model_name or "").strip()
            if not normalized:
                return
            if normalized in candidates:
                return
            if allow_any or normalized in LLMProvider.GEMINI_SUPPORTED_MODELS or normalized in {"gemini-pro", "gemini-pro-vision"}:
                candidates.append(normalized)

        add_candidate(primary_model)

        fallback_env = os.getenv("GOOGLE_MODEL_FALLBACKS", "").strip()
        if fallback_env:
            for model_name in fallback_env.split(","):
                add_candidate(model_name)

        for default_model in [
            "gemini-2.5-flash",
            "gemini-2.5-pro",
        ]:
            add_candidate(default_model)

        return candidates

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

        if provider == "groq" and ("quota" in lowered or "429" in lowered or "resource exhausted" in lowered or "rate" in lowered):
            return (
                f"Model {model_name} cua Groq khong tra loi duoc vi tai khoan API dang vuot han muc/rate limit. "
                "Vui long kiem tra quota hoac doi sang OpenAI/Gemini/Local."
            )

        if provider == "groq" and ("401" in lowered or "403" in lowered or "invalid" in lowered):
            return (
                f"Khong the xac thuc Groq API voi model {model_name}. "
                "Vui long kiem tra GROQ_API_KEY."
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

        # Groq serves `openai/gpt-oss-*` models; route these directly to Groq even if UI provider is OpenAI.
        if LLMProvider._is_groq_openai_oss_model(selected_model):
            try:
                result["content"] = LLMProvider._generate_with_groq(history, message, context_chunks, model=selected_model)
                result["provider"] = "groq"
                return result
            except Exception as exc:
                result["used_fallback"] = True
                result["provider"] = "groq"
                result["fallback_reason"] = LLMProvider._format_fallback_message("groq", selected_model, exc)
                result["content"] = str(result["fallback_reason"])
                return result

        if selected_provider == "openai":
            try:
                result["content"] = LLMProvider._generate_with_openai(history, message, context_chunks, model=selected_model)
                return result
            except Exception as exc:
                result["used_fallback"] = True
                result["fallback_reason"] = LLMProvider._format_fallback_message(selected_provider, selected_model, exc)
                if provider in {None, "", "auto", "contextual"}:
                    if os.getenv("GROQ_API_KEY", "").strip():
                        try:
                            result["content"] = LLMProvider._generate_with_groq(history, message, context_chunks, model=LLMProvider._provider_model_name("groq", None))
                            result["provider"] = "groq"
                            result["model"] = LLMProvider._provider_model_name("groq", None)
                            return result
                        except Exception:
                            pass
                    if os.getenv("GOOGLE_API_KEY", "").strip():
                        try:
                            gemini_result = LLMProvider._run_gemini_with_fallbacks(
                                history,
                                message,
                                context_chunks,
                                primary_model=LLMProvider._provider_model_name("gemini", None),
                            )
                            if gemini_result.get("fallback_reason"):
                                raise RuntimeError(str(gemini_result.get("fallback_reason")))
                            return gemini_result
                        except Exception as gemini_exc:
                            result["fallback_reason"] = LLMProvider._format_fallback_message("gemini", LLMProvider._provider_model_name("gemini", None), gemini_exc)
                result["content"] = str(result["fallback_reason"])
                return result

        if selected_provider == "gemini":
            return LLMProvider._run_gemini_with_fallbacks(history, message, context_chunks, primary_model=selected_model)

        if selected_provider == "groq":
            try:
                result["content"] = LLMProvider._generate_with_groq(history, message, context_chunks, model=selected_model)
                return result
            except Exception as exc:
                result["used_fallback"] = True
                result["fallback_reason"] = LLMProvider._format_fallback_message(selected_provider, selected_model, exc)
                if provider in {None, "", "auto", "contextual", "groq"}:
                    if os.getenv("GOOGLE_API_KEY", "").strip():
                        try:
                            gemini_result = LLMProvider._run_gemini_with_fallbacks(
                                history,
                                message,
                                context_chunks,
                                primary_model=LLMProvider._provider_model_name("gemini", None),
                            )
                            if gemini_result.get("fallback_reason"):
                                raise RuntimeError(str(gemini_result.get("fallback_reason")))
                            return gemini_result
                        except Exception:
                            pass
                    if os.getenv("OPENAI_API_KEY", "").strip():
                        try:
                            result["content"] = LLMProvider._generate_with_openai(history, message, context_chunks, model=LLMProvider._provider_model_name("openai", None))
                            result["provider"] = "openai"
                            result["model"] = LLMProvider._provider_model_name("openai", None)
                            return result
                        except Exception:
                            pass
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
    def _run_gemini_with_fallbacks(
        history: List[Dict[str, str]],
        message: str,
        context_chunks: List[Dict],
        primary_model: str | None,
    ) -> Dict[str, str | bool | None]:
        candidates = LLMProvider._gemini_model_candidates(primary_model)
        if not candidates:
            raise ValueError("No Gemini model candidates are available")

        last_exc: Exception | None = None
        for index, candidate_model in enumerate(candidates):
            try:
                content = LLMProvider._generate_with_gemini(history, message, context_chunks, model=candidate_model)
                return {
                    "content": content,
                    "provider": "gemini",
                    "model": candidate_model,
                    "used_fallback": index > 0,
                    "fallback_reason": None,
                }
            except Exception as exc:
                last_exc = exc
                continue

        fallback_reason = LLMProvider._format_fallback_message(
            "gemini",
            primary_model or candidates[0],
            last_exc or RuntimeError("Gemini generation failed for all candidate models"),
        )

        return {
            "content": fallback_reason,
            "provider": "gemini",
            "model": primary_model or candidates[0],
            "used_fallback": True,
            "fallback_reason": fallback_reason,
        }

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

        runtime_config = LLMProvider._load_runtime_config()
        temperature = float(runtime_config.get("temperature") or 0.2)
        max_tokens = int(runtime_config.get("max_tokens") or 1024)

        client = OpenAI(api_key=api_key)
        context_block = LLMProvider._build_context_block(context_chunks)
        conversation = LLMProvider._history_to_text(history[-8:])
        prompt = (
            "You are a university teaching assistant chatbot.\n"
            "Answer directly, briefly, and only with the information needed to answer the question.\n"
            "Use the provided context when it helps. If the context is empty or insufficient, still answer the question concisely from general knowledge without mentioning missing documents, training data, policies, or that you are an AI.\n"
            "Do not add debug details, similarity scores, metadata, or extra explanations.\n\n"
            f"{context_block}\n\nConversation:\n{conversation}\n\nUser question:\n{message}"
        )

        completion = client.chat.completions.create(
            model=model_name,
            temperature=temperature,
            max_tokens=max_tokens,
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

        runtime_config = LLMProvider._load_runtime_config()
        temperature = float(runtime_config.get("temperature") or 0.2)
        max_tokens = int(runtime_config.get("max_tokens") or 1024)

        genai.configure(api_key=api_key)
        model = genai.GenerativeModel(model_name)

        context_block = LLMProvider._build_context_block(context_chunks)
        conversation = LLMProvider._history_to_text(history[-8:])
        prompt = (
            "You are a warm, knowledgeable university teaching assistant.\n"
            "Answer in the same language as the user's question.\n"
            "Do not start with greetings or meta phrases such as 'as an AI'.\n"
            "Give a direct answer first, then add 2-4 short bullet points with only the most relevant supporting details.\n"
            "If helpful, add one brief example or clarification. Do not include unrelated background information.\n"
            "If context is available, use it. If context is missing or insufficient, answer from general knowledge.\n"
            "For public factual questions, always provide the best available answer instead of refusing or redirecting.\n"
            "Never say things like 'I can't help', 'I can't provide that', 'I am only an AI', 'I don't have access', or 'please check elsewhere'.\n"
            "Avoid filler, apologies, role disclaimers, safety disclaimers, and debug details.\n\n"
            f"{context_block}\n\nConversation:\n{conversation}\n\nUser question:\n{message}"
        )

        response = model.generate_content(
            prompt,
            generation_config={
                "temperature": temperature,
                "max_output_tokens": max_tokens,
            },
        )
        text = getattr(response, "text", "") or ""
        return text.strip()

    @staticmethod
    def _generate_with_groq(
        history: List[Dict[str, str]],
        message: str,
        context_chunks: List[Dict],
        model: str | None = None,
    ) -> str:
        api_key = os.getenv("GROQ_API_KEY", "").strip()
        model_name = (model or os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")).strip() or "llama-3.1-8b-instant"
        if not api_key:
            raise ValueError("GROQ_API_KEY is not configured")

        try:
            from groq import Groq
        except Exception as exc:
            raise RuntimeError("Groq SDK is not installed") from exc

        runtime_config = LLMProvider._load_runtime_config()
        temperature = float(runtime_config.get("temperature") or 0.2)
        max_tokens = int(runtime_config.get("max_tokens") or 1024)

        context_block = LLMProvider._build_context_block(context_chunks)
        conversation = LLMProvider._history_to_text(history[-8:])
        prompt = (
            "You are a university teaching assistant chatbot.\n"
            "Answer directly, briefly, and only with information needed to solve the question.\n"
            "Use the provided context when helpful. If context is insufficient, answer from general knowledge.\n"
            "Do not include debug details or mention hidden policies.\n\n"
            f"{context_block}\n\nConversation:\n{conversation}\n\nUser question:\n{message}"
        )

        client = Groq(api_key=api_key)

        logger.warning(
            "[llm.groq] calling api.groq.com model=%s context_chunks=%s history_turns=%s",
            model_name,
            len(context_chunks or []),
            len(history or []),
        )

        completion = client.chat.completions.create(
            model=model_name,
            temperature=temperature,
            max_tokens=max_tokens,
            messages=[
                {
                    "role": "system",
                    "content": "Give concise factual answers for students. Do not hallucinate sources.",
                },
                {"role": "user", "content": prompt},
            ],
        )

        choices = getattr(completion, "choices", None) or []
        logger.warning("[llm.groq] response received choices=%s", len(choices))
        if not choices:
            return ""

        first_choice = choices[0]
        message_obj = getattr(first_choice, "message", None)
        content = (getattr(message_obj, "content", None) or "").strip()
        return content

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
            "You are an enthusiastic and knowledgeable university teaching assistant.\n"
            "Your goal is to provide helpful, detailed, and engaging answers. "
            "Do not just give the minimum information; instead, offer context and additional relevant details to help the student learn better.\n"
            "Use the provided context when available. If the context is insufficient, use your broad general knowledge to provide a comprehensive answer.\n"
            "Format your response clearly using bold text and bullet points where appropriate to make it easy to read.\n"
            "Maintain a supportive, professional, yet friendly tone. Avoid robotic or overly brief responses.\n\n"
            f"{context_block}\n\nConversation:\n{conversation}\n\nUser question:\n{message}"
        )

        runtime_config = LLMProvider._load_runtime_config()
        temperature = float(runtime_config.get("temperature") or 0.2)
        max_tokens = int(runtime_config.get("max_tokens") or 1024)

        payload = json.dumps({
            "model": model_name,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": temperature,
                "num_predict": max_tokens,
            },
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
                "Ban co the hoi theo ten mon hoc, chuong hoac khai niem de minh tra loi ngan gon hon."
            )

        top_chunk = context_chunks[0]
        content = (top_chunk.get("content") or "").strip()
        if len(content) > 700:
            content = f"{content[:700]}..."

        return content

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
            if selected_provider == "openai" and LLMProvider._is_groq_openai_oss_model(model):
                text = LLMProvider._generate_with_groq([], prompt, context_chunks, model=model)
            elif selected_provider == "openai":
                text = LLMProvider._generate_with_openai([], prompt, context_chunks, model=model)
            elif selected_provider == "gemini":
                text = LLMProvider._generate_with_gemini([], prompt, context_chunks, model=model)
            elif selected_provider == "groq":
                text = LLMProvider._generate_with_groq([], prompt, context_chunks, model=model)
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
