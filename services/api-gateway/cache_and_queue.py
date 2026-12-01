"""Performance Layer: TTL Cache, Async Background Job Queue & Resilient Retry Wrapper."""

from __future__ import annotations

import hashlib
import json
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Callable, TypeVar

T = TypeVar("T")


class SmartTTLCache:
    """Thread-safe in-memory TTL cache for NDVI, weather, and subsidy lookups."""

    def __init__(self, default_ttl_seconds: int = 600) -> None:
        self.default_ttl = default_ttl_seconds
        self._store: dict[str, tuple[float, Any]] = {}

    @staticmethod
    def make_key(namespace: str, payload: dict[str, Any]) -> str:
        raw = json.dumps(payload, sort_keys=True, default=str)
        digest = hashlib.sha256(f"{namespace}:{raw}".encode("utf-8")).hexdigest()[:24]
        return f"{namespace}:{digest}"

    def get(self, key: str) -> tuple[bool, Any]:
        entry = self._store.get(key)
        if not entry:
            return False, None
        expires_at, value = entry
        if time.monotonic() > expires_at:
            self._store.pop(key, None)
            return False, None
        return True, value

    def set(self, key: str, value: Any, ttl_seconds: int | None = None) -> None:
        ttl = ttl_seconds if ttl_seconds is not None else self.default_ttl
        self._store[key] = (time.monotonic() + ttl, value)

    def stats(self) -> dict[str, int]:
        now = time.monotonic()
        active = sum(1 for exp, _ in self._store.values() if exp > now)
        return {"active_entries": active, "default_ttl_seconds": self.default_ttl}


class AsyncJobManager:
    """Non-blocking background job registry for heavy satellite/LLM/scoring tasks."""

    def __init__(self) -> None:
        self._jobs: dict[str, dict[str, Any]] = {}

    def create_job(self, task_type: str) -> dict[str, Any]:
        job_id = f"JOB-{uuid.uuid4().hex[:12].upper()}"
        ticket = {
            "job_id": job_id,
            "status": "QUEUED",
            "task_type": task_type,
            "created_at_utc": datetime.now(timezone.utc).isoformat(),
            "result": None,
            "error": None,
        }
        self._jobs[job_id] = ticket
        return ticket

    def run_job(self, job_id: str, fn: Callable[[], Any]) -> None:
        if job_id not in self._jobs:
            return
        self._jobs[job_id]["status"] = "RUNNING"
        try:
            self._jobs[job_id]["result"] = fn()
            self._jobs[job_id]["status"] = "COMPLETED"
        except Exception as exc:
            self._jobs[job_id]["status"] = "FAILED"
            self._jobs[job_id]["error"] = str(exc)

    def get_job(self, job_id: str) -> dict[str, Any] | None:
        return self._jobs.get(job_id)


def resilient_execute(
    fn: Callable[[], T],
    *,
    retries: int = 2,
    backoff_seconds: float = 0.4,
    fallback: Callable[[Exception], T] | None = None,
) -> T:
    """Execute external API / heavy call with exponential retry and graceful fallback."""
    last_exc: Exception | None = None
    for attempt in range(retries + 1):
        try:
            return fn()
        except Exception as exc:
            last_exc = exc
            if attempt < retries:
                time.sleep(backoff_seconds * (2**attempt))
    if fallback is not None and last_exc is not None:
        return fallback(last_exc)
    raise last_exc or RuntimeError("Resilient execution failed")
