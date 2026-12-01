import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, type Beat } from '../../ui/lab.ts'

const FP = 'SHA256:kVvp5Yv9fNU4r4yX2P7+O99SU45jwdxC60ylimGFta4'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A Mac gets Tart and softnet, kvoadm installs kevasod on it as launchd daemons, the Mac dials out to the Linux system node, and macOS silos start on it, two at most.">
  <g class="box" id="hv1"><rect x="14" y="80" width="190" height="90" rx="12"/></g>
  <text x="30" y="104" class="sub">hv1 · Linux</text>
  <text x="109" y="140" text-anchor="middle" class="label">control plane</text>
  <path class="wire hide" id="dial" d="M300 132 L204 132"/>
  <text x="252" y="122" text-anchor="middle" class="tiny hide" id="dial-t">dials out</text>
  <g class="box" id="mac"><rect x="300" y="20" width="406" height="216" rx="14"/></g>
  <text x="316" y="44" class="sub">mac1 · Apple Silicon, macOS 26</text>
  <g class="box ghost" id="tart"><rect x="320" y="58" width="176" height="40" rx="9"/></g>
  <text x="408" y="83" text-anchor="middle" class="label hide" id="tart-t">tart</text>
  <g class="box ghost" id="soft"><rect x="510" y="58" width="176" height="40" rx="9"/></g>
  <text x="598" y="83" text-anchor="middle" class="label hide" id="soft-t">softnet</text>
  <g class="box ghost" id="d"><rect x="320" y="110" width="366" height="42" rx="9"/></g>
  <text x="503" y="136" text-anchor="middle" class="sub hide" id="d-t">kevasod · fence (launchd daemons)</text>
  <g class="box ghost" id="s1"><rect x="320" y="166" width="176" height="56" rx="9"/></g>
  <text x="408" y="189" text-anchor="middle" class="label hide" id="s1-t">mac</text>
  <text x="408" y="208" text-anchor="middle" class="tiny hide" id="s1-s">macOS silo</text>
  <g class="box ghost" id="s2"><rect x="510" y="166" width="176" height="56" rx="9"/></g>
  <text x="598" y="189" text-anchor="middle" class="tiny hide" id="s2-t">room for one more</text>
  <text x="598" y="208" text-anchor="middle" class="tiny hide" id="s2-s">two run at a time</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'On the Mac: install Tart, softnet and OpenSSL 3. Kevaso installs none of them for you.',
    cmd: 'brew install openai/tools/tart openai/tools/softnet openssl@3',
    draw: (s) => {
      show(s, '#tart', '#tart-t')
      show(s, '#soft', '#soft-t')
    },
  },
  {
    say: 'Still on the Mac: pull the image ahead. It is 25 to 70 GB, and a silo started without it waits for the download.',
    cmd: 'tart pull ghcr.io/cirruslabs/macos-tahoe-base:latest',
  },
  {
    say: "From your computer: add it, as the Mac's own user. It looks first, and a Mac runs tart and nothing else.",
    cmd: `bin/kvoadm worker install --host mac1=USER@198.51.100.30,host-key=${FP},internal-ip=192.168.1.50 --kevasod bin/kevasod-darwin-arm64 --behind-nat`,
    admin: true,
    out: [
      "What's on this machine:",
      'ok:  ✓ operating system  macOS 26.6.2',
      'ok:  ✓ launchd           yes',
      "ok:  ✓ tart              2.42.0        macOS silos: at most two running per Mac (Apple's licence)",
      'What this machine can run:',
      '  ✓ tart  proposed  a Mac runs macOS and Linux VMs with Tart, and nothing else',
      'Storage: none to set up (only the microVM runtimes keep silo disks in the volume group)',
      `→ the same, with no question: kvoadm worker install --host mac1=USER@198.51.100.30 --kevasod bin/kevasod-darwin-arm64 --host-key ${FP} --internal-ip 192.168.1.50 --runtime tart --behind-nat`,
    ],
    draw: (s) => on(s, '#mac'),
    hold: 2600,
  },
  {
    say: 'It installs two launchd daemons: kevasod runs as root, tart runs as your user.',
    out: ['→ worker started (launchd com.kevaso.kevasod: kevasod as root, tart as USER), joining https://203.0.113.10:6443; fence started (com.kevaso.fence)'],
    draw: (s) => show(s, '#d', '#d-t'),
  },
  {
    say: 'The Mac joins. It dials out to the control plane, so it can sit at home behind a router.',
    cmd: 'bin/kvoadm kvo get hosts',
    admin: true,
    out: ['NAME   INTERNAL IP    EXTERNAL IP   REGION   COMPONENTS   RUNTIMES     AGE', 'mac1   192.168.1.50   -             -        worker       tart:Ready   1m'],
    draw: (s) => {
      on(s, '#hv1')
      cls(s, '#dial', 'on', 'hide')
      cls(s, '#dial-t', '', 'hide')
    },
    hold: 2600,
  },
  {
    say: 'A macOS silo. With the image already on the Mac, it is Running about 30 seconds after apply.',
    cmd: 'bin/kvo apply -f mac.yaml',
    out: ['ok:silo/mac created'],
    draw: (s) => show(s, '#s1', '#s1-t', '#s1-s'),
  },
  {
    say: 'Look inside it.',
    cmd: 'bin/kvo exec silo mac -n demo -- sw_vers',
    draw: (s) => cls(s, '#s2-t, #s2-s', '', 'hide'),
    hold: 2600,
  },
]

