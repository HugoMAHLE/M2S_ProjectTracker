# ProjectFlow

Enterprise SaaS Project Management System

## Overview

ProjectFlow is a comprehensive project management system designed for enterprise teams. It provides features for managing workspaces, projects, tasks, phases, and team collaboration with real-time notifications.

## Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL 15
- **Real-time**: Socket.io
- **Authentication**: JWT (Access & Refresh tokens)
- **Logging**: Pino
- **Testing**: Jest

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Routing**: React Router v6
- **State Management**: React Context
- **Charts**: Recharts
- **Drag & Drop**: @dnd-kit
- **Testing**: Vitest, Playwright

### DevOps
- **Containerization**: Docker
- **CI/CD**: GitHub Actions

## Project Structure

```
projectflow/
├── backend/                 # Backend API server
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Route controllers
│   │   ├── db/            # Database migrations
│   │   ├── middleware/    # Express middleware
│   │   ├── models/        # Data models
│   │   ├── repositories/   # Data access layer
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── socket/        # Socket.io handlers
│   │   ├── utils/         # Utility functions
│   │   └── docs/          # API documentation
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── package.json
├── frontend/               # React frontend application
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── context/       # React contexts
│   │   ├── hooks/         # Custom hooks
│   │   ├── pages/        # Page components
│   │   ├── services/      # API services
│   │   └── types/         # TypeScript types
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml      # Full stack Docker Compose
├── .github/
│   └── workflows/         # GitHub Actions
└── README.md
```

## Prerequisites

- Node.js 18+
- Docker & Docker Compose
- PostgreSQL 15 (if not using Docker)

## Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd projectflow
```

### 2. Environment Setup

#### Backend

Copy the example environment file and configure:

```bash
cp backend/.env.example backend/.env
```

Configure the following variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3001 |
| `NODE_ENV` | Environment | development |
| `CORS_ORIGIN` | Allowed CORS origins | http://localhost:5173 |
| `DB_HOST` | Database host | localhost |
| `DB_PORT` | Database port | 5432 |
| `DB_NAME` | Database name | projectflow |
| `DB_USER` | Database user | postgres |
| `DB_PASSWORD` | Database password | postgres |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_REFRESH_SECRET` | Refresh token secret | - |

#### Frontend

```bash
cp frontend/.env.example frontend/.env
```

Configure the API base URL:

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API URL | http://localhost:3001 |

### 3. Local Development

#### Using Docker Compose (Recommended)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

#### Manual Setup

**Backend:**

```bash
cd backend
npm install
npm run migrate  # Run database migrations
npm run dev     # Start development server
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev     # Start development server
```

The frontend will be available at `http://localhost:5173` and the backend API at `http://localhost:3001`.

### 4. Running Tests

**Backend:**

```bash
cd backend
npm test           # Run all tests
npm run test:watch # Run tests in watch mode
npm run test:coverage # Generate coverage report
```

**Frontend:**

```bash
cd frontend
npm run test        # Run unit tests
npm run test:ui     # Run tests with UI
npm run e2e         # Run E2E tests
```

## Docker Deployment

### Production Build

```bash
# Build and start all services
docker-compose up -d --build
```

### Individual Services

**Backend:**

```bash
cd backend
docker build -t projectflow-backend .
docker run -p 3001:3001 projectflow-backend
```

**Frontend:**

```bash
cd frontend
docker build -t projectflow-frontend .
docker run -p 80:80 projectflow-frontend
```

### Development with Docker

```bash
cd backend
docker-compose up -d
```

## API Documentation

### Endpoints

The API is versioned at `/api/v1`. Available endpoints:

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Health check |
| `POST /api/v1/auth/register` | Register new user |
| `POST /api/v1/auth/login` | User login |
| `POST /api/v1/auth/refresh` | Refresh access token |
| `POST /api/v1/auth/logout` | User logout |
| `GET /api/v1/auth/me` | Get current user |
| `GET /api/v1/workspaces` | List workspaces |
| `POST /api/v1/workspaces` | Create workspace |
| `GET /api/v1/projects` | List projects |
| `POST /api/v1/projects` | Create project |
| `GET /api/v1/phases` | List phases |
| `POST /api/v1/phases` | Create phase |
| `GET /api/v1/tasks` | List tasks |
| `POST /api/v1/tasks` | Create task |
| `PATCH /api/v1/tasks/{id}/move` | Move task |
| `GET /api/v1/areas` | List areas |
| `GET /api/v1/activities` | Get activity feed |
| `GET /api/v1/comments` | Get comments |
| `POST /api/v1/comments` | Create comment |
| `GET /api/v1/dashboard/stats` | Dashboard statistics |
| `GET /api/v1/dashboard/my-tasks` | User's tasks |
| `GET /api/v1/notifications` | Get notifications |

### OpenAPI Documentation

The full OpenAPI specification is available at:

- Development: `http://localhost:3001/api/docs`
- Specification: `backend/src/docs/openapi.yaml`

### Authentication

Most endpoints require a JWT token in the Authorization header:

```http
Authorization: Bearer <access-token>
```

### Response Format

All responses follow this structure:

```json
{
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

### Error Format

Errors return:

```json
{
  "error": {
    "code": "error_code",
    "message": "Human readable message",
    "httpStatus": 400,
    "fields": {
      "fieldName": ["error message"]
    }
  }
}
```

## Features

### Core Features
- ✅ User Authentication (JWT with refresh tokens)
- ✅ Workspace Management
- ✅ Project Management
- ✅ Phase Management (Kanban columns)
- ✅ Task Management
- ✅ Area Management
- ✅ Real-time Updates (Socket.io)
- ✅ Activity Feed
- ✅ Comments
- ✅ Dashboard with Statistics

### Project Features
- 📊 Burndown Charts
- 📈 Velocity Charts
- 👥 Team Workload
- ⏰ Upcoming Deadlines

## License

MIT License - see [LICENSE](LICENSE) for details.

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests
4. Submit a pull request
