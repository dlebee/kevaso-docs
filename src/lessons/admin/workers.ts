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

const beats: Beat[] = [
  {
    say: 'Like init, host add looks first. Nothing on the machine changes until every line is fine.',
    cmd: `bin/kvoadm host add root@198.51.100.20 --ssh-key ~/.ssh/kevaso_ed25519 --host-key ${FP} --kevasod bin/kevasod-linux-amd64 --install worker --name hv2 --region region-1 --runtime cloud-hypervisor --storage-device /dev/nvme1n1`,
    admin: true,
    out: [
      "What's on this machine:",
      'ok:  ✓ operating system    Ubuntu 24.04.1 LTS',
      'ok:  ✓ KVM                 /dev/kvm          microVM silos (cloud-hypervisor, openshell) can run here',
    ],
    draw: (s) => {
      on(s, '#pc', '#ssh')
      cls(s, '#hv2', 'warn', 'ghost')
    },
    hold: 2400,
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
      <p class="lead">A <strong>worker</strong> is a machine that runs silos. One control plane takes any number of them: a
      server in a data center, a VPS, a box at home behind your router. They don't need to share a network.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="cards">
        <div class="card"><h4>It joins once</h4><p>A one-time token gets it a certificate for exactly its own name and the role <code>worker</code>.</p></div>
        <div class="card"><h4>It dials out</h4><p>The worker keeps one connection open to the control plane. Nothing needs to listen on it.</p></div>
        <div class="card"><h4>One mesh</h4><p>Hosts share a WireGuard mesh. Each gets its own silo subnet, <code>10.64.N.0/24</code>.</p></div>
      </div>

      <h2 id="add"><span class="step">1</span>Add a machine</h2>
      <p>First <a href="#/admin/prepare">prepare the machine</a>: your Kevaso key on it, its fingerprint written down.</p>
      ${labHTML('lab-workers', 'What kvoadm host add does, in order', svg, beats)}

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--install worker</code></td><td>This host only runs silos</td></tr>
        <tr><td><code>--runtime</code></td><td>Which runtimes to install. Repeat it for several</td></tr>
        <tr><td><code>--region</code>, <code>--zone</code></td><td>Where it is, for <code>placement.region</code> and <code>placement.zone</code> on a silo</td></tr>
        <tr><td><code>--label k=v</code></td><td>A label, for <code>placement.hostSelector</code>. Repeat it for more. Change labels later with <code>kvoadm host label</code> (<a href="#labels">below</a>)</td></tr>
        <tr><td><code>--internal-ip</code>, <code>--external-ip</code></td><td>The machine's addresses, as for <code>kvoadm init</code>. With neither, the SSH address is the internal IP</td></tr>
        <tr><td><code>--behind-nat</code></td><td>Nothing can reach it from outside: it reaches the other hosts through a relay</td></tr>
        <tr><td><code>--server URL</code></td><td>The API address as this host reaches it, if it differs from the one in your context</td></tr>
        <tr><td><code>--dry-run</code></td><td>Only look at the machine, then stop</td></tr>
      </table></div>

      <h2 id="runtimes"><span class="step">2</span>Pick the runtimes</h2>
      <div class="table"><table>
        <tr><th>Runtime</th><th>Needs</th></tr>
        <tr><td><code>cloud-hypervisor</code></td><td>KVM, and a volume group named <code>kevaso</code> for silo disks</td></tr>
        <tr><td><code>openshell</code></td><td>KVM</td></tr>
        <tr><td><code>openshell-container</code></td><td>Docker Engine 28 or later and Linux 6.2 or later. Refused otherwise, for example on a stock Debian 12</td></tr>
        <tr><td><code>docker</code>, <code>podman</code></td><td>Nothing special: installed for you. A <code>docker-ce</code> already on the machine is kept</td></tr>
      </table></div>

      <h2 id="disks"><span class="step">3</span>Where silo disks live</h2>
      <p>A microVM's disks and its <code>local</code> volumes live in a volume group named <code>kevaso</code> on the worker.
      Kevaso makes it once, at host setup. Containers don't use it.</p>
      <div class="table"><table>
        <tr><th>You give</th><th>Kevaso does</th></tr>
        <tr><td><code>--storage-device /dev/DISK</code></td><td>Uses that whole disk. It must be whole and empty: Kevaso never writes over a disk with anything on it</td></tr>
        <tr><td><code>--loop-storage SIZE</code></td><td>Development only: a sparse file of that size, <code>/var/lib/kevaso-storage.img</code></td></tr>
        <tr><td>Neither, and a <code>kevaso</code> volume group exists</td><td>Uses that volume group as it is</td></tr>
        <tr><td>Neither, and none exists</td><td>Stops, and asks you to name a disk</td></tr>
      </table></div>

      <h2 id="same"><span class="step">4</span>Or use the machine you have</h2>
      <p>For a one-machine cluster, let the control plane's machine be a worker too. After <code>init</code>,
      <code>kvoadm</code> knows it by name, so no key or fingerprint is needed:</p>
      <pre>bin/kvoadm host enable-worker hv1 --runtime cloud-hypervisor <span class="hl">--loop-storage 40G</span></pre>
      <p>Run it again and the list of runtimes is replaced, so name every runtime you want each time. Storage is set up
      once. <code>kvoadm init … --worker --runtime cloud-hypervisor</code> does both steps in one command. A control plane on
      a machine of its own, with workers beside it, is the recommended setup.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p><code>hv2</code> holds a certificate for its own name. It can't act as another host, and it can't touch silos placed
      elsewhere. The certificate lasts 30 days and the worker renews it by itself.</p></div>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p><code>volume group "kevaso" missing: name an empty disk for it (--storage-device), create it yourself, or allow a
      loop file for development</code>: a microVM runtime with nowhere to put disks.</p>
      <p><code>… isn't empty (wipefs found: …): Kevaso never writes over a disk with anything on it</code>: pick another
      disk, or empty this one yourself.</p>
      <p>A firewall in front of the control plane must let in UDP 51820, the mesh, from every worker.</p></div>

      <h2 id="labels"><span class="step">5</span>Label workers</h2>
      <p>A <strong>label</strong> is a <code>KEY=VALUE</code> you put on a worker, such as <code>gpu=true</code> or
      <code>disk=ssd</code>. A silo's <code>placement.hostSelector</code> then picks workers by them
      (<a href="#/use/placement">Where a silo runs</a>). Set labels at <code>host add</code> with <code>--label</code>,
      or at any time after:</p>
      <pre><span class="cm"># set two labels</span>
bin/kvoadm host label hv2 disk=ssd gpu=true
→ hv2 is labelled disk=ssd, gpu=true
→ silos already on hv2 stay there; a waiting silo whose hostSelector matches now is placed

<span class="cm"># remove one: KEY-</span>
bin/kvoadm host label hv2 gpu-
→ hv2 is labelled disk=ssd
→ silos already on hv2 stay there; a waiting silo whose hostSelector matches now is placed

<span class="cm"># list them</span>
bin/kvoadm host label hv2
→ hv2 is labelled disk=ssd</pre>
      <ul>
        <li><code>bin/kvoadm host list</code> has a <code>LABELS</code> column, and <code>kvo describe host</code> shows <code>Worker labels</code>.</li>
        <li>Changing labels never moves a silo that is already placed. They count the next time it is placed.</li>
        <li>Only a worker has labels: on a control-plane host the command answers
        <code>isn't a worker: labels choose where silos run, and only workers run them</code>.</li>
        <li>Keys and values are 1 to 63 letters and digits, with <code>- _ . /</code> between them.</li>
      </ul>
      <p><code>kvoadm host label</code>, and the <code>LABELS</code> column, come with the release after v0.1.0-rc.15.</p>

      <p>Next: <a href="#/admin/mac">a Mac as a worker</a>, for macOS silos.</p>`
    return runLab(root, 'lab-workers', beats)
  },
}