export const mac: Lesson = {
  id: 'admin/mac',
  title: 'A Mac as a worker',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Machines</span>
      <h1>A <span class="grad">Mac</span> as a worker</h1>
      <p class="lead">An Apple Silicon Mac can join a cluster as a worker and run <strong>macOS silos</strong>: macOS
      virtual machines, for building iOS and macOS apps and running the iOS Simulator.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="table"><table>
        <tr><th></th><th></th></tr>
        <tr><td>The Mac</td><td>Apple Silicon, macOS 26</td></tr>
        <tr><td>Runtime</td><td>One: <code>tart</code></td></tr>
        <tr><td>Silos</td><td>At most <strong>two</strong> running at a time per Mac: Apple's licence for macOS allows two virtual copies</td></tr>
        <tr><td>Where</td><td>Anywhere: on your LAN, at home behind NAT, on another network</td></tr>
        <tr><td>Not on a Mac</td><td>MicroVMs, containers, volumes, ports and services for its silos. A Mac is never a control plane</td></tr>
      </table></div>

      <h2 id="prepare"><span class="step">1</span>Prepare the Mac</h2>
      <p>Once, on the Mac:</p>
      <div class="table"><table>
        <tr><th>Do</th><th>Why</th></tr>
        <tr><td>Turn on Remote Login: System Settings, General, Sharing</td><td>So <code>kvoadm</code> can reach it over SSH</td></tr>
        <tr><td>Put your Kevaso key on the Mac's own user (<a href="#/admin/prepare">Prepare a machine</a>)</td><td>Tart's images and VMs belong to a user, so the account is that user and never root</td></tr>
        <tr><td>Let that user run <code>sudo</code> without a password</td><td><code>kvoadm</code> makes every change with <code>sudo -n</code></td></tr>
        <tr><td>Install <code>tart</code>, <code>softnet</code> and <code>openssl@3</code></td><td>Tart runs the VMs. softnet keeps each silo off your LAN and away from the other silos. The Mac checks <code>kevasod</code>'s signature with OpenSSL 3</td></tr>
      </table></div>
      <p>For <code>sudo</code>, run <code>sudo visudo -f /etc/sudoers.d/kevaso</code> and add one line, with the user's name:</p>
      <pre>USER ALL=(ALL) NOPASSWD: ALL</pre>

      <h2 id="add"><span class="step">2</span>Add it, and run a silo</h2>
      <p>Take the <code>kevasod</code> for macOS from the release, <code>kevasod-v0.1.0-rc.17-darwin-arm64.zip</code>. Save
      this as <code>mac.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: mac, namespace: demo }
<span class="k">spec</span>:
  <span class="k">runtime</span>: <span class="hl">tart</span>
  <span class="k">container</span>: { image: ghcr.io/cirruslabs/macos-tahoe-base:latest }
  <span class="k">resources</span>: { requests: { cpu: 4, memory: 8Gi } }</pre>
      ${labHTML('lab-mac', 'From a Mac on your desk to a macOS silo', svg, beats)}

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>mac1=USER@198.51.100.30</code></td><td>Its name, and the Mac's own user at an address you reach it on: on your LAN, or over a VPN when it is elsewhere</td></tr>
        <tr><td><code>internal-ip=</code></td><td>The Mac's address on its own network (<code>ipconfig getifaddr en0</code>)</td></tr>
        <tr><td><code>--behind-nat</code></td><td>Nothing reaches it from outside. It reaches the other hosts through a relay</td></tr>
      </table></div>
      <p>No <code>--runtime</code> is needed: on a Mac, <code>worker install</code> picks <code>tart</code>. Any other runtime,
      <code>--loop-storage</code> or <code>--storage-device</code> is refused.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The Mac runs <code>kevasod</code> like any worker, as the launchd daemons <code>com.kevaso.kevasod</code> and
      <code>com.kevaso.fence</code>. Kevaso only runs the <code>tart</code> program you installed.</p></div>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p>The Mac never joins the mesh: a firewall in front of the control plane must let in UDP 51820 from the Mac's
      public address.</p>
      <p>Without softnet, silos reach each other and every machine on your network.</p></div>

      <h2 id="later"><span class="step">3</span>Later</h2>
      <div class="table"><table>
        <tr><th></th><th></th></tr>
        <tr><td>Upgrade</td><td>Give <code>kvoadm upgrade</code> a build for each kind of host:
          <code>--kevasod bin/kevasod-linux-amd64 --kevasod bin/kevasod-darwin-arm64</code></td></tr>
        <tr><td>Remove</td><td><code>bin/kvoadm reset mac1</code> removes Kevaso's daemons and files. It never touches Tart, its images or SSH.
          A Mac still running macOS silos is refused; <code>--force</code> removes their VMs too</td></tr>
      </table></div>
      <p><code>worker install</code> also puts the cluster's admin SSH keys in the user's <code>~/.ssh/authorized_keys</code>, between
      <code># kevaso-admins begin</code> and <code># kevaso-admins end</code>. Delete those lines yourself if the Mac leaves for good.</p>

      <p>Next: <a href="#/admin/host-loss">when a host is lost</a>.</p>`
    return runLab(root, 'lab-mac', beats)
  },
}
