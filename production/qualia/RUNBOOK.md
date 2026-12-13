# RUNBOOK — Qualia 1.03a on Higgsfield (Claude + MCP)

Tool names are the Higgsfield MCP tools available in this session (`elements_create`,
`generate_image`, `generate_image_batch`, `jobs_wait`, `show_generation_by_ids`,
`media_import_url`, `scene_builder_3d_*`, `register_result`, …). The skill text calls the
Elements tool `manage_reference_elements`; use `elements_create` / `elements_get` /
`elements_search` here. Read `get_preset_instructions {preset: "/3d-jutsu"}` once per session
before any 3D work and `{preset: "/character-sheet"}` before stage 02.

Hard rules (from the skill, tested):
- Element ids are registry handles only. A generation's `medias` must hold **sheet job ids or
  imported media ids**; an element id there fails the whole submission with 404 "Media input
  not found" (nothing charged). Identity mapping stays in the prompt text.
- At most **5** references per final (layout first). More and the layout stops holding.
- One style string, pasted verbatim (`{{STYLE}}` → `style/style.yaml#style_string`). One model
  per project: `nano_banana_pro` (reports as `nano_banana_2` in job status; record the served
  model). 2 credits per image; 3D Jutsu builds and renders cost 0.
- Never run a prompt that still contains `{{TODO_sam:`. Never invent an id. Update
  `registry.json` in the same step that creates an asset.
- Composition complaints route to stages 04–06 (geometry), never to the style string.

## One panel, step by step (stage 07 + 08)

Input: `panels/1_03/1_03_NN.yaml`. Precondition: `status` of every element in
`references.elements` is `approved` in `registry.json`, and `references.blender_comp_ref.media_id`
is set (stage 06 done for this camera).

1. **Resolve element ids and sheets.** For each name in `references.elements`, read
   `elements/**/<name>.yaml` → `element_id`, `turnaround_job_id` / `expression_job_id` /
   `sheet_job_id` / `master_job_id`. Replace every `<<<name>>>` in `image_prompt` with the
   element's display name plus "from its design sheet" (identity travels in text). Replace
   `{{STYLE}}` with the locked string. Abort if any `{{TODO_sam:` remains.
2. **Attach references** (`medias`, role `image_references`), in this order and ≤ 5 total:
   1. the layout render media id (`blender_comp_ref.media_id`) — always first;
   2. the turnaround job id of each character visible in the shot (expression sheet only if
      the shot is a close-up on that face and a slot is free);
   3. the sheet job id of each prop that is large in frame;
   4. the environment master job id **only if** the panel's `references.elements` lists
      `buho_shop` (the shot faces the same way as the master);
   5. an `approved_job_id` from `references.prior_panels` (newest first) while a slot is free.
   Drop from the bottom of this list to stay at 5.
3. **Generate.** `generate_image` (or `generate_image_batch` for several panels):
   `model: nano_banana_pro`, `aspect_ratio: snapped_aspect`, `resolution: 2k`,
   prompt from step 1, `medias` from step 2. Write the returned job id to the panel's `job_id`
   and `registry.json` (`status: generating`). Estimate with `estimate_image_cost` first when
   batching more than ~10.
4. **Wait.** `jobs_wait` with `timeout_seconds` ≤ 15, repeated until done; then one
   `show_generation_by_ids` for the batch (do not duplicate with `job_display`).
5. **Review flags** (stage 08) — compare against the layout and the panel file; log each as
   `YYYY-MM-DD [07] 1.03.NN: finding. Fix. Result. Status.` under `review` in the panel file:
   - viewpoint and crop match the layout; no object moved, added, removed, resized, re-aimed;
   - character count = `exactly N`; identity, facing, pose, contacts; Simon's hands rendered;
   - props present with the right count; no flat placeholder colors left; no gray geometry;
   - landmarks behind the camera absent (e.g. no windows in an entrance-facing wide);
   - light direction: front windows as key; Buho's face in shadow in 1.03.09;
   - style: painterly card-art texture, restrained palette, no lettering, no face paint;
   - facility-safe: no weapons, nudity, gore; no real-person likeness.
   Layout wrong → back to 04–06 and re-render the camera. Paint drift → one targeted retry
   of step 3 with the drift named in the prompt. Human (Sam) picks ship / change.
