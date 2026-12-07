import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const FP = 'SHA256:kVvp5Yv9fNU4r4yX2P7+O99SU45jwdxC60ylimGFta4'
const DIR = '/Users/you/.kevaso/clusters/home'

/** Rows of `kvoadm host list`, padded the way the tool pads them: each column as wide as its longest cell, plus three spaces. */
const table = (rows: string[][]) => {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)) + 3)
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(w[i]))).join(''))
}

/** Rows of the "What's on this machine" table, aligned the way kvoadm aligns them (two spaces between columns). */
const look = (rows: string[][]) => {
  const w2 = Math.max(...rows.map((r) => r[2].length)) + 2
  const w3 = Math.max(...rows.map((r) => r[3].length)) + 2
  return rows.map(([lvl, mark, what, found, note]) => `${lvl}:  ${mark} ${what.padEnd(w2)}${note ? found.padEnd(w3) + note : found}`)
}

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="kvoadm on your computer reads the cluster folder, connects to the machine over SSH, looks first, records it, installs a signed kevasod, starts the control plane, and writes the admin certificate back into the folder.">
  <g class="box" id="pc"><rect x="14" y="30" width="230" height="200" rx="14"/></g>
  <text x="30" y="56" class="sub">your computer</text>
  <g class="box" id="adm"><rect x="34" y="72" width="190" height="42" rx="9"/></g>
  <text x="129" y="98" text-anchor="middle" class="label">kvoadm</text>
  <g class="box on" id="folder"><rect x="34" y="126" width="190" height="42" rx="9"/></g>
  <text x="129" y="146" text-anchor="middle" class="sub">cluster folder</text>
  <text x="129" y="160" text-anchor="middle" class="tiny" id="folder-s">your SSH key</text>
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
  <text x="568" y="204" text-anchor="middle" class="tiny hide" id="cps-s">CA · store · master key</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'The key comes from the cluster folder. First it looks: nothing on the machine changes until every line is fine.',
    cmd: `bin/kvoadm system install --host hv1=root@203.0.113.10,host-key=${FP} --kevasod bin/kevasod-linux-amd64`,
    admin: true,
    out: [
      "What's on this machine:",
      ...look([
        ['ok', '✓', 'operating system', 'Ubuntu 24.04.1 LTS', ''],
        ['ok', '✓', 'CPU', 'x86_64', 'build kevasod with GOARCH=amd64'],
        ['ok', '✓', 'systemd', 'yes', ''],
        ['ok', '✓', 'KVM', '/dev/kvm', 'microVM silos (cloud-hypervisor, openshell) can run here'],
        ['warn', '!', 'SSH password login', 'on', 'anyone can try passwords: set PasswordAuthentication no once your key works'],
      ]),
    ],
    draw: (s) => on(s, '#adm', '#ssh', '#m'),
    hold: 2600,
  },
  {
    say: 'In a terminal it asks two hardening questions. Then it records the machine as it is, so a reset can put it back.',
    out: [`→ connected to 203.0.113.10:22 (host key ${FP})`, '→ recorded the host as it is (/var/lib/kevaso-install/record), so kvoadm reset can undo this install'],
    draw: (s) => show(s, '#rec', '#rec-t'),
  },
  {
    say: 'It installs kevasod. The machine verifies the signature before it installs.',
    out: ['→ kevasod installed (signature verified on the host)'],
    draw: (s) => show(s, '#bin', '#bin-t'),
  },
  {
    say: 'It creates the cluster, named after the folder, and starts the control plane.',
    out: ['ok:→ cluster home created on this host (its record in /var/lib/kevaso)', '→ control plane started (kevasod.service)'],
    draw: (s) => show(s, '#cps', '#cps-t', '#cps-s'),
  },
  {
    say: 'Your admin key is made on your computer. Only a signing request crosses the wire. The certificate goes in the folder.',
    out: [`→ cluster home: kvoadm's config and admin credential in ${DIR} (server https://203.0.113.10:6443)`, 'ok:→ host hv1 is Ready. Try: kvoadm host list'],
    draw: (s) => {
      off(s, '#ssh')
      cls(s, '#back', 'on', 'hide')
      text(s, '#folder-s', 'your admin certificate')
    },
  },
  {
    say: 'Then it writes your own kvo context: a plain user, editor in every namespace. Last comes the recovery key.',
    out: ['→ kvo context "home" written to /Users/you/.kevaso/config.yaml: user you, editor in every namespace (namespace default to start in)'],
    draw: (s) => show(s, '#ctx', '#ctx-t'),
    hold: 2400,
  },
  {
    say: 'hv1 is a full control plane. It runs no silos yet.',
    cmd: 'bin/kvoadm host list',
    admin: true,
    out: table([
      ['NAME', 'INTERNAL IP', 'EXTERNAL IP', 'REGION', 'ZONE', 'LABELS', 'ROLE', 'STATUS'],
      ['hv1', '203.0.113.10', '-', '-', '-', '-', 'full', 'Ready'],
    ]),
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
      <p class="lead"><code>kvoadm system install</code> turns a machine you can reach over SSH into the cluster's control
      plane. It runs from your computer, on the <a href="#/admin/cluster-folder">cluster folder</a> you made with
      <code>kvoadm init</code>.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="cards">
        <div class="card"><h4>From your computer</h4><p>It logs in with the key in the folder and checks the machine's host key.</p></div>
        <div class="card"><h4>It looks first</h4><p>A table of what it found. A <code>✗</code> stops it before anything changes.</p></div>
        <div class="card"><h4>It can be undone</h4><p>A record of the machine as it was is kept, and <code>kvoadm reset</code> reads it.</p></div>
      </div>

      <h2 id="install"><span class="step">1</span>Run system install</h2>
      ${labHTML('lab-install-one', 'What kvoadm system install does, in order', svg, beats)}

      <div class="table"><table>
        <tr><th>Mark</th><th>Means</th></tr>
        <tr><td><code>✓</code></td><td>Fine</td></tr>
        <tr><td><code>!</code></td><td>Works, but read the note</td></tr>
        <tr><td><code>✗</code></td><td>Won't work: the install stops there and changes nothing</td></tr>
      </table></div>
      <p>To only look, add <code>--dry-run</code>: it stops after the table.</p>

      <h2 id="host"><span class="step">2</span>The --host value</h2>
      <p>One <code>--host</code> is <code>[NAME=][USER@]ADDRESS[:PORT]</code>, then, after commas, what only that machine has:</p>
      <div class="table"><table>
        <tr><th>Part</th><th>Meaning</th></tr>
        <tr><td><code>hv1=</code></td><td>The host's name in Kevaso (default: its address with dashes)</td></tr>
        <tr><td><code>full</code>, <code>db-only</code></td><td>Its role. <code>full</code>, the default, is the API, the controllers and a vote in the store.
          <code>db-only</code> is a vote and nothing else. The first host is always <code>full</code></td></tr>
        <tr><td><code>host-key=SHA256:…</code></td><td>The machine's SSH fingerprint, so you know you reached the right machine</td></tr>
        <tr><td><code>internal-ip=</code>, <code>external-ip=</code></td><td>The machine's address on its own network, and the one reachable from outside</td></tr>
        <tr><td><code>api=URL</code></td><td>Where you reach its API, if not at the address it reports (a tunnel, a DNS name). <code>--api-server URL</code> says the same</td></tr>
      </table></div>
      <p>With one host, these flags work too: <code>--worker</code> and <code>--runtime</code> to run silos on it as well,
      and <code>--store sqlite|etcd</code>.</p>

      <h2 id="count"><span class="step">3</span>One host, or three</h2>
      <p>The store needs a majority of its voters to agree. So <code>system install</code> takes one host, or three and more.
      Two are refused before any machine is touched:</p>
      <pre>bin/kvoadm system install --host hv1=203.0.113.10 --host hv2=203.0.113.11 --kevasod bin/kevasod-linux-amd64
kvoadm: 2 hosts (hv1, hv2) can't be a control plane: the store needs a majority of its voters to agree, and of two that is both, so losing either one stops the cluster (one host alone does better). Add a third host, full or db-only (--host NAME=ADDRESS,db-only), or install one host now and add two later (kvoadm system add)</pre>
      <p>For three, see <a href="#/admin/ha">a control plane that survives a loss</a>.</p>

      <h2 id="recovery"><span class="step">4</span>Save the recovery key</h2>
      <p>The last thing <code>system install</code> prints is the <strong>recovery key</strong> for secrets. It is shown
      only once. Keep it offline, and apart from your backups: someone with the key and a backup can read every secret in it.</p>

      <div class="callout ok"><strong class="t">Two tools, two roles</strong>
      <p>Now you have both. <code>bin/kvoadm kvo …</code> acts as the cluster admin. Plain <code>bin/kvo</code> is
      you as a user, so <code>kvo get hosts</code> answers <code>no role lets NAME list hosts</code>.</p></div>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p><code>✗ ufw  active</code> or <code>✗ firewalld  active</code>: Kevaso's own firewall would fight it. Turn it
      off, and put what it let in on the Host's <code>spec.firewall.allow</code>: see <a href="#/admin/host-firewall">The host firewall</a>.</p>
      <p>A run that stopped half way: run the same command again. It goes on from what is done, and never installs a
      finished host twice.</p>
      <p><code>→ waiting for SSH on cp2 (203.0.113.12:22): connection reset</code>: a fresh machine often restarts its
      SSH server while it boots, so <code>kvoadm</code> keeps trying for 60 seconds, and says so every 15 or so. If it
      then fails, check that sshd runs and that port 22 (or <code>--ssh-port</code>) is open to you; give a machine still
      booting longer with <code>--ssh-wait 3m</code>. If one address keeps resetting while others work, the cause is on
      the network path to it, not the machine: a longer wait won't help, so use another address. A refused login or a
      host key that isn't the one you trust fails at once, and a <code>--password</code> is asked for only once.</p></div>

      <p>This machine runs the control plane only. Next, decide where silos run: on this machine too, or on
      <a href="#/admin/workers">workers you add</a>.</p>`
    return runLab(root, 'lab-install-one', beats)
  },
}
