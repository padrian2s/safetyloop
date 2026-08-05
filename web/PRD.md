# Product Requirements Document
## Mobile-First Inspection, Audit & HSEQ Reporting Platform

| Field | Value |
|---|---|
| Document version | 1.0 (draft) |
| Date | 2026-08-05 |
| Status | For review |
| Product codename | *(TBD — referred to as "the Platform")* |

---

## 0. Assumptions (please confirm or correct)

These were not specified in the brief and are assumed here. Changing any of them changes scope materially.

1. **Target market:** SMB to mid-market (10–2,000 employees) across construction, facilities management, manufacturing, food service, logistics, and retail. Not initially targeting regulated pharma/aviation (which need validated e-signature/21 CFR Part 11 support).
2. **Buyer:** HSEQ manager / Operations manager. **Primary user:** frontline supervisor or inspector doing checks on a phone.
3. **Geography:** EU-first (GDPR, multi-language), English + one additional language at launch.
4. **Delivery model:** Multi-tenant SaaS, per-seat subscription with a free tier.
5. **Platform:** Responsive PWA (mobile-first web) as the single codebase. No native app stores at launch — see §9.1 for the trade-off this creates.
6. **Offline capability is in scope for v1.** This is the single biggest driver of engineering cost and is non-negotiable for the target user (basements, sites, warehouses have no signal).

---

## 1. Summary

A mobile-first web platform that lets organisations build inspection templates, run them as checklists on any device (online or offline), capture evidence (photos, signatures, GPS, timestamps), automatically generate branded reports, and raise & track corrective actions to closure — with dashboards that show risk trends across sites and teams.

It replaces paper forms, Excel checklists, and email-attached Word reports.

---

## 2. Problem statement

Frontline safety and quality work today runs on paper and spreadsheets:

- **Evidence is lost.** Photos live on personal phones; forms get wet, lost, or filled out from memory at the end of the shift ("pencil whipping").
- **Findings die in inboxes.** An audit identifies 12 issues; there is no system tracking which were fixed. Nobody can answer "what's open right now?"
- **Reporting is manual.** Someone spends 3–6 hours a week retyping paper forms into Word to produce a client- or regulator-facing report.
- **No trend visibility.** Management cannot see that the same defect recurs at the same site every month until an incident forces the question.
- **Audit exposure.** During a regulatory or client audit, proving *"we inspected, we found, we fixed, on this date, with this evidence"* takes days of scrambling.

**Cost of the problem:** administrative waste (measurable), plus incident/fine/insurance exposure and lost contracts where safety record is a tender criterion.

---

## 3. Goals & non-goals

### 3.1 Product goals

| # | Goal | Success measure |
|---|---|---|
| G1 | Make a field inspection faster than paper | Median inspection completion time < 60% of the paper baseline within 3 months of adoption |
| G2 | Guarantee no data loss in the field | 100% of offline-captured inspections sync successfully; zero silent data loss incidents |
| G3 | Close the loop on findings | ≥ 70% of raised corrective actions reach "Closed" within their due date |
| G4 | Eliminate manual report production | Report generated and shared in < 30 seconds from inspection completion |
| G5 | Give management trend visibility | Admin can answer "top 5 recurring failures by site, last 90 days" in under 3 clicks |

### 3.2 Business goals

- Time-to-first-value < 10 minutes: a new user signs up, picks a template, and completes a real inspection without training or a sales call.
- Self-serve conversion from free to paid without human touch.
- Net revenue retention driven by seat expansion within accounts (safety manager → all supervisors).

### 3.3 Non-goals (v1)

Explicitly out of scope, to be revisited post-launch:

- Native iOS/Android store apps
- Incident management / RIDDOR-style statutory incident reporting workflows
- Permit-to-work and lockout-tagout digital permits
- Training & competency matrix / certification expiry tracking
- Asset & equipment register with maintenance scheduling
- Contractor prequalification & onboarding portal
- IoT sensor ingestion
- Full white-label / customer-owned domain
- On-premise or single-tenant deployment
- BI-grade custom report designer (drag-and-drop layout builder)

