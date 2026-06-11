# MIP - Mock Interview Panel

MIP is a full-stack mock interview platform for scheduling interviews, asking role-based questions, collecting candidate responses, and generating AI-assisted evaluation feedback. The project is organized as a PNPM monorepo with a React/TanStack Start frontend and a NestJS/Prisma backend.

## Project Status

The repository has already been migrated into a monorepo structure:

- `packages/frontend` contains the user-facing web app.
- `packages/backend` contains the API, authentication, Prisma schema, migrations, and seed data.
- `docs` contains architecture and integration documentation.
- Root-level monorepo docs explain the migration history and daily workspace commands.

## Tech Stack

### Frontend

- React 19
- TypeScript
- Vite
- TanStack Start
- TanStack Router
- TanStack Query
- Tailwind CSS 4
- Radix UI components
- shadcn-style UI component structure
- Lucide React icons

### Backend

- NestJS 11
- TypeScript
- Prisma 7
- PostgreSQL
- JWT authentication
- Google OAuth support
- Swagger/OpenAPI docs
- Jest tests

### AI Layer

- Provider-based AI abstraction
- Sarvam AI provider with API integration and fallback behavior
- Anthropic provider currently uses realistic fallback evaluation logic
- OpenAI provider scaffold exists but is not fully implemented
- RAG-related services for embeddings, context extraction, and retrieval

## Repository Structure

```text
MIP/
|-- packages/
|   |-- backend/
|   |   |-- prisma/
|   |   |   |-- schema.prisma
|   |   |   |-- seed.ts
|   |   |   `-- migrations/
|   |   |-- src/
|   |   |   |-- modules/
|   |   |   |   |-- ai/
|   |   |   |   |-- auth/
|   |   |   |   |-- interviews/
|   |   |   |   |-- questions/
|   |   |   |   |-- responses/
|   |   |   |   |-- seed/
|   |   |   |   `-- sessions/
|   |   |   |-- prisma/
|   |   |   |-- app.module.ts
|   |   |   `-- main.ts
|   |   `-- package.json
|   `-- frontend/
|       |-- src/
|       |   |-- components/
|       |   |-- hooks/
|       |   |-- lib/
|       |   |-- routes/
|       |   |-- router.tsx
|       |   `-- styles.css
|       |-- vite.config.ts
|       `-- package.json
|-- docs/
|   |-- architecture/
|   `-- setup/
|-- package.json
|-- pnpm-workspace.yaml
|-- tsconfig.json
`-- README.md
```

## Main Features

- Email/password registration and login
- Google OAuth token and callback support
- JWT-protected API routes
- User profile management
- Interview creation, listing, update, start, completion, and deletion
- Role and interviewer configuration endpoints
- Question lookup by role and difficulty
- Randomized question selection
- Candidate response submission
- AI evaluation endpoint for answers
- Session history and completed session tracking
- Progress and report frontend routes
- Swagger API documentation
- Prisma migrations and seed script

## Prerequisites

- Node.js 18 or newer
- PNPM 8 or newer
- PostgreSQL 14 or newer
- Git

The backend setup guide recommends Node.js 20+ and npm 10+ for backend-only development, but the root monorepo configuration requires Node.js 18+ and PNPM 8+.

## Installation

Install all workspace dependencies from the repository root:

```bash
pnpm install
```

The repository also contains `package-lock.json`, but the workspace is configured for PNPM through `pnpm-workspace.yaml` and root package scripts.

## Environment Variables

Create environment files as needed for the frontend and backend.

### Backend

Create `packages/backend/.env`:

```env
DATABASE_URL="postgresql://mip_user:mip_password@localhost:5432/mip_db"
JWT_SECRET="replace-with-a-long-random-secret"
JWT_EXPIRATION="7d"
PORT=3000
NODE_ENV=development
CORS_ORIGIN="http://localhost:5173"
FRONTEND_URL="http://localhost:5173"

GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GOOGLE_CALLBACK_URL="http://localhost:3000/auth/google/callback"

AI_PROVIDER="sarvam"
SARVAM_API_KEY=""
ANTHROPIC_API_KEY=""
OPENAI_API_KEY=""
```

Notes:

- `DATABASE_URL` is required for Prisma/PostgreSQL.
- `JWT_SECRET` is required for protected routes.
- `CORS_ORIGIN` supports comma-separated origins.
- `AI_PROVIDER` defaults to `sarvam` if not set.
- Sarvam can fall back when its key is missing or the API fails.
- OpenAI is scaffolded but currently throws a not-implemented error if selected.

### Frontend

Create `packages/frontend/.env`:

```env
VITE_API_BASE_URL="http://localhost:3000"
VITE_GOOGLE_CLIENT_ID=""
```

## Database Setup

Create a local PostgreSQL database:

```sql
CREATE USER mip_user WITH PASSWORD 'mip_password';
CREATE DATABASE mip_db OWNER mip_user;
```

Or run PostgreSQL with Docker:

```bash
docker run --name mip-postgres \
  -e POSTGRES_USER=mip_user \
  -e POSTGRES_PASSWORD=mip_password \
  -e POSTGRES_DB=mip_db \
  -p 5432:5432 \
  -d postgres:15-alpine
```

Run migrations and seed data:

```bash
pnpm --filter @mip/backend run prisma:migrate
pnpm --filter @mip/backend run prisma:seed
```

Open Prisma Studio:

```bash
pnpm --filter @mip/backend run prisma:studio
```

## Running the Project

Start both frontend and backend from the root:

```bash
pnpm dev
```

Start only the backend:

```bash
pnpm dev:backend
```

Start only the frontend:

```bash
pnpm dev:frontend
```

Default local URLs:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000`
- Swagger API docs: `http://localhost:3000/api/docs`
- Prisma Studio: `http://localhost:5555`

## Root Scripts

```bash
pnpm install-all      # Install workspace dependencies
pnpm build            # Build all packages
pnpm build:backend    # Build backend only
pnpm build:frontend   # Build frontend only
pnpm dev              # Run all dev servers in parallel
pnpm dev:backend      # Run NestJS backend in watch mode
pnpm dev:frontend     # Run Vite/TanStack frontend
pnpm lint             # Lint all packages
pnpm lint:fix         # Run lint fix across packages
pnpm format           # Format all packages
pnpm test             # Run tests across packages
pnpm test:watch       # Run tests in watch mode
pnpm test:cov         # Run tests with coverage
pnpm type-check       # Run package type checks where defined
pnpm deps:check       # Check outdated dependencies
pnpm deps:update      # Update dependencies recursively
```

## Backend Scripts

Run these from the root with `pnpm --filter @mip/backend run <script>` or from `packages/backend`.

```bash
build             # Build NestJS app
start             # Start backend
start:dev         # Start backend with watch mode
start:debug       # Start backend in debug mode
start:prod        # Run built backend from dist/main
lint              # Lint and fix backend files
format            # Format backend source and tests
test              # Run unit tests
test:watch        # Run tests in watch mode
test:cov          # Run tests with coverage
test:e2e          # Run e2e tests
prisma:migrate    # Run Prisma migrations
prisma:seed       # Seed database
prisma:studio     # Open Prisma Studio
```

## Frontend Scripts

Run these from the root with `pnpm --filter @mip/frontend run <script>` or from `packages/frontend`.

```bash
dev          # Start Vite dev server
build        # Build production frontend
build:dev    # Build in development mode
preview      # Preview built frontend
lint         # Lint frontend
format       # Format frontend
```

## Frontend Routes

The frontend uses TanStack Router. Current route files include:

