# 3D avatar canon v1

- **Status:** Proposed (awaiting owner ratification, ADR-029). Nothing here is released.
- **Date:** 2026-12-21.
- **Format source:** `canon/avatar/avatar-format.json`. It alone sets the numeric budgets, the required bones, the expression names and the file checks. This document sets how the avatar looks and behaves. If the two disagree on a format question, the JSON wins.
- **Colour source:** the `colors` matrix in `DESIGN.md` and `canon/vwxyz/palette.json`. If a hex below disagrees with its source, the source wins.
- **Review:** [`reviewer-checklist.md`](reviewer-checklist.md).

## 1. Scope

The desktop companion shows a figure in a small floating window. This canon defines the figure that appears when a user has not chosen one: the **neutral avatar**. A user can import their own avatar instead. An imported avatar has to load safely. It does not have to follow sections 2 to 4.

The neutral avatar belongs to nobody. It has no name, no backstory and no link to the five personas in `canon/vwxyz/`. Section 10 says how a persona could be mapped to 3D later. No persona model is approved or built here.

The avatar is one file in the VRM 1.0 format with MToon materials, built by a script from simple shapes. No sculpting, no painted textures and no image files are needed.

## 2. The neutral avatar

**In one sentence:** a calm adult in a plain grey work jacket, with a close cap of short hair, two dark oval eyes and a small mouth.

### Units and axes

All sizes are in head heights. **1 H = 0.24 m**, so the figure is 7 H, or 1.68 m, tall. Seven heads is the adult proportion used by the full figures in `canon/vwxyz/`.

Axes follow VRM: `y` is up with the soles at 0, `z` is forward, `x` is sideways, and the figure is symmetrical about `x = 0`. The file is saved in the VRM T-pose. Section 6 gives the resting pose.

"Ring" means an ellipse in the `x`/`z` plane. "Loft" means a smooth skin joining the listed rings in order, closed at both ends. Choose segment counts that look round at 640x840 and stay inside the budget in `avatar-format.json`.

### Head

| Part | Shape | Size and place, in H |
| --- | --- | --- |
| Skull | Rounded egg, centre `y` 6.50, chin 6.00, crown 7.00 | Half-width 0.38, half-depth 0.42 at the centre |
| Skull profile | At distance `d` from the centre, multiply half-width and half-depth by `(1 - (d / 0.5)^2.3)^(1 / 2.3)`. Below the centre, also multiply by `1 - 0.10 * (d / 0.5)^2` | A fuller jaw than a plain egg |
| Hair cap | A shell 0.035 outside the skull, from the hairline to the crown, with its lower edge folded in to the skull | One smooth mass. No strands, parting, fringe or curl |
| Hairline | `y` 6.82 across the front 40 degrees each side, easing to 6.42 at 90 degrees and 6.16 from 160 degrees to the nape | Ease with a half cosine |
| Nose | Small egg centred on the face surface at `y` 6.36 | Half-width 0.03, half-height 0.06, half-depth 0.045. No outline |
| Neck | Tube from `y` 5.60 to 6.20 | Radius 0.21 to 0.20 |

There are no ears of any kind. The hair cap covers the place where they would be. It may read as cropped hair or as a plain cap, and it must not be detailed towards either.

### Face

The eyes, brows and mouth are flat shapes projected onto the skull and lifted 0.008 H off it. The eye highlight is lifted 0.012 H. All positions are for the neutral expression.

| Part | Shape | Size and place, in H |
| --- | --- | --- |
| Eye, each | Upright oval, solid ink. No white, iris, lashes or lids | Centre `x` 0.17, `y` 6.50. Half-width 0.055, half-height 0.085 |
| Eye highlight, each | One disc, on the upper left of both eyes as the viewer sees them | Radius 0.018, offset 0.018 left and 0.038 up |
| Brow, each | Bar with round ends | Centre `x` 0.17, `y` 6.66. Length 0.15, thickness 0.022. Inner end 5 degrees down, so it reads level from the default camera |
| Mouth | Bar with round ends | Centre `y` 6.22. Width 0.16, thickness 0.022 |

The eyes sit at mid-height on the skull. Lower eyes make the figure look like a child, so do not move them down.

### Body and clothing

