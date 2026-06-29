# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

OpKit is a real-time kanban task manager with a NestJS backend, React frontend, PostgreSQL database, and Socket.io WebSocket layer. Tasks have three statuses: TODO, IN_PROGRESS, DONE. Status changes broadcast in real-time to all connected clients.

## Commands

### Infrastructure
```bash
docker compose up -d          # Start PostgreSQL + Redis
```

### Backend (from /backend)
```bash
npm install
cp .env.example .env          # Pre-filled for docker-compose defaults
npm run prisma:migrate         # Create/apply database migrations
npm run prisma:generate        # Regenerate Prisma client after schema changes
npm run prisma:push            # Push schema directly (no migration file)
npm run start:dev              # Dev server with watch mode (port 3000)
npm run build                  # Compile to dist/
npm test                       # Run Jest tests
npm run test:watch             # Jest in watch mode
```

### Frontend (from /frontend)
```bash
npm install
npm run dev                    # Vite dev server (port 5173)
npm run build                  # Production build
```

## Architecture

### Backend (NestJS)

- **AuthModule** (`src/auth/`) — Registration/login with bcrypt hashing, JWT token generation via Passport. Guard (`jwt-auth.guard.ts`) protects all task endpoints.
- **TasksModule** (`src/tasks/`) — CRUD with ownership checks. Every status update emits a `task:status_changed` WebSocket event via the gateway.
- **EventsGateway** (`src/gateway/events.gateway.ts`) — Socket.io server that broadcasts task status changes to all connected clients.
- **PrismaModule** (`src/prisma/`) — Global module exposing PrismaService with lifecycle hooks.

### Frontend (React + Vite)

- **Hooks**: `useAuth` (login/register + token storage), `useTasks` (CRUD + local state), `useSocket` (real-time listener)
- **Pages**: LoginPage, RegisterPage, TasksPage (three-column kanban)
- **API client** (`src/api/client.ts`) — Axios with Bearer token interceptor; 401 responses redirect to login.
- **Vite proxy**: `/api/*` routes to `http://localhost:3000` so the frontend avoids CORS in dev.

### Data Flow

Frontend ↔ REST API (Axios via Vite proxy) ↔ NestJS controllers ↔ Prisma ↔ PostgreSQL. On task status change, the backend also emits via Socket.io directly to `http://localhost:3000` (no proxy).

### Database Schema (Prisma)

Two models: **User** (UUID, email unique, hashed password) and **Task** (UUID, title, optional description, status enum TODO/IN_PROGRESS/DONE, userId FK with cascade delete).

## Testing

Tests are in `backend/src/tasks/tasks.service.spec.ts`. Jest with ts-jest. Tests mock PrismaService and EventsGateway to test task CRUD and authorization logic in isolation. Run a single test file:
```bash
cd backend && npx jest --testPathPattern tasks.service.spec
```

## Environment Variables

See `backend/.env.example`: DATABASE_URL, REDIS_URL, JWT_SECRET, JWT_EXPIRES_IN, PORT. The defaults work with the docker-compose PostgreSQL (opkit/opkit_secret@localhost:5432/opkit_db).

## CORS

Backend allows origins `localhost:5173` and `localhost:3001` with credentials.
