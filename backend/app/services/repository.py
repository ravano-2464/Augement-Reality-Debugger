from uuid import uuid4

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import DebugSession, FrameAnalysis


async def create_session(db: AsyncSession, label: str | None = None) -> DebugSession:
    session = DebugSession(
        id=str(uuid4()),
        label=label or "AR Debug Session",
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


async def get_or_create_session(
    db: AsyncSession,
    session_id: str,
    label: str | None = None,
) -> DebugSession:
    session = await db.get(DebugSession, session_id)
    if session is not None:
        return session

    session = DebugSession(
        id=session_id,
        label=label or "WebXR Streaming Session",
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


async def save_analysis(
    db: AsyncSession,
    session_id: str,
    frame_id: str,
    metrics: dict,
    detections: list[dict],
    engines: list[str],
) -> FrameAnalysis:
    record = FrameAnalysis(
        session_id=session_id,
        frame_id=frame_id,
        latency_ms=float(metrics.get("latency_ms", 0.0)),
        detection_count=len(detections),
        metrics=metrics,
        detections=detections,
        engines=engines,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record


async def list_recent_analyses(
    db: AsyncSession,
    session_id: str,
    limit: int = 20,
) -> list[FrameAnalysis]:
    result = await db.execute(
        select(FrameAnalysis)
        .where(FrameAnalysis.session_id == session_id)
        .order_by(desc(FrameAnalysis.created_at))
        .limit(limit),
    )
    return list(result.scalars().all())
