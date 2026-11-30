import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="You add a publisher's signed index, kvo installs a plugin from it into your own folder, and the plugin then calls the cluster as you with a short-lived token.">
  <g class="box" id="you"><rect x="14" y="80" width="110" height="70" rx="12"/></g>
  <text x="69" y="112" text-anchor="middle" class="label">you</text>
  <text x="69" y="132" text-anchor="middle" class="sub">kvo</text>
  <path class="wire" id="p1" d="M124 100 L190 62"/>
  <g class="box ghost" id="index"><rect x="190" y="20" width="200" height="74" rx="12"/></g>
  <text x="290" y="52" text-anchor="middle" class="label">index acme</text>
  <text x="290" y="72" text-anchor="middle" class="sub">signed list of plugins</text>
  <path class="wire" id="p2" d="M290 94 L290 132"/>
  <g class="box" id="folder"><rect x="190" y="132" width="200" height="82" rx="12"/></g>
  <text x="290" y="160" text-anchor="middle" class="label">your plugins folder</text>
  <text x="290" y="180" text-anchor="middle" class="sub hide" id="plugin">acme/foo 0.1.0</text>
  <text x="290" y="200" text-anchor="middle" class="phase" id="checked"></text>
  <path class="wire" id="p3" d="M390 173 L480 130"/>
  <g class="box" id="cluster"><rect x="480" y="70" width="226" height="90" rx="12"/></g>
  <text x="593" y="102" text-anchor="middle" class="label">the cluster</text>
  <text x="593" y="122" text-anchor="middle" class="sub">your context, your rights</text>
  <text x="593" y="146" text-anchor="middle" class="phase" id="tok"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'You trust a publisher on purpose: its index, checked with the key you give.',
    cmd: 'kvo plugin index add https://plugins.example.com/index.json --key ed25519:…',
    out: ['ok:added index acme (signature verified); its plugins are acme/NAME'],
    draw: (s) => {
      on(s, '#you', '#p1')
      cls(s, '#index', 'on', 'ghost')
    },
  },
  {
    say: 'kvo downloads the build for your system and checks it against the hash in the signed index.',
    cmd: 'kvo plugin install acme/foo',
    out: ['ok:installed acme/foo 0.1.0 for darwin/arm64 (sha256 3b1f7c0a9d2e… verified)', 'run it with: kvo acme/foo'],
    draw: (s) => {
      off(s, '#p1')
      on(s, '#p2', '#folder')
      cls(s, '#plugin', '', 'hide')
      text(s, '#checked', 'sha256 verified')
    },
    hold: 2200,
  },
  {
    say: 'The plugin runs on your machine, as you. It gets a short-lived token, never your sign-in.',
    cmd: 'kvo acme/foo',
    draw: (s) => {
      off(s, '#p2')
      on(s, '#p3', '#cluster')
      text(s, '#tok', 'short-lived token')
    },
    hold: 2800,
  },
]

