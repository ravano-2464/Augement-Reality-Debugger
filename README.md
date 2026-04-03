# 🛰️ Augmented Reality Debugger

<div align="center">

A full-stack visual debugging platform for camera-based inspection with 2D overlays, real-time frame analysis, and 3D/WebXR visualization for AR, computer vision, and interactive observability workflows.

<br />

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.180-111111?style=for-the-badge&logo=threedotjs&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.116-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.x-3776AB?style=for-the-badge&logo=python&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-4.13-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?style=for-the-badge&logo=sqlalchemy&logoColor=white)
![WebSocket](https://img.shields.io/badge/WebSocket-Realtime-FF6A00?style=for-the-badge&logo=socketdotio&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

</div>

## 🌈 Overview

This project captures camera streams in the browser, sends frames to the backend through WebSocket, processes them with an OpenCV-based vision pipeline, and returns analysis results for 2D overlays and 3D visual projection in the frontend.

```text
Browser Camera
    |
    v
React + Vite + Tailwind + Three.js/WebXR
    |
    | HTTP + WebSocket
    v
FastAPI + Vision Pipeline + SQLAlchemy
    |
    v
PostgreSQL
```

## 🧰 Tech Stack

### ⚛️ Frontend

![React](https://img.shields.io/badge/React-UI-61DAFB?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Typed-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Dev_Server-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Styling-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-3D-111111?style=flat-square&logo=threedotjs&logoColor=white)

- `React 19` for real-time component-based UI
- `TypeScript` for client-side type safety
- `Vite` for local development and frontend builds
- `Tailwind CSS` for utility-first styling
- `Three.js / WebXR` for diagnostics scene visualization

### 🐍 Backend

![FastAPI](https://img.shields.io/badge/FastAPI-API-009688?style=flat-square&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-Runtime-3776AB?style=flat-square&logo=python&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-Vision-5C3EE8?style=flat-square&logo=opencv&logoColor=white)
![NumPy](https://img.shields.io/badge/NumPy-Array_Compute-013243?style=flat-square&logo=numpy&logoColor=white)
![Uvicorn](https://img.shields.io/badge/Uvicorn-ASGI-222222?style=flat-square&logo=uvicorn&logoColor=white)

- `FastAPI` for HTTP APIs and WebSocket endpoints
- `Python` as the backend runtime
- `OpenCV` for frame processing and the custom CV pipeline
- `NumPy` for image-oriented numeric operations
- `Uvicorn` for running the ASGI app during development

### 🗄️ Data & Tooling

![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Storage-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-ORM-D71F00?style=flat-square&logo=sqlalchemy&logoColor=white)
![Psycopg](https://img.shields.io/badge/Psycopg-Driver-336791?style=flat-square&logo=postgresql&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-Linting-4B32C3?style=flat-square&logo=eslint&logoColor=white)
![Prettier](https://img.shields.io/badge/Prettier-Formatting-F7B93E?style=flat-square&logo=prettier&logoColor=111111)
![Docker Compose](https://img.shields.io/badge/Docker_Compose-Services-2496ED?style=flat-square&logo=docker&logoColor=white)

- `PostgreSQL` for session and analysis storage
- `SQLAlchemy` for ORM and session management
- `psycopg` as the PostgreSQL driver
- `ESLint` and `Prettier` for frontend code quality
- `Docker Compose` for local service orchestration

## ✨ Key Features

- Live camera capture directly from the browser
- Bounding-box overlays and confidence scores on analyzed frames
- Diagnostics scene powered by `Three.js / WebXR`
- Real-time browser-to-backend frame streaming over WebSocket
- Session and frame analysis persistence in PostgreSQL
- Capability checks for active backend engines
- Dark mode and light mode in the frontend
- Root-level `npm run dev` command to start backend and frontend together
- Optional support for `YOLO` and `OCR` engines

## 🗂️ Project Structure

```text
Augment Reality Debugger/
|- backend/
|  |- app/
|  |  |- api/
|  |  |- core/
|  |  |- db/
|  |  `- services/
|  |- .env.example
|  `- requirements.txt
|- frontend/
|  |- src/
|  |  |- components/
|  |  |- hooks/
|  |  |- lib/
|  |  `- types/
|  `- package.json
|- scripts/
|  `- dev.mjs
|- docker-compose.yml
`- package.json
```

## ⚙️ Requirements

Before running the project, make sure your environment has:

- `Node.js` for the frontend and the root dev runner
- `npm` for frontend dependency management
- `Python 3` for the FastAPI backend
- `pip` for Python package installation
- `Docker Desktop` or Docker Engine if you want to run PostgreSQL through Compose

## 🚀 Quick Start

### 🐘 Start PostgreSQL

Start the local database first:

```bash
docker compose up -d postgres
```

### 🧩 Start the Full Stack

One-time setup:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

```bash
cd frontend
npm install
copy .env.example .env
```

After that, return to the project root and run:

```bash
npm run dev
```

This command will automatically:

- start the FastAPI backend from `backend/.venv`
- start the Vite frontend from the `frontend` folder
- show prefixed logs for each process
- stop both services when you press `Ctrl+C`

Default local URLs:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000`
- Backend WebSocket: `ws://localhost:8000/ws/debug/{session_id}`

### 🔧 Start Backend Only

```bash
cd backend
.venv\Scripts\activate
uvicorn app.main:app --reload
```

Or from the project root:

```bash
npm run dev:backend
```

### 🎨 Start Frontend Only

```bash
cd frontend
npm run dev
```

Or from the project root:

```bash
npm run dev:frontend
```

## 🔌 API & Realtime Endpoints

Important endpoints available during development:

- `GET /api/health` to check app, database, and available engine status
- `GET /api/capabilities` to fetch backend capabilities and engine notes
- `POST /api/sessions` to create a new debug session
- `GET /api/sessions/{session_id}/frames` to retrieve recent analysis records for a session
- `WS /ws/debug/{session_id}` to stream frames in real time and receive analysis results

## 🔐 Environment Variables

### 📦 Backend Environment

Copy `backend/.env.example` to `backend/.env`, then adjust it if needed.

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `CORS_ORIGINS` | Allowed frontend origins |
| `ENABLE_YOLO` | Enables the optional YOLO engine |
| `ENABLE_OCR` | Enables the optional OCR engine |
| `YOLO_MODEL_PATH` | Path to the YOLO model file |
| `OCR_LANGUAGES` | OCR languages to use |

### 🧭 Frontend Environment

Copy `frontend/.env.example` to `frontend/.env`.

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Base URL for backend HTTP requests |
| `VITE_WS_BASE_URL` | Base URL for backend WebSocket connections |

## 🧪 Frontend Scripts

Available scripts inside the `frontend` folder:

- `npm run dev` to start the Vite dev server
- `npm run build` to create a production build
- `npm run preview` to preview the production build locally
- `npm run lint` to run ESLint
- `npm run format` to format files with Prettier
- `npm run format:check` to validate formatting without changing files

## 🪄 Optional Engines

The backend works with the built-in `custom_cv` pipeline by default, but you can also enable additional engines:

- `YOLO`: set `ENABLE_YOLO=true`, install `ultralytics`, and provide a model at `YOLO_MODEL_PATH`
- `OCR`: set `ENABLE_OCR=true`, install `easyocr` or `pytesseract` together with the Tesseract binary

If these optional dependencies are not installed, the app will continue to run with the default engine.

## 📌 Notes

- Root-level `npm run dev` depends on the backend virtual environment in `backend/.venv`
- The frontend bootstraps a session and backend capabilities when the app loads
- The backend uses default CORS entries for `http://localhost:5173` and `http://127.0.0.1:5173`
- The database driver is `psycopg` for more stable local setup