- `/` - Home
- `/login` - Login
- `/signup` - Signup
- `/auth/callback` - OAuth callback
- `/dashboard` - Dashboard
- `/onboarding` - Onboarding
- `/schedule` - Interview scheduling
- `/interview/:id` - Interview experience
- `/sessions` - Session history
- `/progress` - Progress tracking
- `/report/:id` - Interview report
- `/settings` - Settings
- `/api/interview/evaluate` - Frontend route API handler

## API Overview

Most application API routes are protected with JWT bearer authentication.

### Auth

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/profile`
- `PUT /auth/profile`
- `POST /auth/google/token`
- `GET /auth/google/callback`

### Interviews

- `GET /interviews/config/roles`
- `GET /interviews/config/interviewers`
- `POST /interviews`
- `GET /interviews`
- `GET /interviews/:id`
- `PUT /interviews/:id`
- `DELETE /interviews/:id`
- `POST /interviews/:id/start`
- `POST /interviews/:id/complete`

### Questions

- `GET /questions?role=<role>&difficulty=<difficulty>&limit=<limit>`
- `GET /questions/random?role=<role>&difficulty=<difficulty>&count=<count>`
- `GET /questions/:id`

### Responses

- `POST /responses`
- `GET /responses/interview/:interviewId`
- `GET /responses/:id`

### Sessions

- `POST /sessions`
- `GET /sessions`
- `GET /sessions/:id`

### AI

- `POST /ai/evaluate`
- `POST /ai/switch-provider`
- `POST /ai/providers`

Interactive API documentation is available at `http://localhost:3000/api/docs` when the backend is running.

## Database Models

The Prisma schema defines these main models:

- `User` - account, profile, and auth identity
- `Interview` - scheduled or completed interview record
- `Question` - role/difficulty/category interview questions with optional embeddings
- `Response` - candidate answer, AI score, feedback, strengths, and improvements
- `ResponseContext` - extracted context such as strengths, weaknesses, keywords, and matched concepts
- `Session` - completed interview session summary
- `Report` - generated report data with overall score, category scores, strengths, improvements, and recommendations

## AI Provider Behavior

The AI module registers providers in `packages/backend/src/modules/ai`:

- `sarvam` uses the Sarvam chat completions API and expects `SARVAM_API_KEY`.
- `anthropic` currently returns local fallback-style evaluation results.
- `openai` is registered but not implemented yet.

The active provider is selected by `AI_PROVIDER`. If the configured provider is unknown, the service falls back to Sarvam.

## RAG Flow

The backend includes a Retrieval-Augmented Generation flow for improving answer evaluation with question embeddings, similar-question retrieval, expected answer points, sample answers, and historical response context.

```mermaid
flowchart TD
    A[Backend starts] --> B[EmbeddingInitializationService]
    B --> C[Load questions without embeddings]
    C --> D[EmbeddingService generates deterministic embeddings]
    D --> E[Store embedding and version on Question]

    F[Candidate submits answer for evaluation] --> G[AIController / AIService]
    G --> H{questionId available?}
    H -- No --> I[Evaluate with active AI provider]
    H -- Yes --> J[Load Question from Prisma]
    J --> K{Question has embedding?}
    K -- No --> I
    K -- Yes --> L[RetrievalService]
    L --> M[Generate query embedding]
    M --> N[Find same-role questions with embeddings]
    N --> O[Rank by cosine similarity]
    O --> P[Select top similar questions]
    P --> Q[Collect expected points and sample answers]
    Q --> R[Load historical ResponseContext records]
    R --> S[Build RAG evaluation context]
    S --> T[Create enhanced interviewer prompt]
    T --> I

    I --> U[AI provider returns follow-up or score]
    U --> V[Response saved through ResponsesService]
    V --> W[ContextExtractionService extracts strengths, weaknesses, keywords, concepts]
    W --> X[Save ResponseContext]
    X --> R
```

### RAG Components

