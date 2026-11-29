# Style guide

How a lesson looks and reads, so every page feels like the others. Three finished lessons are the
models: `src/lessons/use/first-silo.ts`, `src/lessons/admin/single-node.ts` and
`src/lessons/providers/linode-ip.ts`. Read one before writing.

## The three parts

| Part | Tool | Rule |
|---|---|---|
| Use | `kvo` | Only what a signed-in user can run. No provider is named |
| Administer | `kvoadm` | What an administrator runs from their computer. Cluster-wide `kvo` goes as `bin/kvoadm kvo …`. No provider is named |
| Providers | plugins | Everything specific to one provider, and only that |

In Use and Administer, examples that need a provider say `provider: cloud` and `region: region-1`,
and link to Providers for the real ones.

## Lesson anatomy

1. `<span class="eyebrow">Part · Section</span>`, an `<h1>` with one `<span class="grad">` word, a
   `<p class="lead">` of one or two sentences.
2. A `who` line: `<p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>`, or
   `runs as <b>the administrator</b> · <code>kvoadm</code>`.
3. Numbered `<h2 id="…"><span class="step">1</span>Title</h2>` sections. Short paragraphs.
4. At least one **WATCH** lab (`labHTML` + `runLab` from `src/ui/lab.ts`): a picture that moves
   and the real commands with their real output, in step. Reference pages (every command, in
   tables) may have none.
5. A `callout ok` titled "What just happened", and a `callout warn` for what goes wrong.
6. A closing line that leads to the next lesson.

## Writing

- Short sentences, second person, active voice. One new term at a time, in `<strong>` and defined.
- Plain words: say what a thing does, not what it is called inside the code.
- No em dashes as asides, no "not X, but Y" framing, no filler.
- A lesson is short: one idea, 150 to 400 words outside tables, YAML and labs. Split a long
  subject into numbered steps, not into walls of text.
- No personal examples: no real IPs, test machines, people or test runs. Use `203.0.113.x` and
  `198.51.100.x` for public IPv4, `2001:db8::/32` for IPv6, `10.64.x.x` for silo IPs, hosts
  `hv1`, `hv2`, `baremetal-1`, namespaces `demo`, `shop`, `payments`.
- Commands are shown as a person types them, one per line. No `eval`, `awk` or shell chains.
- Steps that differ by OS: say which OS in a small table, one row per OS.

## Technically correct, always

Every command, flag, YAML field, default, status, reason and quoted output must be real. Take it
from the current markdown docs (repo root, just checked against the code) or from core's source.
If you can't confirm an output line, don't show it: describe the step in the caption instead.
Trim long real outputs with real lines only; never invent a line.

## Labs

```ts
const beats: Beat[] = [
  { say: 'Caption for this beat.', cmd: 'kvo apply -f web.yaml', out: ['ok:silo/web created'], draw: (s) => on(s, '#you', '#w1') },
]
// in render():  ${labHTML('lab-id', 'Title', svg, beats)}  …  return runLab(root, 'lab-id', beats)
```

- `admin: true` on a beat marks a `kvoadm` command (amber `#` prompt).
- Output lines may start with `ok:`, `warn:` or `err:` to color them.
- With two labs on a page, return `() => { stopA(); stopB() }`.

### Pictures

- `<svg class="viz" viewBox="0 0 720 H" role="img" aria-label="…one sentence saying what it shows…">`,
  H between 200 and 280.
- Boxes: `<g class="box" id="x"><rect … rx="12"/></g>`. States are classes: `on` (mint, active),
  `warn` (amber, in progress), `bad` (red dashed, failed or lost), `ghost` (not there yet).
- Wires: `<path class="wire" id="w" d="…"/>`; `on` makes it flow.
- Text classes: `label` (names), `sub` (mono, kinds), `tiny` (notes), `phase` (a status).
  `hide` hides anything until a beat shows it.
- Helpers: `on`, `off`, `cls(svg, sel, add, remove)`, `text(svg, sel, value)`.
- Keep text inside its box: about 7 px per character at `label`, 7.2 at `sub`. Leave 12 px inside.
- At most 7 boxes. Colors mean states, never decoration. No hex colors in a lesson.

## Other components

`cards > card` (3 or 4 at most), `callout` (`ok`, `warn`), `.table > table`, `pre` with
`<span class="k">` keys, `<span class="hl">` the part being taught, `<span class="cm">` comments,
`chip ok|warn|bad`. All are in `src/style.css`. Don't add CSS in a lesson; ask for a shared class.

## Files

- A lesson is `src/lessons/<part>/<name>.ts`, exporting one `Lesson` with `id: '<part>/<name>'`.
- Add it to your group's file in `src/nav/` (`lesson:` and a one-line `blurb:`).
- Don't edit `src/style.css`, `src/ui/`, `src/main.ts` or `src/lessons/index.ts`.
- `npm run build` must pass.
