import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A client connects to the IP api-edge. Silo api-blue on host hv1 holds it first. When api-blue is deleted, silo api-green on host hv2 gets the same address.">
  <g class="box" id="client"><rect x="14" y="95" width="120" height="60" rx="12"/></g>
  <text x="74" y="121" text-anchor="middle" class="label">a client</text>
  <text x="74" y="140" text-anchor="middle" class="sub">outside</text>
  <path class="wire" id="w-c" d="M134 125 L200 125"/>
  <g class="box ghost" id="ip"><rect x="200" y="80" width="180" height="90" rx="12"/></g>
  <text x="290" y="110" text-anchor="middle" class="label hide" id="ip-name">IP api-edge</text>
  <text x="290" y="130" text-anchor="middle" class="sub hide" id="ip-addr">198.51.100.9</text>
  <text x="290" y="154" text-anchor="middle" class="tiny hide" id="ip-type">type Provider</text>
  <path class="wire" id="w-blue" d="M380 110 L420 110 L420 74 L470 74"/>
  <path class="wire" id="w-green" d="M380 140 L420 140 L420 196 L470 196"/>
  <g class="box" id="hv1"><rect x="450" y="10" width="256" height="108" rx="14"/></g>
  <text x="466" y="32" class="sub">host hv1</text>
  <g class="box ghost" id="blue"><rect x="470" y="42" width="216" height="64" rx="12"/></g>
  <text x="578" y="68" text-anchor="middle" class="label hide" id="blue-name">silo api-blue</text>
  <text x="578" y="92" text-anchor="middle" class="phase" id="blue-phase"></text>
  <g class="box" id="hv2"><rect x="450" y="132" width="256" height="108" rx="14"/></g>
  <text x="466" y="154" class="sub">host hv2</text>
  <g class="box ghost" id="green"><rect x="470" y="164" width="216" height="64" rx="12"/></g>
  <text x="578" y="190" text-anchor="middle" class="label hide" id="green-name">silo api-green</text>
  <text x="578" y="214" text-anchor="middle" class="phase" id="green-phase"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'You make the IP first. It is an object of its own, in your namespace.',
    cmd: 'kvo create ip api-edge -n payments --type Provider --provider cloud --region region-1',
    out: ['ok:ip/api-edge created: its address shows in kvo get ips once reserved; a silo uses it with hostPort: { ip: api-edge }'],
    draw: (s) => {
      cls(s, '#ip', 'warn', 'ghost')
      cls(s, '#ip-name, #ip-type', '', 'hide')
    },
  },
  {
    say: 'Your provider reserves one address. Nothing uses it yet.',
    cmd: 'kvo get ips -n payments',
    out: [
      'NAME      TYPE      FAMILY  ADDRESS       WHERE           SET  USED BY  MOVES                  AGE',
      'api-edge  Provider  IPv4    198.51.100.9  cloud region-1  -    -        within cloud region-1  1m',
    ],
    draw: (s) => {
      cls(s, '#ip', 'on', 'warn')
      cls(s, '#ip-addr', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'api-blue names the IP in a HostPort service. Its worker answers on that address.',
    cmd: 'kvo apply -f api-blue.yaml',
    out: ['ok:silo/api-blue created'],
    draw: (s) => {
      cls(s, '#blue', 'on', 'ghost')
      cls(s, '#blue-name', '', 'hide')
      text(s, '#blue-phase', 'holds api-edge')
      on(s, '#client', '#w-c', '#w-blue', '#hv1')
    },
  },
  {
    say: 'The new version, api-green, names the same IP. One holder at a time: it waits, and says who holds it.',
    cmd: 'kvo apply -f api-green.yaml',
    out: ['ok:silo/api-green created'],
    draw: (s) => {
      cls(s, '#green', 'warn', 'ghost')
      cls(s, '#green-name', '', 'hide')
      text(s, '#green-phase', 'waiting')
    },
  },
  {
    say: 'describe shows the holder, and who waits for it.',
    cmd: 'kvo describe ip api-edge -n payments',
    out: ['Used by:    silo/api-blue (443/TCP)', 'warn:Waiting:    silo/api-green: held by silo/api-blue'],
    hold: 2400,
  },
  {
    say: 'Delete the old silo. The IP stays, and api-green goes ahead with the same address.',
    cmd: 'kvo delete silo api-blue -n payments',
    out: ['silo/api-blue deleted'],
    draw: (s) => {
      off(s, '#w-blue', '#hv1')
      cls(s, '#blue', 'ghost', 'on')
      cls(s, '#blue-name', 'hide')
      text(s, '#blue-phase', '')
      cls(s, '#green', 'on', 'warn')
      text(s, '#green-phase', 'holds api-edge')
      on(s, '#w-green', '#hv2')
    },
    hold: 2800,
  },
]

export const keptIps: Lesson = {
  id: 'use/ips',
  title: 'IPs that stay',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Networking</span>
      <h1>IPs that <span class="grad">stay</span></h1>
      <p class="lead">Some addresses must outlive the silo using them: a peer allow-lists it, or a DNS record points at
      it. An <strong>IP</strong> is one address kept as an object of its own, until you delete it.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="types"><span class="step">1</span>Two types of IP</h2>
      <p>An IP has an explicit <code>type</code>, which says where its address comes from.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: IP
<span class="k">metadata</span>: { name: mail, namespace: shop }
<span class="k">spec</span>:
  <span class="hl">type: Host</span>                  <span class="cm"># one of a host's extra addresses: pinned to that host</span>
  hostAddress: mail
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: IP
<span class="k">metadata</span>: { name: api-edge, namespace: payments }
<span class="k">spec</span>:
  <span class="hl">type: Provider</span>              <span class="cm"># reserved from a provider: follows the silo within its reach</span>
  provider: cloud
  region: region-1</pre>
      <div class="table"><table>
        <tr><th><code>type</code></th><th>Needs</th><th>The address</th><th>A silo using it runs</th></tr>
        <tr><td><code>Host</code></td><td><code>hostAddress</code>: the name of one of a host's extra addresses</td><td>That address, on that host</td><td>On that host only</td></tr>
        <tr><td><code>Provider</code></td><td><code>provider</code> (an installed provider) and <code>region</code></td><td>One your provider reserves for you, billed by it</td><td>Within the provider's reach: see Providers</td></tr>
      </table></div>
      <p>One IP is exactly one address, of one <code>family</code>: <code>IPv4</code> (the default) or <code>IPv6</code>.
      The spec can't change: make another IP. An administrator names a host's extra addresses, so ask yours which
      names you may reserve.</p>

      <h2 id="use"><span class="step">2</span>A silo names it</h2>
      <p>A silo receives on the IP with a <code>HostPort</code> service, and can send from it too:</p>
      <pre><span class="k">spec</span>:
  ports:
    - { name: https, port: 8443 }
  services:
    - name: api
      type: HostPort
      <span class="hl">hostPort: { ip: api-edge }</span>
      ports: [{ port: https, as: 443 }]
  network:
    <span class="hl">egress: { source: { ip: api-edge } }</span>   <span class="cm"># optional: out from the same address</span></pre>

      <h2 id="watch"><span class="step">3</span>Move it from blue to green</h2>
      ${labHTML('lab-ips', 'One address, handed from one silo to the next', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The address never changed, and clients never learned a new one. Deleting a silo keeps the IP. The next silo
      naming it gets the same address. A <code>Provider</code> IP follows its silo: after a move within the provider's
      reach, the new worker announces the address.</p></div>

      <div class="callout warn"><strong class="t">What is refused</strong>
      <p>Deleting an IP that something holds is refused, and names the holder:
      <code>Deleting:   refused while silo/api-blue uses it: delete that one first, or have it name no IP</code>.
      A <code>Host</code> IP with a <code>region</code>, or a <code>Provider</code> IP with a <code>hostAddress</code>, is
      refused too. Making an IP is a namespace <code>admin</code>'s. Naming one from a silo needs <code>use</code> on
      it, which <code>editor</code>s and <code>admin</code>s have.</p></div>

      <h2 id="sets"><span class="step">4</span>An address for each instance: IP sets</h2>
      <p>A SiloSet's instances can't share one IP. An <strong>IP set</strong> gives each instance one address of its
      own, matched by ordinal: instance 0 gets member 0, instance 1 gets member 1.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: IPSet
<span class="k">metadata</span>: { name: eth-ips, namespace: shop }
<span class="k">spec</span>:
  <span class="hl">type: Static</span>
  members:
    - { hostAddress: eth-0 }
    - { hostAddress: eth-1 }
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: IPSet
<span class="k">metadata</span>: { name: edge, namespace: payments }
<span class="k">spec</span>:
  <span class="hl">type: Dynamic</span>
  provider: cloud
  region: region-1
  max: 5</pre>
      <div class="table"><table>
        <tr><th><code>type</code></th><th>Members</th><th>Grows</th></tr>
        <tr><td><code>Static</code></td><td>The list you write, in order, each <code>{ ip: NAME }</code> or <code>{ hostAddress: NAME }</code></td><td>Never by itself. Add members at the end, and nothing is renumbered</td></tr>
        <tr><td><code>Dynamic</code></td><td>Provider IPs Kevaso reserves as instances need them, named <code>SET-0</code>, <code>SET-1</code>, …</td><td>Up to <code>max</code></td></tr>
      </table></div>
      <p>The SiloSet names its set with <code>ips</code>, and its template uses <code>own: true</code> where a silo would
      name an IP:</p>
      <pre><span class="k">kind</span>: SiloSet
<span class="k">spec</span>:
  <span class="hl">ips: eth-ips</span>
  template:
    services:
      - type: HostPort
        <span class="hl">hostPort: { own: true }</span>
        ports: [{ port: p2p }]
    network:
      egress: { source: { own: true } }</pre>
      <p>Scaling in keeps the members reserved: when instance 2 comes back, it gets member 2 again. An instance with no
      member waits and says why, for example
      <code>no free member in IPSet eth-ips: instance eth-pool-2 takes member 2, and it has 2 (add one at the end)</code>.</p>

      <div class="table"><table>
        <tr><th>Command</th><th>Shows</th></tr>
        <tr><td><code>kvo get ips -n payments</code></td><td>Each IP's type, family, address, where it is, its set, who uses it and where it can move</td></tr>
        <tr><td><code>kvo describe ip api-edge -n payments</code></td><td>One IP: its holder, any silo waiting for it and why, and whether it can be deleted now</td></tr>
        <tr><td><code>kvo get ipsets -n shop</code></td><td>Each set's type, members, how many are used and its max</td></tr>
        <tr><td><code>kvo describe ipset eth-ips -n shop</code></td><td>One set: each ordinal with its member, IP, address and the instance using it</td></tr>
      </table></div>

      <p>An address can stay open all the time, or only when you ask. The next lesson opens a port for an hour.</p>`
    return runLab(root, 'lab-ips', beats)
  },
}
