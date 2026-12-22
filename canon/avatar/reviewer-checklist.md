# Neutral avatar reviewer checklist v1

Use this with the preview set from [`README.md`](README.md) section 8. Answer each check yes or no by looking at the named previews. Every check is written so that **yes is a pass**. One no rejects the version. Record the ids that failed and what you saw.

If a preview is missing, the answer is no. Run the format checker first. This list covers looks only, and does not repeat the budgets or file rules in `avatar-format.json`.

To check a colour, sample a flat area away from lines and edges in the 640x840 render.

## Figure

| Id | Look at | Check |
| --- | --- | --- |
| A1 | `full` front | Is the figure about seven heads tall, from crown to sole? |
| A2 | `turn` front | Are the eyes at mid-height on the skull, not lower? |
| A3 | `full`, all | Does the figure read as an adult, with nothing childlike? |
| A4 | `full`, all | Is the chest one flat plane and the jacket straight, with nothing sexualised? |
| A5 | `turn`, all | Is the hair one smooth cap, with no strands, fringe or parting? |
| A6 | `turn`, all | Are there no ears of any kind? |
| A7 | `turn` front | Does each hand show separate fingers and a thumb, including at 320x420, with no nails, knuckles or creases? |
| A8 | `turn` back | Can you tell at once that this is the back? |
| A9 | `tpose` | Are the arms level, the palms down, the feet parallel and the soles flat? |
| A10 | `tpose` | Do the left and right sides match? |
| A11 | `turn` front | Do the shoulders slope into the sleeves as one smooth line, with no step or notch? |

## Clothing and identity

| Id | Look at | Check |
| --- | --- | --- |
| B1 | `turn` front | Is the clothing only a jacket with a soft collar and one front seam, trousers and plain shoes? |
| B2 | All | Is it free of a tie, lapels, trim, pockets, buttons, badges, jewellery, glasses, hats and props? |
| B3 | All | Is it free of cat ears, a tail and coloured hair under-light? |
| B4 | All | Is the jacket green the only colour, with everything else grey, slate, off-white, cream or ink? |
| B5 | All | Is it free of text, numbers and logos? |
| B6 | All | Does it look like a person in a jacket, not a robot, a doll or a mask? |
| B7 | All | Does it remind you of no real person, commercial character or other companion product? If it does, answer no and name it. |
| B8 | `turn` front | Do the face and hands look like warm off-white paper, neither grey nor a natural skin tone? |

## Flat look

| Id | Look at | Check |
| --- | --- | --- |
| C1 | `turn`, all | Does each material show exactly two flat tones, lit and shadow? |
| C2 | `turn`, all | Is the edge between the two tones hard, with no gradient? |
| C3 | `turn`, all | Do sampled lit and shadow colours match the colour table in README section 2, within ΔE00 3? |
| C4 | `turn` and `full` | Is the outline unbroken and even in width around the whole figure? |
| C5 | `turn` three-quarter | Are the only inner lines at the chin, sleeve edges, collar, cuffs, hem, fingers, thumb, hairline and front seam? |
| C6 | `turn`, all | Is the eye highlight the only highlight, with no shine, glow or rim light? |
| C7 | All | Are there no holes, flickering faces or parts poking through each other? |

## Expressions

| Id | Look at | Check |
| --- | --- | --- |
| D1 | `face`, all | Is there one preview for every expression and viseme in README section 3? |
| D2 | `face-neutral` | Does it look calm, attentive and slightly warm, not blank, sad, worried or stern? |
| D3 | `face`, emotions at 320x420 | With the labels hidden, can you tell the emotions apart? |
| D4 | `face-blink` | Are both eyes fully closed to a thin bar, with no highlight left? |
| D5 | `face`, visemes at 320x420 | Are the five mouth shapes different from each other? |
| D6 | `face-smug`, `face-wink` | Are both friendly, with nothing mocking or flirtatious? |
| D7 | `face`, all | Do the eyes, brows and mouth lie on the face, with none floating or sinking in? |
| D8 | `face-neutral`, `face-happy`, `face-smug` at 320x420 | With the labels hidden, can you tell these three apart? |

## Window

| Id | Look at | Check |
| --- | --- | --- |
| E1 | `turn` front | Are the head and both hands fully inside the frame? |
| E2 | `full` front | Is the whole figure inside the frame, including the shoes? |
| E3 | `turn` front on light, dark and hard, at 320x420 | Are the face and both hands clear on all three? |
| E4 | `turn` front on light and dark, at 320x420 | Is the whole outline of the figure easy to follow on both? |
| E5 | All transparent previews | Are all four corners fully transparent, with no card, glow or shadow? |

## Verdict

- All checks yes: ready for the owner to look at. This is not an approval to release.
- Any no: `rejected`. The next build takes a new version number.

Record the file name, its SHA-256, the reviewer, the date, the verdict and any failed ids.
