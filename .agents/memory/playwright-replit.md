---
name: Playwright on Replit
description: Browser and Nix requirements for reliable mobile Playwright tests in this workspace
---

Use Chromium explicitly when combining Playwright with an iPhone device preset, and keep its Linux runtime libraries available through the Replit Nix package list.

**Why:** Playwright's iPhone preset selects WebKit by default. Chromium also fails at launch on Replit unless its shared-library dependencies, including `libgbm`, are present.

**How to apply:** For mobile browser tests, spread the device preset first and then override `browserName` to `chromium`. Ensure the test command installs Chromium and that all libraries reported missing by `ldd` are represented in the Replit Nix packages.