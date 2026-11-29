import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="kvoadm on your computer connects to the machine over SSH, looks first, records it, installs a signed kevasod, starts the control plane, and brings back an admin certificate and your kvo context.">
  <g class="box" id="pc"><rect x="14" y="30" width="230" height="200" rx="14"/></g>
  <text x="30" y="56" class="sub">your computer</text>
  <g class="box" id="adm"><rect x="34" y="72" width="190" height="42" rx="9"/></g>
  <text x="129" y="98" text-anchor="middle" class="label">kvoadm</text>
  <g class="box ghost" id="folder"><rect x="34" y="126" width="190" height="42" rx="9"/></g>
  <text x="129" y="146" text-anchor="middle" class="sub hide" id="folder-t">cluster folder</text>
  <text x="129" y="160" text-anchor="middle" class="tiny hide" id="folder-s">admin certificate</text>
  <g class="box ghost" id="ctx"><rect x="34" y="178" width="190" height="38" rx="9"/></g>
  <text x="129" y="202" text-anchor="middle" class="sub hide" id="ctx-t">your kvo context</text>
  <path class="wire" id="ssh" d="M244 93 L430 93"/>
  <text x="337" y="82" text-anchor="middle" class="tiny">SSH, host key checked</text>
  <path class="wire hide" id="back" d="M430 147 L244 147"/>
  <g class="box" id="m"><rect x="430" y="30" width="276" height="200" rx="14"/></g>
  <text x="446" y="56" class="sub">machine hv1</text>
  <g class="box ghost" id="rec"><rect x="450" y="72" width="236" height="36" rx="9"/></g>
  <text x="568" y="95" text-anchor="middle" class="sub hide" id="rec-t">record of the machine as it was</text>
  <g class="box ghost" id="bin"><rect x="450" y="118" width="236" height="36" rx="9"/></g>
  <text x="568" y="141" text-anchor="middle" class="sub hide" id="bin-t">kevasod, signature verified</text>
  <g class="box ghost" id="cps"><rect x="450" y="164" width="236" height="50" rx="9"/></g>
  <text x="568" y="186" text-anchor="middle" class="label hide" id="cps-t">control plane</text>
  <text x="568" y="204" text-anchor="middle" class="tiny hide" id="cps-s">cluster home · CA · store · master key</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'First it looks. Nothing on the machine changes until every line is fine.',
    cmd: 'bin/kvoadm init root@203.0.113.10 --ssh-key ~/.ssh/kevaso_ed25519 --kevasod bin/kevasod-linux-amd64 --name hv1 --cluster home',
    admin: true,
    out: [
      "What's on this machine:",
      'ok:  ✓ operating system    Ubuntu 24.04.1 LTS',
      'ok:  ✓ CPU                 x86_64',
      'ok:  ✓ systemd             yes',
      'ok:  ✓ KVM                 /dev/kvm          microVM silos can run here',
      'warn:  ! SSH password login  on                anyone can try passwords',
    ],
    draw: (s) => on(s, '#adm', '#ssh', '#m'),
    hold: 2400,
  },
  {
    say: 'It records the machine as it is, so a reset can put it back later.',
    draw: (s) => show(s, '#rec', '#rec-t'),
  },
  {
    say: 'It installs kevasod. The machine verifies the signature before it installs.',
    draw: (s) => show(s, '#bin', '#bin-t'),
  },
  {
    say: 'It creates the cluster and starts the control plane.',
    out: ['ok:→ cluster home created on this host'],
    draw: (s) => show(s, '#cps', '#cps-t', '#cps-s'),
  },
  {
    say: 'Your admin key is made on your computer. Only a signing request crosses the wire.',
    draw: (s) => {
      off(s, '#ssh')
      cls(s, '#back', 'on', 'hide')
      show(s, '#folder', '#folder-t', '#folder-s')
    },
  },
  {
    say: 'Last, it writes your own kvo context: a plain user, editor in every namespace.',
    draw: (s) => show(s, '#ctx', '#ctx-t'),
    hold: 2000,
  },
  {
    say: 'Admin work goes through kvoadm kvo. Hosts are an admin thing.',
    cmd: 'bin/kvoadm kvo get hosts',
    admin: true,
    out: ['NAME   INTERNAL IP    EXTERNAL IP   REGION   COMPONENTS      RUNTIMES   AGE', 'hv1    203.0.113.10   -             -        control-plane   -          1m'],
    draw: (s) => {
      off(s, '#back')
      on(s, '#ssh')
      text(s, '#cps-t', 'control plane · Ready')
    },
    hold: 2800,
  },
]

export const singleNode: Lesson = {
  id: 'admin/single-node',
  title: 'Install on one machine',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Set up</span>
      <h1>Install on <span class="grad">one machine</span></h1>
      <p class="lead"><code>kvoadm init</code> turns a machine you can reach over SSH into a Kevaso control plane. It runs from
      your computer. Nothing is installed by hand on the machine.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="cards">
        <div class="card"><h4>From your computer</h4><p><code>kvoadm</code> connects over SSH with your key and checks the machine's host key.</p></div>
        <div class="card"><h4>It looks first</h4><p>A table of what it found. A <code>✗</code> stops it before anything changes.</p></div>
        <div class="card"><h4>It can be undone</h4><p>A record of the machine as it was is kept, and <code>kvoadm reset</code> reads it.</p></div>
      </div>

      <h2 id="init"><span class="step">1</span>Run init</h2>
      ${labHTML('lab-init', 'What kvoadm init does, in order', svg, beats)}

      <div class="table"><table>
        <tr><th>Mark</th><th>Means</th></tr>
        <tr><td><code>✓</code></td><td>Fine</td></tr>
        <tr><td><code>!</code></td><td>Works, but read the note</td></tr>
        <tr><td><code>✗</code></td><td>Won't work: <code>init</code> stops there and changes nothing</td></tr>
      </table></div>
      <p>To only look, add <code>--dry-run</code>: it stops after the table.</p>

      <h2 id="flags"><span class="step">2</span>The flags that matter</h2>
      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--name hv1</code></td><td>The host's name in Kevaso (default: its address with dashes)</td></tr>
        <tr><td><code>--cluster home</code></td><td>The cluster's name, and the name of your <code>kvo</code> context</td></tr>
        <tr><td><code>--host-key SHA256:…</code></td><td>The machine's SSH fingerprint, so you know you reached the right machine</td></tr>
        <tr><td><code>--internal-ip</code>, <code>--external-ip</code></td><td>The machine's address on its own network, and the one reachable from outside. Both IPv4, and they must differ</td></tr>
        <tr><td><code>--api-server URL</code></td><td>Only if you reach the API at another address than the machine's (a tunnel, a DNS name)</td></tr>
      </table></div>

      <h2 id="recovery"><span class="step">3</span>Save the recovery key</h2>
      <p>The last thing <code>init</code> prints is the <strong>recovery key</strong> for secrets. It is shown only once.
      Keep it offline, and apart from your backups: someone with the key and a backup can read every secret in it.</p>

      <div class="callout ok"><strong class="t">Two tools, two roles</strong>
      <p>After init you have both. <code>bin/kvoadm kvo …</code> acts as the cluster admin. Plain <code>bin/kvo</code> is
      you as a user, so <code>kvo get hosts</code> answers <code>no role lets NAME list hosts</code>.</p></div>

      <p>This machine runs the control plane only. Next, decide where silos run: on this machine too, or on workers you add.</p>`
    return runLab(root, 'lab-init', beats)
  },
}
