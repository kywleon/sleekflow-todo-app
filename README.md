# SleekFlow TODO App

A full-stack TODO list application with recurring tasks, task dependencies, filtering/sorting, and JWT authentication — built for the SleekFlow Software Engineer interview project.

![The task list, with priorities, a blocked task and a weekly recurring task](docs/screenshot.jpg)

## Tech Stack

| Layer    | Technology                        |
| -------- | --------------------------------- |
| Backend  | Node.js, Express, TypeScript      |
| ORM      | Prisma                            |
| Database | MySQL 8.0 (via Docker)            |
| Frontend | Vue 3, Vite, TypeScript, Pinia    |
| Auth     | JWT (bcrypt for password hashing) |
| Testing  | Jest, Supertest                   |
| API Docs | Swagger (OpenAPI 3.0)             |

## Features

- **Todo CRUD**: create, read, update, delete with soft-delete (deleted items are never permanently removed)
- **Recurring tasks**: daily/weekly/monthly/custom schedules; completing a recurring todo automatically creates the next occurrence
- **Task dependencies**: a todo can depend on one or more other todos; cannot move to `IN_PROGRESS` until all dependencies are `COMPLETED`; deletion is blocked if other todos depend on it
- **Filtering & sorting**: by status, priority, due date, and dependency status (blocked/unblocked); sortable by due date, priority, status, or name
- **Pagination**: server-side pagination, tested against 10,000+ records
- **Auth**: JWT-based registration/login; todos are scoped per user

## Prerequisites

- Node.js 20.19+ or 22.12+
- Docker (for MySQL)

## Setup & Local Development

### 1. Clone the repo

```bash
git clone https://github.com/kywleon/sleekflow-todo-app.git
cd sleekflow-todo-app
```

### 2. Start MySQL via Docker

```bash
docker compose up -d
```

This starts a MySQL 8.0 container on `localhost:3308` and creates two databases: `sleekflow_todo` for development and `sleekflow_todo_test` for the tests.

> If you started this container before the test database was added, recreate it with `docker compose down -v`, then `docker compose up -d`. This deletes the data in it.

### 3. Backend setup

```bash
cd backend
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev
```

Backend runs on `http://localhost:3000`.

### 4. Frontend setup

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

### 5. Open the app

Visit `http://localhost:5173`, register a new account, and start creating todos.

## API Documentation

Interactive Swagger UI: `http://localhost:3000/api-docs`
Raw OpenAPI JSON: `http://localhost:3000/api-docs.json` (importable into Postman/Insomnia)

A Postman collection is also included at `docs/postman_collection.json`.

## Running Tests

```bash
cd backend
npm test
```

With the MySQL container running, this applies the migrations to the test database, then runs 27 automated tests (Jest + Supertest) covering:

- Auth (registration, login, validation)
- Todo CRUD
- Dependency blocking (cannot start a task with unfinished dependencies)
- Dependency deletion protection
- Recurring task auto-generation
- Filtering, sorting, and dependency-status filtering (blocked/unblocked)

Tests run against a separate database (`sleekflow_todo_test`) so they never touch your development data.

## Performance Testing (10,000+ records)

A seed script is included to load-test the app with 10,000 todos:

```bash
cd backend
npm run seed
```

This creates a test user (`loadtest@example.com` / `loadtest123`) with 10,000 todos. Measured response times on this dataset were consistently under 50ms for filtered, sorted, and paginated queries.

## Project Structure

```
sleekflow-todo-app/
├── docker-compose.yml
├── docker/
│ └── mysql-init.sql # creates the test database
├── docs/
│ ├── postman_collection.json
│ └── screenshot.jpg
├── backend/
│ ├── src/
│ │ ├── controllers/ # business logic
│ │ ├── routes/ # route + Swagger annotations
│ │ ├── middleware/ # JWT auth middleware
│ │ ├── validators/ # Zod input validation
│ │ ├── lib/ # Prisma client singleton
│ │ ├── tests/ # Jest test suites
│ │ └── config/ # Swagger config
│ └── prisma/
│ ├── schema.prisma # data model
│ └── seed.ts # load-testing seed script
└── frontend/
└── src/
├── views/ # page-level components
├── components/ # reusable UI components
├── stores/ # Pinia state management
├── api/ # axios client
└── types/ # shared TypeScript types
```

## Decision Log

See [DECISION_LOG.md](./DECISION_LOG.md) for architectural decisions, trade-offs, and what was intentionally left out of scope.
