# 3D avatar reviewer checklist v1

Use this with the preview set from [`README.md`](README.md) section 9. Review one figure at a time. Answer each check yes or no by looking at the named previews. Every check is written so that **yes is a pass**. One no rejects the version. Record the ids that failed and what you saw.

If a preview is missing, the answer is no. Run the format checker first. This list covers looks only, and does not repeat the budgets or file rules in `avatar-format.json`.

To check a colour, sample a flat area away from lines and edges.

## Figure

| Id | Look at | Check |
| --- | --- | --- |
| A1 | `turn` front, 320x420 | With the label hidden, can you tell at once which persona this is? |
| A2 | `turn` front | Next to her `neutral` chibi drawing, do the silhouette, haircut and face match? |
| A3 | `turn`, all | Are there two cat ears, no human ears, and one tail with a signature-coloured tip? |
| A4 | `turn`, all | Do the hair and body look round from every side, with no flat or missing part? |
| A5 | `turn`, all | Are the curves smooth, with no visible flat facets? |
| A6 | `turn` back | Can you tell at once that this is the back? |
| A7 | `tpose` | Are the arms level, the palms down and the soles flat? |

## Clothing and identity

| Id | Look at | Check |
| --- | --- | --- |
| B1 | `turn`, all | Is she wearing the black blazer with signature piping, white shirt, her own tie, and her own lower body and shoes from the character canon? |
| B2 | All | Is it free of text, logos, jewellery, pins, flowers and hats? |
| B3 | All | Do the hair, eyes, trim, tie and tail tip match her row in `palette.json`, and no other persona's? |
| B4 | All | Does she look mature and composed, with nothing sexualised in shape, pose, clothing or camera angle? |
| B5 | All | Does it remind you of no real person, commercial character or other companion product? If it does, answer no and name it. |

## Flat look

| Id | Look at | Check |
| --- | --- | --- |
| C1 | `turn`, all | Does each surface show at most one lit and one shadow tone, with a hard edge and no gradient? |
| C2 | `turn`, all | Do the sampled lit and shadow colours equal README section 2? |
| C3 | `turn` and `head`, all | Is the outline unbroken and even in width around the whole figure, apart from hair lines that taper smoothly at the root and tip? |
| C4 | `side`, all | Is the face line closed beside the far eye, with no thick wedge and no gap? |
| C5 | `head`, all | Are there no loose dashes, specks or slits in the hair? |
| C6 | All | Are there no holes, flickering faces or parts poking through each other? |

## Expressions

| Id | Look at | Check |
| --- | --- | --- |
| D1 | `face`, all | Is there one preview for every expression in README section 3? |
| D2 | `face`, emotions at 320x420 | Can you tell each emotion from the rest face? |
| D3 | `face`, `side` with `blink` | Are both eyes fully closed, with no white or iris showing? |
| D4 | `face`, speech at 320x420 | Are the five mouth shapes different from each other? |
| D5 | `face`, all | Does each expression follow that persona's notes in `vocabulary.json`? |
| D6 | `face-smug`, `face-wink` | Are both friendly, with nothing mocking or flirtatious? |
| D7 | `side`, all | Do the eyes, brows and mouth lie on the face, with none floating, sinking in or crossing its edge? |

## Window

| Id | Look at | Check |
| --- | --- | --- |
| E1 | `turn` front | Is the whole figure inside the frame, including the ears, tail and shoes? |
| E2 | `turn` front on light, dark and hard, at 320x420 | Are the face and both hands clear on all three? |
| E3 | `sit`, all | Does she sit without cloth, legs or tail cutting through each other? |
| E4 | All transparent previews | Are all four corners fully transparent, with no card, glow or shadow? |
| E5 | The product window | Do blinking, speech and idle motion run without a visible jump, and does everything stop with reduced motion on? |

## Verdict

- All checks yes: ready for the owner to look at. This is not an approval to release.
- Any no: `rejected`. The next build takes a new version number.

Record the file name, its SHA-256, the reviewer, the date, the verdict and any failed ids.

**No figure has been through this list yet.** The known flaws in README section 8 would fail C4 or C5 as the files stand.