---

## 4. Users & personas

### P1 — "Marius", Site Supervisor / Inspector *(primary — optimise for them)*
- Does 3–10 checks a day: pre-start, site walk, vehicle check, hygiene check.
- Uses a phone, one hand, sometimes with gloves, in bright sun or a dark plant room.
- Often has no signal. Low patience for anything that takes more taps than paper.
- **Needs:** open the right checklist in 2 taps, answer fast, snap photos, sign, done. Never lose work.
- **Failure mode to design against:** if it's slower than paper, they'll fill it in later from memory — destroying data quality.

### P2 — "Ioana", HSEQ / Quality Manager *(buyer & power user)*
- Builds and owns templates. Reviews submitted inspections. Assigns and chases corrective actions.
- Produces reports for management, clients, and auditors.
- Works on a laptop, but reviews on phone in the evening.
- **Needs:** a template builder they can use without IT; scheduling; a live view of what's overdue; exportable evidence.

### P3 — "Dan", Operations Director *(economic buyer, low-frequency user)*
- Wants one screen: are we compliant, where is risk concentrating, is it improving.
- Consumes email digests and dashboards. Rarely logs in daily.

### P4 — "Ana", Admin / IT
- Sets up sites, teams, roles, SSO, integrations. Handles user provisioning and offboarding.

### P5 — External auditor / client *(read-only, occasional)*
- Receives a shared report link or limited-scope portal access. Must not see other clients' data.

---

## 5. Core concepts & domain model

| Entity | Definition |
|---|---|
| **Organisation** | Tenant. Owns everything below. |
| **Site / Location** | Physical place where inspections happen. Hierarchical (Region → Site → Area/Zone). |
| **Team / Group** | Collection of users used for permissions and assignment. |
| **User** | Account with a role, membership in teams and sites. |
| **Template** | The definition of a checklist: sections, questions, response types, logic, scoring. Versioned. |
| **Inspection** | An instance of a template, filled in by a user at a time and place. Immutable once submitted. |
| **Response / Answer** | Value for one question in one inspection, plus attached evidence. |
| **Finding / Action** | A corrective action raised from a failed response or ad hoc. Has owner, priority, due date, status, evidence of closure. |
| **Report** | A rendered, shareable output of one or more inspections (PDF / web link). |
| **Schedule** | Recurrence rule assigning a template to users/sites at a cadence, generating due inspections. |
| **Asset** *(light, v1)* | Optional tagged object an inspection is about (vehicle, machine, room) — reference only, no full register. |

**Key relationships:** Template `1..n` Inspection; Inspection `1..n` Action; Action `0..n` Evidence; Schedule `1..n` Inspection (generated).

**Critical rule — template versioning:** An inspection is permanently bound to the *template version* used at capture time. Editing a template must never retroactively alter a submitted inspection. This is the difference between an audit trail and a liability.

---

## 6. Functional requirements

Priority: **P0** = must ship v1 · **P1** = should ship v1 · **P2** = fast-follow.

### 6.1 Template builder

