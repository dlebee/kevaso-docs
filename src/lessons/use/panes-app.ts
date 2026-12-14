import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A silo reports a pane to its host. The control plane keeps the latest report. The panes app on your Mac shows it docked in its window, drawn with a rim the app controls, and floats it only when you drag it out.">
  <g class="box" id="silo"><rect x="14" y="80" width="150" height="90" rx="12"/></g>
  <text x="89" y="112" text-anchor="middle" class="label">silo builder</text>
  <text x="89" y="132" text-anchor="middle" class="sub">serves /panes</text>
  <path class="wire" id="w1" d="M164 125 L226 125"/>
  <g class="box" id="cp"><rect x="226" y="80" width="170" height="90" rx="12"/></g>
  <text x="311" y="112" text-anchor="middle" class="label">control plane</text>
  <text x="311" y="132" text-anchor="middle" class="sub">keeps the latest</text>
  <path class="wire" id="w2" d="M396 125 L452 125"/>
  <text x="424" y="114" text-anchor="middle" class="tiny">one way</text>
  <g class="box" id="mac"><rect x="452" y="14" width="254" height="222" rx="14"/></g>
  <text x="468" y="38" class="sub">your Mac · panes app</text>
  <g class="box ghost" id="list"><rect x="466" y="50" width="62" height="174" rx="8"/></g>
  <text x="497" y="74" text-anchor="middle" class="tiny hide" id="list-t">builder</text>
  <text x="497" y="92" text-anchor="middle" class="tiny hide" id="list-u">dash</text>
  <g class="box ghost" id="dock"><rect x="536" y="50" width="156" height="174" rx="9"/></g>
  <text x="614" y="74" text-anchor="middle" class="tiny hide" id="rim">builder · demo · hv1</text>
  <text x="614" y="126" text-anchor="middle" class="label hide" id="pane-t">build 40%</text>
  <text x="614" y="156" text-anchor="middle" class="phase hide" id="pane-s"></text>
  <g class="box ghost" id="out"><rect x="560" y="150" width="150" height="84" rx="10"/></g>
  <text x="635" y="172" text-anchor="middle" class="tiny hide" id="out-r">builder · demo · hv1</text>
  <text x="635" y="204" text-anchor="middle" class="label hide" id="out-t">approve the deploy?</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'A silo pushes a pane to its host, and the control plane keeps the latest report.',
    cmd: 'kvo get panes -n demo',
    draw: (s) => on(s, '#silo', '#w1', '#cp'),
  },
  {
    say: 'kvo panes starts the app in your current context. It asks kvo for short-lived tokens and keeps none. The sidebar lists your silos and their panes.',
    cmd: 'kvo panes',
    draw: (s) => {
      off(s, '#w1')
      on(s, '#w2', '#mac')
      cls(s, '#list', 'on', 'ghost')
      cls(s, '#list-t, #list-u', '', 'hide')
    },
  },
  {
    say: 'Turn a pane on and it docks in the app\'s window, as a tab you can arrange in layouts. Nothing pops up by itself.',
    draw: (s) => {
      cls(s, '#dock', 'on', 'ghost')
      cls(s, '#rim, #pane-t', '', 'hide')
    },
    hold: 2400,
  },
  {
    say: 'The rim and header are drawn by the app, never by the silo. When a pane changes to needs-you, its rim glows.',
    draw: (s) => {
      cls(s, '#dock', 'warn', 'on')
      text(s, '#pane-t', 'approve the deploy?')
      cls(s, '#pane-s', 'warn', 'hide')
      text(s, '#pane-s', 'needs you')
    },
    hold: 2800,
  },
  {
    say: 'Drag its tab out of the window and it floats over your work as a small window. It never takes the keyboard.',
    draw: (s) => {
      cls(s, '#dock', 'ghost', 'warn')
      cls(s, '#rim, #pane-t, #pane-s', 'hide', '')
      cls(s, '#out', 'on warn', 'ghost')
      cls(s, '#out-r, #out-t', '', 'hide')
    },
    hold: 3200,
  },
]

