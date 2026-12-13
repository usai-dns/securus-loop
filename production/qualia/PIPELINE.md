# Qualia — the scene pipeline as MCP steps (executed 2026-12-13)

This is the chain that produced panel 1.03.11 and the 1.03.3 master. Every step
is a Higgsfield MCP call; the only "code" is the Blender Python that builds the
set, which the skill supplies. IDs are in `REGISTRY.md`.

```
MOODBOARD ──► STYLE STRING ──► CHARACTER Elements ─┐
                                PROP Elements ──────┤
                                LOCATION Element ───┼──► 3D SET + BLOCKING + CAMERA ──► LAYOUT RENDER
                                                    │                                        │
                                                    └──────────────── SCENE (final panel) ◄──┘
                                                                         │
                                                              REVIEW ──► next panel reuses everything
```

## 0. Containers (once per project)
| Need | MCP call | Result |
|---|---|---|
| media project for moodboard / sheets / panels | `create_project` | project + `folder_id`; pass `folder_id` on every generation |
| 3D set project | `scene_builder_3d_create_project` | `projectId`; read `/3d-jutsu` once with `get_preset_instructions` |

## 1. Moodboard (art-style consistency reference)
| Step | MCP call |
|---|---|
| put approved reference images into Higgsfield | `media_upload` → `curl PUT` → `media_confirm` (local files) or `media_import_url` (web) |
| keep them together | the media project above; mark keepers with `set_project_assets_review_status` |
| derive the style string | write 1–2 lines in plain terms from the board (no artist names); freeze after one test image |

Sam's approved #20 is in as media `d529e2d9-…`. Passing it as a 5th reference on a
final panel (variant B) warmed the palette toward it without breaking the layout: tested once, keep.

## 2. Character → Element with ID
| Step | MCP call | Notes |
|---|---|---|
| turnaround sheet (T1 template + identity) | `generate_image_batch` → `jobs_wait` | `nano_banana_pro`, 16:9, 2k |
| expression sheet (T2, turnaround as `image_references`) | `generate_image_batch` → `jobs_wait` | restate every face detail |
| create the Element | `elements_create` category `character`, `medias:[{id: job, type: image_job}, …]` | returns `element_id` |

## 3. Prop → Element with ID
Same as 2 with the T3 three-view sheet, `elements_create` category `prop`.

## 4. Location → Element with ID
T4 environment master → `elements_create` category `environment`. Write down which wall its camera faces; the 3D set is built to match it.

## 5. 3D set, blocking, cameras (free, no credits)
| Step | MCP call |
|---|---|
| read guards | `scene_builder_3d_get_project` (revision, sceneSequence) |
| build shell + landmarks + props + light rig + mannequins + cameras, render layouts | `scene_builder_3d_run_python` (skill helpers pasted at top; `artifacts.file(...).publish()` per render) |
| wait | `scene_builder_3d_get_operation` until `succeeded`, note `revisionAfter` |
| get the render | `scene_builder_3d_get_artifact` (signed URL, 15 min) |
| make the render usable as a reference | `media_import_url` immediately → `media_id` |
| show Dennis the scene | `scene_builder_3d_show_scene` once per committed revision |

Blocking colours: character 1 blue, 2 orange, 3 magenta, handheld prop green, set prop yellow.
Camera for a panel = Sam's DoP line turned into position → target → lens. Aspect: render the layout at the panel's ratio (1.03.11 is 4:5, 1024×1280).

## 6. Scene (final panel) from everything above
`generate_image_batch` with:
- `medias`: **layout media_id first**, then only the sheet **job IDs** of assets visible in the shot (≤ 5 total). Element IDs are registry handles and are rejected in `medias`.
- prompt: T5 — "first reference is a gray 3D layout of this exact shot, repaint that exact frame… do not move, add, remove, resize or re-aim anything", then each object's frame position in words + which colour maps to which sheet, light, the style string, negatives.
- previous panels as reference: add the previous panel's job ID as one of the ≤ 5 refs when the shot is the same setup (not yet tested here).

Then `jobs_wait` → one `show_generation_by_ids`.

## 7. Review
Compare final to layout: viewpoint, each character's position / scale / facing / identity, props, landmarks, light, style.
Layout wrong → fix stage 5 (free). Paint drift → one targeted retry of stage 6. Log it in `REGISTRY.md` annotations.

## What one scene cost today
- Images: style test 1, Simon T1+T2 2, Essadi 1, Reem 1, clock 1, cane 1, environment 1, finals 3 = **11 images, 22 credits**.
- 3D: 3 operations (build, mirror fix, master re-render), 0 credits.
- Wall-clock: about 25 minutes including two geometry fixes.

## Delivering to Sam
Finals live in Higgsfield (job IDs in the registry). To send one over Securus, it still has to be
pulled into the worker's `images` table and queued as an outbound part (the `/import-image` +
`/queue-outbound` endpoints are not built yet — GH #25 follow-up).
