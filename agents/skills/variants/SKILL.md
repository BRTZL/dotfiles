---
name: variants
description: Design 2 to 4 real alternatives for a screen, flow or component, show them in ONE image that also explains the problem and the solution, ask "A, B or C?", then build the pick. Use when the user wants a UI prototyped, redesigned or improved before it is built, asks for options, variants, versions, alternatives or proposals to choose from, says "use stageshow to prototype" or "show me first", or whenever you are about to ask them a visual or design question. Not for marketing images, social posts, demo videos or README art with nothing to choose (use stageshow), and not for logic or data-model prototypes.
---

# Variants

The user runs many projects at once and opens your question with no memory of it. One image has to bring them back, show what is wrong, and let them answer with one letter.

**The deliverable is one 16:9 image and one question.** Explanation on the left, options on the right.

## Workflow

`SKILL` is this file's folder, `STAGE` is the stageshow skill beside it (`../stageshow`).

1. **See today's screen.** Capture the real one (running app, staging, simulator, or a screenshot in the thread). Never redraw it from memory. For a new feature, capture the screen it will live on.
2. **Name the problem.** At most 3 marks, each something visible on that screen, in words a person outside the team understands. "Closing one Tuesday takes 9 clicks", not "poor information architecture".
3. **Look around, briefly.** How do two or three good products solve this? Take the idea, not the look.
4. **Choose 3 options that differ in structure:** what comes first, what is hidden, how you act on it. Different colors or corners of one layout are one option. Use 2 when only 2 are honest, 4 at most. Every option must be one you would be happy to build. Decide which one you recommend.
5. **Draw them** with stageshow. Read its `SKILL.md` for the drawing rules, then:
   - `cp -R SKILL/template STAGE/examples/<project>-<feature>`, delete `board.json` from the copy, and replace the content.
   - Use the product's real fonts, colors, icons and words, and the same data in every option. Include one long name and one awkward value; that is where layouts break.
   - Draw every size the screen exists in: computer and phone, not phone only. Draw the computer around 460 to 640 wide, cropped to the part that changes.
   - Keep the stage background `#1c1c1c`, so nothing shows around a mockup.
6. **Film them.** Output goes to the design folder the user's instructions name, otherwise the scratchpad:
   `node SKILL/scripts/film.mjs <example> <outDir> a b c a-web b-web c-web`
7. **Compose the board.** Copy `SKILL/template/board.json` to `<outDir>`, fill it in, then:
   `node SKILL/scripts/board.mjs <outDir>/board.json <outDir>/board.png`
   It picks the largest layout that fits and fails on wrapped lines, thin margins and unreadable mockups. Fix the cause; never send a board that failed.
8. **Open the PNG and read it** as someone who has never seen the project. Can you say what is wrong and how A differs from B in ten seconds? Is any text cut, any box off its target? The checks cannot see this. Fix, then look again.
9. **Show, then ask.** Send the image to the user before the question (in T3: `send_to_user` with `![](/absolute/path/board.png)`), because the question may cover your other text. Then ask through the question tool:
   - Question: `<Project>, <screen>: A, B or C?` and nothing else.
   - Options: just the letters, the recommended one first and marked "(Recommended)".

## Their answer

- **A letter:** that is the approval. Say what you are building and build it. Do not ask again. When it ships, delete your `STAGE/examples/<project>-<feature>` folder; the board stays as the record.
- **A mix ("A and B") or a change:** draw it, send one new board with the new version beside the closest old one, and ask again.
- **"I'm lost" or a question back:** the board failed, not the user. Fix the left side first: plainer problem, clearer marks.
- **They only asked to see designs:** stop after the pick and record it.
- **Nobody can answer** (delegated work, "don't ask me"): take your recommendation, say so, and keep the board for them.

## Motion and flows

A still cannot settle how something moves. When the difference is an animation, a gesture or a sequence of steps, script each view and record **every** option, same length:
`node SKILL/scripts/film.mjs <example> <outDir> a b c --clip 8`
Still send the board, with the frame that shows the difference, and put the clips under it in the same message, labelled A, B, C. Then ask once.

## Several screens

One board and one question per screen, most important first. Wait for the answer when it changes the next board; otherwise prepare them all and ask in one batch. Never put two decisions in one image.

## board.json

| Field | What |
|---|---|
| `where` | Path to the screen: project, area, screen |
| `who` | One line: who uses it and what for |
| `problem.img` | Today's real screen, cropped to where the problem is |
| `problem.marks` | 1 to 3 of `{ box: [x, y, w, h], says, more }`. `box` is in percent of the image; leave it out when the problem has no place on screen |
| `solution` | One sentence |
| `note` | Optional, beside "Your options", such as "computer and phone" |
| `options` | 2 to 4 of `{ name, line, imgs }`. Name in 1 or 2 words, line under about 35 characters |
| `options[].imgs` | Paths, or `{ src, density, frame }`. `density` is image pixels per layout pixel (2 for the film script, 3 for most phone screenshots). `frame` is `phone` or `window` for a bare screenshot |

Paths are relative to `board.json`. "Mockups shrink" means they are too small to read: crop them, draw them narrower, or show fewer options.
