---
name: validate-change
description: Validate Dairy Shop code changes. Use after implementing or fixing a feature.
---

# Validate a change

1. Review the changed files and identify affected behavior.
2. Run the smallest relevant tests first.
3. When applicable, run `pnpm typecheck`, `pnpm test:unit`,
   and `pnpm lint`.
4. Report the commands run, results, and anything not verified.
5. Do not claim a check passed if it was not run.

<!--
How to use it in chat:
/validate-change Validate the changes made to the product listing feature.
 -->
