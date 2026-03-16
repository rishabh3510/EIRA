# MentalHealthapp
Landing Page

# EIRA Prototype — Frontend

Small Next.js frontend for the EIRA Prototype project.

## Table of contents
- Quick start
- Scripts
- Environment
- Project structure
- Troubleshooting (quizzes not showing output)
- Contact / notes

## Quick start
Prerequisites:
- Node.js 16+ (or as required by your Next.js version)
- npm or yarn

Install:
```bash
npm install
# or
yarn
```

Run development server:
```bash
npm run dev
# or
yarn dev
```
Open http://localhost:3000

Build for production:
```bash
npm run build
npm start
```

## Scripts
- dev — start Next.js in development mode
- build — compile production build
- start — run compiled production build
(see `package.json` for exact script names)

## Environment
If the app fetches data from an API, set environment variables in `.env.local`:
- NEXT_PUBLIC_API_BASE=http://localhost:4000/api

Restart dev server after changing env vars.

## Project structure (high level)
- pages / app — Next.js pages or app router
- components — UI components (including quizzes-related components)
- lib / services — API wrappers and utility functions
- public — static assets

## Troubleshooting — Quizzes section returns no output
Common reasons and quick checks:

1. Backend/API not running
- Ensure the API server is up and reachable.
- Check the API base URL in `.env.local` (e.g., NEXT_PUBLIC_API_BASE).

2. Wrong endpoint or CORS
- Open DevTools → Network and confirm the quiz API request URL and response.
- If requests are blocked by CORS, enable CORS on the backend or configure a proxy.

3. Client fetch or state issues
- Look in the browser console for exceptions.
- In the component that fetches quizzes, add a console.log before/after fetch to confirm data:
```js
// Example debug snippet
const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/quizzes`);
console.log('quiz fetch status', res.status);
const data = await res.json();
console.log('quiz data', data);
```

4. SSR vs Client rendering
- If you fetch on the server but expect client-only behavior, ensure code runs client-side (use useEffect or mark component as client).
- If using Next.js App Router and data fetching, check whether the component is server or client component.

5. Rendering logic
- Confirm the component correctly maps and renders items (check for conditional guards that may hide content).
- Verify unique keys for list items and that arrays are non-empty.

6. Example debug workflow
- Reproduce the issue in dev mode.
- Check Network & Console logs for the quiz fetch call.
- If 4xx/5xx response, inspect backend logs.
- If the response is correct but UI is blank, add console.log(data) in render code to inspect shape and adjust mapping.

If you need, provide:
- The quiz component file (path)
- The API response example (JSON)
- Any console or network errors

This will allow targeted code fixes.

---
Repository contact: front-end maintainer or project README in the root folder.
