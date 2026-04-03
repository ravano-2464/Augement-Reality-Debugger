from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import AsyncSessionLocal, get_db
from app.schemas import AnalysisRecordRead, FrameMessage, SessionCreate, SessionRead
from app.services import repository
from app.services.vision import VisionPipeline

http_router = APIRouter(prefix="/api", tags=["api"])
ws_router = APIRouter(tags=["ws"])


def get_pipeline(request: Request) -> VisionPipeline:
    return request.app.state.vision_pipeline


@http_router.get("/health")
async def health(request: Request) -> dict:
    pipeline = get_pipeline(request)
    return {
        "status": "ok",
        "available_engines": pipeline.available_engines,
        "database_ready": request.app.state.database_ready,
        "database_message": request.app.state.database_message,
    }


@http_router.get("/capabilities")
async def capabilities(request: Request) -> dict:
    pipeline = get_pipeline(request)
    return {
        "status": "ok",
        "available_engines": pipeline.available_engines,
        "engine_notes": pipeline.engine_notes,
        "database_ready": request.app.state.database_ready,
        "database_message": request.app.state.database_message,
    }


@http_router.post("/sessions", response_model=SessionRead, status_code=201)
async def create_session(
    payload: SessionCreate,
    db: AsyncSession = Depends(get_db),
) -> SessionRead:
    try:
        session = await repository.create_session(db, payload.label)
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Database belum siap untuk membuat session. Detail: {error}",
        ) from error

    return SessionRead.model_validate(session)


@http_router.get(
    "/sessions/{session_id}/frames",
    response_model=list[AnalysisRecordRead],
)
async def list_session_frames(
    session_id: str,
    db: AsyncSession = Depends(get_db),
) -> list[AnalysisRecordRead]:
    try:
        records = await repository.list_recent_analyses(db, session_id)
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Gagal mengambil frame analysis. Detail: {error}",
        ) from error

    return [AnalysisRecordRead.model_validate(record) for record in records]


@ws_router.websocket("/ws/debug/{session_id}")
async def debug_socket(websocket: WebSocket, session_id: str) -> None:
    await websocket.accept()
    pipeline = websocket.app.state.vision_pipeline

    await websocket.send_json(
        {
            "type": "status",
            "message": (
                "WebSocket aktif. Kirim frameDataUrl untuk menerima anotasi dan metrik analisis."
            ),
        }
    )

    async with AsyncSessionLocal() as db:
        try:
            await repository.get_or_create_session(
                db,
                session_id=session_id,
                label="WebXR Streaming Session",
            )
        except Exception as error:
            await db.rollback()
            await websocket.send_json(
                {
                    "type": "error",
                    "message": f"Session tidak dapat disimpan ke database. Detail: {error}",
                }
            )

        while True:
            try:
                payload = FrameMessage.model_validate(await websocket.receive_json())
            except WebSocketDisconnect:
                break
            except Exception:
                await websocket.send_json(
                    {
                        "type": "error",
                        "message": (
                            "Payload tidak valid. Pastikan field type, frameId, dan frameDataUrl terisi."
                        ),
                    }
                )
                continue

            try:
                analysis = await pipeline.analyze_data_url(payload.frameDataUrl)
            except ValueError as error:
                await websocket.send_json({"type": "error", "message": str(error)})
                continue
            except Exception as error:
                await websocket.send_json(
                    {
                        "type": "error",
                        "message": f"Analisis frame gagal diproses. Detail: {error}",
                    }
                )
                continue

            try:
                await repository.save_analysis(
                    db,
                    session_id=session_id,
                    frame_id=payload.frameId,
                    metrics=analysis["metrics"],
                    detections=analysis["detections"],
                    engines=analysis["engines"],
                )
            except Exception as error:
                await db.rollback()
                await websocket.send_json(
                    {
                        "type": "status",
                        "message": (
                            "Frame berhasil dianalisis tetapi gagal disimpan ke database. "
                            f"Detail: {error}"
                        ),
                    }
                )

            await websocket.send_json(
                {
                    "type": "analysis",
                    "session_id": session_id,
                    "frame_id": payload.frameId,
                    "detections": analysis["detections"],
                    "metrics": analysis["metrics"],
                    "engines": analysis["engines"],
                    "created_at": analysis["created_at"],
                    "received_at": datetime.now(timezone.utc).isoformat(),
                }
            )
