# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

- **Frontend** — React 18 + TypeScript + Vite, at `frontend/`
- **Backend** — NestJS + Passport/JWT, at `backend/`
- **Database** — PostgreSQL via Prisma ORM
- **Real-time** — Socket.io (WebSocket)
- **Infra** — Docker Compose (Postgres + Redis)

This is a task-tracking ("kanban") app: users register/log in, then create/update/delete tasks, with status changes broadcast live to other connected clients over WebSocket.

## Commands

### Local setup

```bash
docker compose up -d              # starts Postgres (5432) and Redis (6379)

cd backend
cp .env.example .env              # pre-filled for docker-compose defaults
npm install
npm run prisma:migrate            # creates tables
npm run start:dev                 # backend on http://localhost:3000

cd frontend
npm install
npm run dev                       # frontend on http://localhost:5173
```

### Backend (run from `backend/`)

- `npm run start:dev` — dev server with watch
- `npm run build` — `nest build`
- `npm test` — Jest unit tests (`*.spec.ts`, colocated with source)
- `npm test -- tasks.service.spec` — run a single test file
- `npm run test:watch` — Jest in watch mode
- `npm run prisma:generate` / `npm run prisma:migrate` / `npm run prisma:push` — Prisma workflows

### Frontend (run from `frontend/`)

- `npm run dev` — Vite dev server (proxies `/api/*` to backend on port 3000, stripping the `/api` prefix — see `frontend/vite.config.ts`)
- `npm run build` — `tsc && vite build`
- `npm run preview`

There is no root-level build/test script; `package.json` at the repo root is a placeholder.

## Architecture

### Backend module layout (`backend/src/`)

- `auth/` — registration, login, JWT issuing (`AuthService`), `JwtStrategy` (validates bearer token against `PrismaService`), `JwtAuthGuard` used to protect routes.
- `tasks/` — `TasksController`/`TasksService`, CRUD + status transitions. Every task is scoped to `req.user.id`; ownership is checked in the service layer (`ForbiddenException` if `task.userId !== userId`), not via a DB-level filter, so any new task-mutating endpoint must repeat this check.
- `gateway/events.gateway.ts` — Socket.io `EventsGateway`. `TasksService.update()` calls `EventsGateway.emitStatusChanged()` directly (not via an event bus) whenever a task's status actually changes, broadcasting `task:status_changed` to **all** connected clients (no per-user rooms).
- `prisma/` — `PrismaService`/`PrismaModule` wrapping the Prisma client, injected wherever DB access is needed.
- JWT secret/expiry come from `JWT_SECRET`/`JWT_EXPIRES_IN` env vars (see `backend/.env.example`), with an insecure fallback default — do not rely on the fallback outside local dev.
- Global `ValidationPipe` in `main.ts` has `whitelist` + `forbidNonWhitelisted` on, so DTOs (`class-validator` decorated, in each module's `dto/`) must declare every accepted field.

### Data model (`backend/prisma/schema.prisma`)

`User 1—* Task`, cascade delete on user removal. `Task.status` is an enum: `TODO | IN_PROGRESS | DONE`.

### Frontend layout (`frontend/src/`)

- `api/` — thin Axios wrappers per resource (`auth.ts`, `tasks.ts`) built on a shared `client.ts`. `client.ts` attaches the JWT from `localStorage` on every request and redirects to `/login` (clearing storage) on a 401 response.
- `hooks/` — `useAuth` (owns login/register/logout + `localStorage` persistence of `token`/`user`), `useTasks`, `useSocket` (Socket.io client wiring for live task updates).
- `pages/` — `LoginPage`, `RegisterPage`, `TasksPage` (kanban board).
- `components/` — `TaskCard`, `NewTaskForm`.

Auth state lives entirely in `localStorage` (`token`, `user`), read synchronously on `useAuth` init — there is no server session/refresh-token flow.

### Real-time flow

Status change → `TasksController.update` → `TasksService.update` (persists via Prisma) → `EventsGateway.emitStatusChanged` → all sockets receive `task:status_changed` → frontend `useSocket`/`useTasks` reconcile local state. To verify this manually: open the app in two browser tabs, log in as the same user in both, and move a task's status in one tab — it should update instantly in the other.
