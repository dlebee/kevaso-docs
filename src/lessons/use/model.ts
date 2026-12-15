import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="Host baremetal-1 has an external IP and an internal IP, and runs silo api-blue. Three askers each reach the silo on a different address, and each address has its own name.">
  <g class="box" id="anyone"><rect x="14" y="20" width="176" height="56" rx="12"/></g>
  <text x="102" y="44" text-anchor="middle" class="label">anyone else</text>
  <text x="102" y="62" text-anchor="middle" class="sub">outside</text>
  <g class="box" id="lan"><rect x="14" y="100" width="176" height="56" rx="12"/></g>
  <text x="102" y="124" text-anchor="middle" class="label">a machine</text>
  <text x="102" y="142" text-anchor="middle" class="sub">on the host network</text>
  <g class="box" id="nginx"><rect x="14" y="180" width="176" height="56" rx="12"/></g>
  <text x="102" y="204" text-anchor="middle" class="label">silo nginx-public</text>
  <text x="102" y="222" text-anchor="middle" class="sub">payments</text>
  <g class="box" id="host"><rect x="270" y="10" width="436" height="240" rx="14"/></g>
  <text x="286" y="34" class="sub">host baremetal-1</text>
  <path class="wire" id="w-ext" d="M190 48 L240 48 L240 74 L290 74"/>
  <path class="wire" id="w-int" d="M190 128 L240 128 L240 144 L290 144"/>
  <path class="wire" id="w-mesh" d="M190 208 L516 208"/>
  <g class="box" id="ext"><rect x="290" y="48" width="170" height="52" rx="12"/></g>
  <text x="375" y="70" text-anchor="middle" class="label">external IP</text>
  <text x="375" y="88" text-anchor="middle" class="sub">203.0.113.20</text>
  <g class="box" id="int"><rect x="290" y="118" width="170" height="52" rx="12"/></g>
  <text x="375" y="140" text-anchor="middle" class="label">internal IP</text>
  <text x="375" y="158" text-anchor="middle" class="sub">10.0.0.5</text>
  <path class="wire" id="w-ext2" d="M460 74 L488 74 L488 110 L516 110"/>
  <path class="wire" id="w-int2" d="M460 144 L516 144"/>
  <text x="353" y="200" text-anchor="middle" class="tiny">the mesh</text>
  <g class="box ghost" id="silo"><rect x="516" y="70" width="174" height="150" rx="12"/></g>
  <text x="603" y="102" text-anchor="middle" class="label">silo api-blue</text>
  <text x="603" y="122" text-anchor="middle" class="sub hide" id="silo-ip">10.64.2.7</text>
  <text x="603" y="168" text-anchor="middle" class="phase" id="phase"></text>
  <text x="286" y="238" class="sub" id="name"></text>
