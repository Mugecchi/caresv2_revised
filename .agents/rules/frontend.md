---
trigger: model_decision
description: Frontend engineering standards for React, Vite, TypeScript, React Router v7, TanStack Query, Zustand, React Hook Form + Zod, shadcn/ui (Base UI), Tailwind CSS v4, and Lucide icons.
---

# Frontend Standards

- **Core Stack**: React + Vite + TypeScript.
- **Routing**: Use React Router v7 for all client-side routing and navigation flows.
- **Server State**: Use TanStack Query for data fetching, caching, synchronization, and mutations.
- **Client State**: Use Zustand for appropriate global or cross-component client state.
- **Forms and Validation**: Use React Hook Form paired with Zod schemas for form state and validation.
- **UI Components & Styling**:
  - Use `shadcn/ui` built on Base UI primitives.
  - Style with Tailwind CSS v4.
  - Use Lucide icons (`lucide-react`) for iconography.
- **Strict Typing**: Enforce strict TypeScript typing everywhere. Never use `any`.
- **Static Tailwind Classes**: Never construct dynamic Tailwind class names via string concatenation or template interpolation; always use complete, statically analyzable class strings.
- **Complete UI States**: Every feature and data-driven view must explicitly handle and render **loading**, **empty**, **error**, and **success** states.
