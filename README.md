# CAMPORA
### Where Campus Life Comes Together.

CAMPORA is a centralized college event management platform designed to simplify the organization, discovery, registration, and management of campus events.

It connects students, faculty, administrators, and clubs through one platform.

## Features

- **User Authentication:** Secure registration and login with JWT authentication.
- **Role-Based Access:** Separate permissions for students, faculty, coordinators, and administrators.
- **Event Management:** Create, publish, update, and manage college events.
- **Club Management:** Organize events through college clubs.
- **Event Registration:** Allow students to register for published events.
- **QR-Based Attendance:** Scan QR codes to record and track attendance.
- **E-Certificates:** Generate and download participation certificates.
- **Event Gallery:** Upload and view event photographs.
- **Admin Dashboard:** Monitor events, registrations, attendance, and certificates.

## User Roles

| Role | Responsibilities |
|---|---|
| Admin | Manage and monitor the platform |
| Faculty | Manage their events and related activities |
| Coordinator | Scan attendance and access attendance management |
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
│   ├── uploads/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .dockerignore
├── database/
│   └── schema.sql
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.13
- Node.js and npm
- Docker Desktop
- Git
- PostgreSQL 17

### 1. Clone the Repository

```bash
git clone https://github.com/TarandeepKaur10/TR-103-Cloud-Computing-DevOps.git
cd TR-103-Cloud-Computing-DevOps
```

### 2. Configure Environment Variables

For local backend development:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

Update the database URL and JWT secret in `backend/.env`.

For Docker deployment, create `backend/.env.docker` using `backend/.env.example` as a template.

Set the Docker database hostname to `db` instead of `localhost`, and configure a secure JWT secret.

Never commit actual `.env` files or credentials.

### 3. Database Setup

CAMPORA uses PostgreSQL as its database.

The database schema is available in:

```text
database/schema.sql
```

The current Docker Compose configuration expects PostgreSQL to be provisioned separately and connected to the external Docker network `eventsphere_default`, with the database reachable using the hostname `db`.

The current database container is named `campora-db`.

### 4. Start the Application Using Docker

Ensure the PostgreSQL container and external Docker network are already available.

Build and start the application:

```bash
docker compose up -d --build
```

Check running application containers:

```bash
docker compose ps
```

View application logs:

```bash
docker compose logs -f
```

### 5. Access CAMPORA

| Service | URL |
|---|---|
| Frontend | http://localhost |
| Backend API | http://localhost:8000 |
| API Documentation | http://localhost:8000/docs |
| API Health Check | http://localhost:8000/api/health |

Nginx serves the frontend and forwards API requests to the FastAPI backend.

## DevOps Implementation

CAMPORA demonstrates practical DevOps concepts:

- **Git and GitHub:** Source code management and version control.
- **Docker:** Containerization of the frontend and backend.
- **Docker Compose:** Management of application containers.
- **Nginx:** Web server and reverse proxy configuration.
- **Networking:** Communication between containers using Docker networks.
- **Linux:** Command-line and server administration concepts.
- **Database Management:** PostgreSQL configuration and persistence.

### Planned DevOps Enhancements

- Jenkins-based automated CI/CD pipeline.
- AWS deployment using EC2, S3, and IAM.
- Automated deployment and backup scripts.
- HTTPS configuration and production monitoring.

*Note: Jenkins CI/CD and AWS deployment are planned enhancements and are not currently configured.*

## Future Enhancements

- Automated email notifications and reminders.
- AWS-based cloud deployment.
- Jenkins CI/CD automation.
- Advanced analytics and reporting.
- Improved mobile responsiveness.

## Project Information

**Project Name:** CAMPORA
**Tagline:** Where Campus Life Comes Together.
**Project Category:** College Event Management Platform
**Repository:** https://github.com/TarandeepKaur10/TR-103-Cloud-Computing-DevOps.git

Jenkins SCM polling verification.
