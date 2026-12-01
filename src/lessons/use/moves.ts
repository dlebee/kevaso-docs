import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

/** One table line, padded the way kvo pads its columns. */
const row = (widths: number[], ...cells: string[]) => cells.map((c, i) => c.padEnd(widths[i] ?? 0)).join('').trimEnd()
const WIDE = [7, 19, 10, 8, 7, 12, 12, 11, 13]
const kv = (k: string, v: string) => (k + ':').padEnd(24) + v

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="The silo dev moves from host hv1 to host hv2 with its data: hv1 stops it and lets go, then hv2 starts it. The container web on hv1 is refused a plain move.">
  <g class="box" id="h1"><rect x="14" y="14" width="300" height="150" rx="14"/></g>
  <text x="30" y="38" class="sub">host hv1</text>
  <g class="box" id="h2"><rect x="406" y="14" width="300" height="150" rx="14"/></g>
  <text x="422" y="38" class="sub">host hv2</text>
  <g class="box" id="sa"><rect x="34" y="52" width="130" height="96" rx="12"/>
    <text x="99" y="86" text-anchor="middle" class="label">silo dev</text>
    <text x="99" y="106" text-anchor="middle" class="sub">microVM</text>
  </g>
  <text x="99" y="132" text-anchor="middle" class="phase" id="pa"></text>
  <g class="box" id="web"><rect x="176" y="52" width="124" height="96" rx="12"/>
    <text x="238" y="86" text-anchor="middle" class="label">silo web</text>
    <text x="238" y="106" text-anchor="middle" class="sub">docker</text>
  </g>
  <text x="238" y="132" text-anchor="middle" class="tiny hide" id="pw">move refused</text>
  <path class="wire" id="wm" d="M314 89 L406 89"/>
  <g class="box ghost" id="sb"><rect x="426" y="52" width="130" height="96" rx="12"/>
    <text x="491" y="86" text-anchor="middle" class="label">silo dev</text>
    <text x="491" y="106" text-anchor="middle" class="sub">microVM</text>
  </g>
  <text x="491" y="132" text-anchor="middle" class="phase" id="pb"></text>
  <g class="box" id="st"><rect x="250" y="188" width="220" height="50" rx="12"/></g>
  <text x="360" y="209" text-anchor="middle" class="label">disk and volume</text>
  <text x="360" y="227" text-anchor="middle" class="sub">class shared</text>
  <path class="wire" id="wa" d="M250 213 L99 213 L99 148"/>
  <path class="wire" id="wb" d="M470 213 L491 213 L491 148"/>
  <text x="596" y="205" text-anchor="middle" class="tiny hide" id="ct">condition Moved</text>
  <text x="596" y="225" text-anchor="middle" class="phase" id="cond"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'dev keeps its disk and its volume on a class every host can mount. The MOVABLE column says yes: any worker.',
    cmd: 'kvo get silos -o wide -n demo',
    out: [
      row(WIDE, 'NAME', 'RUNTIME', 'PHASE', 'READY', 'HOST', 'SILO IP', 'SILO IPV6', 'MOVABLE', 'ON-CP-LOSS', 'AGE'),
      row(WIDE, 'dev', 'cloud-hypervisor', 'Running', 'yes', 'hv1', '10.64.1.4', '-', 'yes: any worker', '-', '2h'),
    ],
    draw: (s) => {
      on(s, '#h1', '#sa', '#st', '#wa')
      text(s, '#pa', 'Running')
    },
    hold: 2200,
  },
  {
    say: 'You ask for the move. The Moved condition appears with reason Moving.',
    cmd: 'kvo move silo dev --to hv2 -n demo',
    out: ['silo/dev: moving to hv2 with its data; hv1 stops it first'],
    draw: (s) => {
      cls(s, '#sa', 'warn', 'on')
      text(s, '#pa', 'stopping')
      on(s, '#wm')
      cls(s, '#ct', '', 'hide')
      text(s, '#cond', 'reason Moving')
    },
  },
  {
    say: 'The old host stops the silo and lets go of its volumes first. Only then may the new host start it.',
    cmd: 'kvo describe silo dev -n demo',
    out: [kv('Host', 'hv2'), kv('Moving from', 'hv1 (it stops the silo and lets go first)')],
    draw: (s) => {
      cls(s, '#sa', 'ghost', 'warn')
      off(s, '#wa', '#h1')
      text(s, '#pa', '')
    },
    hold: 2200,
  },
  {
    say: 'hv2 mounts the same disk and volume and starts the silo.',
    draw: (s) => {
      on(s, '#h2', '#wb')
      cls(s, '#sb', 'warn', 'ghost')
      text(s, '#pb', 'Starting')
    },
    hold: 1800,
  },
  {
    say: 'The silo runs again, with its data. The Moved condition ends with reason Moved: moved with its data from hv1 to hv2.',
    cmd: 'kvo get silos -n demo',
    out: [
      row([7, 19, 10, 8, 7], 'NAME', 'RUNTIME', 'PHASE', 'READY', 'HOST', 'AGE'),
      'ok:' + row([7, 19, 10, 8, 7], 'dev', 'cloud-hypervisor', 'Running', 'yes', 'hv2', '2h'),
    ],
    draw: (s) => {
      off(s, '#wm')
      cls(s, '#sb', 'on', 'warn')
      text(s, '#pb', 'Running')
      text(s, '#cond', 'reason Moved')
    },
    hold: 2600,
  },
  {
    say: 'A container is different. Its own files are never kept, so a plain move is refused.',
    cmd: 'kvo move silo web --to hv2 -n shop',
    out: ["err:kvo: Invalid (422): move shop/web: can't move with its data: its root (a docker container's own files) is never kept: not movable; a fresh copy needs onHostLoss: Recreate and --recreate"],
    draw: (s) => {
      cls(s, '#web', 'bad')
      cls(s, '#pw', '', 'hide')
    },
    hold: 3200,
  },
]

