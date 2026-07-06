# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

- **Backend** — NestJS 10 + Prisma 5 (PostgreSQL) + Passport/JWT + Socket.io, in `backend/`
- **Frontend** — React 18 + TypeScript + Vite 5, in `frontend/`
- **Infra** — Docker Compose (Postgres + Redis; Redis is provisioned but not currently used by any code)

The root `package.json` is a placeholder — there is no workspace tooling. Backend and frontend are independent npm projects with their own `node_modules`; always `cd` into the one you're working on before running npm commands.

## Commands

Start infra (from repo root):
```bash
docker compose up -d
```

Backend (`backend/`):
```bash
npm install
cp .env.example .env       # pre-filled for docker-compose defaults
npm run prisma:migrate     # apply schema.prisma to the DB
npm run start:dev          # Nest watch mode, http://localhost:3000
npm run build               # nest build
npm test                    # Jest (ts-jest), rootDir src, pattern *.spec.ts
npm run test:watch
```
Run a single backend test:
```bash
npx jest tasks.service.spec.ts
npx jest -t "should throw NotFoundException"
```
Other Prisma scripts: `npm run prisma:generate`, `npm run prisma:push`.

Frontend (`frontend/`):
```bash
npm install
npm run dev       # Vite dev server, http://localhost:5173
npm run build     # tsc && vite build
npm run preview
```

There is no lint script/config in either project, and no frontend test setup.

## Architecture

**Request flow**: the Vite dev server proxies `/api/*` to the backend at `http://localhost:3000`, stripping the `/api` prefix (`frontend/vite.config.ts`). Backend controllers have no global route prefix, so routes are e.g. `POST /auth/register`, `POST /auth/login` (`backend/src/auth/auth.controller.ts`) and `GET/POST /tasks`, `PATCH /tasks/:id`, `DELETE /tasks/:id` (`backend/src/tasks/tasks.controller.ts`).

**Auth**: JWT via Passport (`backend/src/auth/jwt.strategy.ts`, `jwt-auth.guard.ts`). The frontend attaches `Authorization: Bearer <token>` from `localStorage` via an Axios interceptor (`frontend/src/api/client.ts`), which also redirects to `/login` on 401. `backend/src/main.ts` enables a global `ValidationPipe` (whitelist/forbidNonWhitelisted/transform) and CORS for the frontend origins.

**Real-time sync**: `TasksService` (`backend/src/tasks/tasks.service.ts`) calls `EventsGateway.emitStatusChanged` (`backend/src/gateway/events.gateway.ts`) whenever a task's status changes, broadcasting `task:status_changed` over Socket.io to all connected clients. The frontend consumes this via `useSocket`/`useTasks` hooks (`frontend/src/hooks/useSocket.ts`, `useTasks.ts`) to keep the kanban board (`frontend/src/pages/TasksPage.tsx`) live across tabs/browsers without polling.

**Data model** (`backend/prisma/schema.prisma`): `User` (uuid id, unique email, password hash) has many `Task`s (uuid id, title, description, `TaskStatus` enum `TODO`/`IN_PROGRESS`/`DONE`); deleting a user cascades to their tasks.

**Module structure**: backend `src/{auth,tasks,gateway,prisma}`, each a self-contained Nest module (module/service/controller/DTOs). Frontend `src/{api,hooks,pages,components,types}`, with one Axios wrapper per resource under `src/api/`.
