import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="kvoadm rolls a new kevasod over three hosts: the system node first, then the two workers together, each with the build for its own system, while the silos on the workers keep running.">
  <g class="box" id="adm"><rect x="235" y="12" width="250" height="46" rx="12"/></g>
  <text x="360" y="32" text-anchor="middle" class="label">kvoadm upgrade</text>
  <text x="360" y="48" text-anchor="middle" class="tiny">your computer · two builds</text>
  <path class="wire" id="w1" d="M300 58 L120 92"/>
  <path class="wire" id="w2" d="M360 58 L360 92"/>
  <path class="wire" id="w3" d="M420 58 L600 92"/>

  <g class="box" id="h1"><rect x="14" y="92" width="212" height="146" rx="14"/></g>
  <text x="30" y="116" class="label">hv1</text>
  <text x="30" y="134" class="sub">system · linux/x86_64</text>
  <text x="30" y="154" class="tiny" id="v1">kevasod v0.1.0-rc.14</text>
  <g class="box on" id="cp"><rect x="30" y="176" width="180" height="46" rx="9"/></g>
  <text x="120" y="196" text-anchor="middle" class="label">control plane</text>
  <text x="120" y="212" text-anchor="middle" class="tiny" id="cp-s">API answers</text>

  <g class="box" id="h2"><rect x="254" y="92" width="212" height="146" rx="14"/></g>
  <text x="270" y="116" class="label">hv2</text>
  <text x="270" y="134" class="sub">worker · linux/x86_64</text>
  <text x="270" y="154" class="tiny" id="v2">kevasod v0.1.0-rc.14</text>
  <g class="box on" id="s2"><rect x="270" y="176" width="180" height="46" rx="9"/></g>
  <text x="360" y="196" text-anchor="middle" class="label">silo web</text>
  <text x="360" y="212" text-anchor="middle" class="phase">Running</text>

  <g class="box" id="h3"><rect x="494" y="92" width="212" height="146" rx="14"/></g>
  <text x="510" y="116" class="label">mac1</text>
  <text x="510" y="134" class="sub">worker · darwin/arm64</text>
  <text x="510" y="154" class="tiny" id="v3">kevasod v0.1.0-rc.14</text>
  <g class="box on" id="s3"><rect x="510" y="176" width="180" height="46" rx="9"/></g>
  <text x="600" y="196" text-anchor="middle" class="label">silo build</text>
  <text x="600" y="212" text-anchor="middle" class="phase">Running</text>
