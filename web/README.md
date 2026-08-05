# SafetyLoop

Mobile-first inspection, audit and HSEQ reporting platform. Build checklist
templates, run them on a phone with no signal, capture photo and signature
evidence, auto-raise corrective actions, and generate branded reports.

Implements **Phase 1 (MVP core loop)** of [`PRD.md`](./PRD.md).

> **The shipped UI is Romanian.** Every user-facing string — navigation, capture
> screens, reports, validation messages, the CSV export header, and all 22
> starter templates — is in Romanian, with `ro-RO` date and number formatting.
> Code, comments and this README stay in English. See
> [Localisation](#localisation) for how to add a second language.

---

## Quick start

```bash
cp .env.example .env   # once — .env is gitignored
npm install
npm run setup          # generate Prisma client, create SQLite db, seed demo data
npm run dev            # http://localhost:3000
```

> Setting this up on a different machine, or handing it to someone else?
> [`INSTALARE.md`](./INSTALARE.md) is a step-by-step guide in Romanian: what to
> copy and what not to, how to test on a real phone (camera needs HTTPS), and
> the errors you are most likely to hit.

The seed loads a demo organisation (Grup Northgate) with 9 users, 5 sites,
22 starter templates and 90 days of inspection history — ~140 inspections and
~295 corrective actions — so the dashboard has something real to show.

### Signing in

| Username | Password | Role | Sees |
|---|---|---|---|
| `admin` | `admin` | Administrator | Everything, plus account management |
| `expert` | `expert` | Expert | Templates, dashboard, action sign-off |
| `user` | `user` | Utilizator | Inspections and their own actions |

The six seeded colleagues (`ioana`, `marius`, `dan`, `ana`, `sorin`, `elena`)
also sign in, each with their username as the password. They own checklist lines
and carry the 90 days of history.

The login screen offers the three demo accounts as one-tap buttons. You can also
create an account from the **Cont nou** tab — self-registered accounts always get
the `USER` role.

### Try the offline path

This is the part worth testing, because it is the part the product lives or
dies on:

1. Open the app and let it load once (this caches templates onto the device).
2. Start an inspection.
3. Kill the dev server, or switch the browser to offline.
4. Keep answering, add photos, sign, and **submit**. It all works.
5. Bring the server back. The queued inspection uploads on its own and the
   local copy is deleted only after the server acknowledges it.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build (runs `prisma generate` first) |
| `npm run start` | Serve the production build |
| `npm run setup` | Generate client + create db + seed |
| `npm run db:reset` | Delete the db, recreate it, re-seed |
| `npm run db:seed` | Re-seed only |
| `npm run db:studio` | Prisma Studio |
| `npm run typecheck` | `tsc --noEmit` |

---

## Architecture

```
src/
  app/
    page.tsx                  home — drafts, my actions, recent (offline-capable)
    inspect/new/              template picker; creates the local draft
    inspect/[id]/             CAPTURE SCREEN — full-screen, offline, autosaving
    inspections/              list (server mirror + local drafts)
    inspections/[id]/         report — doubles as the PDF via print stylesheet
    actions/                  corrective action list + detail + workflow
    login/                    sign-in + self-registration
    admin/users/              account management (ADMIN only)
    interzis/                 "your role cannot see this"
    notifications/            inbox — who was told a checklist item failed
    dashboard/                aggregate queries: trends, top failures, sites
    templates/[id]/edit/      template builder (incl. per-question owner)
    api/auth/                 login, logout, register, change password
    api/users/                account CRUD (ADMIN only)
    api/                      bootstrap, inspections (sync), actions,
                              notifications, templates, CSV export
  components/
    app-providers.tsx         session + bootstrap cache + sync engine bootstrap
    app-frame.tsx             bottom tab bar (mobile) / sidebar (desktop)
    sync-banner.tsx           always-visible connectivity + queue state
    capture/                  question-card, photo-input, signature-pad
  lib/
    types.ts                  template body / draft shapes, enum labels (ro)
    scoring.ts                scoring, conditional logic, response evaluation
    notify.ts                 notification dispatch + channel plumbing
    auth.ts                   scrypt hashing, session create/destroy
    session.ts                getSessionUser / requireUser / requireRole
    api-auth.ts               requireApiUser + 401/403 helpers
    offline/db.ts             Dexie (IndexedDB) — device source of truth
    offline/sync.ts           the sync queue
  middleware.ts               signed-out redirect (cookie presence only)
prisma/
  schema.prisma               data model
  templates-helpers.ts        q() / section() / tbody() — no domain imports
  templates.ts                general templates + library composition
  templates-productie.ts      manufacturing plant audits
  templates-constructii.ts    construction site audits
  templates-ssm-psi.ts        SSM & PSI compliance audits
  seed.ts                     demo org + 90 days of history
public/sw.js                  service worker (app shell + API read cache)
```

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind v4 · Prisma ·
SQLite · Dexie. No charting or UI library — the dashboard charts are inline SVG
to stay inside the bundle budget.

---

## The decisions that shaped this

**Offline is the architecture, not a feature.** The device database is the
source of truth during capture. Every answer writes straight through to
IndexedDB, so killing the browser mid-inspection loses nothing. A draft is
deleted locally *only* after the server returns 2xx for it.

**Sync is idempotent.** The draft's client-generated UUID becomes the server's
`Inspection.id`, so a retried POST after a dropped response is a no-op rather
than a duplicate. The client can retry forever without risk.

**Failure is loud.** A draft that cannot sync stays in the list with a visible
error and a manual retry. Nothing is ever dropped silently — that is the one
failure mode that would destroy trust in the product permanently.

**No Background Sync API.** iOS Safari does not support it, and depending on it
would make the offline story quietly weaker on half the fleet. Sync is
foreground-triggered: on app open, on the `online` event, on tab focus, on a
30-second timer while the queue is non-empty, and on demand.

**Templates are versioned; inspections bind to a version.** Saving a template
cuts a new `TemplateVersion` holding an immutable JSON snapshot of the body.
Editing a template can never retroactively alter a submitted inspection. Saving
an unchanged body does not cut a version, to avoid history noise.

**Scoring happens server-side.** The client score drives the UI, but the server
re-computes it from the frozen template body on sync. A client score is never
trusted.

**Responses are rows, not a JSON blob.** "Top recurring failures" is a `GROUP BY`
over `Response`, not a full-table scan and parse. The immutable record is the
template version plus the response rows together.

**Photos are compressed at capture** to ~1440px JPEG q0.72 — roughly 4MB down to
250KB. Media is the dominant cost driver at scale.

---

## Authentication & roles

Three roles, defined once in `src/lib/types.ts` as the `can.*` predicate set and
read by both the UI and every API route:

| | Administrator | Expert | Utilizator |
|---|---|---|---|
| Run inspections, work own actions | ✅ | ✅ | ✅ |
| Build & version templates | ✅ | ✅ | — |
| Dashboard, CSV export | ✅ | ✅ | — |
| Verify / reject a completed action | ✅ | ✅ | — |
| Create accounts, change roles, reset passwords | ✅ | — | — |

**Hiding a link is not access control.** Nav entries are filtered client-side for
tidiness, but the same predicate is re-checked server-side in `requireRole` on
pages and `requireApiUser` + `can.*` in routes. A `USER` who types `/dashboard`
lands on `/interzis`, and `POST /api/templates` returns 403.

**Passwords** use scrypt (N=2¹⁵, r=8, p=1) via Node's built-in `crypto` — no
dependency, no native build. Stored as `scrypt$salt$key`, so a future move to
argon2id can tell old hashes from new. Verification is constant-time.

**Sessions are server-side rows**, not signed stateless cookies. That costs one
query per request and buys immediate revocation: deactivating a user or changing
a password kills their existing sessions on the spot rather than at token
expiry. The cookie is `httpOnly`, `sameSite=lax`, and `secure` in production.

**Middleware only checks that a cookie exists.** It runs on the edge runtime
where Prisma is unavailable, so it cannot validate the token — it exists purely
to bounce signed-out visitors to `/login` before an empty shell renders. It
deliberately does *not* redirect away from `/login` when a cookie is present:
doing so on presence alone locks anyone holding an expired or revoked cookie out
of the login screen entirely. That redirect lives in the login page itself,
where the session is actually verified.

**Login failures are indistinguishable.** Unknown username and wrong password
return the same message and both pay the scrypt cost, so response timing does not
reveal whether an account exists.

**Guards that exist:** you cannot deactivate your own account, demote the last
admin, deactivate the last admin, self-verify an action you were assigned, or
escalate your own role through self-registration (the endpoint ignores any
`role` in the request body).

### Before this goes near a customer

- **Change the demo passwords.** `admin/admin` is in the seed script and in this
  README. `validatePassword` has a 4-character floor purely so those credentials
  work; raise it and add complexity rules.
- **Close or gate self-registration.** `/api/auth/register` currently lets anyone
  who can reach the app join the organisation. For a real HSEQ deployment that
  should be admin-created accounts, an email-domain allowlist, or invite tokens.
- **Add rate limiting** to `/api/auth/login`. There is none, so the endpoint is
  brute-forceable.
- No password reset by email, no MFA, no session list / "sign out everywhere" UI.

---

## Ownership & notifications

A checklist line can name the person accountable for it. When that line fails an
audit, the corrective action is assigned to them automatically and they are
notified — nobody has to decide at capture time, and nobody has to chase.

**How it flows:**

1. **Define** — in the template builder, expand a question and set *"Responsabil
   pentru acest punct"* (`Question.defaultAssigneeId`). Questions with an owner
   show a bell badge on the collapsed row.
2. **Capture** — when the inspector selects a failing option, the auto-raised
   action is pre-assigned to that owner. The inspector can override it; the
   composer states plainly who will be notified, or warns that nobody will be if
   the action is left unassigned.
3. **Sync** — the server re-resolves the owner from the *frozen template
   version*, so the routing matches the checklist as it was when captured. If the
   inspector left it blank, `question.defaultAssigneeId` is the fallback.
4. **Notify** — a `Notification` row is written and the responsible person sees
   it on the bell, with the failed question, site, priority and due date.

**Other triggers:** reassignment (the new owner), completion (the raiser, who
must verify), rejection (the assignee, work bounced back), verification (the
assignee, it is closed), and comments (assignee + raiser). Self-notifications are
always suppressed.

**Delivery is honest about its limits.** The in-app channel is the source of
truth — a row is always written, so *"was the responsible person told?"* is
answerable from the database. Email is **not implemented**: `sendEmail` in
`src/lib/notify.ts` returns `sent: false` unless `SMTP_URL` or `RESEND_API_KEY`
is set, and each notification records which channels actually fired in
`Notification.channels`. The UI shows *"doar în aplicație"* when email did not
go out. Wiring a transport is a one-function change in `notify.ts`; faking it
would have been worse than admitting it, because the entire point of the feature
is that a failed item reaches a human.

**Notification dispatch never fails a sync.** Notifications are collected inside
the transaction and dispatched after it commits, so a notification can never
reference a rolled-back action — and a mail hiccup can never lose an inspection
that is already safely stored.

**Not built:** due-soon and overdue reminders (`ACTION_DUE_SOON` /
`ACTION_OVERDUE` exist as types but nothing emits them — they need a scheduler,
which this phase does not have), web push, and per-user notification
preferences (PRD NT-3).

---

## Localisation

Romanian is currently **hardcoded**, not driven by a dictionary. That was the
right trade for a single-language product — a translation layer adds indirection
to every component for no benefit until a second language actually exists — but
it means "add English" is a real piece of work, not a config flag.

Where the strings live:

| Layer | Where |
|---|---|
| Enum labels (status, priority, role) | `src/lib/types.ts` — `ACTION_STATUS_LABEL`, `ACTION_PRIORITY_LABEL`, `ROLE_LABEL`, `ROLE_DESCRIPTION` |
| Dates, relative time, due-date phrasing | `src/lib/utils.ts` — `LOCALE`, `formatDate`, `relativeTime`, `dueLabel` |
| Answer rendering ("Bifat", "3 fotografii") | `src/lib/scoring.ts` — `labelFor` |
| Screen copy | inline in each `src/app/**/page.tsx` and `src/components/*.tsx` |
| Validation messages shown to users | inline in `src/app/api/**/route.ts` |
| Audit-trail entries | `src/app/api/actions/[id]/route.ts` — written to the DB in Romanian |
| Template library content | `prisma/templates.ts` |
| Demo org, sites, action titles | `prisma/seed.ts` |
| CSV export header | `src/app/api/export/inspections/route.ts` |
| App name, PWA manifest, `<html lang>` | `src/app/layout.tsx`, `public/manifest.webmanifest` |

Two things to know before adding a second language:

- **Audit-trail rows are stored, not rendered.** `ActionComment` entries like
  *"a schimbat starea în „Finalizată”"* are written to the database as Romanian
  text at the time of the change. Historical entries will stay Romanian even
  after a translation layer lands — the fix is to store a structured event
  (`{type: "status_change", to: "COMPLETED"}`) and render it at read time.
- **Template content is data, not UI.** Translating the nine starter templates
  means either seeding per-locale template sets or implementing PRD TB-11
  (per-question translations inside the template body). Customers' own templates
  are their content and cannot be auto-translated.

---

## What is deliberately not here

Descoped from this pass, in rough priority order:

- **Scheduling and recurrence** (PRD §6.4) — the `Schedule` concept is modelled
  in the PRD but not implemented. This is also what blocks due-soon and overdue
  reminders: there is no job runner to fire them.
- **Email/push delivery.** Notifications are written and shown in-app; see
  [Ownership & notifications](#ownership--notifications) for what is and is not
  actually sent.
- Server-side PDF rendering. "Download PDF" is the browser's own print-to-PDF
  against a print stylesheet: no dependency, works offline. A queued renderer is
  the Phase 2 upgrade.
- Public API, webhooks, SSO/SCIM, notifications (email/push), bulk evidence
  export, multi-language templates.
- Object storage for media. Photos are base64 in SQLite, which is fine at demo
  scale and wrong at production scale.

---

## The starter template library

22 templates across 10 categories. The split into domain files exists so the
library can grow without one unreadable file — and so a customer can delete a
whole domain they do not need.

**Producție** — the fatal-risk set for an industrial plant:
LOTO (energy isolation), machine guarding, confined space entry, internal
traffic & forklifts, hazardous substances. Written generically so any factory
can adapt them; they are **not** modelled on, or branded for, any real company.

**Construcții** — the four things that kill people on site:
scaffold acceptance & periodic checks, excavations & shoring, lifting
operations & cranes, plus the existing general site walk.

**SSM** — occupational safety:
a full compliance audit mirroring what a labour inspectorate control asks for
(risk assessment, training records, medical fitness, PPE, incident procedure),
and a work-at-height audit covering collective protection, fall arrest and —
the part usually missing — a rescue plan.

**PSI** — fire safety:
general compliance audit (documents, escape routes, extinguishing means,
drills), hot work permit, and hydrant/sprinkler verification.

### About the legal references

Several templates cite Romanian legislation (Legea 319/2006, HG 1425/2006,
HG 1146/2006, HG 300/2006, Legea 307/2006, Ordinul 163/2007) in descriptions and
help text. **These are orientation only.** They were written from general
knowledge, not from a current reading of the statutes, and legislation changes.
Every file carries a header warning to this effect.

Before any of these templates is used for a real audit, the organisation's SSM
or PSI specialist must review the questions and confirm the references. Treat
the library as a well-structured starting point, not as legal advice.

---

## Development notes

**The service worker is registered in production only.** In dev it served
`_next/static` cache-first, which pinned stale chunks across rebuilds and
produced bugs that did not exist in the source. `AppProviders` now unregisters
any leftover SW when `NODE_ENV !== "production"`.

**Do not run `npm run build` while `npm run dev` is running.** They share
`.next`, and the build replaces chunks the dev server is still serving — every
`_next/static` request 404s until you restart.

**Restart the dev server after `npm run db:reset`.** The reset deletes and
recreates `prisma/dev.db`; the running server keeps a handle on the old inode and
every query fails with "table does not exist" until it is restarted.

**Template files must not import from `templates.ts`.** They import the helpers
from `templates-helpers.ts` instead. Importing back from `templates.ts` creates a
cycle, and the module-level `counter`/`CHOICE_TYPES` are then read from the
temporal dead zone — a `ReferenceError` at seed time that TypeScript does not
catch.

---

## Known limitations

- **Drafts are per-device.** An in-progress inspection lives in that browser's
  IndexedDB and does not roam until submitted. This is intentional, but worth
  saying out loud.
- **The report page needs a connection.** It is server-rendered from Prisma.
  Capture is offline; reading back a historical report is not.
- **Ad-hoc actions need a connection.** Actions raised *inside* an inspection
  sync with it offline; the standalone "Raise action" sheet posts directly.
- **SQLite** is single-writer. Fine for development; swap the Prisma datasource
  to Postgres for anything real.
- **No test suite.** The offline sync path is the thing that most needs one —
  interruption and retry tests are the first thing I would add.
