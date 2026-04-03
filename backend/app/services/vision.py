from __future__ import annotations

import asyncio
import base64
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from time import perf_counter
from typing import Any

import cv2
import numpy as np

from app.core.config import Settings


@dataclass
class DetectionResult:
    label: str
    score: float
    bounds: dict[str, float]
    engine: str
    detail: str | None = None


class VisionPipeline:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.engine_notes: dict[str, str] = {
            "custom_cv": "Aktif. Menggunakan contour, edge density, dan heuristik geometri."
        }
        self._available_engines = ["custom_cv"]
        self._yolo_model = None
        self._ocr_reader: Any = None
        self._ocr_mode: str | None = None
        self._setup_optional_engines()

    @property
    def available_engines(self) -> list[str]:
        return self._available_engines.copy()

    def capabilities(self) -> dict[str, Any]:
        return {
            "available_engines": self.available_engines,
            "engine_notes": self.engine_notes,
        }

    def _setup_optional_engines(self) -> None:
        if self.settings.enable_yolo:
            try:
                from ultralytics import YOLO  # type: ignore

                self._yolo_model = YOLO(self.settings.yolo_model_path)
                self._available_engines.append("yolo")
                self.engine_notes["yolo"] = (
                    f"Aktif. Model YOLO dimuat dari {self.settings.yolo_model_path}."
                )
            except Exception as error:  # pragma: no cover - optional dependency
                self.engine_notes["yolo"] = (
                    "Nonaktif. Install ultralytics dan model YOLO yang kompatibel. "
                    f"Detail: {error}"
                )
        else:
            self.engine_notes["yolo"] = (
                "Nonaktif. Set ENABLE_YOLO=true jika ingin memakai model YOLO."
            )

        if self.settings.enable_ocr:
            try:
                import easyocr  # type: ignore

                self._ocr_reader = easyocr.Reader(self.settings.ocr_languages.split(","))
                self._ocr_mode = "easyocr"
                self._available_engines.append("ocr")
                self.engine_notes["ocr"] = "Aktif melalui EasyOCR."
            except Exception:
                try:
                    import pytesseract  # type: ignore

                    self._ocr_reader = pytesseract
                    self._ocr_mode = "pytesseract"
                    self._available_engines.append("ocr")
                    self.engine_notes["ocr"] = (
                        "Aktif melalui pytesseract. Pastikan binary Tesseract tersedia."
                    )
                except Exception as error:  # pragma: no cover - optional dependency
                    self.engine_notes["ocr"] = (
                        "Nonaktif. Install easyocr atau pytesseract + Tesseract. "
                        f"Detail: {error}"
                    )
        else:
            self.engine_notes["ocr"] = (
                "Nonaktif. Set ENABLE_OCR=true jika ingin mengekstrak teks dari frame."
            )

    async def analyze_data_url(self, frame_data_url: str) -> dict[str, Any]:
        frame = self._decode_frame(frame_data_url)
        return await asyncio.to_thread(self._analyze_frame, frame)

    def _decode_frame(self, frame_data_url: str) -> np.ndarray:
        encoded = frame_data_url.split(",", maxsplit=1)[-1]
        frame_bytes = base64.b64decode(encoded)
        frame_array = np.frombuffer(frame_bytes, dtype=np.uint8)
        frame = cv2.imdecode(frame_array, cv2.IMREAD_COLOR)
        if frame is None:
            raise ValueError("Frame tidak bisa diproses oleh OpenCV.")
        return frame

    def _analyze_frame(self, frame: np.ndarray) -> dict[str, Any]:
        started_at = perf_counter()
        height, width = frame.shape[:2]
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edges = cv2.Canny(blurred, 60, 160)
        dilated = cv2.dilate(edges, np.ones((3, 3), np.uint8), iterations=1)

        detections = self._custom_cv_detections(dilated, width, height)
        engines = ["custom_cv"]

        if self._yolo_model is not None:
            detections.extend(self._yolo_detections(frame, width, height))
            if "yolo" not in engines:
                engines.append("yolo")

        if self._ocr_reader is not None:
            ocr_detections = self._ocr_detections(frame, width, height)
            if ocr_detections:
                detections.extend(ocr_detections)
                if "ocr" not in engines:
                    engines.append("ocr")

        detections = sorted(detections, key=lambda item: item.score, reverse=True)[:8]

        metrics = {
            "latency_ms": round((perf_counter() - started_at) * 1000, 2),
            "brightness": round(float(np.mean(gray) / 255.0), 4),
            "contrast": round(float(np.std(gray) / 128.0), 4),
            "edge_density": round(float(np.count_nonzero(edges) / edges.size), 4),
            "dominant_axis": self._dominant_axis(edges, width, height),
            "resolution": f"{width}x{height}",
        }

        return {
            "detections": [asdict(detection) for detection in detections],
            "metrics": metrics,
            "engines": engines,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }

    def _custom_cv_detections(
        self,
        edges: np.ndarray,
        width: int,
        height: int,
    ) -> list[DetectionResult]:
        frame_area = width * height
        contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        detections: list[DetectionResult] = []

        for contour in sorted(contours, key=cv2.contourArea, reverse=True):
            area = cv2.contourArea(contour)
            if area < frame_area * 0.018:
                continue

            x, y, box_width, box_height = cv2.boundingRect(contour)
            if box_width < width * 0.08 or box_height < height * 0.08:
                continue

            aspect_ratio = box_width / max(box_height, 1)
            coverage = area / frame_area
            label = "focus-region"

            if aspect_ratio > 1.8:
                label = "console-panel"
            elif aspect_ratio < 0.75:
                label = "sensor-column"

            detections.append(
                DetectionResult(
                    label=label,
                    score=min(0.98, 0.42 + coverage * 4.5),
                    bounds={
                        "x": round(x / width, 4),
                        "y": round(y / height, 4),
                        "width": round(box_width / width, 4),
                        "height": round(box_height / height, 4),
                    },
                    engine="custom_cv",
                    detail=f"Contour area {int(area)} px",
                )
            )

            if len(detections) >= 6:
                break

        return detections

    def _yolo_detections(
        self,
        frame: np.ndarray,
        width: int,
        height: int,
    ) -> list[DetectionResult]:
        if self._yolo_model is None:  # pragma: no cover - optional dependency
            return []

        results = self._yolo_model.predict(frame, conf=0.25, verbose=False, max_det=6)
        detections: list[DetectionResult] = []

        for result in results[:1]:
            names = result.names
            for box in result.boxes:
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                confidence = float(box.conf[0])
                class_id = int(box.cls[0])
                detections.append(
                    DetectionResult(
                        label=str(names.get(class_id, f"class-{class_id}")),
                        score=confidence,
                        bounds={
                            "x": round(x1 / width, 4),
                            "y": round(y1 / height, 4),
                            "width": round((x2 - x1) / width, 4),
                            "height": round((y2 - y1) / height, 4),
                        },
                        engine="yolo",
                        detail="Detected by YOLO model",
                    )
                )

        return detections

    def _ocr_detections(
        self,
        frame: np.ndarray,
        width: int,
        height: int,
    ) -> list[DetectionResult]:
        if self._ocr_reader is None or self._ocr_mode is None:  # pragma: no cover
            return []

        detections: list[DetectionResult] = []
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        if self._ocr_mode == "easyocr":  # pragma: no cover - optional dependency
            results = self._ocr_reader.readtext(frame)
            for item in results[:4]:
                points, text, confidence = item
                xs = [float(point[0]) for point in points]
                ys = [float(point[1]) for point in points]
                x, y = min(xs), min(ys)
                w, h = max(xs) - x, max(ys) - y
                detections.append(
                    DetectionResult(
                        label="text-region",
                        score=float(confidence),
                        bounds={
                            "x": round(x / width, 4),
                            "y": round(y / height, 4),
                            "width": round(w / width, 4),
                            "height": round(h / height, 4),
                        },
                        engine="ocr",
                        detail=str(text)[:80],
                    )
                )

        if self._ocr_mode == "pytesseract":  # pragma: no cover - optional dependency
            output = self._ocr_reader.image_to_data(
                gray,
                output_type=self._ocr_reader.Output.DICT,
            )
            total_boxes = len(output["text"])
            for index in range(total_boxes):
                text = output["text"][index].strip()
                confidence = float(output["conf"][index])
                if not text or confidence < 30:
                    continue
                x = float(output["left"][index])
                y = float(output["top"][index])
                w = float(output["width"][index])
                h = float(output["height"][index])
                detections.append(
                    DetectionResult(
                        label="text-region",
                        score=min(0.99, confidence / 100.0),
                        bounds={
                            "x": round(x / width, 4),
                            "y": round(y / height, 4),
                            "width": round(w / width, 4),
                            "height": round(h / height, 4),
                        },
                        engine="ocr",
                        detail=text[:80],
                    )
                )
                if len(detections) >= 4:
                    break

        return detections

    def _dominant_axis(self, edges: np.ndarray, width: int, height: int) -> str:
        lines = cv2.HoughLinesP(
            edges,
            1,
            np.pi / 180,
            threshold=50,
            minLineLength=max(width, height) // 6,
            maxLineGap=24,
        )
        if lines is None:
            return "mixed"

        horizontal = 0
        vertical = 0

        for line in lines[:30]:
            x1, y1, x2, y2 = line[0]
            angle = abs(np.degrees(np.arctan2(y2 - y1, x2 - x1)))

            if angle < 20 or angle > 160:
                horizontal += 1
            elif 70 < angle < 110:
                vertical += 1

        if horizontal > vertical * 1.2:
            return "horizontal"
        if vertical > horizontal * 1.2:
            return "vertical"
        return "mixed"
