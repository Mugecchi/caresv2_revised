---
trigger: model_decision
description: Backend engineering standards for Express and TypeScript covering modular feature structure, controller/service separation, Zod DTO validation, and centralized error handling.
---

# Backend Standards

- **Core Stack**: Express + TypeScript.
- **Modular Feature-Based Structure**: Group routes, controllers, services, and DTOs by domain feature.
- **Controller Responsibilities**: Controllers handle HTTP concerns only (parsing requests, invoking services, returning status codes and responses).
- **Service Responsibilities**: Services encapsulate all business logic and domain rules.
- **No Business Logic in Controllers**: Never place domain calculations, database queries, or business workflows directly inside controllers.
- **Input Validation**: Validate all incoming request payloads, query parameters, and route params using DTOs and Zod schemas.
- **Centralized Error Handling**: Route all operational and unexpected errors through a centralized Express error-handling middleware.
- **Async Route Handling**: Properly wrap or handle all async route handlers and middleware so rejected promises are forwarded to the error handler.
- **Strict Typing**: Never use `any`.