| Part | Loft or shape, in H |
| --- | --- |
| Jacket | Rings as `y`: half-width, half-depth. 5.74: 0.24, 0.22. 5.64: 0.42, 0.27. 5.52: 0.62, 0.30. 5.36: 0.74, 0.33. 5.00: 0.72, 0.37. 4.35: 0.62, 0.34. 3.65: 0.64, 0.36. 3.08: 0.68, 0.38. 3.05: 0.66, 0.36. Use slightly squared rings (superellipse exponent 2.4) |
| Collar | Stand collar. 5.62: 0.31, 0.30. 5.70: 0.30, 0.29. 5.90: 0.265, 0.27. 5.92: 0.245, 0.25 |
| Front seam | One ink strip down the centre front, 0.022 wide, from the collar to the hem, lifted 0.008 off the jacket |
| Sleeve, each | Round tube along the arm. The shoulder is at `x` 0.68, `y` 5.28. The upper arm is 1.20 long and the forearm 1.00. Radius 0.195 near the shoulder, 0.158 at the elbow, 0.135 at the cuff. Round off the shoulder end inside the jacket, 0.17 before the joint |
| Hand, each | Flat rounded plate starting 0.05 inside the cuff, 0.70 long, 0.34 wide and 0.14 thick at the palm, tapering to a round tip. The four fingers are one shape. The thumb is separate: radius 0.05 to 0.06, length 0.33, starting 0.12 past the wrist on the front edge |
| Trouser leg, each | `y`: radius. 3.60: 0.30 at `x` 0.34. 1.95: 0.23 at `x` 0.32. 0.24: 0.19 at `x` 0.31. The top is hidden in the jacket |
| Shoe, each | Low rounded shoe in the trouser material, sole flat at `y` 0. From `z` -0.27 to 0.71, 0.34 wide, 0.34 high at the heel and about 0.20 at the toe |

The jacket hangs straight. The chest is one flat, even plane, and the waist is only slightly narrower than the hem. There are no pockets, buttons, lapels, tie, shirt, piping, badge or belt. Shoulders are 1.8 H across the sleeves, between typical adult widths. These choices keep the figure free of gender cues, and none should be added.

A line where the sleeve meets the jacket is correct and reads as a sewn seam. There is no line at the elbow, the knee or anywhere on the hand except around the thumb.

### Rig

`avatar-format.json` lists which bones exist. This table says where they sit, in H.

| Bone | Position |
| --- | --- |
| Hips, spine, chest | `y` 3.65, 4.10, 4.75 on the centre line |
| Neck, head | `y` 5.70, 6.05 on the centre line |
| Shoulder | `y` 5.40, `x` 0.20 |
| Upper arm, lower arm, hand | `y` 5.28, at `x` 0.68, 1.88, 2.88 in the T-pose |
| Upper leg, lower leg, foot | `y` 3.60, 1.95, 0.30, at the leg `x` values above |
| Eyes | `x` 0.17, `y` 6.50, `z` 0. Gaze uses these bones. Turning one slides the eye across the face |

The skull, hair cap, nose and face shapes follow the head bone fully. Blend sleeve and leg weights only within 0.15 H of an elbow or knee. There are no finger bones, spring bones or constraints.

Join everything that shares a material slot into one mesh, except the eyes, highlights, brows and mouth, which form one separate face mesh. This keeps the number of draw calls low and keeps the morph targets off the body.

### Colours

Every colour already exists. Do not add one. `body`, `hair`, `jacket` and `trousers` carry the outline. The other slots do not.

| Material slot | Lit colour | Shadow colour |
| --- | --- | --- |
| `body` (skull, neck, hands) | `{colors.surface-background-tertiary-light}` `#F1F3F5` | `{colors.border-separator-primary-light}` `#CBD5E1` |
| `body_plain` (nose) | Same as `body` | Same as `body` |
| `hair` (cap) | `{colors.border-graph-line-base}` `#80808A` | `{colors.border-graph-line-light}` `#64748B` |
| `jacket` (jacket, collar, sleeves) | `{colors.text-content-secondary-base}` `#A1A1AA` | `{colors.border-graph-line-base}` `#80808A` |
| `trousers` (legs, shoes) | `{colors.border-graph-line-base}` `#80808A` | `{colors.border-graph-line-light}` `#64748B` |
| `ink` (eyes, brows, mouth, seam, outline) | `palette.json` `shared.lineart` `#1A1A1F` | Same as lit |
| `highlight` (eye highlight) | `{colors.text-content-primary-base}` `#FFFFFF` | Same as lit |

