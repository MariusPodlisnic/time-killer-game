# Contributing to Echo Loop

Quick rules so two developers (Mac + Windows, working with AI assistants) stay fast and avoid merge conflicts.

## 1. Branch Workflow
- Never commit large features directly to `main`.
- Always create a short-lived feature branch:
  ```bash
  git checkout main
  git pull
  git checkout -b feat/your-feature-name
  ```
- Push your branch and open a Pull Request into `main`:
  ```bash
  git push -u origin feat/your-feature-name
  ```

## 2. Folder Ownership (Avoid Merge Conflicts)
Keep changes focused inside clear boundaries:
- `src/engine/` & `src/data/` — simulation, recording, Sync/Paradox math, save/load, balance
- `src/renderer/` — canvas visuals, trails, glow effects, particles
- `src/ui/` & `src/audio/` — HUD, upgrade menus, synth sound & haptics
- `src/types.ts` — shared contract; discuss before changing existing fields

## 3. Mac & Windows Line Endings
`.gitattributes` enforces `LF` line endings automatically. On Windows, make sure Git doesn't rewrite files unexpectedly:
```bash
git config --global core.autocrlf input
```

## 4. Working With AI Assistants
- Keep commits small and focused on one feature/fix so AI-generated diffs are easy to review.
- Run typecheck/build before pushing so `main` always compiles cleanly.
