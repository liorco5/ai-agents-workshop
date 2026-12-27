import asyncio
import json
import logging
import re
from typing import Any, Protocol

from app.core.config import get_settings

logger = logging.getLogger("student_power.agents.llm")

MISSING_KEY_HEBREW_MESSAGE = (
    "מפתח GEMINI_API_KEY אינו מוגדר בסביבת השרת. "
    "כדי להפעיל את צוות סוכני ה-AI, יש להגדיר את המשתנה GEMINI_API_KEY "
    "בלוח הבקרה של Render (Environment Variables) ולבצע הפעלה מחדש."
)


class LLMConfigurationError(RuntimeError):
    """Raised when GEMINI_API_KEY is missing or invalid."""


class LLMExecutionError(RuntimeError):
    """Raised when the upstream Gemini API call fails."""


class LLMProvider(Protocol):
    """Injectable async LLM interface for structured JSON generation."""

    model_name: str

    def is_configured(self) -> bool: ...

    async def generate_json(
        self,
        *,
        agent_role: str,
        system_prompt: str,
        user_prompt: str,
    ) -> dict[str, Any]: ...


def _extract_json_object(raw_text: str) -> dict[str, Any]:
    text = (raw_text or "").strip()
    if not text:
        return {}
    # Strip optional markdown code fences if returned
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
        text = re.sub(r"\s*```$", "", text).strip()
    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, dict) else {"result": parsed}
    except json.JSONDecodeError:
        # Attempt to locate the outermost JSON object
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                parsed = json.loads(text[start : end + 1])
                return parsed if isinstance(parsed, dict) else {"result": parsed}
            except json.JSONDecodeError:
                pass
    return {"raw_text": text}


class GeminiLLMProvider:
    """Google GenAI (gemini-2.5-flash) provider with lazy initialization and graceful degradation."""

    def __init__(self, api_key: str | None = None, model_name: str | None = None) -> None:
        settings = get_settings()
        self._api_key = (api_key if api_key is not None else settings.gemini_api_key) or ""
        self.model_name = model_name or settings.gemini_model or "gemini-2.5-flash"

    def is_configured(self) -> bool:
        return bool(self._api_key.strip())

    def _call_sync(self, system_prompt: str, user_prompt: str) -> str:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=self._api_key.strip())
        response = client.models.generate_content(
            model=self.model_name,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.35,
                response_mime_type="application/json",
            ),
        )
        return response.text or "{}"

    async def generate_json(
        self,
        *,
        agent_role: str,
        system_prompt: str,
        user_prompt: str,
    ) -> dict[str, Any]:
        if not self.is_configured():
            raise LLMConfigurationError(MISSING_KEY_HEBREW_MESSAGE)
        try:
            raw_text = await asyncio.wait_for(
                asyncio.to_thread(self._call_sync, system_prompt, user_prompt),
                timeout=45.0,
            )
            return _extract_json_object(raw_text)
        except LLMConfigurationError:
            raise
        except TimeoutError as exc:
            logger.warning("Gemini LLM call timed out for agent=%s", agent_role)
            raise LLMExecutionError(
                "הבקשה למודל ה-AI חרגה ממגבלת הזמן המותרת (45 שניות). אנא נסו שוב."
            ) from exc
        except Exception as exc:
            logger.exception("Gemini LLM call failed for agent=%s (%s)", agent_role, type(exc).__name__)
            raise LLMExecutionError(
                f"שגיאה בתקשורת מול מודל Gemini ({self.model_name}). אנא בדקו את הגדרות השרת ונסו שוב."
            ) from exc


_override_provider: LLMProvider | None = None


def set_llm_provider_override(provider: LLMProvider | None) -> None:
    """Allow deterministic test injection without touching external APIs."""
    global _override_provider
    _override_provider = provider


def get_llm_provider() -> LLMProvider:
    if _override_provider is not None:
        return _override_provider
    return GeminiLLMProvider()