The body is a pale cool grey, not a skin tone, so the figure does not stand for any group of people. The palette is grey on purpose. A persona accent would make the figure look like that persona, and a status colour would look like a message.

### What it must never have

- Cat ears, a tail, a coloured under-light, signature trim, a black blazer, a tie, or any persona accent colour.
- A likeness to a real person, a commercial character or another companion product.
- A child's proportions, a large head, round cheeks or low-set eyes.
- Sexualised shape, pose, clothing or camera angle.
- Text, logos, numbers, badges, jewellery, glasses, hats or props.
- A visor, a screen for a face, glowing eyes, a line joining the eyes, or visible joints. It is a person in a jacket, not a robot.
- A blank, hairless head. In prototype renders it lost its front and back and looked lifeless.

## 3. Expressions

Each expression changes only the eyes, brows and mouth. The skull never deforms. `avatar-format.json` lists the names a file must carry and says which are VRM presets and which are custom. This section describes each of them for the neutral avatar. A new name is described here before it is built.

"Height" is a fraction of the neutral eye height. Brow tilt is added to the neutral tilt. "Left" and "right" are as the viewer sees them. Values without a side apply to both.

| Expression | Eyes | Brows | Mouth | Reads as |
| --- | --- | --- | --- | --- |
| `neutral` | As section 2 | As section 2 | As section 2 | Attentive and at rest. This is the rest face, with every weight at zero |
| `blink` | Close to a bar 0.12 wide and 0.022 thick at `y` 6.47. Highlight hidden | Down 0.01 | No change | Eyes shut |
| `happy` | Height 0.78, up 0.01 | Up 0.02 | Width 0.20, corners up 0.04 | A closed, friendly smile |
| `sad` | Height 0.85, down 0.006 | Up 0.01, inner ends up 14 degrees | Width 0.14, corners down 0.03 | Sorry about a result, not in tears |
| `surprised` | Height 1.15 | Up 0.05 | Open oval, 0.09 wide and 0.10 high | A small, brief surprise |
| `thinking` | Height 0.88. Both slide 0.025 left and 0.02 up | Right up 0.035. Left inner end down 4 degrees | Width 0.11, moved 0.02 left | Looking away to work something out |
| `alert` | Height 1.15 | Up 0.055 | Width 0.10, straight | Something needs the user. Awake, not alarmed |
| `smug` | Height 0.62, down 0.015 | Right up 0.025 | Width 0.17, right corner up 0.04 | Quietly pleased. Never mocking the user |
| `wink` | Right eye closed as in `blink`. Left eye unchanged | Right down 0.01, left up 0.01 | Width 0.18, corners up 0.03 | A light, friendly aside |

The neutral avatar has no `angry` and no `relaxed`. The contract does not require them, a default figure has no reason to be angry at the person using it, and the resting face already reads as relaxed.

The visemes change only the mouth. An open mouth is a solid ink oval centred at `y` 6.22, with no teeth or tongue.

| Viseme | Width | Height | Sound |
| --- | --- | --- | --- |
| `aa` | 0.16 | 0.13 | Open, as in "spa" |
| `ih` | 0.16 | 0.045 | Narrow, as in "sit" |
| `ou` | 0.08 | 0.07 | Small and round, as in "blue" |
| `ee` | 0.21 | 0.075 | Wide, as in "bed" |
| `oh` | 0.11 | 0.13 | Tall and round, as in "go" |

Build notes:

- Keep the same vertex order in the mouth bar and every mouth oval, so one can morph into another. Do the same for the open and closed eye.
- Set `overrideBlink` to `block` on `wink` and to `blend` on the other six emotions. Without it, a blink on top of a narrowed eye turns the shape inside out.
- Set `overrideMouth` to `blend` on `surprised` and `none` on the rest.
- While the figure speaks, the product keeps any emotion at half weight or less.

## 4. The flat look in 3D

`canon/vwxyz/README.md` section 2 fixes the family look for drawings: a uniform line, one shadow tone, at most one highlight and no gradients. This table turns each rule into an MToon setting. Hex values are sRGB. MToon colour factors are linear, so convert them.

