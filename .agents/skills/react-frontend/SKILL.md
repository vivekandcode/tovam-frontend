---
name: react-frontend
description: Project conventions for the Personal Assistant React, TypeScript, Tailwind and TanStack Query frontend.
---

# React Frontend Skill

## Stack
- React 19 + TypeScript + Vite
- Tailwind CSS v4 through `@tailwindcss/vite`
- TanStack Query v5 for remote/server state
- Lucide React for icons

## Rules
1. Keep components typed; do not use `any` or suppress TypeScript errors without a documented reason.
2. Put API transport and error handling in `src/lib/api.ts`.
3. Put feature-specific query functions and hooks under `src/features/<feature>/`.
4. Use stable query keys. Invalidate relevant queries after mutations.
5. Keep form state local; keep fetched data in TanStack Query.
6. Show loading, error, and empty states.
7. Use semantic HTML, keyboard-accessible controls, visible focus states, and responsive layouts.
8. Never expose secrets in frontend environment variables. `VITE_*` values are public.
9. Avoid adding dependencies for functionality already available in the platform or current stack.
10. Run `npm run typecheck` and `npm run build` after changes.

## Current feature conventions
- Tasks live in `src/features/tasks/`.
- API base URL is `VITE_API_BASE_URL`.
- The backend API prefix is `/api`.
- Task status values are `todo`, `in_progress`, and `done`.
