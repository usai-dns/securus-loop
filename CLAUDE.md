# securus-loop

## mandatory reads

- **ARCHITECTURE.md** — read before planning or making changes. Contains full system design, message lifecycle, database schema, invariants, and file structure.

## tests

- **Run tests before pushing**: `npm test` (runs `tests/unit.test.mjs`)
- Tests cover: series detection, doc command parsing, message splitting, escalation detection
- Tests MUST pass on all code changes unless the change intentionally modifies tested behavior
- When adding new pure functions, add corresponding tests

## deployment

### how to deploy

```bash
npx wrangler deploy
```

Then hit `/migrate` to run any new DB migrations.

### cloudflare environment

- **Worker**: `securus-agent` at `https://securus-agent.usai-dlh.workers.dev`
- **Account**: `Usai.dlh@gmail.com's Account` (ID: `f1d19cc490b902a854ac1b43b5808673`)
- **D1 Database**: `securus-agent-db` (ID: `f597be17-021b-4b35-89bf-cb39cac70251`)
- **Browser Rendering**: bound as `env.BROWSER` — headless Chromium for Puppeteer
- **Cron**: `0 * * * *` (every hour on the hour, with random 0-30s jitter)

### claude code cloud permissions

The Claude Code cloud environment has a `CLOUDFLARE_API_TOKEN` environment variable pre-configured with access to the Cloudflare account above. This token can:

- **Deploy workers** via `npx wrangler deploy`
- **Read/write D1 databases** (query, migrate, inspect)
- **Manage worker secrets** via `npx wrangler secret put`
- **View logs** via `npx wrangler tail`

The token does NOT have User Details read permission (the `whoami` email is hidden). Secrets (SECURUS_LOGIN_EMAIL, SECURUS_LOGIN_PASS, ANTHROPIC_API_KEY, Twilio creds) are stored as Cloudflare Worker secrets — not in wrangler.toml or code.

### worker bindings

| Binding | Type | Value |
|---|---|---|
| `env.DB` | D1 Database | securus-agent-db |
| `env.BROWSER` | Browser Rendering | headless Chromium |
| `env.SECURUS_LOGIN_URL` | var | `https://securustech.online/#/login` |
| `env.SAM_CONTACT_ID` | var | `65651103` |
| `env.SITE_ID` | var | `09420` |
| `env.SECURUS_LOGIN_EMAIL` | secret | (stored in CF) |
| `env.SECURUS_LOGIN_PASS` | secret | (stored in CF) |
| `env.ANTHROPIC_API_KEY` | secret | (stored in CF) |
| `env.TWILIO_*` | secret | (stored in CF) |
| `env.DENNIS_PHONE` | secret | (stored in CF) |

## foxvox build (payment portal / service productization)

**Read `docs/HANDOFF.md` first when continuing this work** — full state of the
FoxVox build (Stripe live: $29/mo product; Telnyx 10DLC complete; portal worker
`foxvox-portal` + `foxvox-billing-db`; staging branch `staging/contact-crawler`
for signup/add-contact recon; build plan step 2 onward). The SMS relay wires
through the `call-operations` worker (Telnyx creds + POST /sms) — its source is
in Dennis's local repos.

**A2P 10DLC / SMS compliance:** the opt-in is on the real signup page (`portal/src/pages.mjs`,
consent copy in `portal/src/consent.mjs` — byte-identical to `../foxvox-a2p/src/copy.mjs`). Registration
tooling, pre-check and runbook live in the sibling repo `usai-dns/foxvox-a2p`. Never change consent copy in
one place only; never add 2FA/verification-code wording (undeclared use case → carrier rejection).

**Website + payments:** `foxvox-portal` serves all of foxvox.ai (site, /signup → Stripe Checkout,
/welcome, /account, webhook). See `docs/HANDOFF.md` "Website + payment portal".

## what this is

Autonomous messaging agent for Securus. Logs in, reads messages, generates replies as Dennis using Claude API, sends them back. Runs on Cloudflare Workers with Browser Rendering + D1.

Sam knows this system exists. The AI speaks as Dennis (first person).

## current status

