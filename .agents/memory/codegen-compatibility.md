---
name: Workspace code generation compatibility
description: Orval Zod major-version auto-detection can generate incompatible validators in this monorepo.
---

Keep the validator generator's Zod major version explicitly aligned with the installed validator library.

**Why:** Orval's automatic detection produced Zod 4 `zod.int()` validators while the workspace uses Zod 3, breaking generated code on integer fields.

**How to apply:** When upgrading either dependency, update the generator's version option deliberately and run shared-library typechecking after generation.
