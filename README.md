# InfluencerHub — Sponsor Agreements & Payments Platform

A full-stack Django REST + React application connecting Brands and Content Creators with scikit-learn ML creator matching, milestone escrows, contract e-signing, and real-time messaging.

---

## 🛠️ Technology Stack

- **Backend**: Python 3.10+, Django 4.2, Django REST Framework (DRF), SimpleJWT, Django Channels (Daphne ASGI), scikit-learn, SQLite.
- **Frontend**: React 19, Vite 8, Tailwind CSS 4, Chart.js, react-hook-form, Axios.
- **DevOps**: Docker, Nginx, docker-compose.

---

## 📋 Prerequisites

- **Python**: 3.10 or higher
- **Node.js**: 18.0.0 or higher
- **npm**: 9.0.0 or higher
- **Git**: 2.30.0 or higher

---

## ⚡ Quick Start & Installation

### 1. Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Create a virtual environment
python -m venv venv

# Activate the virtual environment
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Create environment configuration file
cp .env.example .env
# Edit .env with your environment variables

# Run database migrations
python manage.py migrate

# Start the Django development server
python manage.py runserver 8000
```
Backend API will be running at `http://127.0.0.1:8000/`.

---

### 2. Frontend Setup

```bash
# Navigate to the frontend directory
cd frontend

# Install Node dependencies
npm install

# Create environment configuration file
cp .env.example .env

# Start the Vite development server
npm run dev
```
Frontend Web App will be running at `http://localhost:5173/`.

---

## 🏗️ Architecture & Project Structure

```
SEM-4 GP/
├── backend/
│   ├── ai_features/      # AI recommendations & chatbox support
│   ├── analytics/        # Admin, Brand, and Creator statistics
│   ├── authentication/   # JWT security controls & custom User roles
│   ├── businesses/       # Business/Brand profiles
│   ├── campaigns/        # Proposals, contracts, and milestone management
│   ├── chats/            # WebSocket channels for real-time messaging
│   ├── creators/         # Creator profiles, niches, rates, verified state
│   ├── meetings/         # Dynamic calendar scheduler
│   ├── ml_matching/      # scikit-learn ML pair-matching recommender engine
│   ├── notifications/    # Real-time WebSocket user notifications
│   ├── payments/         # Dual-wallet escrow transaction simulation
│   ├── reviews/          # 5-star rating & feedback logs
│   ├── config/           # Django settings, URLs, ASGI/WSGI entrypoints
│   └── manage.py         # Django CLI entrypoint
├── frontend/
│   ├── src/
│   │   ├── components/   # Reusable components (AIChatbox, MatchResults, etc.)
│   │   ├── context/      # Global Auth state context
│   │   ├── pages/        # Business, Creator, and Admin views
│   │   ├── services/     # Axios API client setup
│   │   └── App.jsx       # App routing
│   ├── nginx.conf        # Production Nginx reverse proxy configuration
│   └── package.json      # Dependencies and scripts
├── docs/                 # SRS, Architecture, and API documentation
├── .gitignore            # Version control ignore rules
├── docker-compose.yml    # Root Docker container composition
└── README.md             # Project documentation
```

---

## 🔑 Environment Variables Reference

| Variable Name | Description | Default / Example Value |
| :--- | :--- | :--- |
| `SECRET_KEY` | Django application secret key | `django-insecure-your-secret-key-here` |
| `DEBUG` | Toggle debug mode (`True`/`False`) | `False` |
| `ALLOWED_HOSTS` | Comma-separated allowed hostnames | `localhost,127.0.0.1` |
| `SQLITE_DB_NAME` | SQLite database file path | `db.sqlite3` |
| `JWT_SECRET_KEY` | Secret key used for signing JWT tokens | `jwt-secret-your-key-here` |
| `JWT_ACCESS_TOKEN_LIFETIME_MINUTES` | Access token lifetime in minutes | `60` |
| `JWT_REFRESH_TOKEN_LIFETIME_DAYS` | Refresh token lifetime in days | `7` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `EMAIL_HOST_USER` | SMTP email address for notifications | `your-email@gmail.com` |
| `EMAIL_HOST_PASSWORD` | SMTP app password | `your-app-password` |
| `SMTP_HOST` | Outgoing SMTP mail server | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port | `587` |
| `OPENAI_API_KEY` | OpenAI API Key (Optional) | `your-openai-api-key-here` |
| `GEMINI_API_KEY` | Google Gemini API Key (Optional) | `your-gemini-api-key-here` |

---

## 🧪 Demo Test Credentials (Development)

For testing and presentation purposes, you can create seed accounts using Django admin or registration forms:

- **Business Account**:
  - Username: `business_demo`
  - Password: `Password123!`
  - Role: `BUSINESS`

- **Creator Account**:
  - Username: `creator_demo`
  - Password: `Password123!`
  - Role: `CREATOR`

- **Admin Account**:
  - Username: `admin_demo`
  - Password: `Password123!`
  - Role: `ADMIN`

*(Create superuser via `python manage.py createsuperuser`)*

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
