# Test run — 2026-12-13 (v1 first renders)

Purpose: see what the locked style block, a character turnaround and an
environment master look like through the Higgsfield MCP before building
Elements. No video. No Soul IDs. Artist names removed from Sam's Style 2c
prompt (skill rule) and replaced with descriptive language.

| # | File | Job id | Requested model | Served model | Size | Aspect |
|---|------|--------|-----------------|--------------|------|--------|
| 1 | 01_style_lock_test.png | 242a5f80-cb8d-43c9-9fc4-8ab9ef3d92a5 | nano_banana_pro | nano_banana_2 | 2752×1536 | 16:9 |
| 2 | 02_simon_turnaround.png | 1ef4c312-ebb4-41ab-8cdb-ebe6825bd60a | nano_banana_pro | nano_banana_2 | 2752×1536 | 16:9 |
| 3 | 03_buho_shop_master.png | b7d7b7ed-7ec2-4a84-8893-f65a120fbdd9 | nano_banana_pro | nano_banana_2 | 2752×1536 | 16:9 |

Note: the MCP reports `nano_banana_2` as the served model even though
`nano_banana_pro` was requested. Record the served model on every run; the
catalog may alias `nano_banana_pro` to the 2.x line now.

## Observations (defect taxonomy from docs/v2/PIPELINE_RESULTS_LOG.md)

### 1 — Style-lock test (Simon at bench with calipers)
- Palette lands: amber window light, violet/charcoal shadow side, teal in the
  machinery on the right. Hands are detailed and read "nimble but strong".
  Focused, reverent attention on the gear — matches Sam's note.
- Drift: reads as a clean digital illustration with a sketchy border rather
  than the oil-painting / collectible-card texture of image #20. Less
  chiaroscuro than #20. Add explicit "visible brush texture, impasto
  highlights, no clean vector lines" language to the style block for the
  next pass, or attach #20 as a style reference once it is imported as media.
- No face paint, no markings. Facility-safe.

### 2 — Simon turnaround (front / three-quarter / profile / back)
- Four views, same proportions and costume, neutral grey, even light. Usable
  as the source sheet for the Simon Element.
- Drift: style flattens toward a cel/cartoon finish (expected on turnaround
  sheets; the Element carries identity, the panel prompt carries style).
  Face is generic-pleasant; needs Sam's call on age read (looks ~20) and
  whether the hair should be curlier (test 1 gave him tighter curls).
- Hands visible in all four views but not emphasized. Next sheet: add a
  hands close-up strip or a separate "hands sheet" Element.

### 3 — Buho's shop environment master (no people)
- Every locked geometry fact is present: two very different workbenches on
  opposite walls (left hyper-organized with labeled rows, right cluttered
  around a vise), plank door with brass bell above it, large front windows as
  the primary light, counter and tall shelving in the depth, chain hoist from
  a ceiling beam, bare-iron pitcher hand pump, brass mantle clock on a shelf.
- Drift: tiny gibberish lettering on the tool-board labels (model habit;
  keep "no lettering" in the prompt, or crop/inpaint). Hoist hangs over open
  floor; the confirmed prop description puts it centered over Buho's bench.
- Strong candidate for the recurring background reference once Sam picks
  which bench is Simon's (DoP puts Simon frame-left, Reem frame-right in
  1.03.3/1.03.7; this render has the organized bench on the left).

## Open for Sam
1. Which workbench is Simon's — the organized one or the cluttered one?
2. Approve the turnaround as the Simon Element source, or give corrections
   (hair, age, build, clothing) before the Element is created.
3. Confirm the style direction: painterly card-art texture (push harder
   toward #20) vs. the cleaner finish of test 1.
