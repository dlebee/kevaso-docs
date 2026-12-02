import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="Host hv1 has an external IPv4 address and an external IPv6 address. An IPv4 client and an IPv6 client both reach silo web on the same port. A host without IPv6 answers on IPv4 only.">
  <g class="box" id="c4"><rect x="14" y="24" width="150" height="60" rx="12"/></g>
  <text x="89" y="50" text-anchor="middle" class="label">IPv4 client</text>
  <text x="89" y="69" text-anchor="middle" class="sub">198.51.100.30</text>
  <g class="box" id="c6"><rect x="14" y="148" width="150" height="60" rx="12"/></g>
  <text x="89" y="174" text-anchor="middle" class="label">IPv6 client</text>
  <text x="89" y="193" text-anchor="middle" class="sub">2001:db8:44::9</text>
  <path class="wire" id="w4" d="M164 54 L207 54 L207 72 L250 72"/>
  <path class="wire" id="w6" d="M164 178 L250 178"/>
  <g class="box" id="host"><rect x="230" y="10" width="476" height="230" rx="14"/></g>
  <text x="246" y="32" class="sub" id="host-name">host hv1</text>
  <g class="box" id="e4"><rect x="250" y="44" width="180" height="56" rx="12"/></g>
  <text x="340" y="68" text-anchor="middle" class="label">external IP</text>
  <text x="340" y="87" text-anchor="middle" class="sub" id="e4-addr">203.0.113.20</text>
  <g class="box" id="e6"><rect x="250" y="150" width="180" height="56" rx="12"/></g>
  <text x="340" y="174" text-anchor="middle" class="label">external IPv6</text>
  <text x="340" y="193" text-anchor="middle" class="sub" id="e6-addr">2001:db8:10::5</text>
  <path class="wire" id="w4b" d="M430 72 L500 72"/>
  <path class="wire" id="w6b" d="M430 178 L500 178"/>
  <g class="box ghost" id="silo"><rect x="500" y="50" width="190" height="160" rx="12"/></g>
  <text x="595" y="92" text-anchor="middle" class="label" id="silo-name">silo web</text>
  <text x="595" y="116" text-anchor="middle" class="sub" id="s4"></text>
  <text x="595" y="136" text-anchor="middle" class="sub" id="s6"></text>
  <text x="595" y="180" text-anchor="middle" class="phase" id="phase"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'A plain HostPort service: port http, as 80, on the worker\'s own address.',
    cmd: 'kvo apply -f web.yaml',
    out: ['ok:silo/web created'],
    draw: (s) => {
      cls(s, '#silo', 'on', 'ghost')
      text(s, '#s4', '10.64.2.7')
    },
  },
  {
    say: 'Its worker has a global IPv6 address, so the silo gets an IPv6 address of its own beside its silo IP.',
    cmd: 'kvo describe silo web -n demo',
    out: ['Silo IP:                10.64.2.7', 'Silo IPv6:              fd12:3456:789a:2::7'],
    draw: (s) => text(s, '#s6', 'fd12:3456:789a:2::7'),
    hold: 2400,
  },
  {
    say: 'An IPv4 client connects to the worker\'s external IP, as before.',
    out: ['Services:', '  NAME  TYPE      WAY IN            PORTS    REACHABLE AT', '  web   HostPort  worker: external  http→80  203.0.113.20:80, [2001:db8:10::5]:80'],
    draw: (s) => {
      on(s, '#c4', '#w4', '#e4', '#w4b')
      text(s, '#phase', 'port 80')
    },
    hold: 2200,
  },
  {
    say: 'An IPv6 client connects to the worker\'s IPv6 address. Same service, same port, and the silo sees the client\'s IPv6 address.',
    draw: (s) => on(s, '#c6', '#w6', '#e6', '#w6b'),
    hold: 2800,
  },
  {
    say: 'Another silo, batch, runs on baremetal-1. That worker has no global IPv6 address, so it is IPv4 only. That is not an error.',
    cmd: 'kvo describe silo batch -n demo',
    out: ['Silo IPv6:              none: host baremetal-1 has no external IPv6 (IPv4 only)', 'Egress IPv6:            none (no IPv6 out on its worker)'],
    draw: (s) => {
      off(s, '#c4', '#w4', '#w4b', '#c6', '#w6', '#e6', '#w6b')
      cls(s, '#e6', 'ghost')
      text(s, '#host-name', 'host baremetal-1')
      text(s, '#e4-addr', '203.0.113.21')
      text(s, '#e6-addr', 'none')
      text(s, '#silo-name', 'silo batch')
      text(s, '#s4', '10.64.3.4')
      text(s, '#s6', '')
      text(s, '#phase', 'IPv4 only')
    },
    hold: 3000,
  },
]

