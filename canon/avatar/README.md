# 3D avatar canon v1

- **Status:** Proposed (awaiting owner ratification, ADR-030). Nothing here is released.
- **Date:** 2026-12-25.
- **Format source:** `canon/avatar/avatar-format.json`. It alone sets the numeric budgets, the required bones, the expression names and the file checks. This document sets how the avatars look and behave. If the two disagree on a format question, the JSON wins.
- **Character source:** `canon/vwxyz/`. `palette.json` sets the colours, `vocabulary.json` the expression names and notes, and its README the outfits.
- **Review:** [`reviewer-checklist.md`](reviewer-checklist.md).

## 1. Scope

The desktop companion shows a figure in a small floating window. This canon covers the five personas as 3D figures: Violet, Wisteria, Xylia, Yarrow and Zinnia.

- **Chibi set: built, not released.** All five exist as local files. This document describes them.
- **Adult set: later.** It is paused and nothing here describes it.
- **A user's own avatar.** It has to load safely, which is the `import` profile of the format contract. It does not have to follow sections 2 to 4.

Which figure a product shows first is a product decision and is not set here.

Each avatar is one VRM 1.0 file with MToon materials. No 3D file and no render of one is committed (ADR-002, ADR-030).

## 2. The five figures

### Where the shape comes from

The front view follows that persona's `neutral` drawing in `canon/vwxyz/chibi/`. The sides and back follow the family rules, because the drawings show only the front. Colours never come from the drawings. They come from `palette.json`.

Those drawings are reference candidates on hold, and all of them fail colour check C8 (ADR-028). That is why only their shape is used.

| Figure | Lower body | What sets her apart | Heads tall |
| --- | --- | --- | --- |
| Violet | Straight trousers, loafers | Side-swept fringe over near-black hair, head slightly tilted | 2.9 |
| Wisteria | Straight trousers, low pumps | Soft pale bob, small smile, the quietest contrast of the five | 3.2 |
| Xylia | Pleated skirt, opaque tights, loafers | Crimson streaks through silver hair, level stare, full tail | 2.8 |
| Yarrow | Pinstriped pencil skirt, sheer tights, pumps | Feathered hair with one loose curl on top | 2.7 |
| Zinnia | Plain pencil skirt, sheer tights, pumps | Longest bob, magenta streaks, weight on one leg | 2.6 |

"Heads tall" is measured from the sole to the top of the hair, without the ears, and divided by the height from chin to the top of the hair. Every file is about 1 m tall, ears included.

### Colours

Every lit colour of the hair, under-light, eyes, trim, tie, tail tip, skin, shirt and line is the exact `palette.json` value. Black cloth is the one exception, explained below the table. The palette has no shadow colours, and a lit figure needs them. They are derived by rule, so that nobody picks one by eye:

- **Shadow:** in OKLCH, lightness times 0.84. Chroma and hue stay the same.
- **Skin shadow:** lightness times 0.86, chroma times 1.8, hue turned 14 degrees towards red. The plain rule makes skin look grey.

| Part | Lit | Shadow |
| --- | --- | --- |
| Skin | `#F6D5C3` | `#E2A391` |
| Shirt | `#F7F7F5` | `#C4C4C2` |
| Black cloth | `#232126` | `#121214` |
| Hair, Violet | `#1F1D26` | `#16141D` |
| Hair, Wisteria | `#CDC3EE` | `#A399C2` |
| Hair, Xylia | `#E4E6EA` | `#B4B6BA` |
| Hair, Yarrow | `#D6BE8C` | `#AD9565` |
| Hair, Zinnia | `#5A3A30` | `#492A21` |

**Black cloth** is the blazer, trousers, skirts and shoes. Its shadow is the exact palette blazer `#121214`, and its lit tone is one step lighter. With `#121214` as the lit tone, a darker shadow cannot be told apart from it, and the folds vanish. The lit tone is a proposal for the 3D figures only. `palette.json` and the drawings keep `#121214`.

Highlights, the darker and lighter parts of the iris, lips, tights and the inside of the ears and mouth are further steps of these colours. **All derived colours are proposals.** They do not extend `palette.json`, and image work must not copy them from here.

### Drawings and written canon

The two used to differ on five points: chibi proportions, piping, the length of Xylia's skirt, hair streaks and highlights. On 2026-12-24 the owner chose the drawings, and `canon/vwxyz/README.md` now says the same as the drawings and the figures.

## 3. Expressions

Every figure carries the same 22 expressions. `avatar-format.json` lists the names a file must carry and says which are VRM presets.

| Group | Names |
| --- | --- |
| Emotions | `happy`, `smile`, `laugh`, `sad`, `worried`, `angry`, `surprised`, `thinking`, `curious`, `focused`, `sleepy`, `smug`, `wink`, `alert` |
| Eyes | `blink`, `blinkLeft`, `blinkRight` |
| Speech | `aa`, `ih`, `ou`, `ee`, `oh` |

