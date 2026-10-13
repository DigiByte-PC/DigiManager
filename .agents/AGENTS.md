# DigiManager Project Rules & Guidelines

## No Local Production Build Rule (CRITICAL)
- **NEVER** run production builds or standalone app builds locally (e.g. `npx @tauri-apps/cli build`, `npm run tauri build`, `cargo build --release`).
- The user builds production binaries on **GitHub Actions** (CI/CD) to prevent filling up Drive C disk space.
- The user runs dev mode (`npm run tauri dev`) themselves.
- When verifying code correctness, ONLY use lightweight / non-emitting checks:
  - **Rust / Tauri Backend**: `cargo check` inside `src-tauri/`
  - **TypeScript / Frontend**: `npx tsc --noEmit`
- Keep disk footprint minimal and remove any temporary files immediately.
