import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="Silo api on host hv1 is reached three ways: by silo web over the mesh, by a client at the worker's own address, and by a client through a balancer.">
  <g class="box" id="client"><rect x="14" y="20" width="130" height="64" rx="12"/></g>
  <text x="79" y="48" text-anchor="middle" class="label">a client</text>
  <text x="79" y="68" text-anchor="middle" class="sub">outside</text>
  <g class="box" id="web"><rect x="14" y="170" width="130" height="64" rx="12"/></g>
  <text x="79" y="198" text-anchor="middle" class="label">silo web</text>
  <text x="79" y="218" text-anchor="middle" class="sub">demo</text>
  <path class="wire" id="w-lb1" d="M144 40 L236 40"/>
  <g class="box ghost" id="lb"><rect x="236" y="20" width="170" height="64" rx="12"/></g>
  <text x="321" y="48" text-anchor="middle" class="label hide" id="lb-name">balancer</text>
  <text x="321" y="68" text-anchor="middle" class="sub hide" id="lb-addr">198.51.100.7:80</text>
  <path class="wire" id="w-lb2" d="M406 52 L640 52 L640 120"/>
  <path class="wire" id="w-hp" d="M144 66 L200 66 L200 108 L560 108 L560 120"/>
  <path class="wire" id="w-mesh" d="M144 202 L506 202"/>
  <text x="325" y="194" text-anchor="middle" class="tiny hide" id="mesh-note">over the mesh</text>
  <g class="box" id="host"><rect x="478" y="14" width="228" height="232" rx="14"/></g>
  <text x="494" y="38" class="sub">host hv1 (a worker)</text>
  <text x="494" y="96" class="sub" id="hp"></text>
  <g class="box" id="silo"><rect x="506" y="120" width="172" height="106" rx="12"/></g>
  <text x="592" y="150" text-anchor="middle" class="label">silo api</text>
  <text x="592" y="170" text-anchor="middle" class="sub">http 8080</text>
  <text x="592" y="204" text-anchor="middle" class="phase" id="phase">closed</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Act 1, Internal. The silo declares port http, and a service lets silo web connect to it.',
    cmd: 'kvo apply -f api.yaml',
    out: ['ok:silo/api created'],
    draw: (s) => {
      on(s, '#silo')
      text(s, '#phase', '10.64.1.2')
    },
  },
  {
    say: 'web reaches api on its silo IP, over the mesh. No other silo can, and nothing outside can.',
    cmd: 'kvo describe silo api -n demo',
    out: ['Silo IP:    10.64.1.2', 'Services:', '  NAME  TYPE      WAY IN  PORTS  REACHABLE AT', '  api   Internal  mesh    http   10.64.1.2:8080 from web'],
    draw: (s) => {
      on(s, '#web', '#w-mesh')
      cls(s, '#mesh-note', '', 'hide')
      text(s, '#phase', 'Internal')
    },
    hold: 2400,
  },
  {
    say: 'Act 2, HostPort. You add a second service to the file. The worker running the silo opens port 80 on its own address.',
    cmd: 'kvo apply -f api.yaml',
    out: ['ok:silo/api configured'],
    draw: (s) => {
      off(s, '#web', '#w-mesh')
      on(s, '#host')
      text(s, '#hp', '203.0.113.20:80')
      text(s, '#phase', 'HostPort')
    },
  },
  {
    say: 'A client connects to the worker. The worker forwards to the silo, which sees the client\'s real address.',
    cmd: 'kvo describe silo api -n demo',
    out: [
      '  NAME        TYPE      WAY IN            PORTS    REACHABLE AT',
      '  api         Internal  mesh              http     10.64.1.2:8080 from web',
      '  api-public  HostPort  worker: external  http→80  203.0.113.20:80',
    ],
    draw: (s) => on(s, '#client', '#w-hp'),
    hold: 2400,
  },
  {
    say: 'Act 3, LoadBalancer. A third service asks your provider for a balancer in front of the worker.',
    cmd: 'kvo apply -f api.yaml',
    out: ['ok:silo/api configured'],
    draw: (s) => {
      off(s, '#client', '#w-hp')
      cls(s, '#lb', 'warn', 'ghost')
      cls(s, '#lb-name', '', 'hide')
      text(s, '#phase', 'LoadBalancer')
    },
  },
  {
    say: 'The balancer has its own address. It reaches the silo through a worker port that only the balancer may use.',
    cmd: 'kvo describe silo api -n demo',
    out: [
      '  NAME        TYPE          WAY IN            PORTS    REACHABLE AT',
      '  api         Internal      mesh              http     10.64.1.2:8080 from web',
      '  api-public  HostPort      worker: external  http→80  203.0.113.20:80',
      '  shop        LoadBalancer  provider: cloud   http→80  198.51.100.7:80',
    ],
    draw: (s) => {
      cls(s, '#lb', 'on', 'warn')
      cls(s, '#lb-addr', '', 'hide')
      on(s, '#client', '#w-lb1', '#w-lb2')
    },
    hold: 2800,
  },
]

