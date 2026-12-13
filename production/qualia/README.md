# Qualia — production workspace (scene 1.03a testrun)

Config-only workspace for the Qualia graphic-novel panel pipeline. No runtime code lives
here: a runner (Claude with the Higgsfield MCP, following the `previs-to-panel` skill) reads
these files stage by stage, generates through Higgsfield, and writes ids back into
`registry.json` and the per-asset YAML. Humans (Sam, then Dennis's collaborator) approve at
the checkpoint named for each stage; nothing runs on an unreviewed output.

This folder will be split into its own repository, `usai-dns/qualia-production`, as soon as
that repo can be created. Until then it lives under `securus-loop/production/qualia/` and is
not wired into the worker.

## What is locked, and by whom

| Item | State | Source |
|---|---|---|
| Style 2c as the visual standard | locked by Sam 2026-12-05 ("Lock that in for now ... be sure it is all easily swapped") | `style/style.yaml` |
| Artist/franchise names out of prompts | skill rule applied; Sam's Briclot/Shinkawa/MTG wording rewritten descriptively | `style/style.yaml#rewrites` |
| Characters, props, sets as Higgsfield **Elements** (not Soul IDs) | Sam 2026-12-05 | `elements/**` |
| Four props with confirmed descriptions | Sam 2026-11-24 | `elements/props/*.yaml` |
| 41-panel DoP and timestamps | locked 2026-11-24/25 | `panels/1_03/*.yaml#dop_locked`, `#timestamp_sec` |
| Page 5 layout | locked by Sam 2026-11-24 | `sequence/scene_1_03.yaml` |
| Numbering rule X.YY.Z | locked by Sam 2026-11-24 | `sequence/scene_1_03.yaml` |
| Image model / resolution | `nano_banana_pro`, 2k (skill default; Sam made no per-panel model choice) | every panel file |
| Video / animation | **deferred** — keyframes captured as data only | `blocking/scene_1_03.yaml#camera_animations` |

Content rules that apply to every prompt: original characters only, no real-person
likeness (Sam's actor references are recorded as pull-list data, never attached to a
generation), facility-safe (no nudity, gore or weapons glorification — the reader views this
through a prison messaging system), no text or lettering in images, no blue tribal paint on
Simon, no modern technology in the shop.

## Directory map

```
production/qualia/
  README.md                      this file
  RUNBOOK.md                     exact MCP step order per panel + first-run plan
  registry.json                  one row per style / element / panel: status, ids, last_run (mirrors REGISTRY.md)
  REGISTRY.md                    the live run's own ledger (written by the runner, not by this config pass) — wins on any id
  style/style.yaml               locked style string, palette, texture/light rules, negatives, stage-01 test prompt
  elements/
    characters/{simon,reem,buho,essadi}.yaml   identity notes, element_id: null, T1 turnaround + T2 expression prompts
    props/{chain_hoist,water_hand_pump,mantle_clock,essadi_cane}.yaml   confirmed descriptions + T3 sheet prompts
    sets/{buho_shop,galley}.yaml               fixed geometry facts + T4 environment master prompts
  moodboard/moodboard.yaml       Sam's nine-step B.1 pipeline as ordered tasks with status
  blocking/scene_1_03.yaml       3D set in metres, mannequin colors, actor beats, 41 cameras, camera_animations (deferred)
  panels/1_03/1_03_NN.yaml       41 panel records (fields modeled on Sam's B.2.4.6.1 example)
  sequence/scene_1_03.yaml       ordered panels, timestamps, running totals, page layout shorthands, open flags
  renders/test-2026-12-13/       first three test renders + RESULTS.md (style test, Simon turnaround, shop master) — not approved
```

Tokens used inside prompts: `{{STYLE}}` expands to `style/style.yaml#style_string`;
`<<<name>>>` is an element referenced by name, which the runner resolves to the element's
`element_id` and sheet job ids; `{{TODO_sam:...}}` marks a fact Sam has not supplied. A
prompt that still contains `{{TODO_sam:` must not be run.

## How a runner consumes it, stage by stage

The stage numbers are the skill's. Each stage ends at a human checkpoint; the next stage does
not start until the checkpoint is passed and the result is registered.

| Stage | Reads | Produces | Human checkpoint |
|---|---|---|---|
| 01 Style lock | `style/style.yaml#style_lock_test` | one 16:9 2k test image, `registry.json` style row | Sam reviews the LOOK only (composition is not a revision reason); at most 2 revisions |
| 02 Character sheets | `elements/characters/*.yaml` | turnaround (T1) → expression sheet (T2, with the turnaround as `image_references`) → `elements_create` category `character`; write `element_id`, job ids | Sam approves each turnaround before the expression sheet, and the pair before the Element is created |
| 03 Prop sheets | `elements/props/*.yaml` | T3 three-view sheet → `elements_create` category `prop` | Sam ships or changes each sheet |
| 04 Set build | `elements/sets/*.yaml`, `blocking/scene_1_03.yaml#set` | T4 environment master → `environment` Element; 3D Jutsu project; master + top-plan renders | Sam confirms the geometry facts (bench sides, counter, shelves, hoist) on the gray renders |
| 05 Blocking | `blocking/scene_1_03.yaml#actors` | colored mannequins per beat; master render | Sam checks positions/facing/contacts |
| 06 Cameras | `blocking/scene_1_03.yaml#cameras` | 41 camera renders at 1280x720, each imported to Higgsfield; `references.blender_comp_ref.media_id` filled per panel | Sam approves the layouts (wrong framing is fixed here, never by the image model) |
| 07 Final art | `panels/1_03/1_03_NN.yaml` | one image per panel (`generate_image_batch` → `jobs_wait` → `show_generation_by_ids`), ≤ 5 references (layout first) | Sam picks ship / retry per panel; one targeted retry |
| 08 Review | each final vs its layout | annotations in the panel file (`notes`, `review`) | Sam's feedback kept verbatim |
| 09 Animation | `blocking/scene_1_03.yaml#camera_animations` | **deferred** — nothing runs; data only | — |

Panels run in sequence order (`sequence/scene_1_03.yaml#order`). A panel's
`references.prior_panels` (max 3) only count once those panels have an `approved_job_id`;
earlier in the run the sheets alone carry identity. The per-panel reference stack is: layout
media id first, then only the sheets of assets visible in that shot, five references in total
at most (the skill's tested ceiling).

## Storage plan

- **Configs**: this folder (git). Every id the runner learns goes into `registry.json` and the
  owning YAML in the same step that creates the asset.
- **Media**: one Higgsfield project for Qualia (`create_project`; its id goes in
  `registry.json#higgsfield_project_id`), with folders per stage. The 3D Jutsu project id lives
  in `blocking/scene_1_03.yaml` and the registry.
- **Exports**: approved finals and sheets are exported to R2 later (the securus-loop token has
  no R2 permission yet); until then the Higgsfield project is the store and
  `renders/` holds local test copies only.
- **Registry in D1**: securus-loop keeps a D1 registry (images / requests tables) for anything
  that is sent to Sam through Securus; `registry.json` here is the production source of truth,
  and the D1 row records the delivery.

## State on 2026-12-13

A live run has already created Elements for Simon, Reem, Essadi, the mantle clock, Essadi's
cane and the shop interior, a Higgsfield project, a 3D Jutsu set (revision 2) and v1 layouts
for 1.03.3 and 1.03.11 (ids in `REGISTRY.md`, mirrored into `registry.json` and the element
files with status `element_created_pending_sam_approval`). Buho, the chain hoist, the hand pump
and the Galley exteriors are not built. The live set's geometry differs from Sam's notes in a
few places (door wall, window count, master-camera facing); they are listed in
`blocking/scene_1_03.yaml#live_build_record.discrepancies_vs_spec` and need a call before
family-A panels are painted.

## Open questions for Sam (collected from the files)

The files mark every missing fact as `TODO(sam)`. The ones that block generation:

1. Character physicals for all four (age read, skin, eyes, hair, wardrobe) — Sam's framework
   parts 1/8–5/8 were not in the export, so only his i2 notes and the doc's behavioral
   descriptions are here.
2. 1.03.24: who slams the door — Essadi is still in frame in 1.03.30–1.03.35.
3. 1.03.11: Sam's example composition (Essadi over Simon's bench, slow zoom on the clock) vs
   the locked DoP (Reem close-up).
4. 1.03.5: the camera must face the front wall to see Essadi through a window, which puts
   Simon frame-right in that one shot.
5. Where the chain hoist hangs ("above Buho's workbench") and where the hand pump and the
   mantle clock rest at scene open.
6. Dialogue and Sam's A.7.1 action line for every panel except 1.03.11.
7. Page 1–4 and 6–7 layout shorthands are reconstructed from the ratio table; page 5 is locked.
8. Locked per-panel timestamps sum to 139 s, not the quoted "approximately 2 min 8 sec".
