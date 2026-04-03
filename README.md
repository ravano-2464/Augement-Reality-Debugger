# Augmented Reality Debugger

Aplikasi full-stack untuk debugging visual berbasis kamera dengan overlay anotasi 2D dan proyeksi 3D/XR.

## Stack

- Frontend: React, Vite, Tailwind CSS, Three.js/WebXR
- Backend: FastAPI, OpenCV, WebSocket, PostgreSQL
- Tooling: ESLint, Prettier

## Fitur Utama

- Live camera capture di browser dengan overlay bounding box
- Scene Three.js/WebXR untuk memvisualisasikan anomaly field
- WebSocket streaming dari frontend ke backend
- Pipeline custom CV aktif secara default
- Adapter opsional untuk YOLO dan OCR
- Light mode dan dark mode
- Penyimpanan session dan hasil analisis ke PostgreSQL

## Menjalankan PostgreSQL

```bash
docker compose up -d postgres
```

## Menjalankan Frontend + Backend Sekaligus

Jalankan dari root project:

```bash
npm run dev
```

Script ini akan otomatis:

- menjalankan backend FastAPI dari `backend/.venv`
- menjalankan frontend Vite dari folder `frontend`
- menghentikan keduanya saat Anda menekan `Ctrl+C`

## Menjalankan Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

Backend default berjalan di `http://localhost:8000`.
Driver PostgreSQL yang dipakai adalah `psycopg` agar setup lokal lebih stabil.

## Menjalankan Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Frontend default berjalan di `http://localhost:5173`.

## Optional YOLO / OCR

- YOLO: set `ENABLE_YOLO=true`, install `ultralytics`, dan sediakan model di `YOLO_MODEL_PATH`
- OCR: set `ENABLE_OCR=true`, install `easyocr` atau `pytesseract` + binary Tesseract

Jika dependency opsional tidak tersedia, backend tetap jalan dengan pipeline `custom_cv`.

## Script Frontend

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run format`
- `npm run format:check`