export const kvoPlugins: Lesson = {
  id: 'use/kvo-plugins',
  title: 'kvo plugins',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Reference</span>
      <h1>kvo <span class="grad">plugins</span></h1>
      <p class="lead">A <strong>kvo plugin</strong> is a program you install next to <code>kvo</code> and run as
      <code>kvo NAME</code>. It runs on your own machine, as you, with your current context.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>
      <p>In Kevaso, "plugin" means only this: an add-on to the <code>kvo</code> client. What the cluster itself runs
      comes from drivers and providers, in <a href="#/providers/interfaces">Interfaces, drivers and providers</a>.</p>

      <h2 id="index"><span class="step">1</span>Where plugins come from</h2>
      <p>An <strong>index</strong> is one signed file. It lists plugins, their versions, and a build per operating
      system and CPU. <code>kvo</code> checks the signature before it reads the file.</p>
      <div class="table"><table>
        <tr><th>Index</th><th>How</th></tr>
        <tr><td>Kevaso's own</td><td>Built into <code>kvo</code>. <span class="chip warn">not published yet</span></td></tr>
        <tr><td>Another publisher's</td><td>You add it on purpose, with its key. Its plugins always carry its name: <code>acme/foo</code></td></tr>
        <tr><td>One of your own</td><td><code>KVO_PLUGIN_INDEX</code> (a URL) and <code>KVO_PLUGIN_INDEX_KEY</code> replace the built-in pair</td></tr>
      </table></div>

      <h2 id="install"><span class="step">2</span>Install one and run it</h2>
      ${labHTML('lab-plugins', 'From a signed index to a running plugin', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The plugin went into your own folder, with no administrator rights. <code>kvo</code> started it with the
      cluster's address, the cluster's CA and your default namespace in <code>KVO_PLUGIN_SERVER</code>,
      <code>KVO_PLUGIN_CA_FILE</code> and <code>KVO_PLUGIN_NAMESPACE</code>. When it needed a token it ran
      <code>kvo plugin token</code>, which prints a short-lived one. It has your permissions and no more.</p></div>

      <div class="callout warn"><strong class="t">What goes wrong</strong>
      <p>Kevaso's own index isn't published yet, so <code>kvo plugin install panes</code> installs nothing and says:
      <code>the Kevaso plugin index isn't published yet (no key built into this kvo); add an index with kvo plugin index add</code>.
      A plugin with no build for your system says so and exits with an error, for example
      <code>panes has no build for linux/arm64 yet (built for: darwin/arm64)</code>. A context that signs in with a
      client certificate is refused: <code>kvo</code> never hands a plugin a key.</p></div>

      <h2 id="commands"><span class="step">3</span>The commands</h2>
      <div class="table"><table>
        <tr><th>Command</th><th>Does</th></tr>
        <tr><td><code>kvo plugin search [TERM]</code></td><td>Lists the plugins in every index you trust, and whether there is a build for your system</td></tr>
        <tr><td><code>kvo plugin install NAME[@VERSION]</code></td><td>Installs the newest release with a build for your operating system and CPU. A pre-release only with <code>@VERSION</code></td></tr>
        <tr><td><code>kvo plugin list</code></td><td>What is installed and from which index</td></tr>
        <tr><td><code>kvo plugin upgrade [NAME]</code></td><td>Moves one plugin, or all of them, to the newest release</td></tr>
        <tr><td><code>kvo plugin remove NAME</code></td><td>Removes it</td></tr>
        <tr><td><code>kvo NAME [ARGS…]</code></td><td>Runs an installed plugin. Its arguments, output and exit code pass through untouched</td></tr>
        <tr><td><code>kvo plugin index add URL --key ed25519:… [--name NAME]</code></td><td>Trusts an index, after checking its signature with the key you gave. The name is the one the index suggests, or <code>--name</code>. It is never <code>kevaso</code></td></tr>
        <tr><td><code>kvo plugin index list</code></td><td>Name, address and key of each index</td></tr>
        <tr><td><code>kvo plugin index remove NAME</code></td><td>Stops trusting it. Refused while a plugin from it is installed</td></tr>
      </table></div>
      <p>A plugin never takes the name of a <code>kvo</code> command: a built-in command always wins, and
      <code>kvo plugin install</code> refuses those names. One version of a plugin is installed at a time.</p>

      <h2 id="folder"><span class="step">4</span>Where it is installed</h2>
      <div class="table"><table>
        <tr><th>OS</th><th>Folder</th></tr>
        <tr><td>macOS</td><td><code>~/Library/Application Support/Kevaso/kvo/plugins</code></td></tr>
        <tr><td>Windows</td><td><code>%LOCALAPPDATA%\\Kevaso\\kvo\\plugins</code></td></tr>
        <tr><td>Linux</td><td><code>$XDG_DATA_HOME/kevaso/kvo/plugins</code>, or <code>~/.local/share/kevaso/kvo/plugins</code></td></tr>
      </table></div>
      <p><code>KVO_PLUGINS_DIR</code> replaces it. Indexes are fetched over HTTPS, and over plain HTTP only from your own
      machine.</p>

      <p>Every other command is in <a href="#/use/reference">Every kvo command</a>.</p>`
    return runLab(root, 'lab-plugins', beats)
  },
}