export const ipv6Edge: Lesson = {
  id: 'use/ipv6',
  title: 'IPv6',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Networking</span>
      <h1>IPv6 at the <span class="grad">edge</span></h1>
      <p class="lead">Kevaso is <strong>dual stack at the edge</strong>: a silo answers on IPv6, and sends to IPv6
      destinations, where its worker has a global IPv6 address. Inside the cluster everything stays IPv4.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="answers"><span class="step">1</span>What answers on IPv6</h2>
      <p>IPv6 is added beside IPv4, never instead of it. You don't ask for it: a way in answers on IPv6 where it can.</p>
      <div class="table"><table>
        <tr><th>Way in</th><th>On IPv6</th></tr>
        <tr><td><code>HostPort</code>, <code>worker: external</code> (the default)</td><td><strong>Yes</strong>, on the worker's own IPv6 address, when it has one. The same ports as on IPv4, except a port with <code>sources</code></td></tr>
        <tr><td><code>HostPort</code>, <code>worker: internal</code></td><td>No: the internal IP is IPv4</td></tr>
        <tr><td><code>HostPort</code>, <code>ip: NAME</code></td><td><strong>Yes</strong> for an IP of <code>family: IPv6</code>. An IP of <code>family: IPv4</code> answers on IPv4 only</td></tr>
        <tr><td><code>LoadBalancer</code></td><td>Where your provider gives its balancers an IPv6 address, shown as <code>loadBalancerIPv6</code>: see Providers</td></tr>
        <tr><td><code>Internal</code>, and a silo reaching another silo</td><td>No: the mesh is IPv4</td></tr>
      </table></div>

      <h2 id="watch"><span class="step">2</span>One service, two families</h2>
      <p>Save this as <code>web.yaml</code>. Nothing in it mentions IPv6:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: web, namespace: demo }
<span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  ports:
    - { name: http, port: 8080 }
  services:
    - name: web
      <span class="hl">type: HostPort</span>                 <span class="cm"># worker: external, both families</span>
      ports: [{ port: http, as: 80 }]</pre>
      ${labHTML('lab-ipv6', 'The same port on IPv4 and IPv6', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The worker forwarded each family to the silo's own address of that family. The silo's IPv6 address is private
      to its worker, like the silo IP: it isn't reachable from outside, and it changes when the silo changes host. A
      silo that asks for <code>worker: external</code> is placed on workers with or without IPv6.</p></div>

      <h2 id="family"><span class="step">3</span>A kept IP is one family</h2>
      <p>An <a href="#/use/ips">IP you keep</a> is exactly one address, so it is IPv4 or IPv6. <code>family</code> says
      which, and is <code>IPv4</code> when you leave it out. <code>kvo create ip</code> makes IPv4 IPs, so an IPv6 one
      is YAML and <code>kvo apply -f</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: IP
<span class="k">metadata</span>: { name: edge6, namespace: payments }
<span class="k">spec</span>:
  type: Host
  <span class="hl">family: IPv6</span>
  hostAddress: edge6        <span class="cm"># a host's extra address that is IPv6</span></pre>
      <p>A kept address on both families is two IPs and <strong>two services</strong>, one on each. A port can be in
      several services, so both open the same port:</p>
      <pre>  <span class="k">services</span>:
    - name: api
      type: HostPort
      hostPort: { ip: edge }       <span class="cm"># family IPv4 (the default)</span>
      ports: [{ port: https, as: 443 }]
    - name: api6
      type: HostPort
      <span class="hl">hostPort: { ip: edge6 }</span>      <span class="cm"># family: IPv6</span>
      ports: [{ port: https, as: 443 }]</pre>
      <p>Whether a <code>Provider</code> IP can be IPv6 depends on your provider: see Providers.</p>

      <h2 id="out"><span class="step">4</span>Sending to IPv6</h2>
      <p>Outgoing traffic leaves in the destination's family. To an IPv6 destination, a silo sends from its worker's
      IPv6 address, or from a kept IPv6 IP that <code>egress.source</code> names. An
      <a href="#/use/egress">EgressPolicy</a> takes IPv6 addresses and ranges as it does IPv4 ones:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: EgressPolicy
<span class="k">metadata</span>: { name: partner, namespace: payments }
<span class="k">spec</span>:
  siloSelector: { app: api }
  egress:
    - { to: "203.0.113.0/24", ports: ["443"] }
    - { to: <span class="hl">"2001:db8:44::/48"</span>, ports: ["443"] }</pre>
      <p>A host-name rule (<code>to: api.example.com</code>) connects over IPv4. On a worker without IPv6, an IPv6
      destination is unreachable at once, and nothing leaves over IPv4 instead.</p>

      <div class="callout warn"><strong class="t">What stays IPv4</strong>
      <p>The mesh, <code>Internal</code> services, <code>allowFrom</code>, cluster IPs and <code>.kevaso</code> names.
      <code>sources</code> on a service port take IPv4 only, so a port with <code>sources</code> is closed on IPv6.
      Many clients have no IPv6, so give a public service an IPv4 address too. An IP that names an IPv6 host address
      without <code>family: IPv6</code> is refused, with the fix:
      <code>set family: IPv6, or name an IPv4 address</code>.</p></div>

      <p>Raw ports are one way to be reached. For HTTPS sites by host name, the next lesson uses an Ingress.</p>`
    return runLab(root, 'lab-ipv6', beats)
  },
}
