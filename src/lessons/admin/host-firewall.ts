import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const FP = 'SHA256:kVvp5Yv9fNU4r4yX2P7+O99SU45jwdxC60ylimGFta4'
const KV = (k: string, v: string) => `${k}:`.padEnd(24) + v

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="Kevaso's host firewall on worker hv2 drops everything coming in except replies, SSH, the mesh from the cluster's hosts, DNS where turned on, and the HostPorts open to their sources. ufw being active stops the install until it is turned off.">
  <g class="box" id="in"><rect x="14" y="20" width="200" height="200" rx="12"/></g>
  <text x="114" y="48" text-anchor="middle" class="sub">from outside</text>
  <text x="114" y="82" text-anchor="middle" class="tiny">SSH 22</text>
  <text x="114" y="104" text-anchor="middle" class="tiny">mesh UDP 51820</text>
  <text x="114" y="126" text-anchor="middle" class="tiny">HostPorts, to sources</text>
  <text x="114" y="148" text-anchor="middle" class="tiny">DNS 53, where on</text>
  <text x="114" y="190" text-anchor="middle" class="tiny">anything else</text>
  <path class="wire" id="w1" d="M214 115 L270 115"/>
  <g class="box ghost" id="fw"><rect x="270" y="40" width="190" height="150" rx="12"/></g>
  <text x="365" y="80" text-anchor="middle" class="label">host firewall</text>
  <text x="365" y="102" text-anchor="middle" class="sub">nftables · input drop</text>
  <text x="365" y="160" text-anchor="middle" class="phase" id="fw-p"></text>
  <path class="wire" id="w2" d="M460 115 L516 115"/>
  <g class="box" id="hv2"><rect x="516" y="40" width="190" height="150" rx="12"/></g>
  <text x="611" y="80" text-anchor="middle" class="label">worker hv2</text>
  <text x="611" y="102" text-anchor="middle" class="sub">kevasod</text>
  <text x="611" y="160" text-anchor="middle" class="phase" id="hv2-p"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'kvoadm looks at the machine first. ufw is active on it, and two firewalls would fight, so nothing is changed.',
    cmd: `bin/kvoadm worker install --host hv2=root@198.51.100.20,host-key=${FP} --kevasod bin/kevasod-linux-amd64 --runtime docker`,
    admin: true,
    out: [
      "What's on this machine:",
      "err:  ✗ ufw  active  Kevaso's host firewall (nftables) would fight its rules: turn ufw off (ufw disable; systemctl disable --now firewalld) first, or keep it and pass --firewall=off",
      'err:kvoadm: fix the ✗ lines first: nothing was changed',
    ],
    draw: (s) => {
      cls(s, '#hv2', 'warn')
      text(s, '#hv2-p', 'ufw active')
    },
    hold: 3200,
  },
  {
    say: 'Turn ufw off on the machine, then run the same install again.',
    cmd: 'ssh root@198.51.100.20 ufw disable',
    out: ['Firewall stopped and disabled on system startup'],
    draw: (s) => {
      cls(s, '#hv2', '', 'warn')
      text(s, '#hv2-p', '')
    },
  },
  {
    say: 'With the worker installed, its firewall is on. Everything coming in is dropped unless a rule lets it in.',
    cmd: 'kvo describe host hv2',
    out: [KV('Firewall', "on: input dropped unless allowed (SSH, the mesh from the cluster's hosts, replies, inside interfaces)")],
    draw: (s) => {
      on(s, '#w1', '#w2')
      cls(s, '#fw', 'on', 'ghost')
      text(s, '#fw-p', 'Applied')
      cls(s, '#hv2', 'on')
    },
    hold: 3200,
  },
]

