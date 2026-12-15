# Dairy Shop project guidance

- This is a pnpm TypeScript monorepo. Follow existing patterns in the affected package.
- Keep request handlers, services, repositories, and database entities in their
  existing layers. See docs/architecture/application-architecture.md.
- Use existing Zod contracts and authorization patterns when changing APIs.
- Add focused tests for behavior changes. Run the smallest relevant tests first.
- When applicable, run `pnpm typecheck`, `pnpm test:unit`, and `pnpm lint`.
- Never put credentials or secrets in source code.
