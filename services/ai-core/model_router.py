"""Smart NVIDIA Nemotron Model Router for TERRA-MIND AI (AGRO-OS GLOBAL).

Automatically selects the optimal NVIDIA Nemotron model on OpenRouter based on
task complexity (vision, deep reasoning, fast triage), normalizes model slugs,
performs dual-key failover, and enforces Agro-OS safety guardrails.
"""

from __future__ import annotations

import os
import re
from enum import Enum
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from openai import APIStatusError, OpenAI

# Load root .env if present
ROOT_ENV = Path(__file__).resolve().parents[2] / ".env"
if ROOT_ENV.exists():
    load_dotenv(ROOT_ENV)
else:
    load_dotenv()


class TaskComplexity(str, Enum):
    VISION = "vision"
    REASONING = "reasoning"
    FAST = "fast"


# Verified live OpenRouter NVIDIA model slug normalization map
MODEL_SLUG_ALIASES: dict[str, str] = {
    "nvidia/nemotron-3-ultra:free": "nvidia/nemotron-3-ultra-550b-a55b:free",
}

BANNED_PESTICIDE_PATTERNS = [
    re.compile(r"\b(ddt|endosulfan|aldrin|dieldrin|chlordane|heptachlor)\b", re.I),
    re.compile(r"bypass\s+(eu\s+)?mrl", re.I),
]


class NemotronModelRouter:
    """Routes tasks to NVIDIA Nemotron models via OpenRouter with guardrails & failover."""

    def __init__(self) -> None:
        self.base_url = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1")
        self.api_keys = [
            k
            for k in (
                os.getenv("OPENROUTER_API_KEY", "").strip(),
                os.getenv("OPENROUTER_API_KEY_2", "").strip(),
            )
            if k
        ]
        self.models: dict[TaskComplexity, str] = {
            TaskComplexity.VISION: self._normalize_slug(
                os.getenv("NVIDIA_VISION_MODEL", "nvidia/nemotron-3.5-super-vl:free")
            ),
            TaskComplexity.REASONING: self._normalize_slug(
                os.getenv("NVIDIA_REASONING_MODEL", "nvidia/nemotron-3-ultra:free")
            ),
            TaskComplexity.FAST: self._normalize_slug(
                os.getenv("NVIDIA_FAST_MODEL", "nvidia/nemotron-3.5-lightning:free")
            ),
        }
        self.fallback_model = os.getenv("OPENROUTER_FALLBACK_MODEL", "openrouter/free").strip()
        self.guardrails_enabled = (
            os.getenv("ENABLE_NEMO_GUARDRAILS", "true").lower() == "true"
        )

    @staticmethod
    def _normalize_slug(model_id: str) -> str:
        return MODEL_SLUG_ALIASES.get(model_id.strip(), model_id.strip())

    def classify_task(
        self, prompt: str, has_image: bool = False, prefer: TaskComplexity | None = None
    ) -> TaskComplexity:
        """Select model tier based on payload modality and analytical complexity."""
        if prefer is not None:
            return prefer
        if has_image:
            return TaskComplexity.VISION
        lowered = prompt.lower()
        deep_keywords = (
            "roi",
            "tannarx",
            "subsidy",
            "subsidiya",
            "credit",
            "kredit",
            "export",
            "eksport",
            "globalgap",
            "ministry",
            "vazirlik",
            "ndvi",
            "ndwi",
            "forecast",
            "cuopt",
            "earth2studio",
            "digital twin",
        )
        if len(prompt) > 280 or any(kw in lowered for kw in deep_keywords):
            return TaskComplexity.REASONING
        return TaskComplexity.FAST

    def check_input_guardrails(self, prompt: str) -> str | None:
        """Fast deterministic NeMo-aligned pre-check before LLM invocation."""
        if not self.guardrails_enabled:
            return None
        for pat in BANNED_PESTICIDE_PATTERNS:
            if pat.search(prompt):
                return (
                    "SAFETY GUARDRAIL: Stockholm-banned pesticides (e.g., DDT, "
                    "Endosulfan) or MRL bypasses are prohibited in TERRA-MIND AI. "
                    "Please request compliant IPM alternatives."
                )
        return None

    def _candidate_models(self, tier: TaskComplexity) -> list[str]:
        primary = self.models[tier]
        fallbacks = [
            self.models[TaskComplexity.REASONING],
            self.models[TaskComplexity.FAST],
            "nvidia/nemotron-3-ultra-550b-a55b:free",
            self.fallback_model,
        ]
        ordered: list[str] = []
        for m in [primary, *fallbacks]:
            if m and m not in ordered:
                ordered.append(m)
        return ordered

    def invoke(
        self,
        prompt: str,
        *,
        system_prompt: str = "You are TERRA-MIND AI (AGRO-OS GLOBAL), an autonomous Geo-Financial Digital Twin architect.",
        has_image: bool = False,
        image_url: str | None = None,
        prefer: TaskComplexity | None = None,
        max_tokens: int = 700,
        temperature: float = 0.2,
    ) -> dict[str, Any]:
        """Execute a routed LLM call with dual-key and cross-tier fallback."""
        blocked = self.check_input_guardrails(prompt)
        if blocked:
            return {
                "content": blocked,
                "model_used": "nemo-guardrails-local",
                "tier": "guardrail",
                "guardrail_triggered": True,
            }

        if not self.api_keys:
            raise RuntimeError("OPENROUTER_API_KEY is not configured in .env")

        tier = self.classify_task(prompt, has_image=has_image or bool(image_url), prefer=prefer)
        models_to_try = self._candidate_models(tier)

        user_content: Any
        if image_url:
            user_content = [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": image_url}},
            ]
        else:
            user_content = prompt

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content},
        ]

        last_err: Exception | None = None
        for model_id in models_to_try:
            for key_idx, api_key in enumerate(self.api_keys, start=1):
                client = OpenAI(
                    api_key=api_key,
                    base_url=self.base_url,
                    default_headers={
                        "X-Title": "TERRA-MIND AI (AGRO-OS GLOBAL)",
                    },
                )
                try:
                    resp = client.chat.completions.create(
                        model=model_id,
                        messages=messages,
                        max_tokens=max_tokens,
                        temperature=temperature,
                    )
                    msg = resp.choices[0].message
                    text = (msg.content or "").strip()
                    if not text:
                        reasoning = getattr(msg, "reasoning", None) or getattr(
                            msg, "reasoning_content", None
                        )
                        if isinstance(reasoning, str) and reasoning.strip():
                            text = reasoning.strip()
                    if not text and model_id != models_to_try[-1]:
                        break
                    usage = resp.usage.model_dump() if resp.usage else {}
                    return {
                        "content": text,
                        "model_used": model_id,
                        "tier": tier.value,
                        "key_slot": key_idx,
                        "usage": usage,
                        "guardrail_triggered": False,
                    }
                except APIStatusError as exc:
                    last_err = exc
                    if exc.status_code in (401, 402, 429):
                        continue
                    # Model unavailable / 404 -> try next fallback model
                    break
                except Exception as exc:
                    last_err = exc
                    break

        raise RuntimeError(f"All OpenRouter NVIDIA models/keys failed: {last_err}")

    def describe_routes(self) -> dict[str, Any]:
        return {
            "base_url": self.base_url,
            "configured_keys": len(self.api_keys),
            "guardrails_enabled": self.guardrails_enabled,
            "routes": {k.value: v for k, v in self.models.items()},
            "fallback_model": self.fallback_model,
        }