export const threeWaysIn: Lesson = {
  id: 'use/networking',
  title: 'Three ways in',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Networking</span>
      <h1>Three ways <span class="grad">in</span></h1>
      <p class="lead">Kevaso owns the firewall on its hosts, and starts from deny. A silo declares its ports, and a
      <strong>service</strong> opens some of them, in one of three ways.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="defaults"><span class="step">1</span>Everything starts closed</h2>
      <div class="table"><table>
        <tr><th>From → to</th><th>Default</th><th>Opened by</th></tr>
        <tr><td>A silo → another silo</td><td>Denied</td><td>The receiving port's <code>allowFrom</code></td></tr>
        <tr><td>Outside → a silo</td><td>Denied</td><td>A service of type <code>HostPort</code> or <code>LoadBalancer</code></td></tr>
        <tr><td>A silo → outside</td><td>Denied</td><td>A <code>Grant</code> naming the destination</td></tr>
        <tr><td>A silo → names in the cluster</td><td>Allowed</td><td><code>.kevaso</code> names and short service names</td></tr>
      </table></div>

      <h2 id="declare"><span class="step">2</span>Declare a port, then open it</h2>
      <p><code>spec.ports</code> says what exists. Nothing is reachable unless a service lists it. Each service is
      <strong>one way in</strong>, and has its own name, <code>NAME.NAMESPACE.kevaso</code>. This is <code>api.yaml</code>
      at the end of the lab below:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: api, namespace: demo }
<span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  <span class="k">ports</span>:
    - { name: http, port: 8080 }
  <span class="k">services</span>:
    - name: api                            <span class="cm"># type: Internal is the default</span>
      ports: [{ port: http, <span class="hl">allowFrom: [web]</span> }]
    - name: api-public
      <span class="hl">type: HostPort</span>                       <span class="cm"># no hostPort: means { worker: external }</span>
      ports: [{ port: http, as: 80 }]
    - name: shop
      <span class="hl">type: LoadBalancer</span>
      loadBalancer: { provider: cloud }    <span class="cm"># an installed provider, see Providers</span>
      ports: [{ port: http, as: 80 }]</pre>
      <p>A port can be in several services. <code>as</code> is the number at the worker or the balancer, when it differs
      from the silo's.</p>

      <h2 id="watch"><span class="step">3</span>Open it three ways</h2>
      ${labHTML('lab-ways', 'One port, three ways in', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The same port opened three times, each by its own service. <code>allowFrom</code> names silos: <code>NAME</code>
      in the same namespace, <code>NAMESPACE/NAME</code> in another. Removing an entry also cuts the connections it
      allowed. A <code>HostPort</code> is plain forwarding at the one worker that runs the silo. A
      <code>LoadBalancer</code> makes one balancer per service, removed with it.</p></div>

      <h2 id="ways"><span class="step">4</span>Pick a way in</h2>
      <div class="table"><table>
        <tr><th><code>type</code></th><th>Traffic arrives</th><th>On the address</th><th>Where the silo can run</th></tr>
        <tr><td><code>Internal</code> (the default)</td><td>Over the mesh, from the silos in <code>allowFrom</code></td><td>The silo IP</td><td>Anywhere</td></tr>
        <tr><td><code>HostPort</code>, <code>hostPort: { worker: external }</code> (the default) or <code>{ worker: internal }</code></td><td>At the worker running the silo</td><td>That worker's main external or internal IP</td><td>Any worker that has that address. It changes when the silo moves</td></tr>
        <tr><td><code>HostPort</code>, <code>hostPort: { ip: NAME }</code></td><td>At the worker holding the IP</td><td>An <a href="#/use/ips">IP you keep</a></td><td>Where that IP can be</td></tr>
        <tr><td><code>LoadBalancer</code>, <code>loadBalancer: { provider: NAME }</code></td><td>At a balancer the provider makes</td><td>The balancer's address</td><td>Within the provider's reach</td></tr>
      </table></div>
      <p>On a <code>HostPort</code> or <code>LoadBalancer</code> port, <code>sources</code> limits who may connect to a list
      of network ranges. For HTTPS sites by host name, use an <a href="#/use/ingress">Ingress</a>, and the silos stay
      private.</p>

      <div class="callout warn"><strong class="t">When apply says no</strong>
      <p>Opening a port to the outside is its own permission: <code>create</code> on <code>services/expose-public</code>
      in the namespace. Namespace <code>admin</code>s have it, <code>editor</code>s don't. One service has one way in,
      and two are refused with the fix:
      <code>service api: hostPort takes exactly one of worker, ip and own (two ways in inside one service): make a service for each</code>.
      A silo also may not take a port the platform listens on, such as 22, 53 or 6443. Ports 80 and 443 are free.</p></div>

      <h2 id="out"><span class="step">5</span>Going out is a Grant</h2>
      <p>A way in opens nothing on the way out. A silo reaches nothing outside the cluster until a <strong>Grant</strong>
      names the destination, and the silo lists that Grant:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Grant
<span class="k">metadata</span>: { name: build-tools, namespace: demo }
<span class="k">spec</span>:
  <span class="k">egress</span>:
    - { to: api.example.com }                      <span class="cm"># a name: TLS on 443</span>
    - { to: "203.0.113.0/24", ports: ["5432"] }    <span class="cm"># an address range, one port</span></pre>
      <p>The silo uses it with <code>grants: [build-tools]</code> in its spec.</p>

      <p>You used an internal IP, an external IP and a silo IP here. The next lesson says exactly what each one is, and
      what a <code>.kevaso</code> name answers.</p>`
    return runLab(root, 'lab-ways', beats)
  },
}
