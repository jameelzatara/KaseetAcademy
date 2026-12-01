---
name: Artifact service working directories
description: Resolving files shared between sibling artifacts across development and production runners
---

Do not use a single `process.cwd()`-relative path when one artifact reads source content owned by a sibling artifact. Resolve from the module location or support both the package working directory and workspace root.

**Why:** Filtered package scripts can run with the package directory as their working directory, while the production runner or bundled output can resolve from a different location. A path that works in one environment can silently return no files in the other.

**How to apply:** For runtime filesystem discovery across artifacts, derive a stable candidate from `import.meta.url` and account for both workspace-root and package-root execution. Fail visibly when required content cannot be found.