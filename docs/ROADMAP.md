# Roadmap

Phases map to the PRD's milestones. Phase 1 is implemented on `main`-tracked branches; later phases build on it.

## Phase 1 — Foundation (this PR) ✅

- [x] Monorepo: Next.js web app, Express API, shared contracts package
- [x] PostgreSQL schema + migrations (users, sessions, guest usage) via Prisma
- [x] Secure auth: register, login, logout, server-side sessions (bcrypt + HttpOnly cookies + session regeneration)
- [x] Structured, language-neutral error contract with i18n keys
- [x] Bilingual foundation: EN/AR routing, RTL layout, language switcher, full translated copy
- [x] Responsive landing page (hero, how it works, stages, features, CTA, footer)
- [x] Login / signup pages with bilingual field-level validation
- [x] Guest demo entry with configurable, per-visitor usage limits
- [x] Authenticated dashboard shell with SSR auth verification
- [x] Tests (validation schemas, API contract) + CI (lint, typecheck, tests, build, migrate)

## Phase 2 — Text interview engine

- [ ] Question library (system design problems with stage guides)
- [ ] `InterviewerService` abstraction + first LLM adapter (streaming SSE)
- [ ] Interview state machine across the 7 PRD stages
- [ ] Session + transcript persistence (registered users)
- [ ] Interview UI: chat, stage indicator, timer, whiteboard placeholder
- [ ] Move guest demo behind the real interview flow (one limited session)

## Phase 3 — Evaluation & progress

- [ ] Final structured evaluation (overall + competency scores, strengths, gaps, recommendations)
- [ ] Interview history & progress dashboard
- [ ] Code-switch-aware scoring (see docs/FEATURES.md)
- [ ] Diagram analysis: AI reviews the whiteboard export with the transcript

## Phase 4 — Voice

- [ ] STT input mode over the same interview pipeline
- [ ] TTS interviewer replies
- [ ] Turn-taking UX, mic permission and failure handling
- [ ] Evaluate realtime speech-to-speech adapter vs pipeline (see docs/AI-INTERVIEWER.md)

## Phase 5 — Polish & growth

- [ ] Whiteboard deep integration (React Flow/Excalidraw)
- [ ] Interviewer personas, question packs
- [ ] Email verification, password reset
- [ ] Rate limiting hardening, observability (structured logs, metrics)
- [ ] E2E tests (Playwright), performance passes
