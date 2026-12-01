import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A NodeBalancer with its own IPv4 and IPv6 address sends traffic from the internet to a node port on the Linode worker that runs the silo. When the silo is recreated on another worker in the region, the NodeBalancer follows it and keeps its addresses.">
  <g class="box" id="net"><rect x="14" y="14" width="130" height="60" rx="12"/></g>
  <text x="79" y="50" text-anchor="middle" class="label">internet</text>
  <path class="wire" id="wn" d="M79 74 L79 110"/>
  <g class="box ghost" id="nb"><rect x="14" y="110" width="210" height="110" rx="12"/></g>
  <text x="119" y="138" text-anchor="middle" class="label">NodeBalancer</text>
  <text x="119" y="164" text-anchor="middle" class="tiny" id="nb4"></text>
  <text x="119" y="184" text-anchor="middle" class="tiny" id="nb6"></text>
  <text x="119" y="206" text-anchor="middle" class="tiny" id="nbs"></text>
  <g class="box" id="region"><rect x="250" y="14" width="456" height="222" rx="16"/></g>
  <text x="266" y="230" class="tiny">region ca-central, over the private network</text>
  <path class="wire" id="w1" d="M224 150 C 245 150 245 105 266 105"/>
  <path class="wire" id="w2" d="M224 190 C 300 220 540 218 590 200"/>
  <g class="box" id="hv2"><rect x="266" y="30" width="200" height="170" rx="12"/></g>
  <text x="280" y="52" class="sub">Linode worker hv2</text>
  <g class="box ghost" id="s1"><rect x="296" y="80" width="140" height="50" rx="9"/></g>
  <text x="366" y="110" text-anchor="middle" class="label hide" id="s1t">silo web</text>
  <text x="366" y="186" text-anchor="middle" class="tiny" id="p1"></text>
  <g class="box" id="hv3"><rect x="490" y="30" width="200" height="170" rx="12"/></g>
  <text x="504" y="52" class="sub">Linode worker hv3</text>
  <g class="box ghost" id="s2"><rect x="520" y="80" width="140" height="50" rx="9"/></g>
  <text x="590" y="110" text-anchor="middle" class="label hide" id="s2t">silo web</text>
  <text x="590" y="186" text-anchor="middle" class="tiny" id="p2"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'A service of type LoadBalancer names the provider. Kevaso makes one NodeBalancer for it, in the region of the silo\'s worker.',
    cmd: 'kvo apply -f web.yaml',
    out: ['ok:silo/web created'],
    draw: (s) => {
      on(s, '#region', '#hv2')
      cls(s, '#s1', 'on', 'ghost')
      cls(s, '#s1t', '', 'hide')
      cls(s, '#nb', 'warn', 'ghost')
      text(s, '#nbs', 'being made')
    },
  },
  {
    say: 'The NodeBalancer has its own IPv4 and IPv6 address. It sends each port to a node port on the worker, open to the NodeBalancer only.',
    cmd: 'kvo describe silo web -n shop',
    out: [
      'Node ports:   http 80 → host port 30000 (from 192.168.255.0/24)',
      'Services:',
      '  NAME  TYPE          WAY IN            PORTS  REACHABLE AT',
      '  web   LoadBalancer  provider: linode  http   198.51.100.40:80, [2001:db8:b::c633:6428]:80',
    ],
    draw: (s) => {
      cls(s, '#nb', 'on', 'warn')
      on(s, '#net', '#wn', '#w1')
      text(s, '#nb4', '198.51.100.40:80')
      text(s, '#nb6', '[2001:db8:b::c633:6428]:80')
      text(s, '#nbs', '')
      text(s, '#p1', 'host port 30000')
    },
    hold: 3000,
  },
  {
    say: 'Recreate the silo on another Linode in the region.',
    cmd: 'kvo move silo web -n shop --to hv3 --recreate',
    out: ['silo/web: moving to hv3 as a fresh copy from its image; hv2 stops it first'],
    draw: (s) => {
      off(s, '#hv2', '#w1')
      cls(s, '#s1', 'ghost', 'on')
      cls(s, '#s1t', 'hide')
      text(s, '#p1', '')
      cls(s, '#s2', 'warn', 'ghost')
      cls(s, '#s2t', '', 'hide')
    },
  },
  {
    say: 'The NodeBalancer follows the silo to the new worker and keeps both addresses. Nobody changes a DNS record.',
    draw: (s) => {
      cls(s, '#s2', 'on', 'warn')
      on(s, '#hv3', '#w2')
      text(s, '#p2', 'its node port')
    },
    hold: 3200,
  },
]

export const linodeNodebalancers: Lesson = {
  id: 'providers/linode-nodebalancers',
  title: 'NodeBalancers',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · Linode</span>
      <h1>A <span class="grad">NodeBalancer</span> in front</h1>
      <p class="lead">On Linode, a service of <code>type: LoadBalancer</code> gets a <strong>NodeBalancer</strong>: a
      Linode load balancer with its own IPv4 and IPv6 address, in front of the silo.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="service"><span class="step">1</span>The service</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: web, namespace: shop }
