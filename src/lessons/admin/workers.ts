import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const FP = 'SHA256:kVvp5Yv9fNU4r4yX2P7+O99SU45jwdxC60ylimGFta4'

/** Rows of `kvo get hosts`, padded the way the tool pads them: each column as wide as its longest cell, plus three spaces. */
const table = (rows: string[][]) => {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)) + 3)
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(w[i]))).join(''))
}

const svg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="kvoadm asks the control plane for a one-time join token, installs kevasod on the new machine over SSH, and the worker then dials out to the control plane and installs its runtime.">
  <g class="box" id="pc"><rect x="14" y="16" width="180" height="70" rx="12"/></g>
  <text x="30" y="38" class="sub">your computer</text>
  <text x="104" y="68" text-anchor="middle" class="label">kvoadm</text>
  <path class="wire" id="ssh" d="M194 50 L430 50"/>
  <text x="312" y="40" text-anchor="middle" class="tiny">SSH, host key checked</text>
  <path class="wire" id="api" d="M104 86 L104 156"/>
  <text x="114" y="126" class="tiny">API</text>
  <g class="box" id="hv1"><rect x="14" y="156" width="220" height="90" rx="12"/></g>
  <text x="30" y="180" class="sub">hv1</text>
  <text x="124" y="214" text-anchor="middle" class="label">control plane</text>
  <path class="wire hide" id="dial" d="M430 205 L234 205"/>
  <text x="332" y="195" text-anchor="middle" class="tiny hide" id="dial-t">dials out, stays open</text>
  <g class="box ghost" id="hv2"><rect x="430" y="16" width="276" height="230" rx="14"/></g>
  <text x="446" y="40" class="sub">hv2 · worker</text>
  <text x="690" y="40" text-anchor="end" class="phase hide" id="hv2-s">Ready</text>
  <g class="box ghost" id="tok"><rect x="450" y="52" width="236" height="34" rx="9"/></g>
  <text x="568" y="74" text-anchor="middle" class="sub hide" id="tok-t">one-time join token</text>
  <g class="box ghost" id="wk"><rect x="450" y="96" width="236" height="34" rx="9"/></g>
  <text x="568" y="118" text-anchor="middle" class="sub hide" id="wk-t">kevasod worker · fence</text>
  <g class="box ghost" id="rt"><rect x="450" y="140" width="236" height="42" rx="9"/></g>
  <text x="568" y="158" text-anchor="middle" class="sub hide" id="rt-t">cloud-hypervisor</text>
  <text x="568" y="173" text-anchor="middle" class="tiny hide" id="rt-s">installing</text>
  <g class="box ghost" id="vg"><rect x="450" y="192" width="236" height="42" rx="9"/></g>
  <text x="568" y="210" text-anchor="middle" class="sub hide" id="vg-t">volume group kevaso</text>
  <text x="568" y="225" text-anchor="middle" class="tiny hide" id="vg-s">silo disks · /dev/nvme1n1</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

/** Rows of kvoadm's tables, aligned the way it aligns them (two spaces between columns). */
const cols = (rows: string[][]) => {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)) + 2)
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(w[i]))).join('').trimEnd())
}

