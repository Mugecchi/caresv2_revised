---
trigger: always_on
description: Core architecture standards enforcing TypeScript throughout, modular feature-based structure, clear separation of concerns, shared types/schemas, and zero duplicated business logic.
---

# Architecture Standards

- **TypeScript Throughout**: Use strict TypeScript across all application layers, modules, scripts, and configuration files.
- **Modular Feature-Based Architecture**: Organize code by domain feature modules rather than technical file types alone.
- **Separation of Concerns**: Maintain a clear boundary between presentation (UI/controllers), business logic (services/use-cases), and data access (repositories/ORM/API clients).
- **Shared Types and Validation Schemas**: Centralize shared TypeScript types and Zod validation schemas so contracts stay consistent across layers.
- **No Unnecessary Abstractions**: Keep implementations direct and pragmatic; do not introduce premature wrappers, generic factories, or over-engineered indirection.
- **No Duplicated Business Logic**: Extract reusable domain rules into a single authoritative service or shared module.