| Canon rule | MToon setting |
| --- | --- |
| One shadow tone | `shadeColorFactor` is the slot's shadow colour. `shadingShiftFactor` 0. No shade or shift texture |
| No gradient | `shadingToonyFactor` 0.95. This gives a hard edge without dividing by zero at 1.0 |
| At most one highlight | The eye highlight is the only one. `parametricRimColorFactor` is black, there is no matcap texture, and nothing is emissive |
| Uniform line `#1A1A1F` | `outlineWidthMode` `screenCoordinates`, `outlineWidthFactor` 0.004, `outlineLightingMixFactor` 0 |
| Flat face features | `ink` and `highlight` use the same lit and shadow colour, and set the outline mode to `none` |
| Opaque | All materials are opaque and single-sided. No transparency |

A line of 0.004 of the frame height is about 1.7 px in a 420 px window. It is close to the proportion of the chibi outline, 6 px on a 1596 px canvas. Brows, mouth and seam are 0.022 H thick, which matches the outline in the default framing.

Outlined meshes need smooth, shared normals. A split normal breaks the line open at that edge.

Lighting for the previews and the product:

- One white directional light, 35 degrees to the viewer's left and 35 degrees up, moving with the camera. Set it so that a lit surface shows its exact lit hex.
- No ambient light, no environment map, no cast shadows, no bloom and no tone mapping. In Blender, use the Standard view transform.

## 5. Framing and legibility

The reference window is 320x420, with a transparent background. The camera is level, in front of the figure, with a vertical field of view of 20 degrees.

| Framing | Frame height | Centred on `y` | Head height at 420 px | Use |
| --- | --- | --- | --- | --- |
| `half` (default) | 5.2 H | 4.75 H | About 80 px | Conversation. Shows the head to the upper legs, with both hands in view |
| `full` | 7.5 H | 3.55 H | About 56 px | When the window has no control bar, or the user asks for the whole figure |

In `half`, the legs run off the bottom of the frame. The window's control bar covers that edge, so the figure appears to stand behind it. If the bar is hidden, use `full`. Never show a cut edge.

For an imported avatar, use its standing height divided by 7 as H and apply the same table.

The figure must read on any desktop without a card, glow or shadow behind it. The rule is that the outline or the fill next to it reaches 3:1 against the desktop.

| Desktop | Outline | `body` lit, shadow | `jacket` lit, shadow | `hair` and `trousers` lit, shadow |
| --- | --- | --- | --- | --- |
| Light, `{colors.surface-background-primary-light}` `#F8F9FA` | 16.44 | The outline carries it | The outline carries it | The outline carries it |
| Dark, `{colors.surface-background-primary-base}` `#0A0A0E` | 1.14 | 17.77, 13.31 | 7.71, 5.06 | 5.06, 4.15 |
| Hard, `{colors.text-content-secondary-light}` `#475569` | 2.29 | 6.81, 5.10 | 2.96, 1.94 | 1.94, 1.59 |

The face and hands clear 3:1 on every possible desktop colour. The lowest case is 3.42. The hair and clothes do not on some dark mid-tones, as the last row shows. That is accepted, because the face and hands carry the expression.

## 6. Pose and idle behaviour

**Resting pose.** Standing, weight even, facing the viewer. From the T-pose, lower the upper arms until they hang 9 degrees out from vertical. Bend the elbows 35 degrees forward, palms facing inwards.

**Idle.** The product drives these. The file carries no animation.

| Motion | Limit |
| --- | --- |
| Breathing | The chest turns up to 1 degree, one breath about every 4 seconds |
| Sway | The hips turn up to 1 degree, over 8 to 10 seconds |
| Blink | About 150 ms, at uneven gaps of 3 to 6 seconds |
| Gaze | Towards the viewer. An occasional glance, turning the eye bones up to 5 degrees |
| Expression change | Ease over 200 to 300 ms, hold for up to 4 seconds, then return to neutral |

The idle avatar does not wave, walk, bounce, dance, fidget or react to being ignored. It does not follow the pointer, because that can feel like being watched. It never moves to win attention.

## 7. Accessibility

- **Reduced motion.** With `prefers-reduced-motion: reduce`, the figure holds the resting pose. Breathing, sway, blinking and gaze stop. Expressions switch without easing. While speaking, the mouth holds `aa` at half weight instead of moving. The render loop can stop between changes.
- **Pause and hide.** The product offers a visible way to hide the avatar, reachable by keyboard.
- **Text alternative.** The canvas has `role="img"` and a label naming the avatar and its state, for example "Default avatar, speaking" or "Default avatar, happy". Do not announce blinks, visemes or idle motion.
- **Never the only signal.** Anything the avatar expresses, including speaking, listening and errors, also appears as text in the product.
- **No flashing.** Nothing flashes more than three times in one second.

