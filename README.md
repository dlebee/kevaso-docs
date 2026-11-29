# kevaso-docs

Documentation for [Kevaso](https://github.com/dlebee/kevaso), live at
https://dlebee.github.io/kevaso-docs/.

A small Vite + TypeScript app. Every lesson is a short explanation, a picture that moves and the
real commands with their output, playing together. Three parts are kept apart:

| Part | Tool | Folder |
|---|---|---|
| Use | `kvo` | `src/lessons/use/` |
| Administer | `kvoadm` | `src/lessons/admin/` |
| Providers | plugins | `src/lessons/providers/` |

Use and Administer name no provider. Docs for people working on Kevaso live in the core repo's
`docs/`.

## Work on it

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

Read [STYLE_GUIDE.md](STYLE_GUIDE.md) before writing a lesson. A lesson is one file in
`src/lessons/<part>/`, added to its group's file in `src/nav/`. Every command, flag and output
line in a lesson must be real: take it from core's source.

`public/` holds one small redirect page for each address the old site had, so old links still
open the right lesson. A push to `main` builds and publishes the site.