| ID | Requirement | Pri |
|---|---|---|
| TB-1 | Create template with title, description, sections, and nested questions. Drag to reorder. | P0 |
| TB-2 | Response types: Yes/No/N-A, multiple choice (single & multi), text, number, date/time, dropdown, slider, checkbox, signature, photo/media, location (map pin), person picker, site picker, barcode/QR scan. | P0 |
| TB-3 | Per-question flags: required, allow N/A, allow notes, allow photos, help text/instructions, attach reference document. | P0 |
| TB-4 | Conditional logic: show/hide questions or whole sections based on a prior answer. Nested one level minimum. | P0 |
| TB-5 | Scoring: assign points per response option; weightings per section; auto-calculated total score and % with pass/fail threshold. Toggleable per template. | P0 |
| TB-6 | Auto-raise action: mark a response option as "failure" so selecting it automatically creates a corrective action with a default priority and optional default assignee. | P0 |
| TB-7 | Template versioning with change history; publish/draft states; archive without deleting historical data. | P0 |
| TB-8 | Template library: 20+ prebuilt starter templates (site safety walk, toolbox talk, vehicle pre-start, fire extinguisher check, HACCP food safety, 5S audit, PPE check, near-miss report, ISO 9001 internal audit, ISO 45001 checklist, COSHH, working-at-height, scaffold, first-aid kit, monthly building inspection, cleaning audit, forklift check, ladder inspection, electrical PAT log, contractor induction). | P0 |
| TB-9 | Import from spreadsheet (CSV/XLSX) — map columns to questions. | P1 |
| TB-10 | Duplicate/clone template; share template across org. | P0 |
| TB-11 | Multi-language template: define a template once, provide translations of question text; inspector sees their language. | P2 |
| TB-12 | Question bank / reusable section library. | P2 |

### 6.2 Inspection capture *(the mobile-critical path — highest quality bar)*

| ID | Requirement | Pri |
|---|---|---|
| IC-1 | Start an inspection in ≤ 2 taps from app open: recent/assigned templates on the home screen. | P0 |
| IC-2 | **Full offline operation.** Start, complete, and save inspections with zero connectivity, including photo capture. Templates and assigned work pre-cached. | P0 |
| IC-3 | Automatic background sync when connectivity returns, with visible per-inspection sync status (Draft / Pending sync / Synced / Sync failed) and manual retry. | P0 |
| IC-4 | Continuous autosave. Killing the browser, a dead battery, or an incoming call must never lose more than the last answer. | P0 |
| IC-5 | Photo capture from camera or gallery; multiple photos per question; on-device annotation (draw, arrow, circle, blur for faces/plates); automatic compression before upload. | P0 |
| IC-6 | Automatic metadata: timestamp, GPS coordinates (with permission), device, inspector identity — recorded and tamper-evident. | P0 |
| IC-7 | Signature capture (finger/stylus) for inspector and, optionally, a second party (client, contractor). | P0 |
| IC-8 | Notes per question; voice-to-text via native keyboard dictation. | P0 |
| IC-9 | Progress indicator, section jump navigation, and a "required questions remaining" summary blocking submission. | P0 |
| IC-10 | Raise a corrective action inline from any question: title, description, assignee, priority, due date, photo. | P0 |
| IC-11 | Resume any in-progress inspection from the home screen; drafts survive app restart and device restart. | P0 |
| IC-12 | Prefill: site, date, inspector, and repeated header fields pre-populated from context or last use. | P0 |
| IC-13 | Barcode/QR scan to identify an asset/location and auto-select the right inspection context. | P1 |
| IC-14 | Video capture (short, size-capped) and file attachment (PDF, doc). | P1 |
| IC-15 | Large-touch-target, one-handed, glove-friendly UI; high-contrast mode for outdoor sunlight. | P0 |
| IC-16 | Submitted inspections are immutable. Corrections require a formal "amend" that creates a new version with an audit note — the original remains retrievable. | P0 |

### 6.3 Corrective actions

| ID | Requirement | Pri |
|---|---|---|
| CA-1 | Action lifecycle: Open → In Progress → Completed → Verified/Closed (or Rejected → back to In Progress). | P0 |
| CA-2 | Fields: title, description, source (inspection + question, or ad hoc), assignee, site, priority (Low/Med/High/Critical), due date, evidence attachments, comments thread. | P0 |
| CA-3 | Assignment notification (push/email) on create, on reassignment, on due-date approach, on overdue. | P0 |
| CA-4 | "My actions" view for the assignee, sorted by due date; badge count on nav. | P0 |
| CA-5 | Closure requires evidence (photo or note) if the template/action policy demands it. | P0 |
| CA-6 | Verification step: a designated verifier (not the assignee) confirms closure. Configurable on/off per org. | P1 |
| CA-7 | Ad-hoc action creation without an inspection (e.g. a hazard spotted while walking). | P0 |
| CA-8 | Bulk actions: reassign, change due date, close multiple. | P1 |
| CA-9 | Recurring/repeat-offender detection: flag when the same question fails at the same site N times in a period. | P2 |

