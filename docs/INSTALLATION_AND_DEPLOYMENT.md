# Installation & Deployment Guide — InfluencerHub

This document provides step-by-step instructions to configure, run, and deploy the application locally or in a containerized environment.

---

## 1. Local Setup Instructions

### 1.1 Backend Configuration
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   # On Linux / macOS:
   source venv/bin/activate
   ```
3. Install the dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Perform database migrations to initialize SQLite:
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```
5. Start the Daphne ASGI server:
   ```bash
   python manage.py runserver
   ```
   *Note: The server will start on port `8000` (http://localhost:8000/).*

### 1.2 Frontend Configuration
1. Navigate to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run the Vite development server:
   ```bash
   npm run dev
   ```
   *Note: The React client will start on port `5173` (http://localhost:5173/).*

---

## 2. Docker Setup Instructions

Docker and docker-compose compile the frontend (Vite compiled in Node and served via Nginx) and the backend (Django served via Daphne ASGI) into two linked containers.

1. In the project root directory, run the build command:
   ```bash
   docker-compose up --build
   ```
2. Port Mapping inside `docker-compose.yml`:
   - Frontend container maps Nginx port `80` to host `5173`. Access http://localhost:5173/ in your browser.
   - Backend container maps Daphne port `8000` to host `8000`. Access http://localhost:8000/api/ for backend views.
3. Database volume storage:
   - SQLite data is persisted via volume `backend_sqlite_volume` mapped to `/app/db_volume` inside the container.
