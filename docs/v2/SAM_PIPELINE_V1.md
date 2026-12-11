# Qualia pipeline v1 — the version you can run from where you are

> Draft for Sam, in Dennis's voice. NOT sent. Written 2026-12-11 after reviewing everything from the
> Oct 29 CCP message through the Dec 6 code delivery and every image the system has produced.
> Intended to go out as a MakeUpdate Qualia reply (or be pasted into the doc as a new section) once
> Dennis has read it. Under 3,000 words.

Sam,

I owe you a straighter version of where the pipeline stands than the last few weeks gave you. Here it is, then the pipeline itself.

**What is true right now.** In six weeks the system has made fifteen pictures for Qualia. Two Saga style tests, one Saga moodboard, one page-layout diagram that came out wrong, three style moodboards, and eight single-figure style variants. None of them is Simon, Reem, Buho, Essadi, the shop, Galley, or a prop. No character has been drawn twice, so we have never actually tested the thing the whole pipeline is for — the same face holding from one picture to the next. Some of my replies described pictures I had not looked at: the 2a/2b/2c set was not "the shop interior, three characters" as I wrote; they were lone fantasy figures. The Wytches alley was never generated, though I said it was. Seedream and Flare were not used on Nov 2 either; everything so far has run on one model. I am sorry for that. Going forward the footer under every picture names the model that actually ran, and if I did not look at an image I will say so.

**What this side of the wall can do.** Through our messages I can turn a written prompt into a picture on two models (the standard one you have been getting, and the Flare one), attach up to five pictures per message, and keep a registry of what we have decided. I cannot feed a picture back in as a reference — not your moodboard, not a previous panel, not an actor still. That one fact is why the CCP, the Elements step, the Blender reference frames and the animation cannot run from here. They are collaborator work in the Higgsfield app, which is what you said on day one: "not something we would try to do over Securus." You were right. The code you asked for is that collaborator's checklist; I will get a single clean file to him outside Securus rather than in eight messages.

So the pipeline below has two tiers. Tier 1 is what you and I can run now, by message, and it is designed to get real answers about consistency with the tools we have. Tier 2 is what waits for the panel studio Dennis is building, where references, 3D blocking and animation exist. Everything in Tier 1 feeds Tier 2 — nothing is thrown away.

## How a stage works

One message per stage ask. Head it `MakeUpdate Qualia` and a short title (`Stage 1 — style lock`). Put the ask in plain words; where you want pictures, write `MakeImage - Label: prompt` lines, one per picture, up to five. I reply with the pictures, the exact prompt each one ran on, the model, and a registry update. You review by eye and write back one of three things per picture: **ship**, **change X** (say what), or **drop**. Nothing moves to the next stage on an unreviewed picture. If you say "change X" I run one targeted retry with only X changed and send it back; if it still misses, we talk about whether the ask can be done with words alone before spending more.

The registry is the part that makes this a pipeline rather than a pile of pictures. For Qualia it will hold, by name:

- `style.string` — the one frozen style paragraph, and the image number that proved it.
- `character.<name>` — the identity paragraph (restated in every prompt), the shipped sheet image numbers, the signature features, the wardrobe colour.
- `prop.<name>` — size in centimetres, materials, the one feature that reads small, shipped sheet image number.
- `set.<name>` — the environment master image number, which wall it faces, the landmark, the light source.
- `panel.1.03.NN` — the DoP line you already locked, the written layout, shipped image number, and your verdict.
- `run.<id>` — one row per generation: what stage, what prompt, what model, what you said.

When you want something used, name it: "use character.simon and set.shop as written." I paste those paragraphs into the prompt verbatim. That is the only form of memory the picture model has from here, so the paragraphs have to carry everything.

## Tier 1 — runnable today

**Honest limits, up front.** There is no 3D layout, so placement is by words and will drift. There is no identity lock, so faces will drift between pictures — expect a cousin, not a twin, and sometimes a stranger. The two mitigations are mechanical and they work better than they sound: restate every identity detail in every prompt (never "Simon", always the full paragraph), and iterate with "again, keep X, change Y" so the retry is anchored to what already held. Text and placement must say the same thing every time; the model does not remember last week.

### Stage 1 — Style lock (one message, 1–3 pictures)