### 6.4 Scheduling & assignment

| ID | Requirement | Pri |
|---|---|---|
| SC-1 | Schedule a template to a user, team, or site with recurrence (daily, weekly, monthly, custom RRULE) and a completion window. | P0 |
| SC-2 | Missed/overdue inspection tracking and escalation notification to the manager. | P0 |
| SC-3 | "Assigned to me" list on mobile home screen with due-today prominence. | P0 |
| SC-4 | Calendar view of upcoming and completed scheduled work. | P1 |
| SC-5 | Ad-hoc one-off assignment ("please do this inspection at Site B by Friday"). | P0 |

### 6.5 Reporting & export

| ID | Requirement | Pri |
|---|---|---|
| RP-1 | Auto-generated PDF report per inspection: org logo, header metadata, all questions & answers, embedded photos, failed items highlighted, score, signatures, actions raised, page numbers, generation timestamp. | P0 |
| RP-2 | Share via secure link (expiring, optionally password-protected), email, or direct download. Link viewers need no account. | P0 |
| RP-3 | Report layout options: full report / failed-items-only / summary — selectable at generation. | P0 |
| RP-4 | Configurable branding: logo, primary colour, footer text, optional cover page. | P0 |
| RP-5 | Bulk export: filtered set of inspections to CSV/XLSX (one row per inspection or one row per response) and ZIP of PDFs. | P1 |
| RP-6 | Evidence pack export for auditors: PDFs + original media, with a manifest. | P1 |
| RP-7 | Word/editable export. | P2 |

### 6.6 Analytics & dashboards

| ID | Requirement | Pri |
|---|---|---|
| AN-1 | Org dashboard: inspections completed vs scheduled, average score trend, open/overdue actions, top failing questions, activity by site and by user. | P0 |
| AN-2 | Filters: date range, site, team, template, user, score band. | P0 |
| AN-3 | Drill-through from any chart to the underlying inspection list, and from there to the inspection. | P0 |
| AN-4 | Site league table / comparison view. | P1 |
| AN-5 | Scheduled email digest (weekly/monthly) to managers with key metrics and overdue items. | P1 |
| AN-6 | Saved custom views/filters, shareable within the org. | P1 |
| AN-7 | Heat map of findings by location/zone. | P2 |

### 6.7 Administration, users & permissions

| ID | Requirement | Pri |
|---|---|---|
| AD-1 | Roles: Owner, Admin, Manager, Inspector, Viewer, External (limited-scope guest). | P0 |
| AD-2 | Data scoping by site and team — a user sees only their sites unless granted broader access. | P0 |
| AD-3 | Invite by email; bulk invite by CSV; self-serve join via org invite link with domain restriction. | P0 |
| AD-4 | Site hierarchy management (Region → Site → Area). | P0 |
| AD-5 | Org settings: branding, timezone, language, notification defaults, data retention policy. | P0 |
| AD-6 | Audit log of admin and data-affecting events (template edits, deletions, permission changes, exports, report shares). Immutable, exportable. | P0 |
| AD-7 | SSO (SAML 2.0 / OIDC) and SCIM provisioning. | P1 (Enterprise tier) |
| AD-8 | Offboarding: deactivate user, reassign their open actions, retain their historical inspections. | P0 |

### 6.8 Notifications

| ID | Requirement | Pri |
|---|---|---|
| NT-1 | Channels: in-app, email, web push. | P0 |
| NT-2 | Triggers: action assigned to me, action due soon / overdue, inspection assigned to me, inspection overdue, inspection submitted (to manager), critical finding raised, report shared with me, comment mentioning me. | P0 |
| NT-3 | Per-user notification preferences per trigger per channel; digest vs immediate. | P1 |
| NT-4 | Critical-finding immediate escalation path (configurable recipient list). | P1 |
| NT-5 | SMS / WhatsApp channel. | P2 |