6. **Register the result.** On approval set `approved_job_id`, `status: approved`,
   `last_run: {date, job_id, served_model, credits}` in the panel file and `registry.json`;
   `register_result` / `attach_project_asset` into the Qualia project folder for the scene;
   append the job id to the delivery record in D1 when it is sent to Sam. Later panels may now
   list this panel in `prior_panels`.

## Sheet, element and set steps (stages 02–06), condensed

- **Character (02)**: `generate_image` T1 `turnaround_prompt` (16:9, 2k) → Sam approves →
  `generate_image` T2 `expression_prompt` (1:1) with `image_references: [turnaround job]` →
  Sam approves → `elements_create` `{category: character, name, medias: [{id: job, type:
  image_job}, …]}` → write `element_id`, job ids, `status: approved`. Optional hands sheet for
  Simon (`hands_sheet_prompt`).
- **Prop (03)**: T3 `sheet_prompt` (16:9) → on ghost shadows retry once with the contact-shadow
  language already in the prompt → `elements_create` category `prop`.
- **Environment (04)**: T4 `master_prompt` → `elements_create` category `environment`; note
  which wall it faces (`camera_faces`). Then `scene_builder_3d_create_project` once; loop
  `scene_builder_3d_get_project` → `scene_builder_3d_query_python` → `scene_builder_3d_run_python`
  (paste the skill's bpy helpers at the top of every run) → `scene_builder_3d_get_operation`.
  Build the shell from `blocking/scene_1_03.yaml#set`; render master + roof-hidden top plan;
  `scene_builder_3d_get_artifact` → `media_import_url` within 15 min; `show_medias` for Sam.
- **Blocking (05)**: mannequins with `figure(...)` in the colors from `#conventions`; one
  master render per beat Sam wants to check.
- **Cameras (06)**: set every `CAM_*` transform explicitly from `#cameras`, render ≤ 8 per
  run at 1280x720, import each render immediately and write its media id into the panel's
  `references.blender_comp_ref.media_id`. Family A panels (03, 07, 24, 37) share one transform.

## Live ids (2026-12-13, from REGISTRY.md)

Higgsfield media project `0b6cb418-c08e-4067-9189-675e1db7fc97`; 3D Jutsu set
`9ab42d19-e9a1-474f-816a-adc9c86898a8` (rev 2); Sam's #20 as style-reference media
`d529e2d9-712c-4987-a7c2-6d914fb6c2ea`. Element and sheet ids are in `registry.json` and the
element files. Check `REGISTRY.md` first on every resume; it is the runner's own ledger.

## First-run plan

Order and gates (each line waits for Sam's checkpoint before the next):

1. **Style lock** — `style/style.yaml#style_lock_test` (one image, 16:9, 2k). Previous test
   job `242a5f80-…` drifted toward clean digital illustration; the string now carries
   "visible brush texture and impasto highlights". Sam reviews the look only.
2. **Four character sheets** — Simon, Reem, Buho, Essadi: turnaround → expression → Element.
   Blocked until Sam fills the `{{TODO_sam:…}}` identity slots (skin, eyes, hair, wardrobe);
   the 2026-12-13 Simon turnaround test (`1ef4c312-…`) is a reference for the conversation,
   not an element source.
3. **Two sets** — `buho_shop` master (prior test `b7d7b7ed-…`: geometry good, lettering drift,
   hoist placement open) and the two `galley` facings (hill 21:9, street 3:4). Then the 3D
   Jutsu shop build, master + top plan.
4. **Four props** — chain hoist, water hand pump, mantle clock (+ opened-movement companion
   sheet), Essadi's cane.
5. **Blocking and cameras** for 1.03.01 only is not needed (exterior, no layout); for the
   shop, build the set and the family-A master camera first.
6. **Panel 1.03.01** — the first final: no layout, `galley` master + style reference, 21:9,
   no characters. Then 1.03.02, then the family-A master 1.03.03 (which anchors 07/24/37).

Budget note (skill timings): a new character ≈ 2 min, a set build 2–5 min, finals ≈ 10 min
per scene batch; roughly 60 % of image spend is reusable assets. Record every run's job ids,
served model, credits and Sam's verbatim feedback.

## Deferred

- Stage 09 animation / AniSup images: `blocking/scene_1_03.yaml#camera_animations` holds the
  clip-level keyframes; A.7.10 is clip-level, sequence assembly comes later. No video runs.
- Lip-sync: Option 1 (silent cinematic with text overlays) decided for the testrun; hook point
  noted, nothing built.
- Audio notes are kept in the panel files but deprioritized (Sam, i2 2/5).