export const hostFirewall: Lesson = {
  id: 'admin/host-firewall',
  title: 'The host firewall',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Traffic</span>
      <h1>The host <span class="grad">firewall</span></h1>
      <p class="lead">Every Linux host Kevaso installs, system node or worker, gets a firewall of its own, on by
      default: the built-in <code>hostfirewall</code> provider. It drops everything coming in that Kevaso didn't open,
      and you write no rules for it.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="open"><span class="step">1</span>What gets in</h2>
      <p>It uses nftables, in a table of its own, <code>inet kevaso-hostfirewall</code>. Its input policy is drop. This
      is let in, over IPv4 and IPv6 alike:</p>
      <div class="table"><table>
        <tr><th>What</th><th>From</th><th>On</th></tr>
        <tr><td>Replies to connections the host made, and loopback</td><td></td><td>Every host</td></tr>
        <tr><td>SSH: port 22, and the host's own SSH port if it has another</td><td>Anywhere: you are never locked out</td><td>Every host</td></tr>
        <tr><td>The mesh: UDP 51820, or the host's own port</td><td>The cluster's hosts' addresses, kept current as hosts join and leave. Anywhere if a host of the cluster is behind NAT</td><td>Every host</td></tr>
        <tr><td>The API, 6443</td><td>Anywhere</td><td>System nodes</td></tr>
        <tr><td>etcd's peer port, 2380</td><td>The other system nodes</td><td>System nodes</td></tr>
        <tr><td>DNS, 53 over UDP and TCP</td><td>Anywhere, on the addresses <code>Host.spec.network.dns</code> turns on. Nothing if it lists none</td><td>Hosts that list one</td></tr>
        <tr><td>What comes from inside: the silo bridge, the mesh, the container engines' bridges</td><td></td><td>Every host</td></tr>
        <tr><td>The ICMP a network needs, and a DHCP client's replies</td><td></td><td>Every host</td></tr>
      </table></div>
      <p>A <code>HostPort</code> service's port is let through to its silo, on the worker the silo runs on, from the
      port's <code>sources</code> only, and the opening follows the silo when it moves. A <code>LoadBalancer</code>
      service opens on its own address only, never the host's. A silo port with no service is reached by nothing
      outside. There are no rules for you to write: what a silo may reach out to is an
      <a href="#/use/egress">EgressPolicy</a>'s, and what may reach a silo is its services'.</p>

      <h2 id="watch"><span class="step">2</span>Install a worker that has ufw on</h2>
      ${labHTML('lab-host-firewall', 'One firewall per host, and never two', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The worker's agent applied the rules in one step, and applies them again whenever a host changes and every 30
      seconds, repairing anything changed by hand. It keeps the last rules it applied, so a host that reboots while cut
      off from the control plane comes back closed, not open. <code>kvo describe host</code> shows how it went on its
      <code>Firewall:</code> line, from the Host's <code>HostFirewall</code> condition.</p></div>

      <h2 id="conflict"><span class="step">3</span>ufw and firewalld</h2>
      <p>Kevaso refuses a host where ufw or firewalld is active: <code>kvoadm</code> stops before changing anything, and
      a host that turns one on later says <code>Conflict</code> and gets no rules. Either would rewrite the host's rules
      under Kevaso's. Installed and inactive is fine. Turn the one you have off on the machine:</p>
      <div class="table"><table>
        <tr><th>Active on the machine</th><th>Turn it off</th></tr>
        <tr><td>ufw</td><td><code>ufw disable</code></td></tr>
        <tr><td>firewalld</td><td><code>systemctl disable --now firewalld</code></td></tr>
      </table></div>

      <h2 id="off"><span class="step">4</span>Off for one host</h2>
      <p>To keep a firewall of your own on a host, turn Kevaso's off for it with <code>--firewall=off</code> on
      <code>system install</code>, <code>system add</code> or <code>worker install</code>. Running
      <code>worker install</code> again with the flag changes an existing worker, and <code>--firewall=on</code> turns it
      back on. It sets <code>firewall: off</code> in the Host's spec, which you can also set yourself:</p>
      <pre><span class="k">kind</span>: Host
<span class="k">metadata</span>: { name: hv2 }
<span class="k">spec</span>:
  <span class="hl">firewall: off</span>                  <span class="cm"># on when absent</span></pre>
      <p>The agent then removes its rules, and the Host says <code>Off</code>. Your firewall must then let in SSH, UDP
      51820 from the cluster's hosts and, on a system node, 6443: <code>kvoadm</code> warns about that when it finds
      ufw or firewalld active on such a host.</p>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p><code>on, not applied: Conflict: …</code> on the <code>Firewall:</code> line: ufw or firewalld became active on
      the host. Turn it off, or set <code>firewall: off</code> for that host.</p>
      <p><code>on, not applied: Failed: …</code>: nftables refused the rules. The message says why.</p>
      <p>A Mac worker's firewall is the Mac's own packet filter, not this. <code>kvoadm reset</code> removes this table
      with Kevaso's others.</p></div>

      <p>Next: <a href="#/admin/ingress">Ingress controllers</a>, for HTTPS sites behind one address.</p>`
    return runLab(root, 'lab-host-firewall', beats)
  },
}
