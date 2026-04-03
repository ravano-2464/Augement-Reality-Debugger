from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict


class SessionCreate(BaseModel):
    label: str | None = None


class SessionRead(BaseModel):
    id: str
    label: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FrameMessage(BaseModel):
    type: Literal["frame"]
    frameId: str
    frameDataUrl: str
    captureTs: str | None = None


class AnalysisRecordRead(BaseModel):
    id: int
    frame_id: str
    latency_ms: float
    detection_count: int
    metrics: dict[str, Any]
    detections: list[dict[str, Any]]
    engines: list[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