- Neutral is the rest face, with every weight at zero. `success` in the vocabulary uses `happy`.
- "Left" and "right" are the figure's own.
- The notes per persona in `vocabulary.json` are binding. For example, Xylia's `laugh` is a restrained smirk, and Wisteria's `angry` is quiet disappointment.
- `excited`, `proud`, `confused`, `determined`, `shocked`, `embarrassed`, `annoyed` and `disgusted` are not built.
- The skull never deforms. Lids, mouth, brows and Wisteria's tear are flat shapes that move over the face.

The format allows one more, `seated`, which is not a face. It lays a skirt over the lap. The current figures do not carry it, because their skirts follow the thighs.

What the product must do:

1. Apply `overrideBlink` and `overrideMouth` from the file, as VRM 1.0 says. Adding the weights without them turns the lashes inside out.
2. Where a file has `seated`, set it to 1 together with the sitting pose, and fade it with the pose.
3. Hold `ou` at about 0.55 or less while `sad` or `angry` is on. At full weight the small mouth bends into a V.
4. Hold an emotion near half weight during speech where the file blends the mouth away, or use `smile`.

## 4. The flat look in 3D

`canon/vwxyz/README.md` section 2 fixes the family look for drawings: a uniform line, one shadow tone and no gradients. This is how the files carry it, and where they depart from it.

| Rule | In the file |
| --- | --- |
| One shadow tone | Each surface has one lit and one shadow colour. `shadingToonyFactor` 0.99 gives a hard edge without dividing by zero at 1.0 |
| Exact colours | One image holds the lit colours and a second the shadows, both 2048 by 2048. Folds, seams and piping are painted there. On the face and the front locks, an edge between two colours is geometry |
| Uniform line `#1A1A1F` | The MToon outline, with one width setting of 2.05 mm. A width texture thins it a little on the face and hands |
| Tapered hair lines (departure) | The same texture fades the line at the root of a lock and thins it at the tip, as an inked line does. At one full width, the locks end in dark blobs |
| No glow | The rim colour is black. There is no matcap, normal map or emission |
| Opaque | No transparency, and every surface is single-sided |

The canon line is lighter than the shadow of black cloth, so it cannot be seen there. On black cloth, and on Violet's near-black hair, the line is `#08080B`. This is also a proposal, and `avatar-format.json` allows no third line colour.

The eyes stand slightly in front of the face, so from the side a far eye would cover the line at the edge of the face. A separate line part sits beside the far eye and moves with the same expressions. It spans the whole face, with a skin-coloured sheet beneath it.

Light it with **one white directional light that moves with the camera**, from the viewer's upper left, set so that a lit surface shows its exact lit colour. In three.js that is an intensity of pi. Use no ambient light, environment map, cast shadow, bloom or tone mapping. A light fixed in the scene leaves a dark zone on the back of the hair.

## 5. Framing and legibility

The reference window is 320x420 with a transparent background. The camera is level and in front, with a vertical field of view of 16 degrees. The whole figure is in view, from the ears to the shoes, with about 5% of space around it. Never show a cut edge.

A figure must read on any desktop without a card, glow or shadow behind it. The table gives the contrast ratio of each colour against three desktops. Hair and trim are listed as Violet, Wisteria, Xylia, Yarrow, Zinnia.

| Desktop | Line | Skin lit, shadow | Shirt | Black cloth | Hair | Trim |
| --- | --- | --- | --- | --- | --- | --- |
| Light, `{colors.surface-background-primary-light}` `#F8F9FA` | 16.44 | 1.31, 2.02 | 1.02 | 15.13 | 15.79, 1.58, 1.19, 1.72, 9.57 | 4.02, 2.04, 4.57, 2.04, 3.71 |
| Dark, `{colors.surface-background-primary-base}` `#0A0A0E` | 1.14 | 14.33, 9.30 | 18.42 | 1.24 | 1.19, 11.89, 15.81, 10.92, 1.96 | 4.67, 9.18, 4.10, 9.18, 5.05 |
| Hard, `{colors.text-content-secondary-light}` `#475569` | 2.29 | 5.49, 3.57 | 7.06 | 2.10 | 2.20, 4.56, 6.06, 4.19, 1.33 | 1.79, 3.52, 1.57, 3.52, 1.94 |

- **The face always reads.** The line or the lit skin reaches 3:1 on every grey. The lowest case is 3.55.
- **The black cloth does not read on a dark desktop**, and neither does the hair of Violet and Zinnia. The face, shirt, hands and trim carry the figure there. A light edge for dark desktops is possible and is not built.

## 6. Pose and idle behaviour

**Resting pose.** Standing with the arms down and slightly out, facing the viewer. The file itself rests in the VRM T-pose, so the product applies the resting pose. Each figure has its own. They are kept with the local build and not in the VRM file.

**Idle.** The product drives these. The file carries no animation.

| Motion | Limit |
| --- | --- |
| Breathing and sway | Spine up to about 1 degree, head and neck together up to about 8 degrees, over several seconds and out of step with each other |
| Blink | About 160 ms, every 3 to 6 seconds |
| Gaze | Slow glances up to 14 degrees |
| Expression change | Ease over about a third of a second |
| Tail, ears, hair | Spring bones from the file. The figure must also look right with them off |