<span class="k">spec</span>:
  runtime: docker
  container: { image: docker.io/library/nginx:1.27-alpine }
  resources: { requests: { cpu: 1, memory: 256Mi } }
  ports:
    - { name: http, port: 80 }
  services:
    - <span class="hl">type: LoadBalancer</span>
      <span class="hl">loadBalancer: { provider: linode }</span>
      ports: [{ port: http }]</pre>

      ${labHTML('lab-linode-nb', 'One address in front, two workers behind', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The provider's controller side made a NodeBalancer with one config per port. Each sends to a <strong>node port</strong> on the
      silo's worker over the private network. The worker forwards that port only from the NodeBalancer's addresses,
      so it isn't open to the internet. The addresses are in the silo's status as
      <code>status.service.loadBalancerIP</code> and <code>status.service.loadBalancerIPv6</code>.</p></div>

      <h2 id="shared"><span class="step">2</span>Share one by name</h2>
      <p>By default each service has its own NodeBalancer, made with the service and deleted with it. Services of one
      namespace that name the same one share it, each on its own ports. It is deleted with the last of them.</p>
      <pre><span class="k">services</span>:
  - type: LoadBalancer
    loadBalancer: { provider: linode }
    annotations:
      <span class="hl">linode.kevaso.com/nodebalancer: edge</span>
    ports: [{ port: http }]</pre>

      <h2 id="annotations"><span class="step">3</span>Annotations</h2>
      <div class="table"><table>
        <tr><th>Annotation</th><th>Values</th><th>Means</th></tr>
        <tr><td><code>linode.kevaso.com/nodebalancer</code></td><td>A name: lower-case letters, digits and <code>-</code>, up to 19</td><td>Share that NodeBalancer. Default: one per service</td></tr>
        <tr><td><code>linode.kevaso.com/nodebalancer-type</code></td><td><code>common</code> (default), <code>premium</code></td><td>Its plan. Fixed when it is made</td></tr>
        <tr><td><code>linode.kevaso.com/algorithm</code></td><td><code>roundrobin</code> (default), <code>leastconn</code>, <code>source</code></td><td>How a port picks a backend</td></tr>
        <tr><td><code>linode.kevaso.com/proxy-protocol</code></td><td><code>none</code> (default), <code>v1</code>, <code>v2</code></td><td>Sends the client's address with the PROXY protocol. The silo must speak it on that port</td></tr>
        <tr><td><code>linode.kevaso.com/client-conn-throttle</code></td><td><code>0</code> (default) to <code>20</code></td><td>New connections per second per client address. <code>0</code>: no limit</td></tr>
        <tr><td><code>linode.kevaso.com/check</code></td><td><code>connection</code> (default), <code>none</code></td><td>The backends' health check</td></tr>
        <tr><td><code>linode.kevaso.com/check-interval</code></td><td><code>2</code> to <code>3600</code> (default <code>5</code>)</td><td>Seconds between checks</td></tr>
        <tr><td><code>linode.kevaso.com/check-timeout</code></td><td><code>1</code> to <code>30</code>, below the interval (default <code>3</code>)</td><td>Seconds a check waits</td></tr>
        <tr><td><code>linode.kevaso.com/check-attempts</code></td><td><code>1</code> to <code>30</code> (default <code>2</code>)</td><td>Failed checks before a backend is taken out</td></tr>
      </table></div>
      <p>Other annotations in that domain, and other values, are refused when you apply. Services that share a
      NodeBalancer share its type and throttle: the type is the first one's, and the throttle is the last one set.</p>

      <h2 id="limits"><span class="step">4</span>What a NodeBalancer can't do</h2>
      <div class="table"><table>
        <tr><th>You want</th><th>On Linode</th></tr>
        <tr><td>UDP</td><td>NodeBalancers here forward TCP. Use a <code>HostPort</code> service on <a href="#/providers/linode-ip">an IP that follows the silo</a></td></tr>
        <tr><td>IPv6 to the silo</td><td>It answers on IPv6, and forwards to the silo over the private IPv4 network</td></tr>
        <tr><td>The client's address</td><td>Only with <code>proxy-protocol</code></td></tr>
        <tr><td>A port limited by <code>sources</code></td><td>It can't filter clients by address, so that port is left out of it</td></tr>
        <tr><td>A kept IP in front: <code>loadBalancer: { ip: NAME }</code></td><td>Refused. A NodeBalancer has its own IP</td></tr>
        <tr><td>Outgoing traffic from its address</td><td>Not possible: the address belongs to no Linode. The silo sends from its worker's IP, or from an IP it keeps with <code>egress.source</code></td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">Two services, one port</strong>
      <p>Two services that share a NodeBalancer can't both use the same port. The second one waits, and says so.
      A different <code>nodebalancer-type</code> on a shared one is refused.</p></div>

      <p>Next: <a href="#/providers/linode-ip">an IP that follows the silo</a>.</p>`
    return runLab(root, 'lab-linode-nb', beats)
  },
}