- `EmbeddingInitializationService` runs when the AI module loads and generates missing question embeddings.
- `EmbeddingService` creates deterministic 1536-dimensional embeddings and caches them in memory.
- `Question.embedding` and `Question.embeddingVersion` store the vector data used for retrieval.
- `QueryProcessorService` normalizes the question and answer, extracts retrieval keywords, and prepares metadata.
- `QuestionVectorStoreService` is the current Postgres-backed vector-store adapter for similarity search.
- `RetrievalService` finds same-role questions through the vector-store adapter and returns the most relevant examples.
- `ContextExtractionService` extracts strengths, weaknesses, keywords, and matched concepts from completed responses.
- `ResponseContext` stores extracted historical patterns so future evaluations can include richer context.
- `AIService` combines the retrieved context with the active AI provider evaluation path.

## Authentication Flow

1. A user registers or logs in from the frontend.
2. The backend returns a JWT and user object.
3. The frontend stores `authToken` and `currentUser` in `localStorage`.
4. API requests include `Authorization: Bearer <token>`.
5. Protected backend controllers use `JwtAuthGuard`.

Google login is supported through `POST /auth/google/token` using a Google ID token. A callback route also exists for passport-based OAuth redirect flow.

## Development Workflow

1. Install dependencies with `pnpm install`.
2. Start PostgreSQL.
3. Configure backend and frontend environment variables.
4. Run Prisma migrations.
5. Seed questions/data if needed.
6. Start both apps with `pnpm dev`.
7. Use Swagger docs for backend endpoint testing.
8. Use Prisma Studio for database inspection.

## Testing

Run all workspace tests:

```bash
pnpm test
```

Run backend tests only:

```bash
pnpm --filter @mip/backend run test
```

Run backend e2e tests:

```bash
pnpm --filter @mip/backend run test:e2e
```

## Deployment Notes

### Backend

- Build with `pnpm build:backend`.
- Provide production values for `DATABASE_URL`, `JWT_SECRET`, CORS settings, OAuth settings, and AI provider keys.
- Run Prisma migrations against the production database before starting the service.
- Start production server with `pnpm --filter @mip/backend run start:prod`.

### Frontend

- Build with `pnpm build:frontend`.
- Set `VITE_API_BASE_URL` to the deployed backend URL.
- The frontend package includes Cloudflare-related configuration through `wrangler.jsonc` and the Lovable TanStack/Vite config.

## Troubleshooting

### Backend cannot connect to database

- Confirm PostgreSQL is running.
- Confirm `DATABASE_URL` matches the active database credentials.
- Run migrations from `packages/backend` or with the backend workspace filter.

### Frontend cannot reach backend

- Confirm the backend is running on `PORT`, default `3000`.
- Confirm `VITE_API_BASE_URL` points to the backend.
- Confirm backend `CORS_ORIGIN` includes the frontend dev server URL.

### Protected endpoints return unauthorized

- Log in again to refresh the JWT.
- Confirm the frontend has `authToken` in `localStorage`.
- Confirm requests include `Authorization: Bearer <token>`.

### AI evaluation fails

- Confirm `AI_PROVIDER` is one of `sarvam`, `anthropic`, or `openai`.
- For Sarvam, set `SARVAM_API_KEY`.
- Avoid selecting `openai` until the provider implementation is completed.

## Additional Documentation

- `docs/README.md` - documentation index
- `docs/architecture/AI_LAYER_EXPLANATION.md` - AI layer details
- `docs/architecture/AI_PROVIDER_ARCHITECTURE.md` - provider architecture
- `docs/architecture/CODE_FLOW_EXPLANATION.md` - backend/frontend flow explanation
- `docs/setup/INTEGRATION_GUIDE.md` - frontend/backend integration notes
- `docs/setup/SARVAM_AI_SETUP.md` - Sarvam setup
- `MONOREPO_QUICK_REFERENCE.md` - daily monorepo commands
- `MIGRATION_GUIDE.md` - historical migration guide
- `FINAL_COMMIT_SUMMARY.md` - migration completion summary

## License

This project is marked `UNLICENSED` in the root and backend package manifests.