**v5-dashboard** — three-phase cron (SCAN → GENERATE → SEND) with persistent send_queue and inbound_series tables, plus a monitoring dashboard.

- Outbound multi-part messages tracked in `send_queue` (crash-safe, resumable, auto-retry with backoff)
- Inbound multi-part messages tracked in `inbound_series` (pattern: "message N/M")
- Dedup guards prevent re-generation and re-sending; content-duplicate guard catches Sam's re-sends
- Governing documents: one living body per topic (`documents` table), AI-edited in place on makenew/makeupdate — the combined manuscript, distinct from the message stream
- **MakeReference** (fuzzy: `MakeReference Swarm` / `reference swarm, monday`, first 8 lines): pulls other topics' governing docs into reply context as `<reference_document>` blocks (same contact only). **Plain language works too** (Oct 2026): naming a document in the body ("based on my values in monday") loads it — whole-word prefilter (`mentionedTags`) over the contact's documents, then a conservative LLM resolver (`resolveReferences`) confirms intent so casual mentions ("see you monday") don't drag docs in. Applies to single messages, series, and the image-prompt pipeline.
- **Web search**: replies use the Claude server-side web_search tool (max 3/reply, metered at $0.01/search)
- **MakeImage <project>** (GH#7): Higgsfield Soul v2 (`src/ai/images.mjs`; HF_API_KEY_ID + HF_API_KEY_SECRET secrets set, **live generation verified 2026-10-16**, image #1) → images come back as ~3MB 1536×1536 PNGs (the API ignores resolution/width params on the standard endpoint) → stored base64 in D1, first ~900KB on the `images` row, remainder in `image_chunks` (D1 caps a row at ~2MB; R2 later — token lacks R2 perms). Base64 encode MUST be chunked (a spread over multi-MB bytes overflows the call stack). → reply queued with image_id → compose attaches via in-page DataTransfer injection (click "Attachments" after recipient select → hidden `input[type=file]` accept=image/*; PHOTO type, max 5, subject to review). Iteration: parent_image_id chain. Dashboard: Images tab + /api/images + /image/{id}. Sam's capability-announcement message is stored in state and AUTO-SENDS once a cron smoke-test generation passes (`capability_msg_pending`)
- **v2 (Nov 2026, `docs/V2_ARCHITECTURE.md`)**: every inbound becomes rows in the **request ledger** (`requests` table; extracted at SCAN by `src/ai/requests.mjs`, images deterministically from `MakeImage - Label: prompt (Run this prompt on <Model>)`). GENERATE runs **images first** (any number per message, ≤ 5 attached per part via `send_queue.image_ids`, model routing through `IMAGE_MODELS` — Soul v2 / GPT Image Flare; unknown models fall back to Soul and the footer says so), then drafts against a **capability manifest** (what WILL be attached, what failed, what comes later, stamp balance ≤ 10, batch siblings), checks voice (regenerate once on third-person slips), **budgets to ≤ 3 parts** (overflow → `followup` requests), **reconciles** the draft against open requests, and appends a pipeline-written **footer** (Attached / Couldn't produce / Still working on / Stamps left). Open items older than 2h for a contact with no new mail get ONE standalone **carry-over** message per cycle (≤ 4 items, 3 attempts then `deferred`). **Documents v2**: `MakeNew` on an existing tag archives it as `<tag>-archived-<yyyymmdd>` (protected) instead of overwriting; updates are section **patches** (`buildDocumentPatch` → `applyPatch` → `saveSections`) with a changelog and a `document_entries` provenance ledger (author = contact id | `ai`); `protected` docs (archives, imports such as `qualia-bible`, the profile) refuse commands. A per-contact **profile** doc (tag `profile`, protected, `src/ai/profile.mjs`) is refreshed after each cycle with output and injected into every prompt. Endpoints: `/api/requests`, `/api/requests/{id}` (POST status), `/draft?id=` (dry-run replay), `/image-test?model=`. A wait-only message ("more coming") is marked `responded_at='followup_wait'` and never answered.
- Monitoring dashboard at `/dashboard?token=…` (state + governing documents with Document/History tabs + activity)
- All messages preserved in D1 `messages` table
- Open issues tracked in `docs/ISSUES.md`; GitHub issue script in `scripts/file-github-issues.sh`
- **NOTE: Twilio secrets are NOT configured — all SMS notifications (incl. escalation) are currently no-ops (issue #10)**

## critical discoveries

1. **stamp confirmation modal**: clicking Send opens a `.reveal-overlay` modal. MUST click `button:has-text("Confirm")` to actually send.
2. **no reply button**: message view has no reply — must navigate to Compose page separately
3. **open messages by clicking row**: click `td:nth-child(2)` (subject cell), NOT action column (that's delete)
4. **routing (updated Sept 2026)**: the old `#/` hash routing is GONE — real paths with real navigations (reloads detach frames; poll page.url() instead of in-page waits). `/products/emessage/*` deep links bounce to /my-account until the messaging app is booted via the my-account LAUNCH tile (`launchMessaging` in helpers.mjs, used by inbox + compose). Stamp purchase page: `/products/emessage/stamps/purchase`.
5. **character limit**: 20,000 chars shared between subject + body
6. **message IDs**: in URL as `?messageId={ID}&siteId=09420` — use as dedup key in D1
7. **series pattern**: only "message N/M" triggers series collection — bare N/M does not
8. **T&C modal blocks login**: Securus presents amended Terms & Conditions in a `.reveal-overlay` at sign-in (seen June 2026, v3.1). Login submits but no redirect until "Accept" is clicked. Handled by `acceptPendingTerms` in auth.mjs (also called in compose flow). Diagnose with `/login-debug`.
9. **Cookie-consent banner intercepts clicks (Sept 2026)**: Securus added a cookie banner that appears in EVERY fresh browser session (cron browsers carry no cookies). It intercepted the Send interaction — sends failed with "No confirmation modal appeared after clicking Send" — and slowed page loads (navigation timeouts). Handled by `acceptCookieBanner` in auth.mjs (clicks Accept/Allow Cookies, removes lingering consent containers), called at login and twice in the compose flow. Diagnose site changes with `/compose-recon` (read-only: sent-folder rows + compose structure vs selectors, with button visibility).
10. **INSUFFICIENT STAMPS modal**: when stamps run out, clicking Send opens a modal with "CANCEL / PURCHASE STAMPS" instead of Confirm — looks identical to a missing-Confirm failure. compose.mjs detects it and returns `insufficientStamps: true`; phaseSend leaves parts `pending` (auto-resume next cron after stamps purchased) and SMSes Dennis once per 24h. Stamp purchasing is being AUTOMATED (direction change 2026-08-18): recon of the purchase flow runs in phaseScan (`stamp_purchase_recon` state); the autobuy engine (`src/securus/stamps.mjs`, `/stamp-autobuy` endpoint) is guarded — disabled by default, low-water trigger, daily/weekly caps, every attempt logged + SMSed. The purchase click-path stays inert until recon-verified selectors are reviewed; never best-guess selectors in a purchase flow.

11. **Subject length cap (Oct 2026)**: Securus's compose silently refuses long subjects — all fields valid, recipient selected, but Send never enables. Longest subject ever accepted: 44 chars; a 58-char subject failed repeatedly. `safeSubject()` (send_queue.mjs) caps at 40 ASCII-safe chars; applied in queueOutboundParts and makeReplySubject.
12. **Attachment size (Oct 2026)**: the ~3MB 1536px PNGs Higgsfield returns keep Send disabled after upload (same silent-refusal mode as #11). attachImage downscales in-page (canvas → 1280px JPEG q0.85) before injecting. First verified attachment send: 2026-10-17 22:03 (capability guide to Sam). Attachments cost no extra stamp.
13. **Trust the Confirm click (Oct 2026)**: a sent-folder verification miss after a REAL send marks the part failed and the retry double-sends (Sam got MondaySession 7 twice). composeAndSend treats clicked-Confirm + compose-form-gone as sent even when the folder scan misses, and ambiguous failures (no modal / no Confirm button) check the sent folder before reporting failure. Nightly note: Securus is unreachable from the worker ~01:00–04:00 UTC (timeouts/resets); retries resume on the next cron.

14. **Attachments control is a toggle (Nov 2026)**: clicking "Attachments" while its panel is open closes it and removes the file input. Multi-attach clicks it only when no `input[type=file]` exists; the second file of the first live two-image send failed before this was known. Verified two attachments on one message 2026-11-07 (part #162).
15. **Long admin jobs must be chunked (Nov 2026)**: a fetch handler's `ctx.waitUntil` work is NOT kept alive for multi-minute jobs (a 40-call history replay produced zero rows), and a single synchronous request is cut at ~5 minutes with an empty body. Project upgrades run as short calls — `scripts/upgrade-project.sh` (history in chunks of 8 exchanges, consistency sweep one section per call, swept headings remembered in `system_state upgrade_swept_{contact}_{tag}`).
16. **Fact needles must be short (Nov 2026)**: the consistency sweep matches superseded VALUES in section bodies; prose-valued facts match forever (Monday looped 12 no-op patches on one section). Registry values are capped at 240 chars, needles at 48 chars / 6 words.

17. **Inbox is thread-ordered, not newest-first (Dec 2026)**: Securus lists the inbox by thread activity, so a new message can sit several rows below already-known ones. The scan's early-stop (two consecutive known rows) skipped three Nov 25 messages for ten days with nothing logged. The stop now never fires while unread rows (`isUnread`, row class `font-bold`) remain; `/inbox-recon` shows the inbox as the scan sees it. Securus shows the sender NO delivery/review status (`/sent-recon`) — "facility review" cannot be confirmed from our side.
19. **Daily attachment cap (Dec 2026)**: after 14 images went out in one evening (5+4+5 across three messages), every further send carrying ANY attachment opened an Error modal "You have reached the maximum number of attachments." (looked like a missing-Confirm failure; burned a retry per part). The cap is per day, not per message; the reset hour is not yet pinned down (first retry scheduled 09:00 UTC). compose.mjs returns `attachmentLimit: true`; phaseSend leaves the part pending, stops the phase and SMSes once per 24h. Plan image deliveries to Sam at ≤ ~14 attachments per day; prefer referring back to pictures already sent.

18. **Cron cycles are killed silently at ~15 min (Dec 2026)**: no log, no error, `last_check` simply never updates. One heavy generation (182K-char doc patch + state extraction) starved the send phase. `cronOrchestrator` now has a 13-min budget: already-queued parts are sent BEFORE generation, every phase gets a deadline, and work that will not fit is deferred to the next cycle with a `[budget]` log line.

## verified selectors (quick reference)

```
login:     input[type="email"], input[type="password"], button[type="submit"]
inbox:     a[href*="inbox"] from my-account, messages in <table>, td:nth-child(2) to open
read:      .message for body, p.font-bold for sender, messageId in URL params
compose:   select#select-inmate (sam=65651103), input[name="subject"], textarea#message
send:      button[type="submit"]:has-text("Send") → then button:has-text("Confirm") in modal
```

Full selector details in `src/securus/selectors.mjs`.

## contacts

- **SAMUEL MULLIKIN**: ID `65651103`, Colorado State Prison System, site `09420`
- **RICARDO CHALCHISEVILLA**: ID `67887839`, DOC `156419`, Spanish replies. Full feature set (web research, history, topic documents, images) with Spanish command aliases (Dec 2026): `CrearTema X` / `NuevoTema X` → makenew, `ActualizarTema X [N/M]` → makeupdate, `DocumentoCompleto X` → makefull, `Referencia: X`, `Imagen: …`; tags folded to ASCII. Spanish acknowledgments via `docAcknowledgment(..., language)`. Guide sent 2026-12-24 (`production/messages/2026-12-24-ricardo-guia-del-sistema.txt`).
- **DENISE PRESSON**: DOC `100721` — STAGED (not yet an approved Securus contact; auto-activates + sends welcome when she appears in the compose dropdown)

## user preferences

- never delete messages
- no co-author tags in git commits
- sam knows it's AI-augmented — fully autonomous, no approval step needed
- escalation rules: emergency/urgent messages trigger SMS to dennis instead of auto-reply
