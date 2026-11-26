# Project Recovery & Backup Guide — Client Feedback Reconciler

This document defines how to recover, configure, verify, and deploy **Client Feedback Reconciler** from a clean machine without exposing secrets in Git history.

---

## 1. Repository & Branch Topology

- **GitHub Repository**: `https://github.com/sudeepreddygowni/client-feedback-reconciler`
- **Production Branch**: `main` (linked to `https://client-feedback-reconciler.vercel.app`)
- **Frontend Integration Branch**: `frontend/approved-claude-integration`
- **Visual Baseline Backup**: [`docs/approved-frontend-reference.html`](./approved-frontend-reference.html)
- **Integration Architecture Report**: [`docs/frontend-integration-report.md`](./frontend-integration-report.md)

---

## 2. Prerequisites & Toolchain

- **Node.js**: Vercel project configured on `24.x` (local compatible with Node 20+/24.x)
- **Package Manager**: `npm` with `package-lock.json`
- **CLIs**: GitHub CLI (`gh`) and Vercel CLI (`vercel`)

---

## 3. Clean Recovery Procedure

### Step 1: Authenticate GitHub & Clone
```bash
gh auth status || gh auth login --hostname github.com --git-protocol https --web
gh auth setup-git --hostname github.com
git clone https://github.com/sudeepreddygowni/client-feedback-reconciler.git
cd client-feedback-reconciler
```

### Step 2: Check Out Active Integration Branch (if not yet merged into `main`)
```bash
git fetch origin
git checkout frontend/approved-claude-integration
```

### Step 3: Install Exact Dependencies
```bash
npm ci
```

### Step 4: Authenticate & Link Vercel Project
```bash
vercel whoami || vercel login
vercel link --project client-feedback-reconciler --yes
```

---

## 4. Environment Variable Configuration (No Secrets in Git)

The backend ([`lib/env.ts`](../lib/env.ts)) reads **server-side** environment variables only (`NEXT_PUBLIC_` is never used for credentials):

- `GEMINI_API_KEY_1` — Primary Google Gemini API key (required unless legacy `GEMINI_API_KEY` is used)
- `GEMINI_API_KEY_2` through `GEMINI_API_KEY_5` — Optional failover Gemini keys in sequential pool
- `GEMINI_MODEL` — Default model identifier (defaults to `gemini-flash-lite-latest` in [`lib/models.ts`](../lib/models.ts))

> **Note**: Variables stored as `Secret` in Vercel Production cannot be decrypted via `vercel env pull`. Keep copies in your password/secret manager and set them securely in `.env.local` (`chmod 600 .env.local`) for local development and across Vercel Project Settings → Environment Variables (`Development`, `Preview`, and `Production` targets).

To push local `.env.local` secrets to Vercel `Preview` or `Development` without exposing keys in shell arguments or logs, pipe values via `stdin` using `--sensitive`:

```bash
# Example (read key securely from local .env.local without printing)
node -e 'const fs=require("fs"),cp=require("child_process");/* parse .env.local and pass via input: val to vercel env add ... --environment preview --sensitive --force --yes */'
```

Template placeholder file: [`.env.example`](../.env.example). Ensure `.env`, `.env.*`, `.vercel/`, `node_modules/`, `.next/`, `frontend-verification/`, and `*.zip` remain excluded in [`.gitignore`](../.gitignore).

---

## 5. Local Development, Testing & Verification

```bash
# TypeScript check
npx tsc --noEmit

# Unit & schema/regression tests
npm test

# Production build
npm run build

# Local dev server (http://localhost:3000)
npm run dev
```

---

## 6. Remote Backup & Deployment

```bash
# Always verify no real credentials are staged before pushing
git status
git diff --cached --name-only

# Push current branch cleanly (never force-push shared history)
git push -u origin frontend/approved-claude-integration

# Deploy Preview (does not replace https://client-feedback-reconciler.vercel.app)
vercel deploy

# Promote / Production Deploy (only after explicit approval)
vercel deploy --prod
```