### 6.9 Integrations

| ID | Requirement | Pri |
|---|---|---|
| IN-1 | Public REST API (read inspections, actions, templates, sites; create actions; webhooks out). Documented, key-based auth, rate-limited. | P1 |
| IN-2 | Webhooks on: inspection submitted, action created, action closed, critical finding. | P1 |
| IN-3 | Slack / Microsoft Teams notification connector. | P2 |
| IN-4 | Power BI / Looker Studio data connector or scheduled data export to cloud storage. | P2 |
| IN-5 | Zapier / Make connector. | P2 |
| IN-6 | Calendar (ICS) feed for scheduled inspections. | P2 |

---

## 7. Mobile-first design requirements

The brief specifies mobile-first web. This section is a hard requirement set, not guidance.

### 7.1 Approach
- **Design and build the phone layout first.** Tablet and desktop are progressive enhancements of it, not the other way round.
- Single responsive codebase, installable as a **PWA** (add to home screen, app icon, splash screen, standalone display mode).
- Breakpoints: ≤ 480 (phone, primary), 481–1024 (tablet), ≥ 1025 (desktop).

### 7.2 Interaction rules
- Minimum touch target 48×48 px, 8 px minimum spacing. Assume gloves.
- Primary actions in the bottom third of the screen (thumb zone). Never put "Next" or "Submit" in a top corner.
- Bottom tab navigation on mobile: **Home / Inspections / Actions / More**.
- Answering a Yes-No-N/A question = **one tap**, no confirmation, auto-advance optional.
- No horizontal scrolling. No hover-dependent interactions. No modals that trap the keyboard.
- Photo capture opens the camera directly — not a file picker chain.
- Forms: correct `inputmode`/`type` so the right keyboard appears; no zoom-on-focus (16px minimum font in inputs).

### 7.3 Visual & accessibility
- WCAG 2.2 AA: contrast ≥ 4.5:1 body text, ≥ 3:1 for UI components; visible focus states; full keyboard operability on desktop; screen-reader labels on all controls and images.
- Outdoor legibility: high-contrast theme option, large-text option honouring OS text-size settings.
- Dark mode.
- Status is never colour-only — pass/fail/overdue carry an icon or label as well.

### 7.4 Performance budgets *(measured on a mid-range Android over 4G)*
- First Contentful Paint < 1.5 s; Time to Interactive < 3.0 s.
- Initial JS bundle ≤ 200 KB gzipped; route-level code splitting.
- Inspection screen interaction latency < 100 ms per tap, offline included.
- Photo capture → thumbnail visible < 1 s.
- App must be fully usable at 0 bytes/s network.

