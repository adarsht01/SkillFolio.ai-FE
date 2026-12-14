# SkillFolio

SkillFolio turns your work history and documents into a shareable profile that hiring teams can explore through a focused AI chat.

## Getting started

1. Install Node.js 20.9 or later.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_BASE_URL` if the API is not at `http://localhost:8000/api/v1`.
3. Run `npm install`, then `npm run dev`.

The app uses the Next.js App Router and TypeScript. Authenticated API calls use the bearer token returned by `/api/v1/login`; provider keys and uploaded documents are sent directly to the SkillFolio API.

## Routes

- `/` landing page
- `/register`, `/login` account flows
- `/dashboard` profile, knowledge uploads, LLM configuration, and share link
- `/skillfolio/hireme/[user_name]` public candidate chat

## API

Set `NEXT_PUBLIC_API_BASE_URL` to the API prefix (default: `http://localhost:8000/api/v1`). The backend docs are available at `http://localhost:8000/docs`.
