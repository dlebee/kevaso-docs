import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, text, type Beat } from '../../ui/lab.ts'

/** One table line, padded the way kvo pads its columns. */
const row = (widths: number[], ...cells: string[]) => cells.map((c, i) => c.padEnd(widths[i] ?? 0)).join('').trimEnd()
const PANES = [16, 10, 8, 9, 10, 10]

const inSvg = `<svg class="viz" viewBox="0 0 720 220" role="img" aria-label="Your kvo talks to the control plane, which asks host hv1 to run a command, a shell or a file copy inside the silo api.">
  <g class="box" id="you"><rect x="14" y="75" width="130" height="70" rx="12"/></g>
  <text x="79" y="107" text-anchor="middle" class="label">you</text>
  <text x="79" y="127" text-anchor="middle" class="sub">kvo</text>
  <path class="wire" id="w1" d="M144 110 L236 110"/>
  <g class="box" id="cp"><rect x="236" y="65" width="170" height="90" rx="12"/></g>
  <text x="321" y="103" text-anchor="middle" class="label">control plane</text>
  <text x="321" y="123" text-anchor="middle" class="sub">checks who you are</text>
  <path class="wire" id="w2" d="M406 110 L478 110"/>
  <g class="box" id="host"><rect x="478" y="20" width="228" height="180" rx="14"/></g>
  <text x="494" y="46" class="sub">host hv1</text>
  <g class="box" id="silo"><rect x="506" y="64" width="172" height="112" rx="12"/></g>
  <text x="592" y="100" text-anchor="middle" class="label">silo api</text>
  <text x="592" y="122" text-anchor="middle" class="sub">no SSH server</text>
  <text x="592" y="154" text-anchor="middle" class="phase" id="what"></text>
</svg>`

const way = (what: string) => (s: SVGElement) => {
  on(s, '#you', '#w1', '#cp', '#w2', '#host', '#silo')
  text(s, '#what', what)
}

const inBeats: Beat[] = [
  {
    say: 'Every way in uses one channel: kvo asks the control plane, which asks the silo’s host to run it inside.',
    cmd: 'kvo exec silo api -n payments -- cat /etc/hostname',
    out: ['api'],
    draw: way('one command'),
  },
  {
    say: '-t gives the command a real terminal, for a full-screen program like top.',
    cmd: 'kvo exec -it silo api -n payments -- top',
    draw: way('top, on a terminal'),
    hold: 2000,
  },
  {
    say: 'kvo ssh is a login shell: bash -l if the image has bash, otherwise sh -l. There is no SSH here.',
    cmd: 'kvo ssh silo api -n payments',
    draw: way('a login shell'),
    hold: 2200,
  },
  {
    say: 'Copy a file in. Name the silo side as silo/NAME:/ABSOLUTE/PATH.',
    cmd: 'kvo cp ./app.conf silo/api:/etc/ -n payments',
    out: ['ok:silo/api:/etc/app.conf: 1 files, 0 folders, 0 links, 612 bytes'],
    draw: way('/etc/app.conf'),
  },
  {
    say: 'A terminal and a file browser in a web page, served on your own computer only.',
    cmd: 'kvo ui silo api -n payments',
    out: ['silo payments/api: http://127.0.0.1:52817/?token=…', '(the link works once, from this machine; Ctrl-C stops it)'],
    draw: way('terminal and files'),
    hold: 2600,
  },
]

const outSvg = `<svg class="viz" viewBox="0 0 720 220" role="img" aria-label="The silo builder pushes its panes to its host at a local address. The host checks them and passes them on, the control plane keeps the latest report, and kvo shows it. Nothing goes back to the silo.">
  <g class="box" id="silo"><rect x="14" y="55" width="186" height="110" rx="12"/></g>
  <text x="107" y="91" text-anchor="middle" class="label">silo builder</text>
  <text x="107" y="113" text-anchor="middle" class="sub">POST /v1/panes</text>
  <text x="107" y="143" text-anchor="middle" class="phase" id="rep"></text>
  <path class="wire" id="w1" d="M200 110 L252 110"/>
  <g class="box" id="host"><rect x="252" y="70" width="140" height="80" rx="12"/></g>
  <text x="322" y="104" text-anchor="middle" class="label">host hv1</text>
  <text x="322" y="124" text-anchor="middle" class="sub">169.254.42.1</text>
  <path class="wire" id="w2" d="M392 110 L440 110"/>
  <g class="box" id="cp"><rect x="440" y="65" width="150" height="90" rx="12"/></g>
  <text x="515" y="103" text-anchor="middle" class="label">control plane</text>
  <text x="515" y="123" text-anchor="middle" class="sub">keeps the latest</text>
  <path class="wire" id="w3" d="M590 110 L626 110"/>
  <g class="box" id="you"><rect x="626" y="75" width="80" height="70" rx="12"/></g>
  <text x="666" y="107" text-anchor="middle" class="label">you</text>
  <text x="666" y="127" text-anchor="middle" class="sub">kvo</text>
  <text x="360" y="200" text-anchor="middle" class="tiny">one way: nothing goes back into the silo</text>
</svg>`

