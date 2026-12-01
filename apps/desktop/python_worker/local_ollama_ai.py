"""Air-Gapped Local AI Client (Ollama + NVIDIA Nemotron Nano).

Runs confidential 1C financial audits and GovTech policy queries 100% locally
on the farmer's or Ministry's computer without sending sensitive data to external
cloud servers.
"""

from __future__ import annotations

import os
from typing import Any

import requests

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
LOCAL_MODEL = os.getenv("LOCAL_OLLAMA_MODEL", "nemotron-mini:4b")


def check_local_ollama_status() -> dict[str, Any]:
    """Verify if local Ollama daemon is running and list installed local models."""
    try:
        resp = requests.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=3)
        resp.raise_for_status()
        models = [m.get("name") for m in resp.json().get("models", [])]
        return {
            "air_gapped_ready": True,
            "ollama_url": OLLAMA_BASE_URL,
            "default_model": LOCAL_MODEL,
            "installed_models": models,
        }
    except Exception:
        return {
            "air_gapped_ready": False,
            "ollama_url": OLLAMA_BASE_URL,
            "default_model": LOCAL_MODEL,
            "setup_hint": f"Install Ollama and run: ollama pull {LOCAL_MODEL}",
        }


def query_local_ai(prompt: str, *, model: str | None = None) -> dict[str, Any]:
    """Send a confidential query to local Ollama (NVIDIA Nemotron Nano/Mini)."""
    target_model = model or LOCAL_MODEL
    try:
        resp = requests.post(
            f"{OLLAMA_BASE_URL}/api/chat",
            json={
                "model": target_model,
                "stream": False,
                "messages": [
                    {
                        "role": "system",
                        "content": "You are TERRA-MIND AI Local Air-Gapped Financial & Agronomy Auditor.",
                    },
                    {"role": "user", "content": prompt},
                ],
            },
            timeout=60,
        )
        resp.raise_for_status()
        data = resp.json()
        return {
            "mode": "LOCAL_AIR_GAPPED",
            "model": target_model,
            "content": (data.get("message") or {}).get("content", ""),
            "data_left_device": False,
        }
    except Exception as exc:
        return {
            "mode": "LOCAL_OFFLINE_FALLBACK",
            "model": target_model,
            "data_left_device": False,
            "error": str(exc),
            "setup_hint": f"Start Ollama locally (`ollama serve`) and pull `{target_model}`.",
        }