const beats: Beat[] = [
  {
    say: 'Like system install, worker install looks first. Then it says what this machine can run.',
    cmd: `bin/kvoadm worker install --host hv2=root@198.51.100.20,host-key=${FP} --kevasod bin/kevasod-linux-amd64 --region region-1`,
    admin: true,
    out: [
      "What's on this machine:",
      'ok:  ✓ operating system  Ubuntu 24.04.1 LTS',
      'ok:  ✓ KVM               /dev/kvm            microVM silos (cloud-hypervisor, openshell) can run here',
      'What this machine can run:',
      ...cols([
        ['  ✓ cloud-hypervisor', 'proposed', '/dev/kvm is there: microVM silos'],
        ['  · openshell', 'can run', '/dev/kvm is there: OpenShell sandboxes in microVMs'],
        ['  · docker', 'can run', 'container silos'],
        ['  · podman', 'can run', 'container silos'],
        ['  · openshell-container', 'can run', 'OpenShell sandboxes in containers'],
      ]),
      'Storage: empty disk(s) found: /dev/nvme1n1 (500G)',
    ],
    draw: (s) => {
      on(s, '#pc', '#ssh')
      cls(s, '#hv2', 'warn', 'ghost')
    },
    hold: 3000,
  },
  {
    say: 'In a terminal it asks for what the flags left out: the runtimes, and where silo disks go. Here: cloud-hypervisor, on the empty disk.',
    out: [`→ the same, with no question: kvoadm worker install --host hv2=198.51.100.20 --kevasod bin/kevasod-linux-amd64 --host-key ${FP} --runtime cloud-hypervisor --storage-device /dev/nvme1n1 --region region-1`],
    hold: 3000,
  },
  {
    say: 'It registers the host, and asks the API for a join token: for this host only, usable once.',
    out: ['→ host hv2 registered (worker; region region-1)'],
    draw: (s) => {
      on(s, '#api', '#hv1')
      show(s, '#tok', '#tok-t')
    },
  },
  {
    say: 'It installs the signed kevasod and starts it as a worker, with its fence.',
    out: ['→ worker started (kevasod.service), joining https://203.0.113.10:6443; fence started (kevaso-fence.service)'],
    draw: (s) => {
      off(s, '#api')
      show(s, '#wk', '#wk-t')
      show(s, '#vg', '#vg-t', '#vg-s')
    },
  },
  {
    say: 'The worker joins with the token and gets a certificate for its own name. From then on it only dials out.',
    out: ['ok:→ host hv2 is Ready (it dials out to the control plane; nothing listens on it). Its runtimes install next: kvoadm kvo watch hosts'],
    draw: (s) => {
      off(s, '#ssh')
      cls(s, '#hv2', 'on', 'warn')
      cls(s, '#tok', 'ghost', 'on')
      cls(s, '#tok-t', 'hide')
      cls(s, '#dial', 'on', 'hide')
      cls(s, '#dial-t, #hv2-s', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'Its runtimes install in the background: packages, Cloud Hypervisor, the Ubuntu image.',
    draw: (s) => {
      cls(s, '#rt', 'warn', 'ghost')
      cls(s, '#rt-t, #rt-s', '', 'hide')
    },
  },
  {
    say: 'When the runtime is Ready, the scheduler can place silos on hv2.',
    cmd: 'bin/kvoadm kvo get hosts',
    admin: true,
    out: table([
      ['NAME', 'INTERNAL IP', 'EXTERNAL IP', 'REGION', 'COMPONENTS', 'RUNTIMES', 'AGE'],
      ['hv1', '203.0.113.10', '-', '-', 'control-plane', '-', '1h'],
      ['hv2', '198.51.100.20', '-', 'region-1', 'worker', 'cloud-hypervisor:Ready', '3m'],
    ]),
    draw: (s) => {
      cls(s, '#rt', 'on', 'warn')
      text(s, '#rt-s', 'Ready')
    },
    hold: 3000,
  },
]

export const workers: Lesson = {
  id: 'admin/workers',
  title: 'Add a worker',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Machines</span>
      <h1>Add a <span class="grad">worker</span></h1>
      <p class="lead">A <strong>worker</strong> is a machine that runs silos. <code>kvoadm worker install</code> sets one up. One control plane takes any number of them: a
      server in a data center, a VPS, a box at home behind your router. They don't need to share a network.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="cards">
        <div class="card"><h4>It joins once</h4><p>A one-time token gets it a certificate for exactly its own name and the role <code>worker</code>.</p></div>
        <div class="card"><h4>It dials out</h4><p>The worker keeps one connection open to the control plane. Nothing needs to listen on it.</p></div>
        <div class="card"><h4>One mesh</h4><p>Hosts share a WireGuard mesh. Each gets its own silo subnet, <code>10.64.N.0/24</code>.</p></div>
      </div>

      <h2 id="add"><span class="step">1</span>Add a machine</h2>
      <p>First <a href="#/admin/prepare">prepare the machine</a>: your Kevaso key on it, its fingerprint written down. The
      key comes from the <a href="#/admin/cluster-folder">cluster folder</a>.</p>
      ${labHTML('lab-workers', 'What kvoadm worker install does, in order', svg, beats)}
      <p>Without a terminal, in a script, it asks nothing and takes what it proposes. Copy the last command it printed to
      get the same worker again with no question.</p>

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--host NAME=[USER@]ADDRESS</code></td><td>The machine, one per command. <code>host-key=</code>, <code>internal-ip=</code> and <code>external-ip=</code> go after a comma</td></tr>
        <tr><td><code>--runtime NAME</code></td><td>A runtime to install, once for each. Left out: what it proposes</td></tr>
        <tr><td><code>--region</code>, <code>--zone</code></td><td>Where it is, for <code>placement.region</code> and <code>placement.zone</code> on a silo</td></tr>
        <tr><td><code>--label KEY=VALUE</code></td><td>A label, for <code>placement.hostSelector</code>. Repeat it for more (<a href="#labels">below</a>)</td></tr>
        <tr><td><code>--behind-nat</code></td><td>Nothing can reach it from outside: it reaches the other hosts through a relay</td></tr>
        <tr><td><code>--server URL</code></td><td>The API address as this host reaches it, if it differs from the folder's</td></tr>
        <tr><td><code>--dry-run</code></td><td>Look, print what it would install, then stop</td></tr>
      </table></div>

      <h2 id="runtimes"><span class="step">2</span>What it proposes</h2>
      <div class="table"><table>
        <tr><th>The machine</th><th>Proposed</th><th>Also there to choose</th></tr>
        <tr><td>Linux with <code>/dev/kvm</code></td><td><code>cloud-hypervisor</code></td><td><code>openshell</code>, <code>docker</code>, <code>podman</code>, <code>openshell-container</code></td></tr>
        <tr><td>Linux without it</td><td><code>docker</code>, <code>podman</code></td><td><code>openshell-container</code></td></tr>
        <tr><td>A Mac</td><td><code>tart</code></td><td>Nothing else</td></tr>
      </table></div>
      <p>A runtime the machine can't run is listed with <code>✗ … left out</code> and why, and refused if you ask for it.
      <code>openshell-container</code> needs Docker 28 or later and Linux 6.2 or later, so it is left out on a stock Debian 12.</p>

      <h2 id="disks"><span class="step">3</span>Where silo disks live</h2>
      <p>A microVM's disks and its <code>local</code> volumes live in a volume group named <code>kevaso</code> on the worker.
      Containers don't use it.</p>
      <div class="table"><table>
        <tr><th>You give</th><th>Kevaso does</th></tr>
        <tr><td><code>--storage-device /dev/DISK</code>, or that disk in the terminal</td><td>Uses that whole disk. It must be empty: Kevaso never writes over a disk with anything on it</td></tr>
        <tr><td><code>--loop-storage SIZE</code></td><td>A sparse file of that size, <code>/var/lib/kevaso-storage.img</code></td></tr>
        <tr><td>Neither, with no terminal</td><td>A file at that path, up to 64G. An empty disk it found is named and left alone</td></tr>
        <tr><td>Neither, and a <code>kevaso</code> volume group exists</td><td>Uses that volume group as it is</td></tr>
      </table></div>

      <h2 id="same"><span class="step">4</span>Or use the machine you have</h2>
      <p>For a one-machine cluster, let the control plane's machine be a worker too. The folder knows it by name:</p>
      <pre>bin/kvoadm host enable-worker hv1 --runtime cloud-hypervisor <span class="hl">--loop-storage 40G</span></pre>
      <p>What the flags leave out is detected, as for <code>worker install</code>. Run it again and the list of runtimes is
      replaced, so name every runtime you want each time. <code>kvoadm system install … --worker --runtime cloud-hypervisor</code>
      does both in one command. A control plane on a machine of its own, with workers beside it, is the recommended setup.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p><code>hv2</code> holds a certificate for its own name. It can't act as another host, and it can't touch silos placed
      elsewhere. The certificate lasts 30 days and the worker renews it by itself.</p></div>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p><code>… isn't empty (wipefs found: …): Kevaso never writes over a disk with anything on it</code>: pick another
      disk, or empty this one yourself.</p>
      <p><code>this machine can't run what was asked for, so nothing was changed</code>: a <code>--runtime</code> it can't
      run. The line under it says why.</p>
      <p>A firewall in front of the control plane must let in UDP 51820, the mesh, from every worker.</p>
      <p><code>✗ ufw  active</code> or <code>✗ firewalld  active</code>: Kevaso's own firewall would fight it. Turn it
      off, and put what it let in on the Host's <code>spec.firewall.allow</code>: see <a href="#/admin/host-firewall">The host firewall</a>.</p>
      <p><code>→ waiting for SSH on HOST (ADDRESS): …</code>: the machine's SSH isn't answering yet. <code>kvoadm</code>
      keeps trying for 60 seconds, or as long as <code>--ssh-wait</code> says. See
      <a href="#/admin/single-node">Install the control plane</a> for what to check when it gives up.</p></div>

      <h2 id="labels"><span class="step">5</span>Label hosts</h2>
      <p>A <strong>label</strong> is a <code>KEY=VALUE</code> on a host, such as <code>gpu=true</code> or
      <code>disk=ssd</code>. A silo's <code>placement.hostSelector</code> then picks hosts by them
      (<a href="#/use/placement">Where a silo runs</a>). Set them with <code>--label</code>, or at any time after with
      <code>kvo label</code>, which goes through the API:</p>
      <pre><span class="cm"># set two labels</span>
bin/kvoadm kvo label host hv2 disk=ssd gpu=true
host/hv2 labelled disk=ssd, gpu=true
silos already on hv2 stay there; a waiting silo whose hostSelector matches now is placed

<span class="cm"># remove one: KEY-</span>
bin/kvoadm kvo label host hv2 gpu-
host/hv2 labelled disk=ssd
silos already on hv2 stay there; a waiting silo whose hostSelector matches now is placed</pre>
      <ul>
        <li><code>bin/kvoadm host list</code> has a <code>LABELS</code> column, and <code>kvo describe host</code> a <code>Labels:</code> line.</li>
        <li>Changing labels never moves a silo that is already placed. They count the next time it is placed.</li>
        <li>Labels under <code>kevaso.com/</code> are Kevaso's own. Every host has <code>kevaso.com/hostname</code>,
        <code>kevaso.com/region</code>, <code>kevaso.com/zone</code> and <code>kevaso.com/provider</code>, kept from the host
        itself. Setting one is refused, so use a key of your own.</li>
      </ul>

      <p>Next: <a href="#/admin/mac">a Mac as a worker</a>, for macOS silos.</p>`
    return runLab(root, 'lab-workers', beats)
  },
}
