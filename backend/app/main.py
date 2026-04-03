from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import http_router, ws_router
from app.core.config import get_settings
from app.db.session import close_db, init_db
from app.services.vision import VisionPipeline

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.vision_pipeline = VisionPipeline(settings)
    app.state.database_ready = True
    app.state.database_message = "Database ready"

    try:
        await init_db()
    except Exception as error:
        app.state.database_ready = False
        app.state.database_message = str(error)

    yield

    await close_db()


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(http_router)
app.include_router(ws_router)