const outBeats: Beat[] = [
  {
    say: 'The silo’s spec turns panes on. A program in the silo pushes a report with one HTTP call. Nothing of Kevaso’s is installed in it.',
    draw: (s) => {
      on(s, '#silo')
      text(s, '#rep', 'build · running 40%')
    },
    hold: 2400,
  },
  {
    say: 'Its host answers at 169.254.42.1, knows the silo by where the call came from, and checks the report before it passes it on.',
    draw: (s) => on(s, '#w1', '#host'),
    hold: 2000,
  },
  {
    say: 'The control plane keeps the latest report as an object named SILO.PANE.',
    cmd: 'kvo get panes -n demo',
    out: [
      row(PANES, 'NAME', 'SILO', 'PANE', 'KIND', 'STATE', 'UPDATED', 'AGE'),
      row(PANES, 'builder.build', 'builder', 'build', 'status', 'running', '4s ago', '2h'),
    ],
    draw: (s) => {
      off(s, '#w1')
      on(s, '#w2', '#cp', '#w3', '#you')
    },
    hold: 2200,
  },
  {
    say: 'Follow one silo’s panes as they change. kvo shows text only, with every control character removed.',
    cmd: 'kvo pane watch builder -n demo',
    out: ['14:02:11 demo/builder [build] running 40% Release build · compiling branch=main'],
    draw: (s) => on(s, '#w1'),
  },
  {
    say: 'The silo reports again, and the new line arrives.',
    out: ['14:02:41 demo/builder [build] running 70% Release build · linking branch=main'],
    draw: (s) => text(s, '#rep', 'build · running 70%'),
    hold: 2600,
  },
]