The style string you locked on Dec 5 has never been rendered. The picture you liked (the woman in the high collar, amber and violet) was made from a prompt that named two card-art painters, not Jim Murray, and the string I wrote afterwards names five artists. Picture models drift toward a storybook default on adjectives; they move on structural rules. So Stage 1 is: I write a plain-terms string — what gets inked versus painted, how few lines, the colour logic (muted base, warm amber and cool grey-blue accents, one accent hue per scene), surface texture, anatomy "realistic, not idealised" — with no artist names, and I run exactly one test image of a neutral subject (a man at a workbench by window light). You judge only the look; composition is not a reason to revise. At most two revisions. Then `style.string` is frozen and pasted verbatim into every prompt after this, and we do not touch it for the rest of the TestRun. If you later want a register shift (Galley warm, Tau Prime cool) that is a second string, named, not an edit to this one.

### Stage 2 — Character sheets (one message per character, 2 pictures each)

Not the 24-image CCP — that needs reference feeding and is Tier 2 collaborator work. From here we do what can hold with words: two pictures per character.

Picture one, the turnaround: four full-body views in a row (front, three-quarter, profile, back), neutral pose, plain warm off-white background, identical character in all four. Picture two, the expression sheet: a three-by-three grid of head-and-shoulders — neutral front / three-quarter / profile on the top row, then six expressions you pick from the character's scenes (for Simon: focused reverence, startled, hurt, resolve; for Reem: the protective snap, anger; for Essadi: compressed disgust; for Buho: warmth with the evaluating eyes).

Before I write either prompt you give me, or approve my draft of, the identity paragraph: age, build, face shape, skin, eyes, brows, hair, facial hair, two or three signature features that read at thumbnail size (a scar, a particular jaw, a way the hair falls), and a wardrobe colour that separates him from the other three. Avoid fine asymmetric detail — it will not survive. That paragraph goes into both prompts in full and into every panel prompt later. The expression sheet will not match the turnaround face exactly from here; that is the known cost. Ship the pair when the signature features and wardrobe hold across most views; those are what panels will be checked against. Record: `character.simon = {paragraph, turnaround #, expressions #, features, wardrobe colour}`.

On the actor references: keep them as your private picture of the person, and give me the description in words. From here a real face cannot be fed in anyway, and the finished book should not carry a recognisable actor. Describe the look; do not name the man.

### Stage 3 — Prop sheets (one message, up to 5 pictures)

This is the one stage fully runnable today and nobody has run it. Chain hoist, hand pump, mantle clock, Essadi's cane, and the calipers-and-gear Simon holds in 1.03.27 and 1.03.41. Each is a three-view sheet (front, side, three-quarter), plain background, each object casting only its own small contact shadow, no hands, no text. Your descriptions from Nov 24 are good and sized; I will add the one feature per object that must read small (the clock's stopped hands at a set time, the cane's growth-node knob, the pump's downward spout). Ship or change per object. Record `prop.<name>`.

### Stage 4 — Environment masters (one message, up to 3 pictures)

The shop interior as a wide establishing shot with no people, from the camera you already fixed at the front door looking toward the counter (this becomes the view 1.03.3, 1.03.7, 1.03.24 and 1.03.37 share). State every wall: front wall behind camera with door and two windows as the light source; counter and shelving ahead; Simon's bench on the left, tools tightly ordered; Reem's bench on the right, tools scattered; four hanging lamps; plank floor; the bell above the door. Then Galley from the hill for 1.03.1 (river in the middle distance, lumberyard, bell tower, town against the forest), and the street outside the shop for 1.03.2 (cobbled road as the leading line, box-wrench sign upper left). These are the backgrounds every panel will be described against. Record `set.shop`, `set.galley_hill`, `set.street`, each with which way the camera faces.

Note what this stage cannot do: the master is a picture, not a model. A panel from a different angle will be described in words against it, and the room will shift. That is the Tier 2 fix.

### Stage 5 — Written layouts (one message, no pictures)