</svg>`

const done = (s: SVGElement, host: string, version: string) => {
  cls(s, host, 'on', 'warn')
  text(s, version, 'kevasod v0.1.0-rc.15')
  cls(s, version, 'phase', 'tiny')
}

const beats: Beat[] = [
  {
    say: 'First the plan. It shows the order and which build each host gets, and changes nothing.',
    cmd: 'bin/kvoadm upgrade --kevasod bin/kevasod-linux-amd64 --kevasod bin/kevasod-darwin-arm64 --dry-run',
    admin: true,
    out: [
      'Upgrade to v0.1.0-rc.15:',
      '  1. system hv1',
      '  2. worker hv2, mac1',
      'warn:  note: one system node: the API is away while it restarts (silos keep running)',
      '  hv1: linux/x86_64, bin/kevasod-linux-amd64',
      '  hv2: linux/x86_64, bin/kevasod-linux-amd64',
      '  mac1: darwin/arm64, bin/kevasod-darwin-arm64',
    ],
    draw: (s) => on(s, '#adm', '#w1', '#w2', '#w3'),
    hold: 2600,
  },
  {
    say: 'Now for real. The system node goes first. It checks the signature, runs the new program once, swaps it in and restarts.',
    cmd: 'bin/kvoadm upgrade --kevasod bin/kevasod-linux-amd64 --kevasod bin/kevasod-darwin-arm64',
    admin: true,
    draw: (s) => {
      off(s, '#w2', '#w3')
      cls(s, '#h1', 'warn')
      cls(s, '#cp', 'warn', 'on')
      text(s, '#cp-s', 'API away for a moment')
    },
    hold: 2200,
  },
  {
    say: 'kvoadm waits until hv1 is Ready and reports the new version. Then it goes on.',
    out: ['ok:→ system hv1: v0.1.0-rc.15'],
    draw: (s) => {
      done(s, '#h1', '#v1')
      cls(s, '#cp', 'on', 'warn')
      text(s, '#cp-s', 'API answers')
      off(s, '#w1')
    },
  },
  {
    say: 'Then the workers, two at a time. kevasod restarts on each. Their silos keep running.',
    draw: (s) => {
      on(s, '#w2', '#w3')
      cls(s, '#h2, #h3', 'warn')
    },
    hold: 2200,
  },
  {
    say: 'Each worker got the build for its own system. The whole cluster is on the new version.',
    out: ['ok:→ worker hv2, mac1: v0.1.0-rc.15'],
    draw: (s) => {
      done(s, '#h2', '#v2')
      done(s, '#h3', '#v3')
      off(s, '#w2', '#w3')
    },
    hold: 2800,
  },
]

export const upgrade: Lesson = {
  id: 'admin/upgrade',
  title: 'Upgrade',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Keep it running</span>
      <h1>Upgrade the <span class="grad">cluster</span></h1>
      <p class="lead"><code>kvoadm upgrade</code> rolls a new <code>kevasod</code> over every host, from your computer.
      Silos keep running while their host restarts it.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="get"><span class="step">1</span>Get the new release</h2>
      <p>Download the new release's <code>kvoadm</code> and <code>kevasod</code> together, and upgrade with that new
      <code>kvoadm</code>. A newer <code>kvoadm</code> knows the newer version. An older one may not.</p>
      <p>You need one <code>kevasod</code> <strong>build</strong> for each operating system and CPU in the cluster. With only
      Linux hosts of one CPU, one is enough. A Mac worker needs the macOS build too.</p>

      <h2 id="roll"><span class="step">2</span>Look at the plan, then roll</h2>
      ${labHTML('lab-upgrade', 'A roll over three hosts', svg, beats)}

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--kevasod PATH</code></td><td>The new <code>kevasod</code>. Repeat it, one per operating system and CPU. Each host gets the one for its own. All must carry the same version</td></tr>
        <tr><td><code>--dry-run</code></td><td>Only the plan</td></tr>
        <tr><td><code>--batch N</code></td><td>How many workers restart at once (default 2)</td></tr>
        <tr><td><code>--version V</code></td><td>Must be the version the binary reports. A binary that reports none, or another one, is refused</td></tr>
        <tr><td><code>--cluster NAME</code></td><td>The <a href="#/admin/cluster-folder">cluster folder</a> to act from (default: the only one, or <code>$KVOADM_CLUSTER</code>)</td></tr>
      </table></div>
      <p>The folder knows every host, its SSH address, its host key and your key, so the command names no machine.</p>

      <h2 id="order"><span class="step">3</span>The order</h2>
      <p>System nodes go first, one at a time: <code>db-only</code> hosts, then the others, the leader last. Then workers, a few at a time. After each
      host, <code>kvoadm</code> waits until it is <code>Ready</code> and reports the new version. It stops at the first
      failure and says what is left.</p>
      <p>Each host checks the binary's signature against the key it was set up with. It runs the new program once before the
      swap. A build for another system or CPU fails there, and the old one keeps running.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Only <code>kevasod</code> restarted. A microVM silo is its own service, and a container silo belongs to Docker or
      Podman, so neither stops with it. With one system node, the API is away while that node restarts.</p></div>

      <h2 id="rule"><span class="step">4</span>The version rule</h2>
      <div class="table"><table>
        <tr><th>Rule</th><th>Example</th></tr>
        <tr><td>An upgrade moves forward, by at most one minor version, inside one major</td><td><code>v0.4.2</code> to <code>v0.5.0</code>: yes. <code>v0.4.2</code> to <code>v0.6.0</code>: no, go through <code>v0.5</code></td></tr>
        <tr><td>System nodes are at most one minor apart</td><td>During the roll only</td></tr>
        <tr><td>A worker is never newer than the oldest system node, and at most one minor older</td><td>So system nodes always go first</td></tr>
      </table></div>
      <p>Each host shows its version as <code>status.version</code> in <code>bin/kvoadm kvo get hosts -o yaml</code>.</p>

      <div class="callout warn"><strong class="t">When it refuses</strong>
      <p>It asks every host before it changes any. A host with no build for its system stops the roll:
      <code>no --kevasod for mac1 (darwin/arm64): give a build for each (nothing was changed)</code>.</p>
      <p>It also refuses when restarting one more system node would lose the store's majority, when two builds are for the
      same system, when the builds carry different versions, and when the move breaks the version rule. With exactly two
      system nodes it says to add a third vote first:
      <code>kvoadm system add --host NAME=ADDRESS,db-only</code>.</p></div>

      <p>An upgrade doesn't protect you from losing the machine. Next: <a href="#/admin/backup">take a backup</a>.</p>`
    return runLab(root, 'lab-upgrade', beats)
  },
}
