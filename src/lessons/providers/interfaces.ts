import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="A cluster admin applies a Provider to the control plane. kevasod on each worker fetches the side's binary from a web server, checks its sha256 and runs it as a systemd unit: the node side on both workers, the controller side on one. Each side on each worker gets a HostDaemon with its state, and the Provider's status sums them up.">
  <g class="box" id="you"><rect x="14" y="20" width="190" height="64" rx="12"/></g>
  <text x="109" y="47" text-anchor="middle" class="label">your computer</text>
  <text x="109" y="68" text-anchor="middle" class="sub">kvo apply</text>
  <path class="wire" id="w-up" d="M109 84 L109 150"/>
  <g class="box" id="cp"><rect x="14" y="150" width="190" height="90" rx="12"/></g>
  <text x="28" y="172" class="sub">control plane</text>
  <text x="109" y="200" text-anchor="middle" class="label hide" id="cp-t">Provider juicefs</text>
  <text x="109" y="222" text-anchor="middle" class="tiny hide" id="cp-s">2/2 nodes · 1/1 controllers</text>
  <g class="box" id="src"><rect x="250" y="20" width="200" height="64" rx="12"/></g>
  <text x="350" y="47" text-anchor="middle" class="label">a web server</text>
  <text x="350" y="68" text-anchor="middle" class="tiny">each binary, by URL</text>
  <path class="wire" id="w-h1" d="M204 180 C 350 180 350 80 500 80"/>
  <path class="wire" id="w-h2" d="M204 210 C 350 210 350 196 500 196"/>
  <path class="wire" id="f1" d="M450 52 L500 52"/>
  <path class="wire" id="f2" d="M450 70 C 475 70 475 170 500 170"/>
  <g class="box" id="h1"><rect x="500" y="20" width="206" height="110" rx="12"/></g>
  <text x="514" y="42" class="sub">worker hv1</text>
  <text x="514" y="70" class="tiny" id="h1a"></text>
  <text x="514" y="90" class="tiny" id="h1b"></text>
  <text x="514" y="116" class="phase" id="h1p"></text>
  <g class="box" id="h2"><rect x="500" y="146" width="206" height="94" rx="12"/></g>
  <text x="514" y="168" class="sub">worker hv2</text>
  <text x="514" y="196" class="tiny" id="h2a"></text>
  <text x="514" y="226" class="phase" id="h2p"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'A cluster admin applies the Provider. It names each side\'s binary by URL and sha256, one per OS and CPU.',
    cmd: 'kvo apply -f juicefs-provider.yaml',
    out: ['ok:provider/juicefs created'],
    draw: (s) => {
      on(s, '#you', '#w-up', '#cp')
      cls(s, '#cp-t', '', 'hide')
    },
  },
  {
    say: 'kevasod on each worker fetches the binary for its own OS and CPU, and checks its sha256 before it runs anything.',
    draw: (s) => {
      on(s, '#w-h1', '#w-h2', '#f1', '#f2', '#src')
      cls(s, '#h1, #h2', 'warn')
      text(s, '#h1p', 'Fetching')
      text(s, '#h2p', 'Fetching')
    },
  },
  {
    say: 'Each side runs as its own hardened systemd unit. The node side runs on both workers. The controller side runs on one: hv1.',
    draw: (s) => {
      text(s, '#h1a', 'node side')
      text(s, '#h1b', 'controller side')
      text(s, '#h2a', 'node side')
      text(s, '#h1p', 'Starting')
      text(s, '#h2p', 'Starting')
    },
  },
  {
    say: 'Each side registers what it serves. Each worker writes the HostDaemon of each side it runs: one per provider, side and host.',
    cmd: 'kvo get hostdaemons',
    out: [
      'NAME                     PROVIDER   SIDE         HOST   RUNTIME   VERSION   STATE     ACTIVE   LAST START   AGE',
      'juicefs.controller.hv1   juicefs    controller   hv1    process   0.2.0     Running   yes      4m ago       5m',
      'juicefs.node.hv1         juicefs    node         hv1    process   0.2.0     Running   -        4m ago       5m',
      'juicefs.node.hv2         juicefs    node         hv2    process   0.2.0     Running   -        4m ago       5m',
    ],
    draw: (s) => {
      cls(s, '#h1, #h2', 'on', 'warn')
      text(s, '#h1p', 'Running')
      text(s, '#h2p', 'Running')
    },
    hold: 3400,
  },
  {
    say: "The Provider's own status is the sum: how many sides run, and which host has the active controller.",
    cmd: 'kvo get providers',
    out: [
      'NAME      VERSION   NODES   CONTROLLERS   ACTIVE   AGE',
      'juicefs   0.2.0     2/2     1/1           hv1      5m',
    ],
    draw: (s) => cls(s, '#cp-s', '', 'hide'),
    hold: 3000,
  },
]