export const terminals: Lesson = {
  id: 'use/terminals',
  title: 'Terminals and panes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1>Terminals and <span class="grad">panes</span></h1>
      <p class="lead">Five commands take you into a silo, all through the channel <code>kvo exec</code> uses. A
      <strong>pane</strong> goes the other way: a small status display the silo puts out for the people who run it.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="in"><span class="step">1</span>Five ways in</h2>
      <p>No SSH server runs in the silo, no port is opened, and Kevaso installs nothing in it. All five take
      <code>-n NAMESPACE</code>.</p>
      ${labHTML('lab-in', 'One channel, five ways in', inSvg, inBeats)}
      <div class="table"><table>
        <tr><th>You want</th><th>Run</th><th>Needs</th></tr>
        <tr><td>One command</td><td><code>kvo exec silo NAME -- CMD</code></td><td><code>create</code> on <code>silos/exec</code></td></tr>
        <tr><td>A command on a real terminal</td><td><code>kvo exec -it silo NAME -- CMD</code></td><td><code>create</code> on <code>silos/exec</code></td></tr>
        <tr><td>A shell</td><td><code>kvo ssh silo NAME</code></td><td><code>create</code> on <code>silos/ssh</code></td></tr>
        <tr><td>Move files</td><td><code>kvo cp SRC DST</code></td><td>Out of a silo: <code>get</code> on <code>silos/files</code>. Into one: <code>create</code></td></tr>
        <tr><td>A terminal and a file browser in a web page</td><td><code>kvo ui silo NAME</code></td><td>The terminal's and the files' permissions</td></tr>
      </table></div>
      <p>The built-in <code>editor</code> and <code>admin</code> roles have all of them, and <code>viewer</code> has
      none. Check yours with <code>kvo auth can-i create silos/ssh -n payments</code>.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Each command went from your <code>kvo</code> to the control plane, then to the silo's host, which ran it
      inside. <code>kvo cp</code> works like <code>cp</code> and copies folders whole, up to <code>--max-size</code>
      (default <code>1GiB</code>). The page from <code>kvo ui</code> listens on <code>127.0.0.1</code> only, and its
      link works once.</p></div>

      <div class="callout warn"><strong class="t">When you leave, the command stops</strong>
      <p>Close the window or lose your network, and Kevaso stops what it started in the silo. For something meant to
      outlive you, use a daemon. The image needs <code>/bin/sh</code> for a shell, and <code>tar</code> and
      <code>ls</code> for files, so an image built from scratch has none of these ways in. Don't put a secret on a
      command line: it is visible inside the silo while the command runs.</p></div>

      <h2 id="panes"><span class="step">2</span>Turn panes on</h2>
      <p>Panes are off unless the silo's spec turns them on:</p>
      <pre><span class="k">spec</span>:
  <span class="hl">panes:
    allow: [status]
    maxPanes: 4</span></pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Meaning</th><th>Default</th></tr>
        <tr><td><code>allow</code></td><td>Which kinds the silo may report: <code>status</code>, <code>html</code></td><td><code>status</code> only</td></tr>
        <tr><td><code>maxPanes</code></td><td>How many panes it may have</td><td>4, at most 16</td></tr>
      </table></div>
      <p>A program in the silo pushes its panes to its host, at <code>http://169.254.42.1</code>, with one call. Any HTTP
      client works:</p>
      <pre><span class="hl">curl -fsS -H 'Kevaso-Local: 1' -H 'Content-Type: application/json'</span> \
  --data-binary '{"panes":[{"pane":"build","kind":"status","state":"running","progress":0.4}]}' \
  http://169.254.42.1/v1/panes</pre>
      <p>A report has <code>pane</code>, <code>kind</code>, <code>title</code>, <code>state</code>,
      <code>progress</code>, <code>message</code>, <code>fields</code>, <code>bundle</code>, <code>data</code> and <code>ttl</code>. <code>state</code> is
      <code>idle</code>, <code>running</code>, <code>needs-you</code>, <code>done</code> or <code>failed</code>.
      <code>progress</code> is a number from 0 to 1. A report with no <code>ttl</code> goes stale after a minute, so a
      silo that stops pushing shows it; <code>ttl</code> is at most an hour. An answer of <code>204</code> means it was
      taken.</p>
      <p>An <code>html</code> pane names a bundle: a web page, at most 512 KiB. Upload the bundle first, then push the
      report that names it:</p>
      <pre>curl -fsS -X PUT -H 'Kevaso-Local: 1' --data-binary @bundle.tar http://169.254.42.1/v1/panes/bundles/sha256:HEX</pre>
      <p><code>HEX</code> is the bundle's SHA-256, 64 hex digits. This works on <code>cloud-hypervisor</code>,
      <code>docker</code>, <code>podman</code> and <code>tart</code>, at the same address. An OpenShell silo can't push
      panes yet: its host's sandbox endpoint answers <code>404</code>, <code>this host takes no panes</code>.</p>

      <h2 id="watch"><span class="step">3</span>Watch a pane</h2>
      ${labHTML('lab-out', 'A pane goes one way: out', outSvg, outBeats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The silo made one call. Its host checked the report and passed it on, the control plane kept the latest one,
      and <code>kvo</code> drew it as plain text. There is no call that takes anything from a pane back into a silo. What a
      pane says is the silo's own word: every pane is shown the same way, and none is vouched for by Kevaso.
      Reading panes needs <code>get</code>, <code>list</code> and <code>watch</code> on <code>panes</code>, which the
      built-in <code>viewer</code>, <code>editor</code> and <code>admin</code> roles have.</p></div>

      <div class="callout warn"><strong class="t">When a pane goes stale</strong>
      <p>A malformed push, a kind the spec doesn't allow, too much, or too fast cuts the silo off: its pushes answer
      <code>429</code> for a minute, then twice as long each time, up to 15 minutes, and its panes go stale. A good push
      after the wait starts it over. The silo's <code>Panes</code> condition says <code>Pushed</code>, or
      <code>CutOff</code> and why. A control plane that can't be reached answers <code>503</code>, which isn't held
      against the silo.</p>
      <p>An <code>html</code> pane is a web page. <code>kvo</code> never renders one: it shows a line, and
      <code>kvo pane bundle builder.dash -o dash.bundle -n demo</code> saves the page to a file.</p></div>

      <p>You can step into a silo and hear from it. Next: see how much CPU and memory it uses.</p>`
    const stopIn = runLab(root, 'lab-in', inBeats)
    const stopOut = runLab(root, 'lab-out', outBeats)
    return () => {
      stopIn()
      stopOut()
    }
  },
}