</svg>`

const allOff = (s: SVGElement) => off(s, '#anyone', '#lan', '#nginx', '#w-ext', '#w-ext2', '#w-int', '#w-int2', '#w-mesh', '#ext', '#int')

const beats: Beat[] = [
  {
    say: 'The silo declares four ports and three services. Kevaso gives it a silo IP.',
    cmd: 'kvo apply -f api-blue.yaml',
    out: ['ok:silo/api-blue created'],
    draw: (s) => {
      cls(s, '#silo', 'on', 'ghost')
      cls(s, '#silo-ip', '', 'hide')
    },
  },
  {
    say: 'Service api is Internal. The two silos in allowFrom reach port 8080 on the silo IP, over the mesh.',
    cmd: 'kvo describe silo api-blue -n payments',
    out: [
      'Silo IP:    10.64.2.7',
      'Services:',
      '  NAME        TYPE      WAY IN            PORTS            REACHABLE AT',
      '  api         Internal  mesh              http             10.64.2.7:8080 from nginx-public, billing/worker',
    ],
    draw: (s) => {
      on(s, '#nginx', '#w-mesh')
      text(s, '#phase', 'http 8080')
      text(s, '#name', 'api.payments.mesh.kevaso')
    },
    hold: 2400,
  },
  {
    say: 'Service api-public is a HostPort on worker: external. Port https answers as 443 on the host\'s external IP.',
    out: ['  api-public  HostPort  worker: external  https→443        203.0.113.20:443, [2001:db8:10::5]:443'],
    draw: (s) => {
      allOff(s)
      on(s, '#anyone', '#w-ext', '#ext', '#w-ext2')
      text(s, '#phase', 'https 8443 as 443')
      text(s, '#name', 'api-public.payments.external.kevaso')
    },
    hold: 2400,
  },
  {
    say: 'Service api-ops is a HostPort on worker: internal. Its ports answer on the host\'s internal IP only.',
    out: ['  api-ops     HostPort  worker: internal  metrics, debug   10.0.0.5:9090, 10.0.0.5:9229'],
    draw: (s) => {
      allOff(s)
      on(s, '#lan', '#w-int', '#int', '#w-int2')
      text(s, '#phase', 'metrics 9090')
      text(s, '#name', 'api-ops.payments.internal.kevaso')
    },
    hold: 2400,
  },
  {
    say: 'Leave the network out of the name. Each asker gets the address that works from where it is.',
    draw: (s) => {
      on(s, '#anyone', '#lan', '#nginx', '#w-ext', '#w-ext2', '#w-int', '#w-int2', '#w-mesh', '#ext', '#int')
      text(s, '#phase', '')
      text(s, '#name', 'api.payments.kevaso')
    },
    hold: 3000,
  },
]

export const addressModel: Lesson = {
  id: 'use/model',
  title: 'Addresses, ports and names',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Networking</span>
      <h1>Addresses, ports and <span class="grad">names</span></h1>
      <p class="lead">Every address in Kevaso has one meaning, and so does a <code>.kevaso</code> name. This lesson
      defines the words the other networking lessons use.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="addresses"><span class="step">1</span>The five addresses</h2>
      <div class="table"><table>
        <tr><th>Term</th><th>Belongs to</th><th>Who sets it</th><th>Meaning</th></tr>
        <tr><td><strong>Internal IP</strong></td><td>A host</td><td>The administrator</td><td>Its address on its own network</td></tr>
        <tr><td><strong>External IP</strong></td><td>A host</td><td>The administrator, optional</td><td>Its address reachable from outside that network</td></tr>
        <tr><td><strong>Mesh IP</strong></td><td>A host</td><td>Kevaso</td><td>Its address on the encrypted network between hosts</td></tr>
        <tr><td><strong>Silo IP</strong></td><td>A silo</td><td>Kevaso</td><td>The silo's own address inside the cluster. It changes when the silo changes host</td></tr>
        <tr><td><strong>Cluster IP</strong></td><td>A <code>Service</code></td><td>Kevaso</td><td>One stable address in front of several silos. Never one silo's address</td></tr>
      </table></div>
      <p>A host has at least one of internal and external. Kevaso has no word for "public" or "LAN": it can't know
      which is which, so the administrator says.</p>

      <h2 id="ports"><span class="step">2</span>Ports: declare, then open</h2>
      <p>A silo <strong>declares</strong> its ports. Its <strong>services</strong> open some of them, each in one way.
      Save this as <code>api-blue.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: api-blue, namespace: payments }
<span class="k">spec</span>:
  runtime: docker
  container: { image: ghcr.io/acme/api:v12 }
  <span class="hl">ports</span>:
    - { name: http,    port: 8080 }
    - { name: https,   port: 8443 }
    - { name: metrics, port: 9090 }
    - { name: debug,   port: 9229 }
  <span class="hl">services</span>:
    - name: api
      ports:
        - { port: http, allowFrom: [nginx-public, billing/worker] }
    - name: api-public
      type: HostPort
      ports:
        - { port: https, as: 443 }
    - name: api-ops
      type: HostPort
      hostPort: { worker: internal }
      ports:
        - { port: metrics, sources: ["10.0.0.0/24"] }
        - { port: debug, lease: { max: 2h } }</pre>
      <p>Each declared port has a <code>name</code>, a <code>port</code> and a <code>protocol</code>: <code>TCP</code>, the
      default, or <code>UDP</code>. A port that isn't declared can never be reached, and a service that names one is
      refused.</p>
      <div class="table"><table>
        <tr><th>Field</th><th>On</th><th>Meaning</th></tr>
        <tr><td><code>name</code></td><td>The service</td><td>The name others use. Leave it out and it's the silo's name</td></tr>
        <tr><td><code>type</code></td><td>The service</td><td><code>Internal</code> (the default), <code>HostPort</code> or <code>LoadBalancer</code>: its one way in</td></tr>
        <tr><td><code>port</code></td><td>A service port</td><td>Which declared port this is about</td></tr>
        <tr><td><code>allowFrom</code></td><td>A service port</td><td>The silos that may connect on the silo IP: <code>NAME</code>, or <code>NAMESPACE/NAME</code></td></tr>
        <tr><td><code>as</code></td><td>A service port</td><td>The number at the worker or the balancer, when it differs from the silo's</td></tr>
        <tr><td><code>sources</code></td><td>A service port</td><td>The IPv4 ranges or addresses that may connect at the worker or the balancer. Absent: anyone who can reach that address</td></tr>
        <tr><td><code>lease</code></td><td>A service port</td><td>The port opens only for a time, on request. <code>HostPort</code> only: see <a href="#/use/leases">Leased ports</a></td></tr>
      </table></div>

      <h2 id="watch"><span class="step">3</span>One silo, three addresses, four names</h2>
      ${labHTML('lab-model', 'Who reaches the silo, and on which address', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Each service opened its ports on one address: the silo IP, the host's external IP or its internal IP.
      <code>kvo describe silo</code> shows a <strong>Services</strong> table with one line per service, and a
      <strong>Ports</strong> table that says where each declared port is reachable. A declared port that no service
      opens says <code>not opened: reachable nowhere</code>.</p>
      <p>Each service is also an object of its own, a <strong>Service</strong> named as the service and owned by the
      silo, the way a set's claim templates become claims. <code>kvo get services</code> lists them, with the silo in
      the <code>SILO</code> column, and you can watch them, describe them and grant access to them like any object.
      They follow the silo: change a service in the silo's spec and its Service changes, delete the silo and they go.
      Editing or deleting one on its own is refused. They show once every host in the cluster runs a kevasod at least
      as new as the control plane's, so during an upgrade they come after the last host is done.</p></div>

      <h2 id="names"><span class="step">4</span>Names</h2>
      <p>A name belongs to a service or to a host. Nothing else has one. <code>NETWORK</code> is <code>mesh</code>,
      <code>internal</code> or <code>external</code>.</p>
      <pre>SERVICE . NAMESPACE [ . NETWORK ] . kevaso
HOST    . NETWORK                 . kevaso</pre>
      <p>Leave the network out and the answer depends on who asks:</p>
      <div class="table"><table>
        <tr><th>Who asks for <code>api.payments.kevaso</code></th><th>Gets</th></tr>
        <tr><td>A silo</td><td>The silo IP</td></tr>
        <tr><td>A host</td><td>The internal IP of the host where the service opens on it. A service with no internal way in has no name for a host (<code>NXDOMAIN</code>)</td></tr>
        <tr><td>A machine on the host's network</td><td>The host's internal IP. If the service doesn't open on it, the external IP</td></tr>
        <tr><td>Anyone else</td><td>The host's external IP</td></tr>
      </table></div>
      <p>Inside a silo, <strong>short names</strong> work too: <code>api</code> in the same namespace,
      <code>api.payments</code> from another. A silo resolves services by their plain name only: no host names, no
      internal or external answers.</p>
      <p>A host never reaches a silo on its silo IP: the mesh carries silo to silo. A process on a host reaches a silo
      only through a <code>HostPort</code> on the internal IP whose <code>sources</code> list that host, so that is what
      the plain name gives it. <code>api.payments.mesh.kevaso</code> still answers
      from a host.</p>

      <div class="callout warn"><strong class="t">A name is not permission</strong>
      <p>Resolving a name opens nothing: <code>allowFrom</code> still decides whether a silo's connection is accepted.
      A silo that isn't running has a name with no address. A silo with no service has no name at all, and nothing
      can connect to it. In <code>sources</code>, an IPv6 range is refused:
      <code>service web: ports[web].sources: "2001:db8::/32": IPv6 comes later; IPv4 for now</code>.</p></div>

      <p>A worker's address changes when the silo moves. The next lesson gives a silo an address that stays.</p>`
    return runLab(root, 'lab-model', beats)
  },
}
