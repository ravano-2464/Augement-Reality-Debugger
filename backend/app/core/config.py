from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Augmented Reality Debugger API"
    api_prefix: str = "/api"
    database_url: str = (
        "postgresql+psycopg://postgres:postgres@localhost:5432/ar_debugger"
    )
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    enable_yolo: bool = False
    enable_ocr: bool = False
    yolo_model_path: str = "yolov8n.pt"
    ocr_languages: str = "en,id"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