export const panesApp: Lesson = {
  id: 'use/panes-app',
  title: 'The panes app',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · kvo plugins</span>
      <h1>The <span class="grad">panes</span> app</h1>
      <p class="lead">The panes app is Kevaso's own <code>kvo</code> plugin: a small macOS app that shows your silos'
      <strong>panes</strong> in one window, in tabs and layouts you arrange, and lets any of them float over your work
      when you drag it out.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo panes</code></span> <span class="chip ok">official plugin</span></p>

      <div class="cards">
        <div class="card"><h4>Status panes</h4><p>A state, a progress number, a title and a message. The app draws them itself, as plain text.</p></div>
        <div class="card"><h4>HTML panes</h4><p>A small web page from the silo, shown in a sealed view: no network, no storage, no clipboard, no keyboard.</p></div>
        <div class="card"><h4>One way only</h4><p>Panes go from the silo to you. Nothing you do to a pane reaches back into the silo.</p></div>
      </div>

      ${labHTML('lab-panes-app', 'From a silo to your panes app', svg, beats)}

      <h2 id="install"><span class="step">1</span>Install it</h2>
      <p>It needs macOS 14 or later, and no admin rights. Other systems have no client yet.</p>
      <pre>kvo plugin install panes</pre>
      <pre>kvo panes</pre>
      <div class="callout warn"><strong class="t">Not published yet</strong>
      <p>The plugin index these commands install from isn't published, so <code>kvo plugin install panes</code> has
      nothing to install today. Until it is, build the app from a checkout of the source: the app's
      <a href="https://github.com/dlebee/kevaso/blob/main/apps/panes/README.md" target="_blank" rel="noopener">README</a>
      says how, and how to make a local plugin index so the install command works on your own machine.</p></div>

      <div class="table"><table>
        <tr><th>You want</th><th>Today</th></tr>
        <tr><td>See panes as text</td><td><code>kvo get panes</code> and <code>kvo pane watch SILO</code>. They work now</td></tr>
        <tr><td>Save an <code>html</code> pane's page</td><td><code>kvo pane bundle SILO.PANE -o FILE</code>. Works now</td></tr>
        <tr><td>The app through <code>kvo plugin install panes</code></td><td>Not yet: the index isn't published</td></tr>
        <tr><td>The app any other way</td><td>Build it from source, as its README says</td></tr>
      </table></div>

      <h2 id="context"><span class="step">2</span>It uses your kvo sign-in</h2>
      <p>Started with <code>kvo panes</code>, the app takes the server, the CA to trust and the namespace from your current
      context. A context with a client certificate, the one <code>kvoadm init</code> writes, can't be used this way: sign
      in with <code>kvo login</code> first.</p>
      <p>Started by hand, it signs in itself. Press <strong>Add Cluster…</strong> and give the server and the CA
      fingerprint, as for <code>kvo login</code>. It trusts only that cluster's CA, and keeps its own session in the macOS
      keychain as <code>com.kevaso.panes</code>, apart from <code>kvo</code>'s.</p>

      <h2 id="workspace"><span class="step">3</span>Docked and floating panes</h2>
      <p>The app is one window. The sidebar lists the namespace's silos and their panes; the toolbar picks the cluster and
      namespace, lays the panes out, and counts the ones that need you.</p>
      <ul>
        <li><strong>Click a pane</strong> in the sidebar and it docks in the window as a tab. Nothing pops up by itself.</li>
        <li><strong>Drag a tab</strong> (or a sidebar row) onto the edge of another pane to split, or onto its middle to add a tab.
        Drag the lines between panes to resize them, or pick a layout in the toolbar: one pane, two columns, a grid, or one
        big pane and a stack.</li>
        <li><strong>Drag a tab out of the window</strong>, or press its float button, and the pane floats over your work as a
        small window. Its header drags it, its edges resize it, and its dock button puts it back where it was.</li>
        <li>The layout is kept for each cluster and namespace. Switching namespace brings back that namespace's layout.</li>
        <li><strong>A pane can't move, resize, focus or close any window</strong>, and gets no keystrokes, docked or floating.
        What its page asks for is ignored.</li>
        <li>The rim and tab show the silo's name, namespace and host, and marks for <em>stale</em> and <em>needs you</em>,
        all drawn by the app. A pane can't pose as another silo.</li>
        <li>With "Notify me when a pane needs me" ticked, a notification says <code>SILO needs you · PANE · NAMESPACE</code>, at most once a minute for a pane.</li>
        <li>Every pane is drawn the same way. What a silo sends is its own word, never vouched for, so the app treats all of it as untrusted.</li>
      </ul>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The silo never talked to your Mac. It served a report, Kevaso kept the latest one, and the app read it with your
      own access. That is why a pane can ask for your attention and still can't do anything to you.</p></div>

      <p>How a silo turns panes on and reports one is in <a href="#/use/terminals">Terminals and panes</a>. How plugins are
      found and installed is in <a href="#/use/kvo-plugins">kvo plugins</a>.</p>`
    return runLab(root, 'lab-panes-app', beats)
  },
}