export const moves: Lesson = {
  id: 'use/moves',
  title: 'Moves',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1><span class="grad">Moves</span></h1>
      <p class="lead">Silos are stateful, so Kevaso never moves one as a side effect. A silo moves <em>with its data</em>
      only if everything it keeps can attach to another host.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="what"><span class="step">1</span>What can move</h2>
      <p>The narrowest thing a silo keeps decides. <code>kvo get silos -o wide</code> shows the result in the
      <code>MOVABLE</code> column.</p>
      <div class="table"><table>
        <tr><th>What the silo keeps</th><th>Where it can go</th><th><code>MOVABLE</code></th></tr>
        <tr><td>A microVM's own disk on <code>local</code> (the default), or a <code>local</code> claim's volume</td><td>Nowhere: a local Volume's data stays on its host, and every silo using it runs there</td><td><code>no: pinned to hv1 (its disks stay there)</code></td></tr>
        <tr><td>A volume on a provider's volume class</td><td>Another host in the same region</td><td><code>yes: within region region-1 (its volumes)</code></td></tr>
        <tr><td>Its disk and volumes on a class every host can mount</td><td>Any host that runs the class</td><td><code>yes: any worker</code></td></tr>
        <tr><td>A container (<code>docker</code>, <code>podman</code>, <code>openshell-container</code>)</td><td>Its own files are not kept. Only a fresh copy can start elsewhere</td><td></td></tr>
      </table></div>

      <h2 id="policy"><span class="step">2</span>Say what the silo wants</h2>
      <p><code>onHostLoss</code> says how a move goes once the old host is known to be off. It never moves a silo on
      its own.</p>
      <pre><span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  <span class="hl">disk: { class: shared, size: 40Gi }</span>      <span class="cm"># the disk can travel</span>
  volumes:
    - { name: home, <span class="hl">claim: dev-home</span>, mountPath: /home/dev }   <span class="cm"># its VolumeClaim is on shared</span>
  <span class="hl">availability: { onHostLoss: Move }</span></pre>
      <div class="table"><table>
        <tr><th><code>onHostLoss</code></th><th>What a confirmed move does</th></tr>
        <tr><td><code>Wait</code> (default)</td><td>The silo stays on its host. You can still move it by hand if its storage can move</td></tr>
        <tr><td><code>Recreate</code></td><td>A fresh copy from its image starts on another host. Its own disk is lost, by declaration</td></tr>
        <tr><td><code>Move</code></td><td>It starts on another host with its data</td></tr>
      </table></div>
      <p>Kevaso checks this when you apply. <code>Move</code> is refused if anything is pinned, and the message says
      what: <code>disk root uses local on hv1: not movable</code>.</p>

      <h2 id="move"><span class="step">3</span>Move one yourself</h2>
      ${labHTML('lab-moves', 'One silo, two hosts, never two copies', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The old host stopped the silo and let go of its storage before the new host started it, so two copies never
      ran. The silo's <code>Moved</code> condition had reason <code>Moving</code> on the way and ended with reason
      <code>Moved</code>. If the silo comes up somewhere else, back on the old host say, the message is
      <code>move ended: running on HOST</code>. After a move the silo has a new address.</p></div>

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--to HOST</code></td><td>Where to</td></tr>
        <tr><td><code>--recreate</code></td><td>A fresh copy from its image instead of its data. Only for silos with <code>onHostLoss: Recreate</code>. A container needs it</td></tr>
        <tr><td><code>--confirm-fenced</code></td><td>Its host is lost, and you have made sure the old copy is stopped</td></tr>
        <tr><td><code>--insist</code></td><td>With <code>--confirm-fenced</code> only: move even though that host claimed a start of this silo less than 30 seconds ago</td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">When the old host is lost</strong>
      <p>Nobody is there to stop the old copy, so the move needs <code>--confirm-fenced</code>: you say it is stopped.
      That flag needs <code>create</code> on <code>hosts/confirm-off</code>, which only <code>cluster-admin</code> has by
      default, so an editor gets <code>403 Forbidden</code>. A plain move needs <code>create</code> on
      <code>silos/move</code>, which the built-in <code>editor</code> and <code>admin</code> roles have.</p>
      <p>A silo reached on an address that belongs to one host can't leave that host. The move is refused and names
      the address.</p></div>

      <p>You have run commands in silos with <code>kvo exec</code> all along. Next: the other ways in, and a way for a
      silo to report out.</p>`
    return runLab(root, 'lab-moves', beats)
  },
}
