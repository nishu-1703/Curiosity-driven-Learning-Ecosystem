# CuriousMind

CuriousMind is a curiosity-first learning platform for students, tutors and parents. It uses Hindsight for persistent per-student memory and Groq for optional guarded AI explanations.

## Run locally

```bash
npm install
npm install --prefix client
npm install --prefix server
npm run seed
npm run dev
```

- App: `http://localhost:5173`
- API: `http://localhost:3001`
- Health: `http://localhost:3001/api/health`

## Publish a live app

Opening this GitHub repository shows its README and source files; pushing code to GitHub does not run or host the application. To publish the full app, deploy the repository as a Render Blueprint:

1. Sign in to Render and choose **New → Blueprint**.
2. Connect `nishu-1703/Curiosity-driven-Learning-Ecosystem` and deploy the `render.yaml` Blueprint.
3. Enter your own `HINDSIGHT_API_KEY` and `GROQ_API_KEY` in the Render service's environment settings. Never commit these credentials.
4. Wait for the deployment health check to pass, then open the `onrender.com` URL shown by Render. That URL serves the CuriousMind landing page and API from the same app.

The Blueprint uses a paid Render web service and a persistent disk for SQLite account data. The in-memory filesystem on free instances is not suitable for preserving user accounts between deploys. The app creates its demo accounts automatically when it starts.

## Environment

Copy `.env.example` to `.env` and configure:

- `HINDSIGHT_BASE_URL=https://api.hindsight.ai` for Hindsight Cloud or `http://localhost:8888` for local OSS
- `HINDSIGHT_API_KEY`
- `GROQ_API_KEY`
- `GROQ_BASE_URL=https://api.groq.com/openai/v1`
- `GROQ_MODEL=openai/gpt-oss-120b`
- `DEMO_MODE=true`

The demo uses cached Hindsight reflect responses when `DEMO_MODE=true`, while retain and recall still attempt live Hindsight calls and fall back safely.

## Architecture

```mermaid
flowchart LR
  R[React + Vite] -->|/api/*| E[Express server]
  E -->|recall / retain / reflect| H[(Hindsight memory banks)]
  E -->|optional chat completion| G[Groq OpenAI-compatible API]
  E -->|JSON seed and progress| D[(server/data/demo.json)]
```

## Demo accounts

Demo accounts use the regular email-and-password sign-in flow. The shared demo password is `CuriousMind2026!`.

- Student: `aarav@demo` (age 12)
- Student: `meera@demo` (age 16)
- Tutor: `tutor@demo`
- Parent: `parent@demo`

## Role journeys

- **Students**: use the age 10–13 or 14–18 demo account, explore verified topics, ask a learning question, try practical activities, view class assignments, submit work, and review their memory journal.
- **Tutors**: view only their classes, create classes, assign work, review student submissions with feedback, share learning materials, browse the topic library, and see Hindsight-informed class insights.
- **Parents**: view only the linked child's activity, assignments, shared materials, and weekly learning report; browse learning materials and optionally ask questions.

The verified topic library includes rainbows, Moon phases, magnets, aeroplanes and lightning/thunder. The Moon page has an accessible perspective-based orbit model; diagrams use SVG/CSS, without Three.js.

## Authentication and authorization

Student, parent and tutor accounts use real email/username and password authentication. Passwords are bcrypt-hashed in `server/data/auth.sqlite`; the server issues a signed JWT in an `httpOnly`, `SameSite=Lax` cookie that expires after 12 hours. Production cookies are `Secure`, and production startup requires `JWT_SECRET`. In development, an ephemeral secret is used when `JWT_SECRET` is absent, so active sessions expire when the server restarts.

- Register: `POST /api/auth/register`
- Sign in: `POST /api/auth/login` with `{ "role", "identifier", "password" }`
- Current identity: `GET /api/me`
- Sign out: `POST /api/auth/logout` revokes the session and clears the cookie
- Password recovery: `POST /api/auth/forgot-password` is a support-led prototype stub
- All other `/api/*` routes require a valid session cookie; health and auth-entry routes are public
- Students can access only their own profile and memory. Students under 13 must provide a parent/guardian email; their account receives a Family Code.
- Parents link children with their Family Codes and can view only their linked children's information.
- Tutors receive a Class Code and can access only their own classes and enrolled students. Students can optionally join with a Class Code.
- The browser checks the server session before rendering protected role routes.

The demo accounts above are pre-seeded but still authenticate through the same login endpoint. For production, configure a persistent `JWT_SECRET`, HTTPS, password-reset delivery, account recovery and operational policies appropriate for student data.

## Hindsight memory model

- Student bank: `student-aarav`, `student-meera`
- Class bank: `class-class-spark`
- Retain: quiz scores, misconceptions, activities and questions
- Recall: prior interests and misconceptions
- Reflect: tutor insights and parent weekly reports

## Scripts

- `npm run dev` starts Vite and Express
- `npm run build` builds the client
- `npm run seed` writes idempotent demo JSON and seeds Hindsight memories where permitted
- `npm run test:auth` checks registration, login cookies, password hashing, role boundaries, class/family linking and sign-out (start the app first)
