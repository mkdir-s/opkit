# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

opkit is a small task-tracking app: a NestJS + Prisma/PostgreSQL backend with JWT auth and a Socket.io
realtime gateway, and a React + Vite frontend. It's an early-stage scaffold (single git history, no CI).

## Commands

### Infra
```bash
docker compose up -d          # starts Postgres (5432) and Redis (6379) only — no app containers
```
There is no Dockerfile for the backend or frontend; both always run directly on the host via `npm`.

### Backend (`backend/`)
```bash
cp .env.example .env          # pre-filled for docker-compose defaults
npm install
npm run prisma:migrate        # applies schema.prisma to Postgres
npm run start:dev             # nest start --watch, http://localhost:3000
npm test                      # jest, runs backend/src/**/*.spec.ts
npm run test:watch
```
To run a single test file: `npx jest tasks.service.spec.ts` (jest config is inline in `backend/package.json`,
`rootDir: src`). There is currently only one spec file (`src/tasks/tasks.service.spec.ts`); no e2e tests.

### Frontend (`frontend/`)
```bash
npm install
npm run dev        # vite dev server, http://localhost:5173
npm run build       # tsc && vite build
```
No test runner configured for the frontend.

There is no root-level install/build — `backend/` and `frontend/` are independent npm projects with
separate lockfiles (no workspaces/Turborepo/Nx). The root `package.json` is a stub. No ESLint/Prettier
config exists anywhere in the repo.

## Architecture

**Backend** (NestJS, `backend/src/`): one `@Controller` + `@Injectable` service + `class-validator` DTOs
per feature module — `auth/` and `tasks/`. `PrismaService` is exported from a `@Global()` `PrismaModule`
so it's injectable anywhere without re-importing. Config is read via scattered `process.env.X` calls
(no `@nestjs/config`, no env schema validation).

- **Auth**: `AuthService` hashes passwords with bcrypt, signs a `{ sub, email }` JWT. `JwtStrategy`
  re-fetches the user from Prisma on every request. `JWT_SECRET` falls back to a hardcoded
  `'fallback-secret'` if the env var is unset.
- **Tasks**: routes guarded by `JwtAuthGuard` at the controller level; ownership is checked in the
  service layer (`ForbiddenException`/`NotFoundException`), not via a guard.
- **Realtime**: `EventsGateway` (`src/gateway/events.gateway.ts`) is a plain Socket.io gateway with no
  auth and no rooms — `emitStatusChanged` broadcasts `task:status_changed` to *every* connected client
  regardless of task ownership. `TasksService.update()` fires this when `status` changes.
- **Redis** is provisioned in docker-compose but not used anywhere in the backend — treat it as
  reserved/dead infra, not a real dependency.

**Frontend** (React + Vite, `frontend/src/`): no context provider or state library — `App.tsx` holds
`user` in local `useState` (seeded from `localStorage`) and passes it down as props. Custom hooks
(`hooks/useAuth.ts`, `hooks/useTasks.ts`, `hooks/useSocket.ts`) encapsulate all client state; `useTasks`
exposes `applyStatusUpdate` specifically so `TasksPage` can patch state from websocket pushes without
coupling to the REST-fetch logic.

- REST calls go through an axios instance (`api/client.ts`) with baseURL `/api`; in dev, `vite.config.ts`
  proxies `/api/*` to `http://localhost:3000` (prefix stripped). A response interceptor clears
  `localStorage` and redirects to `/login` on any 401.
- The websocket connection (`hooks/useSocket.ts`) bypasses the Vite proxy and connects directly to
  `http://localhost:3000` — hardcoded, not env-driven. There is no `.env`/`.env.example` in the frontend
  at all; every URL is a hardcoded `localhost` reference.
- Backend CORS (`main.ts`, `events.gateway.ts`) only allows `http://localhost:5173` and
  `http://localhost:3001` — both are hardcoded, so a differently-hosted frontend/backend pair will need
  these updated in source.

**Data model** (`backend/prisma/schema.prisma`): `User` has-many `Task` (`onDelete: Cascade`). `Task.status`
is an enum `TODO | IN_PROGRESS | DONE`. No migration folder conventions beyond Prisma's own —
`npm run prisma:migrate` is the only documented way to evolve the schema.
