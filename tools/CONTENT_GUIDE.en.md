# English Content Guide (D2 tone rules)

Rules for writing the English hexagram interpretations. The Korean files
(`content/ko/hexagrams/NN.json`) are the **source of meaning** — but the English
version is a **localization, not a translation**.

## Reader

Any adult starting their day. Work situations (collaboration, waiting on a
decision, feedback, proposals) are welcome, but never assume a specific job,
rank, age, or family shape.

## Voice

- Calm, warm, second person ("you"). Contractions are fine — this is not a scholarly text.
- No fortune-teller drama, no fatalistic certainty ("this will definitely happen"), no fear.
- Sprinkle in a question the reader can sit with.
- Avoid "your boss" / "your manager" — prefer "those above you", "the people you work with".
  `manager`, `promotion`, `paycheck` are rationed to **once per file** (validate.js enforces).

## Hexagram names

Use the Wilhelm-Baynes names already in `hexagrams.base.json` (`name_en`).
Do not invent new names in the text.

## Fields & lengths (validate.js enforces, in characters)

| Field | What it is | Length |
|-------|-----------|--------|
| `num` | matches filename | — |
| `tagline` | the hexagram in one image-rich line | 10–80 |
| `gwasa_translation` | the Judgment, rendered in modern English | 20–320 |
| `core` | the whole hexagram: ① its image ② applied to today ③ something to chew on | 300–1000 |
| `lens.work` | work & tasks | 170–620 |
| `lens.relations` | colleagues, people above/below you, family, friends | 170–620 |
| `lens.money` | attitude toward money — never specific investment advice | 170–620 |
| `lens.wellbeing` | body, mood, pace | 170–620 |
| `cautions[]` | 2–4 practical "try this today" lines | 15–140 each |
| `reflections[]` | 1–2 questions, must end with `?` | 15–170 each |
| `lines[6]` | six line texts, bottom (line 1) → top (line 6) | — |
| `lines[].translation` | the line text in modern English | 15–280 |
| `lines[].guidance` | read when this line is *moving*; reflect the line's position (1=beginning, 6=end) | 170–620 |

## Quality bar

1. Faithful to the traditional meaning (check the Korean file + the classical text in base)
2. Concrete — no horoscope filler ("good things await you")
3. Each hexagram keeps its own imagery (see `trigram_desc` — Korean, translate the image, e.g. "clouds above the sky")
4. After writing, always run `node tools/validate.js en START-END` until zero errors