export const providersInterfaces: Lesson = {
  id: 'providers/interfaces',
  title: 'Interfaces, drivers and providers',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · How providers fit</span>
      <h1>Interfaces, drivers and <span class="grad">providers</span></h1>
      <p class="lead">Kevaso calls every outside ability through an interface. A driver does one interface's work. A
      provider is a bundle of drivers you add with one <code>kvo apply</code>.</p>
      <p><span class="who">runs as <b>a cluster admin</b> · <code>kvo</code></span></p>

      <h2 id="interfaces"><span class="step">1</span>Interfaces and drivers</h2>
      <p>An <strong>interface</strong> is a contract Kevaso defines and calls over gRPC on a unix socket. A
      <strong>driver</strong> implements one interface. Built-in drivers ship with Kevaso. A provider can bring drivers
      for five interfaces: KHI, KSI, KLBI, KAI and KDI.</p>
      <div class="table"><table>
        <tr><th>Interface</th><th>For</th><th>Built-in drivers</th><th>From a provider</th></tr>
        <tr><td>KRI, Runtime</td><td>Running silos. Its drivers are the runtimes</td><td>cloud-hypervisor, docker, podman, openshell, openshell-container, tart</td><td>No</td></tr>
        <tr><td>KNI, Network</td><td>A silo's network</td><td>The silo bridge</td><td>No</td></tr>
        <tr><td>KMI, Mesh</td><td>Hosts reaching each other</td><td>WireGuard, <code>lan</code>, <code>none</code></td><td>No</td></tr>
        <tr><td>KSI, Storage</td><td>Volumes</td><td><code>local</code></td><td>Yes: Linode Block Storage, JuiceFS</td></tr>
        <tr><td>KLBI, Load Balancer</td><td>Load balancers</td><td>None</td><td>Yes: Linode NodeBalancers</td></tr>
        <tr><td>KAI, Address</td><td>Addresses that follow a silo</td><td>None</td><td>Yes: Linode reserved IPs</td></tr>
        <tr><td>KDI, DNS</td><td>DNS records</td><td>None</td><td>Yes: Linode DNS</td></tr>
        <tr><td>KHI, Host</td><td>Which machines are a provider's own</td><td>None</td><td>Yes: Linode</td></tr>
        <tr><td>KII, Ingress</td><td>Ingress proxies</td><td>nginx, caddy, kong</td><td>No</td></tr>
        <tr><td>KCI, Certificate</td><td>Certificates</td><td>Internal CA, Let's Encrypt</td><td>No</td></tr>
        <tr><td>KMS, Key Management Service</td><td>Keys that seal secrets</td><td>The local KMS</td><td>No</td></tr>
      </table></div>

      <h2 id="provider"><span class="step">2</span>A provider is a Provider object</h2>
      <p>A <strong>Provider</strong> is cluster-scoped, and only a cluster admin writes one. It says which drivers it
      brings and where each side's binary is. From the cluster folder, <code>bin/kvoadm kvo apply -f …</code> does the
      same as the admin.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Provider
<span class="k">metadata</span>: { name: juicefs }
<span class="k">spec</span>:
  version: 0.2.0
  <span class="hl">drivers: [ksi]</span>                  <span class="cm"># khi, ksi, klbi, kai, kdi</span>
  nodeSide:
    <span class="hl">runtime: process</span>
    needs: { root: true, capabilities: [CAP_SYS_ADMIN], devices: [/dev/fuse], hostMounts: true }
    sources:
      - { <span class="hl">os: linux, arch: amd64</span>, url: "https://downloads.example.com/kevaso-provider-juicefs-linux-amd64", <span class="hl">sha256: "…"</span> }
  controllerSide:
    placement: { on: workers }
    runtime: process
    needs: { root: true, capabilities: [CAP_SYS_ADMIN], devices: [/dev/fuse], writePaths: [/var/lib/kevaso-provider-juicefs] }
    sources:
      - { os: linux, arch: amd64, url: "https://downloads.example.com/kevaso-provider-juicefs-linux-amd64", sha256: "…" }</pre>
      <p>A provider's <code>make</code> writes this file with the real sha256s. URLs are <code>http</code> or
      <code>https</code>, with no credentials in them.</p>

      <h2 id="sides"><span class="step">3</span>Two sides</h2>
      <div class="table"><table>
        <tr><th>Side</th><th>Runs on</th><th>Gets</th></tr>
        <tr><td><code>nodeSide</code></td><td>Every worker its <code>hostSelector</code> picks (empty: every worker)</td><td><code>spec.config</code>, as a file</td></tr>
        <tr><td><code>controllerSide</code></td><td><code>placement.on: workers</code> (the default): <code>copies</code> workers, 1 by default. One is active, the others stand by. Or <code>systemNodes</code>: every system node</td><td><code>spec.config</code>, and the Secret <code>spec.secretRef</code> names in <code>kevaso-system</code>, one file per key</td></tr>
      </table></div>
      <p>Each side names its <code>runtime</code>. <code>process</code> is a hardened systemd unit with its own dynamic
      user. The API also takes <code>openshell</code>, an OpenShell sandbox, but kevasod refuses it for now: the side's
      state says <code>Refused</code>, reason <code>Runtime</code>. A side without one is refused when you apply:
      <code>each side needs its runtime: process (a hardened systemd unit) or openshell (an OpenShell sandbox)</code>.</p>
      <p>Only the controller side gets the Provider's secret, so an API token never reaches the node side. When the
      secret changes, the controller side restarts.</p>

      <h2 id="watch"><span class="step">4</span>Apply it</h2>
      ${labHTML('lab-provider', 'A Provider, fetched and run on each worker', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>No one logged in to a worker. Each kevasod read the Provider, fetched its side, checked the sha256 and started
      a unit named <code>kevaso-provider-juicefs-node.service</code> or <code>…-controller.service</code>. Core never
      runs provider code in its own process.</p></div>

      <h2 id="needs"><span class="step">5</span>A side gets only what it needs</h2>
      <p>By default a side runs as its own dynamic user, with no capabilities, no devices, a read-only system and a
      mount namespace of its own. <code>needs</code> asks for more, and applying the Provider grants it.</p>
      <div class="table"><table>
        <tr><th><code>needs</code></th><th>Means</th></tr>
        <tr><td><code>root: true</code></td><td>Runs as root, for example to mount file systems</td></tr>
        <tr><td><code>capabilities</code></td><td>The capabilities it keeps, like <code>CAP_SYS_ADMIN</code>. All others are dropped</td></tr>
        <tr><td><code>devices</code></td><td>The devices it opens, like <code>/dev/fuse</code>. No other device is reachable</td></tr>
        <tr><td><code>hostMounts: true</code></td><td>Its mounts are the host's. Needs root, and takes no <code>writePaths</code></td></tr>
        <tr><td><code>writePaths</code></td><td>Folders it writes: only <code>/var/lib</code>, <code>/var/cache</code> or <code>/var/log</code>'s <code>kevaso-provider-NAME</code>, or <code>/srv/NAME</code></td></tr>
      </table></div>

      <h2 id="status"><span class="step">6</span>Read its HostDaemons</h2>
      <p>A <strong>HostDaemon</strong> is one side of a provider on one host, named <code>PROVIDER.SIDE.HOST</code>
      (short name <code>hd</code>). Only Kevaso writes them: each host's kevasod its own, and the leader marks the
      active controller. Change or delete the Provider instead. <code>kvo describe hostdaemon juicefs.node.hv2</code>
      shows its source, sha256, state, drivers and last start.</p>
      <div class="table"><table>
        <tr><th>State</th><th>Means</th></tr>
        <tr><td><code>Fetching</code></td><td>Getting the binary. A failed download says <code>FetchFailed</code></td></tr>
        <tr><td><code>Refused</code></td><td>The binary isn't the Provider's sha256 (<code>ShaMismatch</code>: <code>URL has sha256 …, but the Provider says …: refused (is the url or the sha256 wrong?)</code>), there's none for this OS and CPU (<code>NoSource</code>), its needs can't be granted (<code>Needs</code>), or its runtime isn't supported here (<code>Runtime</code>)</td></tr>
        <tr><td><code>Starting</code></td><td>The unit runs, and its drivers haven't registered yet (<code>NotRegistered</code>)</td></tr>
        <tr><td><code>Running</code></td><td>Its drivers answered. <code>drivers</code> shows each one's version</td></tr>
        <tr><td><code>Failed</code></td><td>Writing its config, secret or unit failed, or the unit didn't start</td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">The sha256 is the only check</strong>
      <p>A source is a URL and a sha256. There is no signature yet. Serve the binaries from a place you control, and
      apply only a Provider whose sha256s you made or checked. Its <code>needs</code> are what you give the program on
      every worker: read them before you apply.</p></div>

      <p>Deleting a Provider removes its units from the hosts, and its HostDaemons. It is refused while a StorageClass names it, and only
      then. Next:
      <a href="#/providers/storage-classes">storage classes</a>.</p>`
    return runLab(root, 'lab-provider', beats)
  },
}
