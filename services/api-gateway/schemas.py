"""Strict Pydantic v2 Request/Response Schemas for AGRO-OS API Gateway."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


class APIResponse(BaseModel, Generic[T]):
    model_config = ConfigDict(extra="forbid")

    ok: bool = True
    code: str = "SUCCESS"
    cached: bool = False
    timestamp_utc: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )
    data: T


class APIErrorResponse(BaseModel):
    ok: bool = False
    code: str
    message: str
    details: Any = None
    timestamp_utc: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )


class GatewayCouncilRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    parcel_id: str = Field(default="UZ-OLTIARIQ-04", min_length=2, max_length=64)
    region: str = Field(default="Fergana Valley", min_length=2, max_length=120)
    lat: float = Field(default=40.3864, ge=-90.0, le=90.0)
    lon: float = Field(default=71.7864, ge=-180.0, le=180.0)
    crop_type: str = Field(default="Winter Wheat", min_length=2, max_length=80)
    area_ha: float = Field(default=50.0, gt=0.0, le=500_000.0)
    mode: Literal["farmer", "ministry", "bank"] = "farmer"
    proposed_substance: str = Field(default="potassium_nitrate", min_length=2, max_length=80)
    proposed_dose_per_ha: float = Field(default=10.0, gt=0.0, le=20_000.0)
    days_to_harvest: int = Field(default=45, ge=0, le=365)
    use_llm: bool = False


class AsyncJobTicket(BaseModel):
    job_id: str
    status: Literal["QUEUED", "RUNNING", "COMPLETED", "FAILED"]
    task_type: str
    created_at_utc: str
    result: Any = None
    error: str | None = None