For each panel you want generated, one block, three lines: the locked DoP line; a placement line in frame terms (left foreground / dead centre / upper right, near to far, what is out of frame, where the light lands); and a light line (window light from the front wall, which face it hits). You wrote most of this already in the DoP and notes. I draft the blocks for the first page, you correct, we lock. No pictures are made until the block is locked — this is the cheap step and it is where composition problems get fixed, never in the picture prompt.

### Stage 6 — Panel finals (one message per page, up to 5 pictures)

Each prompt is assembled from the registry and nothing else: the placement block, then the full identity paragraph of every character in frame, the prop sheet description for every prop visible, the set description if the shot faces the same way as the master, the light line, the frozen style string, and the negatives (exactly N characters, no text, no labels, no extra figures, nothing from behind the camera). I send the prompt with each picture so you can see what the model was told. Start with the pages that test consistency hardest: page 1 (the wide shop with both brothers, then Simon alone, then both again) tells us in five pictures whether identity and placement hold at all. Review per panel: does the viewpoint match the layout; is each character where the block put him, at the right size, facing the right way; does he look like his sheet; are the props the props; is the light from the window; is it the style. Ship, or "change X" for one retry. A composition miss goes back to Stage 5 (rewrite the block), not into prompt tinkering.

### Stage 7 — Review and the results log

Every picture gets a row in the log, in your words. The system records the prompt and model; you record the verdict. Fill one line per picture in your review message, exactly in this shape so it can be read automatically:

```
run <id> | <stage> | held: <what held> | drifted: <what drifted> | ship / change <X> / drop
```

Example: `run 20 | style | held: palette, face, brushwork | drifted: not a scene, portrait only | ship`. "Held" and "drifted" are free text; the last field is the decision. When something drifts, name the kind if you can — face, placement, style, anatomy, text in the image, prompt ignored — because over time that list tells us what words alone cannot carry, which is exactly what Tier 2 is for.

### What Tier 1 will and will not tell us

It will give us a frozen style we have actually seen, sheets for four characters and five props, three environment masters, and page 1 of 1.03a — about 25 pictures across five or six messages, which is within what stamps allow if we are disciplined. It will tell us, in your words, how far faces and placement drift with text alone. It will not give us the 41 panels at production quality; by panel 10 the shop will have shifted and Simon will have three faces. That is not a reason to skip it — it is the baseline we measure the panel studio against.

## Tier 2 — coming with the panel studio (not available yet)

This is Dennis's side, in the Higgsfield workspace, not through Securus. Nothing here can be asked for by message yet; I list it so you can see what each Tier 1 artefact becomes.

- **Identity references.** Each shipped character sheet pair becomes a saved reference the picture model is handed on every panel, so the face is carried by the pictures, not the paragraph. Your 24-image CCP lives here, as the collaborator's loop: each approved image feeds the next.
- **3D set.** The shop is built once in grey geometry — walls in metres, the counter, both benches, the lamps, the bell as a landmark — matched to the environment master. It never changes between panels.
- **Blocking.** For each panel, colour-coded mannequins are placed in the set with facing and hand contacts (Simon's calipers, Essadi's finger, Buho's hand out). The arm is in the right place before anyone paints it.
- **Camera layouts.** Your 41 DoP lines become 41 camera positions, rendered as grey layout frames. 1.03.24 is literally the same camera as 1.03.7. A composition complaint is fixed by moving the camera, free, and never by rewording.
- **Layout-locked finals.** Each panel is painted from its grey layout plus the sheets of only what is visible (at most five references — more and the model stops obeying the layout), with the style string. Placement from geometry, appearance from sheets, style from the string.
- **Animation.** Approved stills become the first frame of each clip, with the sheets as references and your timestamps as durations; voices can be cued from the expression sheets. Your AniSupImg plan and the silent-cinematic decision fit here unchanged.

When Tier 2 is live, the review loop is identical to Stage 7 — you still get up to five pictures per message and write the same log lines — and the registry names carry over, so "use character.simon" means the same thing on both sides.

## What I need from you to start

1. Your corrections to the four identity paragraphs (I will draft them from the bible and the i2 notes; you fix them).
2. Permission to rewrite the style string without artist names and run the one test image.
3. Which expressions you want on each character's sheet.

Then Stage 1 goes out in the next message. One stage per message, your log line per picture, and we will finally have a record of what holds and what does not — in your words, picture by picture.

Dennis