The idle avatar does not wave, walk, dance or react to being ignored. It does not follow the pointer, because that can feel like being watched. It never moves to win attention.

## 7. Accessibility

- **Reduced motion.** With `prefers-reduced-motion: reduce`, the figure holds the resting pose. Sway, blinking, gaze and springs stop, and expressions switch without easing. While speaking, the mouth holds `aa` at about half weight. The render loop can stop between changes.
- **Pause and hide.** The product offers a visible way to hide the avatar, reachable by keyboard.
- **Text alternative.** The canvas has `role="img"` and a label with the persona and the state, for example "Violet, speaking". Do not announce blinks, visemes or idle motion.
- **Never the only signal.** Anything the avatar expresses, including speaking, listening and errors, also appears as text in the product.
- **No flashing.** Nothing flashes more than three times in one second.

## 8. What was measured

The five local files, checked on 2026-12-24. "Counted" is what the format limit applies to. "Drawn" adds the MToon outline.

| Figure | File | Triangles counted | Triangles drawn | Draw calls | Spring joints |
| --- | --- | --- | --- | --- | --- |
| Violet | 4.5 MB | 46,659 | 77,797 | 11 | 32 |
| Wisteria | 4.6 MB | 49,702 | 83,613 | 11 | 32 |
| Xylia | 5.2 MB | 54,864 | 85,926 | 13 | 44 |
| Yarrow | 5.4 MB | 54,783 | 89,125 | 13 | 43 |
| Zinnia | 5.4 MB | 53,077 | 85,352 | 13 | 40 |

- **Speed.** Each figure ran at 62 frames a second in the companion window, which is as fast as that window draws. Measured on 2026-12-25, 45 seconds a figure, idling and speaking, on one desktop computer with a dedicated graphics card. After the first 20 seconds the slowest frame took 17 ms, and 24 ms for Yarrow. While a figure loads there is one pause of 0.1 to 0.3 seconds.
- **Processor.** The window used 16 to 17% of one core. That is above the 10% the limits aim for. The earlier build used the same, so the new bodies did not cause it.
- **Graphics memory.** The window used 197 to 221 MB, against 103 to 113 MB for the two figures of the earlier build measured beside them.
- **Not measured.** Graphics load, long runs, large movements and other computers. A computer without a dedicated graphics card may be slower.
- **Texture memory.** By calculation, the images of one figure take about 46 MB once decoded, with mipmaps. The same figure painted at 1024 takes about 13 MB. In the companion window the two look almost the same. In a close view the painted folds and piping blur at 1024.
- **Format.** All five files pass the 43 rules of the canon profile. The glTF validator reports no errors and no warnings.
- **Viewers.** Only three.js with `@pixiv/three-vrm` was tried.

### Known flaws

These are recorded so that nobody has to find them again.

- Skirts have no movement of their own. They follow the thighs, so the skirt spring bones in the files move nothing visible. Xylia's pleated skirt rides up in a deep squat, with dark shorts underneath.
- The faces are carried over from the earlier build, so Wisteria's two flaws remain. Her face line has a small notch partway through a blink, and her nose dot shows in the line in full side view.
- The points of the shirt collar look ragged in a very close view.
- A few hairline-thin marks remain on the hair of some figures in a very close view.

## 9. Build and check

The figures were built by local scripts with headless Blender. **Those scripts are not in this repository, so nobody can rebuild the figures from it yet.** Committing cleaned-up scripts is separate work and has to happen before a release.

1. Run the format checker on the file: `node scripts/avatar-tool.js check <file.vrm>`.
2. Render the previews below, open every one, and complete [`reviewer-checklist.md`](reviewer-checklist.md).
3. Record the SHA-256 of the file that was reviewed.

| Preview set | Views |
| --- | --- |
| `turn` | Whole figure, neutral, every 45 degrees |
| `head` | Head only, neutral, every 45 degrees |
| `face` | Head from the front, every expression at full weight |
| `side` | Head at 45, 90, 270 and 315 degrees with `happy`, `sad`, `surprised` and `blink` |
| `sit` | Whole figure seated, front and back, with `seated` at 1 where the file has it |
| `tpose` | Whole figure in the T-pose, front |

Render with a transparent background at 640x840 or larger. Then place `turn` on the light, dark and hard desktops from section 5, and scale one copy of each preview to 320x420.

## 10. Naming, versions and licence

- File name: `avatar_{vi}-chibi_v{NNN}.vrm`, for example `avatar_violet-chibi_v001.vrm`. The asset id is `avatar/violet-chibi/v001`. A number is never reused, including after a rejection.
- The local files are pilots. They have no version number yet.
- A released file will be served from `{ASSET_BASE}/avatar/{vi}-chibi/` (planned). Keys are immutable.

**The figures are not covered by the MIT licence.** They depict the character canon, which `TRADEMARKS.md` reserves. The checker and the format contract are ordinary code and data under the MIT licence.

**Usage licence: open.** A VRM file states who may use the avatar and how. Those terms are the owner's decision and have not been chosen. Until then every file carries the strictest VRM settings and is not released.
