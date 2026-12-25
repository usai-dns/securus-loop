# Qualia — production registry (previs-to-panel)

Every ID below came from a tool result. Never invent one. Update this file in the
same step that creates an asset.

## Style (stage 01) — PENDING APPROVAL
Style string (paste verbatim into every image prompt):

> graphic novel illustration with the finish of premium collectible fantasy card art: oil-painting texture with visible brush strokes, no hard ink outlines, forms built from light and color, faces and hands tightly detailed while edges loosen into gestural strokes, dramatic chiaroscuro with warm amber key light and cool violet-teal shadow, palette of amber, charcoal, teal, violet and gold, grounded realistic anatomy

- Derived from Sam's approved "Style 2c" (securus-loop image #20), artist names removed per skill rule.
- Model: `nano_banana_pro` (reports as `nano_banana_2` in job status), 2k. One model per project.
- Style-lock test image: job `242a5f80-cb8d-43c9-9fc4-8ab9ef3d92a5` (16:9).
- Moodboard / style reference media (Sam's #20 imported): media `d529e2d9-712c-4987-a7c2-6d914fb6c2ea`.

## Higgsfield containers
- Media project (moodboard, sheets, panels): `0b6cb418-c08e-4067-9189-675e1db7fc97` (workspace `6bb07e58-3a54-465d-a4f4-60c5e62e2392`)
- 3D Jutsu set project: `9ab42d19-e9a1-474f-816a-adc9c86898a8` — https://higgsfield.ai/3d-jutsu/9ab42d19-e9a1-474f-816a-adc9c86898a8

## Elements (stages 02–04)
| Asset | Category | Element ID | Sheet job IDs (use THESE in `medias`, never the Element ID) |
|---|---|---|---|
| Simon | character | `76cbcda0-e1d5-498a-bed7-3ee32b75466c` | turnaround `1ef4c312-ebb4-41ab-8cdb-ebe6825bd60a`, expressions `d9695d21-a110-41d3-af13-368bc8c97e95` |
| Essadi | character | `da86a91b-31d7-4fbd-ab72-393876fd120c` | turnaround `3a34a3f5-496a-4987-b5a2-c7f4fde65b53` |
| Reem | character | `e282063a-c476-4925-9ba3-efc5f4849ceb` | turnaround `ddbd344a-b273-4673-ab0f-1eb7f976a364` |
| Mantle Clock | prop | `7eed095d-140b-4238-879b-fe9b8fc56cc7` | sheet `0db2de6b-f586-4ac3-90c4-b73f8b345bac` |
| Essadi's Cane | prop | `9430627d-cec0-425f-b2ec-a2d91db093ad` | sheet `df3ec552-c780-4f03-9d12-8b1ac86d1a3d` |
| Buho's Shop (interior master) | environment | `3489be37-5cd1-41e8-907d-b58b788a1808` | master `b7d7b7ed-7ec2-4a84-8893-f65a120fbdd9` (camera faces the front windows) |

Not built yet: Buho (character), chain hoist, water hand pump (props), Galley exterior (environment).

Heights: Simon 1.78 m, Reem 1.78 m, Essadi 1.68 m. Buho TODO.

## Set record — Buho's shop (3D Jutsu)
Metres, Z up. Origin on the floor at the centre of the FRONT wall (three windows). +Y into the shop. Room X -4..4, Y 0..9, beams Z 3.0.
- Front wall Y=0: three windows (X -2.4, 0, 2.4; 1.4 wide, sill 0.9, top 2.4), emissive panes + Sun from outside.
- Door with bell: +X wall at Y 1.3 (bell at Z 2.35). [after v2 mirror]
- Simon's bench (hyper-organized, tool wall): +X wall, Y 3.0–6.6, top 0.9. Simon's stool at (3.0, 4.75). [decision for Sam: organized bench = Simon]
- Reem's bench (cluttered, vise): -X wall, Y 3.0–6.6, top 0.9.
- Buho's central work table (0, 4.5), 1.6×0.9×0.9, chain hoist above it from the Y 4.5 beam, hook at Z 1.5.
- Water hand pump at (-1.7, 5.9). Counter at (-0.6, 7.0). Back-wall shelving Y 8.75, 6 m wide, 2.4 high.
- Mantle clock (yellow set-prop mannequin) on Simon's bench under his hands, ~(3.5, 5.0, 0.9), dial faces -X into the room.
- Invented geometry: beams, pier widths, counter position, stool. Observed from Sam's notes: two opposite benches, door+bell, windows as key light, hoist, pump, clock, box-wrench sign (exterior, not modelled).

Mannequin colours: Simon blue, Essadi orange, Reem magenta, cane green (handheld), clock yellow (set prop).

## Cameras (stage 06)
| Camera | Shot | Position → target, lens | Layout media ID |
|---|---|---|---|
| CAM_01_master_wide_1_03_3 | 1.03.3 wide master, faces front windows like the environment Element | v1 (0.3, 8.3, 1.6)→(-0.1, 3.0, 1.1) 20 mm; v2 mirrored (-0.3, 8.3, 1.6)→(0.1, 3.0, 1.1) | v1 `1ab4f13e-fb04-4186-9048-e0906019b95d` |
| CAM_11_mid_1_03_11 | 1.03.11 mid-shot along Simon's bench, Essadi leaning over it, 4:5 | v1 (-2.35, 7.1, 1.5)→(-3.25, 4.4, 1.0) 35 mm f/2; v2 (2.3, 7.2, 1.62)→(3.25, 4.75, 0.98) | v1 `573d4e95-e91d-42e6-a96a-0e9c964c0140` |
| CAM_00_top_plan | ortho top plan, scale 10.5 | (0, 4.5, 14) | — |

Layout media (v2/v3, the ones used for finals): CAM_11 rev 2 `4328b60d-309d-4b12-88e9-a81dda4765be`; CAM_01 rev 2 (with Essadi) `899fce17-a6e5-42b4-a76f-8fb46eb42b91`; CAM_01 rev 3 (Essadi hidden, correct for 1.03.3) `8d6742de-a6c3-463e-aeb5-4d6dbea46897`.

Revisions: rev 1 = build + block v1 (op `build-buho-shop-set-and-block-1-03-v1`); rev 2 = mirror X + clock move (op `mirror-set-x-move-clock-rerender-v2`); rev 3 = master render without Essadi (op `render-master-1-03-3-without-essadi-v3`).

## Panels (stage 07)
| Panel | Layout media | Refs (≤5, in order) | Final job | Status |
|---|---|---|---|---|
| 1.03.11 A | `4328b60d-…` | layout, Simon turnaround, Essadi turnaround, clock sheet, cane sheet | `ca5116df-4a04-44ec-b4ea-0ba4659b1d4c` | needs Sam/Dennis review |
| 1.03.11 B | `4328b60d-…` | layout, Simon turnaround, Essadi turnaround, clock sheet, style ref #20 | `71f401ae-67ca-4aa3-8679-0605cbd49a8e` | needs Sam/Dennis review |
| 1.03.3 master | `8d6742de-…` | layout, Simon turnaround, Reem turnaround, environment master | `46dd0f59-53de-4bb6-a9bd-516859750f2e` | needs Sam/Dennis review |

Review (stage 08, my pass): all three held the layout exactly (viewpoint, positions, scale, facing). 1.03.11: Simon and Essadi match their sheets, clock matches, cane matches in A (burl + ferrule) and reads generic in B; Essadi stands straighter than "leaning heavily" in both (mannequin lean was mild: fix in blocking, not prompt). 1.03.3: every landmark present; Reem out of frame at this lens, so not painted; small tool-board items are generic, no lettering.

## Annotations
- 2026-12-13 [01] Style test ran before the string was frozen; palette held, texture read cleaner than #20. Decision: keep string, pass #20 as a style reference on the first final to test "style frame compounds" (skill: untested idea). Status: open.
- 2026-12-13 [02] Simon expression sheet came back as a 5×2 grid instead of 3×3; identity consistent across all ten; accepted.
- 2026-12-13 [04] v1 built the organized bench and door on -X; environment Element shows them screen-left when facing the windows, i.e. +X. Fixed by mirroring the set (parent empty, scale -1 on X), cameras re-placed by hand. Lesson: derive wall sides from the environment master BEFORE building.
- 2026-12-13 [05] v1 CAM_11: Simon's head occluded the clock. Fixed by moving the clock under his hands (+0.65 m along the bench) and raising the camera 12 cm. Geometry fix, no prompt change.

## Delivered to Sam
- 2026-12-15 — "Qualia pipeline v1 - 1/2" (outbound #618): overview + steps; attached worker images 22–26 (Simon, Essadi, Reem turnarounds; clock and cane sheets). "2/2" (outbound #619): questions 1–8; attached 27–30 (blocking stills for 1.03.11 and 1.03.3, finals 1.03.11 A and 1.03.3). Text in `messages/2026-12-15-pipeline-v1-to-sam.md`. Studio images enter the worker via `POST /import-image`, attach via `POST /send-to/{contact}` with `imageIds`.
- 2026-12-15 — asset series "Qualia assets N/5" (queue 220–224). 1/5 setting 3D model SENT (outbound in sent folder 08:33 PM; images 31 top plan, 32 master rev2, 27 mid layout, 28 master rev3, 33 painted shop). 2/5 Simon (34 expressions, 35 style test), 3/5 Essadi+cane (text, refers to #618 pictures), 4/5 Reem+clock (text), 5/5 finals (36 panel B) were held by the Securus daily attachment cap (hit after 14 images), slimmed to new images only, and then SENT on 2026-12-15: 3/5, 4/5, 5/5 at 14:04 UTC (outbound #621–#623), 2/5 at 17:02 UTC (outbound #624, after one "Attachments control missing" failure at 14:03). So the cap had cleared by 14:00 UTC; the 09:00 UTC cron did not deliver them. Texts in `messages/2026-12-15-assets-*.txt`.

## Rerun of Sam's 12-17 corrections — 2026-12-25
Why: the worker's generic reply pipeline auto-answered Sam's 12-17 (1/2)+(2/2) on 12-17 (outbound #632/#633) with four nonsense images (prompts were the model's own "I need more information" text, worker images 37–40), four off-style Soul images (41–44), a false "5 per message, not daily" cap claim and a false "shop rebuilt" claim. Sam asked for a clean rerun on 12-22 (#647). The Qualia document was NOT modified by those replies (last version still 13 / 2026-11-24).

Elements (updated in place, same IDs):
| Asset | Element ID | Sheets now |
|---|---|---|
| Simon (age 10, East Asian + white) | `76cbcda0-e1d5-498a-bed7-3ee32b75466c` | turnaround `8aec0753-fdb3-4016-b74e-c56322dca850`, expressions `c1b29f7b-3700-4f65-a5c7-647db9b69090` |
| Reem (brother, same heritage) | `e282063a-c476-4925-9ba3-efc5f4849ceb` | turnaround `2a71c08c-146d-4dce-8897-526e216b1c43` |
| Essadi (Middle Eastern, agrarian, wild hair) + cane in-sheet | `da86a91b-31d7-4fbd-ab72-393876fd120c` | turnaround+cane `dc7043f3-0baf-4ef4-bb3f-bbefba24ae82` |
| Buho (NEW) | `539c0f82-6438-48ac-b8d2-f539d096e330` | turnaround `30aa2352-69fa-43b0-bf14-2e0a0b3c1bdf` |
| Buho's shop master v2 (repainted from the set camera) | `3489be37-5cd1-41e8-907d-b58b788a1808` | master `1b71d117-3106-4431-90d2-60368d7889ba` |

3D set: rev 4 (op `sam-12-17-set-corrections-v4b`): door centred at X=0 with window, two 2.4×2.0 m windows at X ±2.3, bell r=0.045 above the door, hoist on Reem's bench (−X), pump half size on the back shelf, 290 tools on both long walls (grid on +X, jittered on −X). Rev 5 (op `simon-child-scale-rerender-v5`): Simon mannequin scaled 0.775 about the pelvis, stool raised. Layout media: empty set `f2aaa3ec-754f-4123-9dc8-f8322739e448`, master rev5 `cb08fd15-6f00-4679-8bbf-5ad3eb341f19`, 1.03.11 rev5 `3ce3a822-23fc-4c07-9ee9-cf28e57a5cce`.

Finals: 1.03.11 v2 `f7ffc59b-c972-4cda-8370-aed5994b56ed` (layout + Simon turnaround + Essadi/cane sheet + clock sheet + style #20); 1.03.3 master v2 `d44fa98c-10c8-4096-b986-9c25adb06889` (layout + Simon + shop master v2 + style #20). Both held the layout.

Delivery: SENT 2026-12-25 — "Qualia 12-17 rerun (1/2)" (queue 249, images 45–49) and "(2/2)" (queue 250, outbound #664, images 50–54). Texts in `messages/2026-12-25-rerun-12-17-part*.txt`. Cost: 9 images, 18 credits; 3D ops free.

Annotations:
- 2026-12-25 [02] Sam's 6-7-2025 reference pictures (Securus letter 2327891023) predate this system and are not retrievable; told Sam.
- 2026-12-25 [03] Folding a character's signature prop into his turnaround (Essadi + cane) saves a reference slot; the cane painted correctly in 1.03.11 v2 from that one sheet. Tested once, keep.
- 2026-12-25 [04] Repainting the empty-set 3D render as the environment master (layout first, old master second for materials, style ref third) gives a location reference that matches the geometry exactly. This is the answer to Sam's "render the environment separately" question.
- 2026-12-25 [05] Character height matters in the layout: an adult-sized mannequin would have painted an adult. Scale mannequins to the character's height before rendering.
