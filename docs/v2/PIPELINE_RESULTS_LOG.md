# Pipeline results log — tracking image output quality over time

> Spec, 2026-12-11. Companion to `PIPELINE_COMPARISON.md` (what happened) and `SAM_PIPELINE_V1.md`
> (what Sam runs next). Nothing here is built; this is the design plus a retroactive seed of the 13
> existing TestRun images (ids 9–21) so the log starts with history rather than empty.

## 1. Why a separate record

Today the only trace of a generation is the `images` row (prompt, model, label, request_id, cost) and
whatever Sam says about it in a later message, which lands in the `messages` table as prose and, if
the state extractor notices, as a `project_state` fact capped at 240 characters. After six weeks and
fifteen Qualia images, a recorded verdict exists for four of them, and the two most important
verdicts ("so far off that something got mistranslated", "I especially liked the restrained color
palette") are not attached to an image id anywhere. Quality over time cannot be read from that.

The log answers three questions per generation: what was asked (stage, prompt, model, references the
prompt *claimed*), what came back (image ids), and what the human said (verbatim, decision, defects).
It is the system-side mirror of the per-run results log Sam fills in (`SAM_PIPELINE_V1.md` Stage 7)
and of the skill's annotation rule ("`YYYY-MM-DD [stage] shot: what happened. Fix. Result. Status.`").

## 2. What to record per generation

One row per **run**. A run is one `MakeImage` directive (one `requests` row of kind `image`) and its
output, including retries. A retry is a new run with `parent_run_id` set.

| field | type | source | notes |
|---|---|---|---|
| `id` | int | auto | run id; Sam references it as `run <id>` |
| `contact_id`, `project_tag` | text | request | `sam`, `qualia`; `project_tag` fixes the misfiling seen on image 10 (`rafdraft`) and 11–13 (`standalone`) |
| `stage` | enum | classifier (§5) or explicit | `style` · `character` · `prop` · `set` · `layout` · `panel` · `moodboard` · `diagram` · `other` |
| `subject` | text | classifier | registry name the run is about: `style.string`, `character.simon`, `prop.mantle_clock`, `set.shop`, `panel.1.03.07`; null if none |
| `request_id`, `inbound_id` | int | ledger | the directive and the message it came from |
| `label` | text | directive | Sam's label (`Style 2c`) |
| `sam_prompt` | text | directive | what Sam wrote, verbatim |
| `prompt_sent` | text | generation | the expanded prompt actually sent to the API (the `images.prompt` value) |
| `model_requested`, `model_used` | text | directive / registry | both, so silent fallbacks are visible (`seedream` → `soul`) |
| `references_claimed` | json | prompt text | names the prompt leaned on (`[reference 1.03.07 approved image]`, `@simon`); always empty on the worker today, which is the point of recording it |
| `image_ids` | json | generation | all outputs, retries included |
| `outbound_id` | int | send | message that carried the images; null if never sent (images 14–17) |
| `attached` | bool | send | whether Sam actually received it |
| `verdict_text` | text | Sam's message, verbatim | the sentence(s) about this run, untouched; may exceed 240 chars |
| `verdict_inbound_id` | int | message | where the verdict came from |
| `decision` | enum | parser | `ship` · `change` · `drop` · `none` |
| `change_request` | text | parser | the X in "change X" |
| `defects` | json | parser + reviewer | from the taxonomy in §3; each `{kind, note, by: 'sam'|'ai'}` |
| `ai_review` | text | GENERATE | one line the system writes after looking at the image (model-vision pass) before it ships — "two figures share one face" — so the footer never describes an image nobody looked at |
| `parent_run_id` | int | retry | chain |
| `created_at`, `verdict_at` | text | | the gap between them is Sam's review latency |

## 3. Defect taxonomy

Fixed vocabulary so counts are comparable over time. Each defect carries a free note.

| kind | means | examples from the existing set |
|---|---|---|
| `identity_drift` | a named character/prop does not match its sheet or its last appearance; or two figures meant to differ share a face | image 12: the two RPG heroes have one face |
| `placement_drift` | object not where the layout/prompt put it; wrong count; wrong viewpoint | image 13: six cells for five; image 10: numbering and panel geometry unrelated to the spec |
| `style_collapse` | output falls to a generic default or a different medium than the frozen string | image 17: photo-filtered engraving instead of brush ink; 14 saturated when "restrained" was asked |
| `anatomy` | hands, limbs, proportions, eyes | image 21: blank white eyes; 17: over-long legs, hidden feet |
| `text_artifact` | letters, signatures, labels, numbers the prompt did not ask for | image 13 pseudo-signature; 18 "WC"; 10 duplicate panel numbers |
| `prompt_ignored` | a stated instruction not honoured (composition, count, medium, palette) | 14–16/18–20: "same compositional instructions" as Style 2 ignored (single figures, not a five-cell board) |
| `model_fallback` | `model_used != model_requested` | images 6, 7 (Seedream/Flare → Soul) |
| `delivery` | never attached, attached twice, wrong project, truncated message | 14–17 generated but superseded by a duplicate cycle; 10 filed under `rafdraft`; only 1 of 2 promised layout images |

Severity is not a field; the decision column carries it.

## 4. Where it lives — recommendation: a `pipeline_runs` table

Two options were considered.

**A. `project_state` keys `pipeline.run.<id>.*`** — no migration, shows up in the State tab and in every
prompt's `<project_state>` block for free. Rejected as the primary store: values cap at 240 chars
(`MAX_VALUE_CHARS`), so verbatim verdicts and prompts truncate; a 41-panel run × 4 images would add
hundreds of keys to a block that is injected into every prompt under a 6,000-char cap; the supersede
semantics are wrong for an append-only log; and `qualia` is in `DEFAULT_NOSWEEP_TAGS`, so nothing
keeps derived facts consistent anyway.

**B. `pipeline_runs` table (recommended)** — one row per run as in §2, indexed on
`(contact_id, project_tag, stage)` and `(request_id)`; `image_ids` and `defects` as JSON text like
`send_queue.image_ids`. Keep **two** summary facts in `project_state` for prompt injection only:
`pipeline.last_run = {id, stage, subject, decision}` and `pipeline.open_changes = [run ids with
decision=change and no child]`, so the reply model knows what is awaiting a retry without reading the
table. The `<project_state>` assets list already names images; extend each entry with `run`, `stage`,
`decision` so the model stops re-describing pictures from their prompt.

Migration (append to the `/migrate` array; same tolerate-duplicate pattern as the others):

```sql
CREATE TABLE IF NOT EXISTS pipeline_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id TEXT NOT NULL, project_tag TEXT NOT NULL,
  stage TEXT NOT NULL, subject TEXT,
  request_id INTEGER, inbound_id INTEGER, label TEXT,
  sam_prompt TEXT, prompt_sent TEXT,
  model_requested TEXT, model_used TEXT,
  references_claimed TEXT, image_ids TEXT NOT NULL,
  outbound_id INTEGER, attached INTEGER DEFAULT 0,
  verdict_text TEXT, verdict_inbound_id INTEGER, verdict_at TEXT,
  decision TEXT DEFAULT 'none', change_request TEXT,
  defects TEXT, ai_review TEXT, parent_run_id INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_runs_project ON pipeline_runs(contact_id, project_tag, stage);
CREATE INDEX IF NOT EXISTS idx_runs_request ON pipeline_runs(request_id);
```

Write points: `runImageGeneration` inserts the row when the image is saved (one row per request,
appending to `image_ids` for batch siblings); `phaseSend` sets `outbound_id`/`attached` when the part
with those `image_ids` is confirmed sent; the verdict parser (§5) fills the verdict columns at SCAN.

Dashboard: a **Pipeline** tab per project — table of runs newest first (thumbnail, stage, subject,
model requested→used, decision, defects as chips, Sam's verdict in full), filters by stage and
defect, and two small counts at the top: decisions by stage (ship/change/drop/none) and defects by
kind over the last N runs. That is the "quality over time" view. Endpoint `/api/runs?contact=&tag=`.

## 5. Parsing Sam's verdicts automatically

Runs at SCAN, after request extraction, on every inbound tagged to a project that has runs with
`decision='none'` or `change` in the last 60 days.

1. **Prefilter (deterministic).** Candidate runs are those whose `label`, `subject`, `id` (as `run
   N`), or image label appear in the body as whole words, plus any run attached to the message this
   one is a reply to. Same approach as `mentionedTags` for documents. Also match Sam's log line
   format from `SAM_PIPELINE_V1.md`: `run <id> | <stage> | held: … | drifted: … | <decision>` — these
   are parsed without the LLM: regex on `^run (\d+)\s*\|`, decision = last pipe field, `held`/`drifted`
   captured into `defects` notes with `by: 'sam'`.
2. **Resolver (LLM, conservative).** For free-prose reviews, one call with the candidate runs (id,
   label, stage, one-line `ai_review`) and the message; it returns only settled statements:
   `{run_id, verdict_text (verbatim span), decision, change_request, defects:[kind]}`. Rules: quote,
   never paraphrase; `decision` only when Sam's words settle it ("Lets run with the Style 2c" → ship;
   "the colors are too rich" with a new ask → change; "so far off" → drop); questions and future
   plans are not verdicts; a mention that is not an evaluation ("in the image you sent for this") is
   ignored unless an evaluation follows in the same sentence. Same conservatism as
   `resolveReferences` — a false match writes a wrong verdict into the record forever.
3. **Apply.** Set verdict columns; if `decision='change'` and the next cycle generates a retry for the
   same subject, link it with `parent_run_id`. Reconciliation (§14 of V2_ARCHITECTURE) adds a check:
   a run with `decision='change'` and no child after two cycles becomes a `followup` request.
4. **Ambiguity.** If a label matches more than one run (Style 2c exists twice: 16 and 20), prefer the
   run whose images were `attached` to the message Sam is replying to; if still ambiguous, record the
   verdict on both with `defects: [{kind:'delivery', note:'ambiguous — duplicate generation'}]`.

Everything Sam writes is stored verbatim; the parser only adds structure beside it.

## 6. Seed — the 13 existing TestRun images, logged retroactively

Verdicts are Sam's exact words from the thread. `decision: none` means he never said; `ai` defects
are from the 2026-12-11 review of the files. Images 6 and 7 (Nov 2 S&W tests, pre-TestRun) are
included as context rows because their `model_fallback`/`delivery` defects are part of the record.

```json
[
  {"id": 1, "image_ids": [6], "created_at": "2026-11-02 22:04", "stage": "style", "subject": "style.saga", "label": "Saga3", "request_id": null, "inbound_id": 497, "outbound_id": 508, "attached": true,
   "model_requested": "gpt-image", "model_used": "soul",
   "sam_prompt": "Graphic novel illustration, Fiona Staples Saga aesthetic - an elderly woman seated at the edge of a river … (Run this prompt on GPT Image 2.5 Flare)",
   "verdict_text": null, "decision": "none",
   "defects": [{"kind": "model_fallback", "note": "reply said 'Running that now' on Flare; rendered on Soul", "by": "ai"}],
   "ai_review": "elderly woman on a rock by a teal river, flat fills, age in face; matches prompt"},

  {"id": 2, "image_ids": [7], "created_at": "2026-11-02 23:03", "stage": "style", "subject": "style.saga", "label": "Saga2", "request_id": null, "inbound_id": 498, "outbound_id": 509, "attached": true,
   "model_requested": "seedream", "model_used": "soul",
   "sam_prompt": "Graphic novel illustration, Fiona Staples Saga aesthetic - a figure pressed against a wall in a narrow urban alleyway … (Run this prompt on Seedream 5.0)",
   "verdict_text": null, "decision": "none",
   "defects": [{"kind": "model_fallback", "note": "Seedream requested; Soul used", "by": "ai"},
               {"kind": "delivery", "note": "#509 says 'I ran the Wytches2 prompt … image is attached'; attached image is Saga2. Wytches2 never generated.", "by": "ai"}],
   "ai_review": "man crouched against red brick peering round corner, fire escapes behind, flat cel fills; matches Saga2 prompt"},

  {"id": 3, "image_ids": [9], "created_at": "2026-11-09 05:02", "stage": "moodboard", "subject": "style.saga_moodboard", "label": "Saga graphic novel moodboard for scene 1.03a", "request_id": 3, "inbound_id": 525, "outbound_id": 526, "attached": true,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "I also would like to use a moodboard built with a bunch of images from the Saga graphic novel - can you put that together for me?",
   "verdict_text": "Lets iterate the moodboards again before we make a decision. I am most drawn to Style 2: MTG/RPG, but the colors are too rich.", "verdict_inbound_id": 566, "decision": "drop",
   "defects": [{"kind": "placement_drift", "note": "two near-duplicate market cells; armoured figure reads as a mannequin", "by": "ai"},
               {"kind": "delivery", "note": "reply promised '[Moodboard: Saga]' syntax the worker cannot act on", "by": "ai"}],
   "ai_review": "8-cell collage, jewel palette on paper, coherent; usable as a look reference, unusable as a reference input"},

  {"id": 4, "image_ids": [10], "created_at": "2026-11-20 18:11", "stage": "diagram", "subject": "layout.pages_1_4", "label": "Rafdraft image", "request_id": 40, "inbound_id": 535, "outbound_id": 544, "attached": true,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "MakeImage of the first four pages, showing what they will look like with just empty frames instead of the images - thats one image with four pages on it. In the center of each frame should be the corresponding number of the panel it represents.",
   "verdict_text": "Something went wrong with the image you generated which was supposed to show the layout of the panels on each of the pages. It is so far off that something got mistranslated somewhere. For now we will move forward as is because we have not yet built the workflow that puts the images into Affinity Publisher, but you did assign the panels their ratios at least.", "verdict_inbound_id": 567, "decision": "drop",
   "defects": [{"kind": "prompt_ignored", "note": "expanded prompt described 15 generic panels, not Sam's 24-panel pages 1-4", "by": "ai"},
               {"kind": "placement_drift", "note": "diamond and diagonal slashes; grids unrelated to the spec", "by": "ai"},
               {"kind": "text_artifact", "note": "numbers duplicated (three panels labelled 1; '5 / 1 3 2')", "by": "ai"},
               {"kind": "delivery", "note": "filed under project rafdraft; only 1 of 2 promised images (pages 5-7 never made)", "by": "ai"}],
   "ai_review": "four page mock-ups with nonsense numbering; a layout diagram is outside what Soul can do from text"},

  {"id": 5, "image_ids": [11], "created_at": "2026-11-20 19:02", "stage": "moodboard", "subject": "style.option_1", "label": "Style 1 moodboard – guerrilla documentary", "request_id": 24, "inbound_id": null, "outbound_id": null, "attached": true,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "(Testrun Set Up 1/8-5/8, B.1.1 — not in extract)",
   "verdict_text": "I am most drawn to Style 2: MTG/RPG, but the colors are too rich.", "verdict_inbound_id": 566, "decision": "drop",
   "defects": [{"kind": "delivery", "note": "project_tag standalone — invisible to the Qualia asset list", "by": "ai"}],
   "ai_review": "5-cell ochre/black ink collage; coherent; spacecraft reads as a lantern"},

  {"id": 6, "image_ids": [12], "created_at": "2026-11-20 19:03", "stage": "moodboard", "subject": "style.option_2", "label": "Style 2 moodboard – Magic the Gathering RPG", "request_id": 25, "inbound_id": null, "outbound_id": null, "attached": true,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "(Testrun Set Up 1/8-5/8, B.1.1 — not in extract)",
   "verdict_text": "I am most drawn to Style 2: MTG/RPG, but the colors are too rich. I want to run three new style designs using this Style 2 as the basis.", "verdict_inbound_id": 566, "decision": "change", "change_request": "restrained baseline palette; same compositional instructions; three variants 2a/2b/2c",
   "defects": [{"kind": "identity_drift", "note": "the two RPG heroes share one face", "by": "ai"},
               {"kind": "prompt_ignored", "note": "eye cell carries stage make-up not asked for", "by": "ai"},
               {"kind": "style_collapse", "note": "too saturated", "by": "sam"},
               {"kind": "delivery", "note": "project_tag standalone", "by": "ai"}],
   "ai_review": "5-cell jewel-saturated collage; two heroes identical; decorative filigree frame on one cell"},

  {"id": 7, "image_ids": [13], "created_at": "2026-11-20 19:04", "stage": "moodboard", "subject": "style.option_3", "label": "Style 3 moodboard – painterly noir sci-fi", "request_id": 26, "inbound_id": null, "outbound_id": null, "attached": true,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "(Testrun Set Up 1/8-5/8, B.1.1 — not in extract)",
   "verdict_text": null, "decision": "none",
   "defects": [{"kind": "placement_drift", "note": "six cells for five asked; two spacecraft", "by": "ai"},
               {"kind": "text_artifact", "note": "scrawled pseudo-signature bottom right", "by": "ai"},
               {"kind": "delivery", "note": "project_tag standalone", "by": "ai"}],
   "ai_review": "muted painterly collage, strongest tonal register of the three; faces smeared in the two-shot"},

  {"id": 8, "image_ids": [14], "created_at": "2026-11-24 23:13", "stage": "style", "subject": "style.option_2a", "label": "Style 2a", "request_id": 56, "inbound_id": 566, "outbound_id": null, "attached": false,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "Graphic novel illustration panel in the style of Magic: The Gathering, RPG character aesthetic, painterly with expressive mark making that emphasizes emotional truth over photographic accuracy.",
   "verdict_text": null, "decision": "none",
   "defects": [{"kind": "delivery", "note": "generated by the first of two cycles on request 56; superseded by image 18", "by": "ai"},
               {"kind": "prompt_ignored", "note": "'same compositional instructions' as Style 2 not applied — single figure, not a five-cell board; palette not restrained", "by": "ai"}],
   "ai_review": "robed man, head back, hands raised at sunset; impasto; attractive but off-brief"},

  {"id": 9, "image_ids": [15], "created_at": "2026-11-24 23:13", "stage": "style", "subject": "style.option_2b", "label": "Style 2b", "request_id": 57, "inbound_id": 566, "outbound_id": null, "attached": false,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "Graphic novel illustration panel in the style of Magic: The Gathering, RPG character aesthetic with natural imperfections and tactile density, painterly but graphic with bold line work that is gritty and readable.",
   "verdict_text": null, "decision": "none",
   "defects": [{"kind": "delivery", "note": "superseded by image 19", "by": "ai"},
               {"kind": "prompt_ignored", "note": "single figure, not the Style 2 board composition", "by": "ai"},
               {"kind": "anatomy", "note": "right hand holds an unreadable object", "by": "ai"}],
   "ai_review": "scarred warrior in leather armour under a stone arch; strong ink edges; fits its own prompt"},

  {"id": 10, "image_ids": [16], "created_at": "2026-11-24 23:14", "stage": "style", "subject": "style.option_2c", "label": "Style 2c", "request_id": 58, "inbound_id": 566, "outbound_id": null, "attached": false,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "Graphic novel illustration in the style of Magic: The Gathering, RPG character aesthetic with a fine art painterly quality applied to sequential art.",
   "verdict_text": "Lets run with the Style 2c Moodboard that is based off of the Jim Murray art style. In the image you sent for this, I especially liked the restrained color palette - it could easily be modified for different registers later.", "verdict_inbound_id": 591, "decision": "ship",
   "defects": [{"kind": "delivery", "note": "ambiguous — duplicate generation; the attached 2c was most likely image 20", "by": "ai"},
               {"kind": "prompt_ignored", "note": "expanded prompt names Aleksi Briclot / Yoji Shinkawa, not Jim Murray; not the Style 2 board composition", "by": "ai"}],
   "ai_review": "young woman, auburn hair, iridescent green jacket, dark painterly ground; strong face"},

  {"id": 11, "image_ids": [17], "created_at": "2026-11-24 23:15", "stage": "style", "subject": "style.option_4", "label": "Style 4", "request_id": 59, "inbound_id": 566, "outbound_id": null, "attached": false,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "Graphic novel illustration in the style of the Walking Dead. (Add in whatever addition descriptive text is necessary to achieve this art style)",
   "verdict_text": null, "decision": "none",
   "defects": [{"kind": "delivery", "note": "superseded by image 21", "by": "ai"},
               {"kind": "style_collapse", "note": "photo-filtered engraving rather than brush ink; grey gradient sky", "by": "ai"},
               {"kind": "anatomy", "note": "legs over-long, feet hidden, face tiny", "by": "ai"}],
   "ai_review": "B&W man on a planter wall in an overgrown lot with a shopping cart"},

  {"id": 12, "image_ids": [18], "created_at": "2026-11-25 00:02", "stage": "style", "subject": "style.option_2a", "label": "Style 2a", "request_id": 56, "inbound_id": 566, "outbound_id": 571, "attached": true, "parent_run_id": 8,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "(same as run 8)",
   "verdict_text": null, "decision": "none",
   "defects": [{"kind": "text_artifact", "note": "red 'WC' signature bottom right", "by": "ai"},
               {"kind": "prompt_ignored", "note": "not the Style 2 board composition; #571 described it as 'interior shop scene, three-character arrangement' — it is not", "by": "ai"},
               {"kind": "anatomy", "note": "pose under the oversized cloak ambiguous", "by": "ai"}],
   "ai_review": "figure in an enormous rose cloak kneeling in a ruined library; better than 14 on composition and brief"},

  {"id": 13, "image_ids": [19], "created_at": "2026-11-25 00:02", "stage": "style", "subject": "style.option_2b", "label": "Style 2b", "request_id": 57, "inbound_id": 566, "outbound_id": 571, "attached": true, "parent_run_id": 9,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "(same as run 9)",
   "verdict_text": null, "decision": "none",
   "defects": [{"kind": "prompt_ignored", "note": "not the Style 2 board composition", "by": "ai"}],
   "ai_review": "hooded man under a weathered arch, muted teal/ochre, cleanest line work of the set; most graphic-novel-like of all 15"},

  {"id": 14, "image_ids": [20], "created_at": "2026-11-25 00:03", "stage": "style", "subject": "style.option_2c", "label": "Style 2c", "request_id": 58, "inbound_id": 566, "outbound_id": 571, "attached": true, "parent_run_id": 10,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "(same as run 10)",
   "verdict_text": "Lets run with the Style 2c Moodboard that is based off of the Jim Murray art style. In the image you sent for this, I especially liked the restrained color palette - it could easily be modified for different registers later. Lock that in for now, though we may run iterations of this workflow with other art styles, so be sure it is all easily swapped.", "verdict_inbound_id": 591, "verdict_at": "2026-12-05 21:02", "decision": "ship",
   "defects": [{"kind": "prompt_ignored", "note": "expanded prompt names Briclot/Shinkawa; the style block later written names Jim Murray and has never been rendered", "by": "ai"},
               {"kind": "delivery", "note": "ambiguous with image 16 (same label); verdict recorded on both", "by": "ai"}],
   "ai_review": "young woman three-quarter, amber key / violet fill exactly as prompted; strongest face in the set; a portrait, not a scene sample"},

  {"id": 15, "image_ids": [21], "created_at": "2026-11-25 00:03", "stage": "style", "subject": "style.option_4", "label": "Style 4", "request_id": 59, "inbound_id": 566, "outbound_id": 571, "attached": true, "parent_run_id": 11,
   "model_requested": "soul", "model_used": "soul",
   "sam_prompt": "(same as run 11)",
   "verdict_text": null, "decision": "none",
   "defects": [{"kind": "anatomy", "note": "eyes blank/white — reads as a zombie; fists clenched oddly", "by": "ai"}],
   "ai_review": "B&W brush ink, bearded man on a cracked road past an abandoned van; much closer to comic ink than 17"}
]
```

Counts from the seed (runs 3–15, the thirteen TestRun images): decisions — ship 2 (both the same
label), change 1, drop 3, none 7; defects — delivery 10, prompt_ignored 8, anatomy 4,
placement_drift 3, text_artifact 3, style_collapse 2, identity_drift 1, model_fallback 0 (2 in the
pre-TestRun rows). The pattern to watch when Tier 1 starts: `prompt_ignored` and `delivery` dominate
because the pipeline has not yet asked the model anything hard; `identity_drift` and
`placement_drift` are the counts that should rise once a character is drawn twice, and the counts the
panel studio is meant to bring back down.
