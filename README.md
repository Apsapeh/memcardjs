# memcardjs

A minimalistic quiz and exam-prep web app, built with Vue 3 + Vite + Pinia + Vue Router.
Static site, hostable on **GitHub Pages**.

## Features

- Quiz mode (single / multiple choice) loaded from JSON packs
- Exam preparation from `data/exam/*.json`:
  - **Topics** — browse every architecture/painting topic with thumbnails and practise its questions
  - **Exam simulation** — draw one random architecture topic and one random painting topic, with both images shown during the quiz
  - **Work on mistakes** — the results screen offers a review of only the questions missed in that attempt; the global saved-mistakes bank is available from Home and can be replayed until questions are answered correctly
- Correct answers that were not selected are outlined with a dashed border, so they are easy to tell apart from picked answers
- Per-quiz / per-topic attempt history and accuracy statistics (stored in `localStorage`)
- Minimalistic, clear UI with a responsive layout (light & dark)

## Quiz pack schema

Add a file to `data/quiz/<slug>.json`:

```json
{
  "name": "My quiz",
  "questions": [
    {
      "question": "Question text?",
      "mode": "s",
      "rightAnswers": ["A"],
      "wrongAnswers": ["B", "C"],
      "randomWrongAnswers": [{ "from": 1, "to": 9 }]
    }
  ]
}
```

- `mode: "s"` — single answer (choose one option)
- `mode: "a"` — multiple answers (select all that apply)
- `randomWrongAnswers` — optional list of numeric ranges; one random wrong answer is drawn per range (deduplicated against the right/wrong answers)

Existing packs: `data/quiz/russian_art_quiz.json`, `data/quiz/test.json`

## Exam pack schema

Exam packs live in `data/exam/<slug>.json`. A topic combines its own `quiz`
with the quizzes of every `examQuestions` id it references.

```json
{
  "name": "Exam name",
  "description": "Optional description",
  "sections": [
    {
      "id": "architecture",
      "title": "Architecture",
      "topics": [
        {
          "id": "a01",
          "title": "Topic title",
          "author": "Author",
          "year": "1712–1733",
          "image": "data/exam/res/art/example.webp",
          "examQuestions": ["1.1"],
          "theory": ["Optional theory note"],
          "quiz": [
            {
              "question": "Question?",
              "mode": "s",
              "rightAnswers": ["A"],
              "wrongAnswers": ["B", "C"]
            }
          ]
        }
      ]
    }
  ],
  "examQuestions": {
    "1.1": {
      "id": "1.1",
      "text": "Exam question text",
      "theory": ["Optional theory note"],
      "quiz": []
    }
  }
}
```

The exam simulation draws one topic from the `architecture` section and one
from the `painting` section (falling back to the first two sections).

Storage keys: `memcardjs.stats.v1` (attempts) and
`memcardjs.mistakes.v1` (questions to review).

## Run locally

```sh
npm install
npm run dev
```

## Build & type-check

```sh
npm run build
```

## Deploy to GitHub Pages

1. Push to `main` or `develop` (the workflow lives in `.github/workflows/deploy.yml`)
2. In the repo settings: **Settings → Pages → Build and deployment → Source: GitHub Actions**
3. The app will be served at `https://<user>.github.io/memcardjs/`

The Vite `base` is set to `/memcardjs/` in `vite.config.ts`. Change it if your repository has a different name.
