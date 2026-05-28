
## Stack

- **Frontend** — React 18 + TypeScript + Vite
- **Backend** — NestJS + Passport/JWT
- **Database** — PostgreSQL via Prisma ORM
- **Real-time** — Socket.io (WebSocket)
- **Infra** — Docker Compose

## Project structure

```
opkit/
├── backend/
│   ├── src/
│   │   ├── auth/        # Registration, login, JWT strategy
│   │   ├── tasks/       # CRUD + status transitions
│   │   ├── gateway/     # WebSocket gateway (Socket.io)
│   │   └── prisma/      # Prisma service
│   └── prisma/
│       └── schema.prisma
├── frontend/
│   └── src/
│       ├── api/         # Axios wrappers
│       ├── hooks/       # useTasks, useAuth, useSocket
│       ├── pages/       # Login, Register, Tasks (kanban)
│       └── components/  # TaskCard, NewTaskForm
└── docker-compose.yml
```

## Local setup

### 1. Start the database

```bash
docker compose up -d
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # already pre-filled for docker-compose defaults
npm install
npm run prisma:migrate  # creates tables
npm run start:dev
```

Backend runs on `http://localhost:3000`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

## Testing WebSocket in two browsers

1. Open `http://localhost:5173` in two browser tabs/windows
2. Log in with the same account in both
3. Move a task status in one tab — it updates instantly in the other

## Running tests

```bash
cd backend
npm test
```