### 7.5 Offline UX
- Explicit, always-visible connectivity and sync state.
- Clear communication of what is available offline (cached templates, assigned work, own drafts) vs what is not (org-wide analytics, other users' inspections).
- Conflict handling: last-write-wins on drafts owned by a single user; submitted inspections never conflict because they are immutable. Any unresolvable sync failure surfaces a persistent, actionable banner — never a silent drop.
- Device storage guardrails: warn when local media exceeds a threshold; never let a full disk corrupt a draft.

---

## 8. Non-functional requirements

### 8.1 Security
- TLS 1.2+ in transit; AES-256 at rest, including media in object storage.
- Encrypted local storage on device for offline drafts; wipe on logout.
- Tenant isolation enforced at the data-access layer, not just the UI. Every query scoped by `org_id`; automated tests assert cross-tenant denial.
- Authentication: email+password with strong-password policy, MFA (TOTP) available on all tiers, SSO on Enterprise. Session expiry and remote session revocation.
- Signed, time-limited URLs for all media and shared reports.
- Rate limiting, brute-force lockout, OWASP Top 10 mitigation, dependency scanning in CI.
- Annual third-party penetration test; SOC 2 Type II as a post-launch commitment.

### 8.2 Privacy & compliance
- GDPR: lawful basis documented, data processing agreement, subprocessor list, EU data residency option, data subject access/erasure workflows, configurable retention with automatic purge.
- Photos may contain faces and vehicle plates — provide in-app blur and document the processing basis.
- GPS capture must be permissioned, disclosed, and disableable at org level (employee-monitoring sensitivity varies by jurisdiction and works council agreements).
- Audit trail retention independent of user deletion requests where legally required — document the conflict resolution.

### 8.3 Reliability & scale
- 99.9% monthly uptime target for the web app; media upload service 99.5%.
- RPO ≤ 15 min, RTO ≤ 4 h. Daily backups, tested restores quarterly.
- Design point: 10,000 orgs, 500,000 users, 50M inspections, 500M media objects. Media dominates storage cost — enforce compression and lifecycle tiering from day one.
- Report generation is asynchronous and queued; a 400-question inspection with 200 photos must not time out.

### 8.4 Data & retention
- Configurable retention per org (default: indefinite; minimum 7 years available for regulated customers).
- Full org data export on request and on cancellation (JSON + media, machine-readable) — no lock-in.
- Soft delete with 30-day recovery window before hard delete.

### 8.5 Localisation
- All UI strings externalised. Launch: English + one additional language. Locale-aware dates, numbers, units (metric/imperial), timezones (inspection timestamps stored UTC, displayed in site-local time).

### 8.6 Browser support
- Last 2 versions of Chrome, Safari, Edge, Firefox; iOS Safari 16+; Android Chrome 110+. Graceful degradation message below that.

---

## 9. Key risks & open decisions

### 9.1 PWA vs native — the central technical bet
Mobile-first web keeps one codebase and avoids app-store friction, but iOS Safari constrains PWAs: push notification support requires the user to add to home screen; background sync is unreliable; local storage quotas are less generous and can be evicted under storage pressure.

**Mitigation:** treat "add to home screen" as an onboarding step, not an option; implement a foreground-triggered sync queue that does not rely on Background Sync API; use OPFS/IndexedDB with explicit persistent-storage requests and aggressive media compression; monitor eviction telemetry.
**Decision needed:** accept PWA-only for v1, or budget a thin native shell (Capacitor) for iOS from the start? *Recommendation: PWA for v1, with the architecture kept shell-compatible so a Capacitor wrapper is a weeks-not-months addition if push/storage limits bite.*

### 9.2 Other risks

| Risk | Impact | Mitigation |
|---|---|---|
| Offline sync bugs cause data loss | Fatal to trust; unrecoverable reputationally | Treat as the highest-priority engineering surface; dedicated chaos/interruption test suite; never delete local copy until server acknowledges |
| Template builder too complex for non-technical HSEQ managers | Kills self-serve activation | Prebuilt library first, builder second; usability-test with 5 real HSEQ managers before build |
| Media storage cost outruns revenue | Margin erosion | Compression at capture, resolution caps, lifecycle tiering to cold storage, per-tier storage quotas |
| Crowded market (SafetyCulture, Nimonik, EcoOnline, Evotix, plus horizontal form tools) | Hard differentiation | Compete on: speed of the mobile capture path, price, and depth in one vertical rather than breadth |
| Adoption resistance from frontline ("surveillance tool") | Low usage despite paid seats | Make it visibly faster than paper; make GPS optional and disclosed; give inspectors value back (their own history, less paperwork) |
| Scope creep into full EHS suite | Never ships | Non-goals in §3.3 are enforced for v1 |

### 9.3 Open questions for stakeholders

1. Which vertical do we lead with for the template library and go-to-market? (Construction and food safety have the strongest paper-replacement pull.)
2. Is EU data residency required at launch, or acceptable as a fast-follow?
3. Do any target customers require validated e-signatures (21 CFR Part 11 / eIDAS advanced)? This changes the signature architecture.
4. Free tier limits — how generous? (Suggested: 1 user? or 3 users / 10 inspections per month / 1 template?)
5. Is multi-language required at launch, or English-only for v1?

---

## 10. Release plan

### Phase 0 — Foundations *(weeks 1–4)*
Auth, org/tenant model, roles & permissions, site hierarchy, design system, PWA shell, CI/CD, observability.

### Phase 1 — MVP *(weeks 5–14)* — the shippable core loop
Template builder (TB-1..8, TB-10) · Inspection capture incl. full offline (all P0 in §6.2) · PDF report + share link (RP-1..4) · Corrective actions (CA-1..5, CA-7) · Basic dashboard (AN-1..3) · Notifications (NT-1, NT-2) · Admin (AD-1..6, AD-8) · Template library (20 templates).
**Exit criteria:** a real customer completes 100 inspections including ≥ 20 fully offline, with zero data loss, and produces reports without support intervention.

### Phase 2 — Scale & retain *(weeks 15–24)*
Scheduling & recurrence (§6.4) · Bulk export & evidence packs (RP-5, RP-6) · Advanced analytics & digests (AN-4..6) · Verification workflow (CA-6) · Notification preferences (NT-3, NT-4) · Public API & webhooks (IN-1, IN-2) · Spreadsheet template import (TB-9) · Barcode/QR (IC-13).

### Phase 3 — Enterprise & ecosystem *(weeks 25+)*
SSO & SCIM (AD-7) · Multi-language templates (TB-11) · Question bank (TB-12) · Slack/Teams, BI connector, Zapier (IN-3..6) · Repeat-offender analytics (CA-9) · Heat maps (AN-7) · SOC 2 · optional native shell.

---

## 11. Success metrics

### Activation
- % of signups that complete their first inspection within 24 h — **target ≥ 40%**
- Time from signup to first submitted inspection — **target median < 10 min**

### Engagement
- Weekly active inspectors / paid seats — **target ≥ 60%**
- Inspections per active inspector per week — **target ≥ 5**
- % of inspections started offline — tracked as an adoption-depth signal

### Product health
- Offline sync success rate — **target 99.9%**, data-loss incidents **target 0**
- Median inspection completion time vs the customer's paper baseline — **target ≤ 60%**
- P95 report generation time — **target < 30 s**
- Crash-free session rate — **target ≥ 99.5%**

### Outcome (customer value)
- Corrective actions closed within due date — **target ≥ 70%**
- Median time from finding raised to closed — **target < 7 days**
- Reduction in overdue scheduled inspections over first 90 days — **target ≥ 50%**

### Business
- Free → paid conversion, net revenue retention, seat expansion per account, CAC payback, logo churn.

---

## 12. Appendix

### 12.1 Suggested pricing structure *(illustrative — requires validation)*

| Tier | Target | Indicative |
|---|---|---|
| **Free** | Solo/trial | 1–3 users, limited templates & monthly inspections, basic reports with product branding |
| **Team** | SMB | Per user/month. Unlimited templates & inspections, scheduling, actions, branded reports, dashboards |
| **Business** | Mid-market | + advanced analytics, API & webhooks, bulk export, verification workflow, priority support |
| **Enterprise** | Large | + SSO/SCIM, data residency, audit log export, SLA, CSM, custom retention |

Storage above a per-seat allowance billed as an add-on — media is the real cost driver.

### 12.2 Glossary
- **HSEQ** — Health, Safety, Environment & Quality.
- **Corrective action** — a tracked task to remedy an identified deficiency.
- **Pencil whipping** — completing a checklist without actually performing the check.
- **PWA** — Progressive Web App; installable, offline-capable web application.
- **RRULE** — iCalendar recurrence rule standard (RFC 5545).
- **RPO / RTO** — Recovery Point / Time Objective.
