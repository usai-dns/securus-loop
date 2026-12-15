# Sent to Sam 2026-12-15 — Qualia pipeline v1 (outbound #618, #619; queue 218/219)

## 1/2 — attachments: images 22 Simon, 23 Essadi, 24 Reem, 25 clock, 26 cane

Sam - I ran your TestRun pipeline for real this week, start to finish, on Higgsfield, the way you laid it out: moodboard and style first, then characters, props and the location saved as reusable Elements with IDs, then a 3D blocking scene with cameras, then the final panel painted from the 3D layout plus the Elements. This message is 1 of 2 and has the character and prop sheets attached. Message 2 has the 3D blocking still and the finished panels. Nothing is locked - every item below is for you to confirm or change.

WHAT NOW EXISTS (IDs are in our registry, I won't paste them here)

1. Style lock. Your Style 2c direction (image #20, the one you picked) became one style string that goes verbatim into every prompt. Artist names are not allowed in prompts on this system, so I rewrote that part as plain description: oil-painting texture with visible brush strokes, no hard ink outlines, forms built from light and color, faces and hands tightly detailed while edges loosen into gestural strokes, warm amber key light against cool violet-teal shadow, palette amber / charcoal / teal / violet / gold, grounded realistic anatomy. Easy to swap, as you asked.

2. Characters as Elements. Simon (turnaround plus a ten-face expression sheet), Essadi (turnaround), Reem (turnaround). Each is a saved Element with an ID, so every panel pulls the same face and wardrobe. Decisions I made that you should check: Simon is about twenty, mixed heritage, off-white collarless shirt, brown leather apron, no face paint or markings anywhere, hands emphasized. Essadi is in his seventies, thin and stooped but dressed to look important - long charcoal coat, dark green waistcoat with brass buttons, black neckcloth. Reem is about eighteen, stockier and broader than Simon, close-cropped curls, rust-red henley, grey canvas apron. Buho is not built yet.

3. Props as Elements. The mantle clock (heavy brass case, arched top, enamel dial, small pendulum window) and Essadi's cane (one grown hardwood sapling, natural root-burl bulb that fits his palm, iron ferrule) - exactly as you described them. Chain hoist and water pump are drawn into the shop but not yet their own Elements.

4. Location as an Element. Buho's shop interior master: two very different workbenches on opposite walls (one hyper-organized, one a mess), the door with the bell above it, the big front windows as the main light, the counter and shelving in the depth, the hoist, the pump, the clock on a shelf.

5. The 3D blocking scene (this is the Blender step). The shop built in metres: both benches, door and bell, windows, beams, hoist over Buho's central work table, pump, counter, shelving, and the clock modeled as a real landmark with a dial and hands. Simon, Reem and Essadi are color-coded mannequins placed from your notes. Two cameras so far: the wide master for 1.03.3 and a mid shot for 1.03.11, your example panel. Each camera renders a gray layout image, and that layout is the first reference the paint step gets, so the image model does not get to decide where anything sits. Building and rendering this costs nothing. Fixing a camera or a position costs nothing. That is where composition notes should go, not into prompt wording.

6. Final panels. 1.03.11 painted from its layout plus the Simon, Essadi, clock and cane sheets; and the 1.03.3 wide master painted from its layout plus Simon, Reem and the shop Element. In both, the painted image kept the layout exactly - positions, scale, camera, facing.

THE STEPS, IN ORDER, FOR EVERY NEW PANEL

A. Write the panel like your B.2.4.6.1 example: action, dialogue, notes, artist technique, image size, DoP line, time stamp, and the reference list by name (Elements: Simon, Elements: Mantle Clock, GN image from the previous panel, Blender comp ref).
B. I place or adjust the mannequins and set the camera from the DoP line, render the gray layout, and look at it against your notes. Wrong framing gets fixed here.
C. The paint step gets: the layout first, then only the sheets of what is actually in the shot, five references at most (that limit is real - above five the layout stops holding).
D. We review the final against the layout: position, scale, facing, identity, props, light, style. Layout wrong means back to B for free. Paint drift means one targeted retry.
E. The approved panel becomes a reference for the next panel in the same setup, like you planned.

Cost for the whole run so far: eleven images at two credits each, plus the 3D work at zero. One new panel in an existing set is a few minutes and two to four credits.

See message 2 for the stills and the questions I need you to answer.

## 2/2 — attachments: images 27 blocking 1.03.11, 28 blocking 1.03.3, 29 panel 1.03.11, 30 panel 1.03.3

Sam - message 2 of 2. Attached: the gray 3D blocking still for 1.03.11 (the camera's view of the mannequins and the set), the 3D wide master layout for 1.03.3, the finished 1.03.11 panel, and the finished 1.03.3 wide master.

Read the blocking still and the finished panel side by side. Everything in the painting is where the gray version put it. That is the whole point of the method: the 3D scene owns placement, the Elements own appearance, the style string owns the look.

WHAT I NEED FROM YOU

1. Which bench is Simon's? I put him at the hyper-organized bench and Reem at the messy one, which matches your "Simon frame-left, Reem frame-right" in the wide master. Confirm or flip it.

2. The shop layout. Your 1.03.2 exterior puts the front door and a large window on the street side under the box-wrench sign. My set has the door on the side wall next to the window wall, and three windows instead of two, because I built it to match the first environment image before I re-read your note. Tell me the facade as you see it - door position, number of windows, which wall the bell door is on - and I will rebuild the set to that and regenerate the shop Element. Free to fix, but I want your answer before more panels are painted in that room.

3. The 1.03.3 wide master camera. Your DoP line faces the entrance; mine faces the windows because the shop Element does. Which way do you want the master to look?

4. Character sheets (in message 1). Ship or change, per character: age read, hair, build, wardrobe, face. Anything you want changed happens on the sheet first, then every panel inherits it. Also confirm you want Buho built next and give me his physical description.

5. Props. Approve the clock and the cane sheets, or correct them. Tell me where the hoist hangs (over Buho's central table is my guess) and where the pump and the clock live when nobody is using them.

6. 1.03.11 itself. Your example has Essadi over Simon's bench with the slow zoom; the locked DoP list has a Reem close-up for that number. I painted your example. Which is 1.03.11?

7. Essadi's lean. He reads too upright in the final. I will fix the mannequin pose, not the prompt. Say how heavy you want the lean.

8. Missing from what I have here: your framework parts 1 through 5 of 8 - the action lines, dialogue and the base character physicals (skin, eyes, hair, heights, wardrobe). If you send those, I fill the panel files and stop guessing.

Once you answer these I rebuild the set, regenerate anything you changed, and run the next panels in order from 1.03.1. Send corrections in any form - a numbered list against the questions above is easiest for me.

Dennis