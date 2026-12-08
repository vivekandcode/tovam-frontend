# Frontend Agent Instructions

- Use React function components and TypeScript; avoid `any`.
- Use TanStack Query for server state. Do not duplicate server state in local component state.
- Keep API calls in `src/features/**/api` or `src/lib/api`; components should not call `fetch` directly.
- Use Tailwind utility classes. Keep shared UI components small and accessible.
- Handle loading, empty, and error states for every server-driven screen.
- Read `.agents/skills/react-frontend/SKILL.md` before substantial frontend changes.
- Never put secrets in `VITE_*` variables; all Vite environment variables are public in the browser.
