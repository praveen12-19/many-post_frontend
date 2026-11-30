# Many Post — Frontend

React 18 + Vite + TypeScript + Tailwind CSS admin dashboard for **Many Post** (**Nexora Collections**).

## Prerequisites

- **Node.js 20+** and **npm**
- Running instance of the `many-post-backend` API

## Local Development Setup

```bash
cp .env.example .env
npm install
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` (defaults to `http://localhost:8080`). The dashboard runs on `http://localhost:5173`.

## Scripts

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Deployment (Vercel)

- Import this repository in Vercel with Root Directory set to `.` (default).
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variable: `VITE_API_BASE_URL=<your-backend-url>`
- SPA routing is handled by `vercel.json`.

## API Contract

- [API Contract](docs/API.md)
