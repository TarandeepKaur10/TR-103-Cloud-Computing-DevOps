# CAMPORA
### Where Campus Life Comes Together.

CAMPORA is a centralized college event management platform designed to simplify the organization, discovery, registration, and management of campus events.

It connects students, faculty, administrators, and clubs through one platform.

## Features

- **User Authentication:** Secure login and registration with role-based access.
- **Event Management:** Create, publish, and manage college events.
- **Club Management:** Organize events through college clubs.
- **Event Registration:** Allow students to register for events.
- **QR-Based Attendance:** Simplify event attendance tracking.
- **E-Certificates:** Generate and download participation certificates.
- **Event Gallery:** Upload and view event photographs.
- **Admin Dashboard:** Monitor events, registrations, attendance, and certificates.

## User Roles

| Role | Responsibilities |
|---|---|
| Admin | Manage and monitor the platform |
| Faculty | Manage events and related activities |
| Coordinator | Manage assigned event activities |
| Student | Explore events, register, and access certificates |

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Authentication | JWT, Argon2 |
| Containerization | Docker, Docker Compose |
| Web Server / Reverse Proxy | Nginx |
| Version Control | Git, GitHub |

## Project Structure

```text
CAMPORA/
├── backend/
│   ├── src/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── schemas/
│   │   └── services/
│   └── uploads/
├── frontend/
├── database/
├── nginx/
├── scripts/
├── docker-compose.yml
├── .env.example
└── README.md
```

## Getting Started

### Prerequisites

- Python
- Node.js and npm
- Docker Desktop
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/TarandeepKaur10/TR-103-Cloud-Computing-DevOps.git
cd TR-103-Cloud-Computing-DevOps
```

### 2. Configure Environment Variables

Create a `.env` file in the project root using `.env.example` as a reference.

Add a secure PostgreSQL password.

### 3. Start PostgreSQL

```bash
docker compose up -d db
```

### 4. Start the Backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment and install dependencies:

```bash
pip install -r requirements.txt
```

Start FastAPI:

```bash
python -m uvicorn src.main:app --reload --port 8000
```

API documentation:

http://127.0.0.1:8000/docs

### 5. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local frontend URL shown in the terminal.

## DevOps Implementation

CAMPORA incorporates practical DevOps concepts:

- **Linux:** Command-line operations and shell scripting.
- **Networking:** Understanding IP, DNS, ports, HTTP and HTTPS.
- **Docker:** Containerized PostgreSQL database.
- **Git and GitHub:** Source code management and collaboration.
- **AWS:** Cloud deployment concepts involving EC2, S3 and IAM.
- **Nginx:** Reverse proxy and web server concepts.
- **CI/CD:** Foundation for automated build and deployment workflows.

*Note: Cloud deployment and automated CI/CD are planned extensions unless separately configured.*

## Future Enhancements

- AWS-based application deployment.
- Automated CI/CD pipeline using Jenkins.
- Email notifications and reminders.
- Advanced analytics and reporting.
- Improved mobile responsiveness.

## Project Information

**Project Name:** CAMPORA  
**Tagline:**