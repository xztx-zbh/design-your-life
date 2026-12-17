# Contributing

Thanks for taking the time to contribute.

## Setup

```bash
npm install
npm run dev      # http://localhost:5200
npm run test     # unit tests
npm run build    # typecheck + production build
```

Node.js 20+ is recommended.

## Ground rules

- **Never commit an API key.** Keys are entered in the app and stored in the
  browser's `localStorage`; the repository must stay free of secrets.
- Keep the product honest: no progress bars, streak counters, scores, or
  “you should decide now” language.
- AI output is untrusted input. Validate node ids and never render model text
  as HTML.
- Prefer small, focused pull requests with a short explanation and a test for
  pure logic.
- Run `npm run test` and `npm run build` before opening a PR.

## Reporting bugs

Please include:

1. What you did (steps).
2. What you expected.
3. What happened (console errors if any).
4. Whether an API key was configured, and which provider (never paste the key).

## Ideas and scope

The project deliberately stays small: a hand-drawn canvas, manual links, and a
low-interruption AI mirror. Features that push the user toward a decision
(“best path”, rankings, reminders) are out of scope.