## 8. Build and check

The build script and the built file do not exist yet. The planned path for the script is `scripts/avatar/build-neutral.py`.

1. Read `avatar-format.json` for the budgets, bones and expression names.
2. Build with headless Blender and its VRM add-on, starting from an empty scene. Use only the shapes in section 2. No random values, downloads or outside files. Record the Blender and add-on versions.
3. Write the output to `assets/avatar/neutral/v{NNN}/`, which git ignores.
4. Run the format checker, `scripts/avatar-tool.js`. It arrives with the format contract, and its usage is in its file header.
5. Render the previews below, open every one, and complete [`reviewer-checklist.md`](reviewer-checklist.md).
6. Build a second time from a clean start. The shapes, materials and expressions must be identical. Record the SHA-256 of the file that was reviewed.

| Preview set | Views |
| --- | --- |
| `turn` | `half` framing, neutral: front, three-quarter (35 degrees), side, back |
| `full` | `full` framing, neutral: front, three-quarter |
| `face` | `half` framing, front: every expression and viseme in section 3, at full weight |
| `tpose` | `full` framing, front, T-pose, camera pulled back until both hands are in view |

Render each at 640x840 with a transparent background. Then place `turn` and `full` on the light, dark and hard desktops from section 5, and scale one copy of each preview to 320x420. If Blender cannot preview a screen-space outline, use a preview-only width of 0.021 H for `half` and 0.030 H for `full`. The exported setting stays as section 4 says.

Git ignores `.vrm`, `.glb`, `.gltf`, `.blend` and `.blend1` files, and previews are not committed either (ADR-002, ADR-029).

## 9. Naming, versions and licence

- File name: `avatar_neutral_v{NNN}.vrm`, starting at `v001`. A number is never reused, including after a rejection.
- Previews: `{set}-{view}.png` in the same version folder, for example `turn-back.png` or `face-happy.png`.
- Any change to the built file is a new version. A change to this look is also a change to this document.
- A released file will be served from `{ASSET_BASE}/avatar/neutral/` (planned). Keys are immutable.

**Usage licence: open.** The licence for people who use the avatar has not been chosen. The repository `LICENSE` is proprietary and does not grant that use. A VRM 1.0 file must name authors and point to the VRM licence document, and it carries permission settings. The VRM defaults for those settings mean that only the author may use the avatar, and that commercial use, redistribution and modification are not allowed. A default avatar for other people cannot ship that way. Until the choice is made, write every setting out at its VRM default, as `avatar-format.json` requires, and do not release the file.

## 10. Mapping a persona to 3D later

No persona model is approved, planned or built by this document. All 65 chibi reference files are on hold and fail check C8 (`canon/vwxyz/chibi/README.md`), so they are not a source to model from.

A later decision could map each `palette.json` colour to a material slot like this:

| `palette.json` | Material slot |
| --- | --- |
| `shared.skin` | `body` |
| `vi.{name}.hair` | `hair`, used for the hair, outer ears and tail |
| `vi.{name}.underlight` | `hair_underlight`, a separate strip of geometry |
| `vi.{name}.inner_ear` | `inner_ear` |
| `vi.{name}.eyes` | `iris` |
| `vi.{name}.trim` | `trim`, a separate strip of geometry on the blazer |
| `vi.{name}.tail_tip` | `tail_tip` |
| `vi.{name}.tie` | `tie` |
| `shared.blazer`, `shared.shirt` | `blazer`, `shirt` |
| `shared.lineart` | `ink` and the outline colour |
| `vi.{name}.secondary`, `vi.{name}.background` | None. These are not figure colours |

Persona expression names would map through `expressions.vocabulary` in `avatar-format.json`, with the per-persona notes in `canon/vwxyz/vocabulary.json` still binding.

Before any persona model starts:

1. The owner approves a separate decision for persona models.
2. That persona has approved reference art, with C8 passing on it.
3. `palette.json` gains approved shadow colours. It has none today, and the 3D look needs one per slot. Do not derive or guess them.
4. A 3D persona checklist exists. C1 to C13 in `canon/vwxyz/` are written for images.

A persona would share the look in section 4 and the behaviour in sections 5 to 7. It would not reuse the neutral avatar's head, hair, jacket or colours. The neutral avatar is not a base mesh for personas.
