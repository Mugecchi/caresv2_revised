---
trigger: model_decision
description: Database standards for PostgreSQL and Prisma covering schema integrity, indexing, safe migrations, transactions, soft deletion, and query performance.
---

# Database Standards

- **Core Stack**: PostgreSQL + Prisma ORM.
- **Explicit Relationships & Referential Integrity**: Define explicit foreign keys, relations, and `onDelete` / `onUpdate` referential actions in the Prisma schema.
- **Indexes & Unique Constraints**: Add appropriate single-column and composite indexes as well as unique constraints for all frequent query patterns and business invariants.
- **Safe & Reversible Migration Planning**: Plan schema migrations so they are backward-compatible, safe, and reversible.
- **Transactions**: Wrap all multi-step business operations and dependent writes in Prisma transactions (`$transaction`).
- **Soft Deletion**: Implement soft deletion (e.g., `deletedAt` timestamp) where appropriate for auditable or recoverable domain records.
- **Query Performance**: Avoid N+1 queries by using explicit `include` / `select` batches or relation joins.
- **Production Safety**: Never run destructive migrations or schema resets against production databases without explicit approval.
