import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="kvo ingress install makes a controller silo running a stock proxy and an IngressClass; the class assigns one host name to namespace payments, and a later command assigns another to namespace shop.">
  <g class="box" id="net"><rect x="14" y="104" width="110" height="56" rx="12"/></g>
  <text x="69" y="137" text-anchor="middle" class="label">internet</text>
  <path class="wire" id="in" d="M124 132 L170 132"/>
  <g class="box ghost" id="class"><rect x="170" y="8" width="260" height="68" rx="12"/></g>
  <text x="300" y="30" text-anchor="middle" class="sub hide" id="class-t">IngressClass public</text>
  <text x="300" y="48" text-anchor="middle" class="tiny hide" id="class-h1">api.example.com → payments</text>
  <text x="300" y="64" text-anchor="middle" class="tiny hide" id="class-h2">shop.example.com → shop</text>
  <path class="wire hide" id="names" d="M300 76 L300 92"/>
  <g class="box ghost" id="ctl"><rect x="170" y="92" width="260" height="80" rx="12"/></g>
  <text x="300" y="118" text-anchor="middle" class="label hide" id="ctl-t">silo ingress-public</text>
  <text x="300" y="138" text-anchor="middle" class="tiny hide" id="ctl-s">nginx · kevaso-system</text>
  <text x="300" y="156" text-anchor="middle" class="tiny hide" id="ctl-p">80, 443 on the external IP</text>
  <path class="wire" id="to-pay" d="M430 118 L520 80"/>
  <path class="wire" id="to-shop" d="M430 146 L520 184"/>
  <g class="box" id="pay"><rect x="520" y="40" width="186" height="70" rx="12"/></g>
  <text x="613" y="68" text-anchor="middle" class="label">payments</text>
  <text x="613" y="92" text-anchor="middle" class="sub hide" id="pay-h">api.example.com</text>
  <g class="box" id="shop"><rect x="520" y="150" width="186" height="70" rx="12"/></g>
  <text x="613" y="178" text-anchor="middle" class="label">shop</text>
  <text x="613" y="202" text-anchor="middle" class="sub hide" id="shop-h">shop.example.com</text>
  <text x="300" y="200" text-anchor="middle" class="tiny hide" id="note">Kevaso writes the proxy's config from outside</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'One command makes the controller silo and its class.',
    cmd: 'bin/kvoadm kvo ingress install --public --host api.example.com=payments',
    admin: true,
    out: ['ok:→ Namespace kevaso-system', 'ok:→ Silo ingress-public', 'ok:→ IngressClass public'],
    draw: (s) => {
      cls(s, '#ctl, #class', 'warn', 'ghost')
      cls(s, '#ctl-t, #ctl-s, #class-t, #names', '', 'hide')
    },
  },
  {
    say: 'The silo runs stock nginx with ports 80 and 443 open on its host. The proxy never calls Kevaso.',
    out: [
      "Ingress class public: nginx (docker.io/library/nginx:1.27) in silo kevaso-system/ingress-public, on its host's external IP. Kevaso writes its config from outside;",
      'see it with: kvo get ingressclass public -o yaml',
    ],
    draw: (s) => {
      cls(s, '#ctl, #class', 'on', 'warn')
      on(s, '#net', '#in', '#names')
      cls(s, '#ctl-p, #note', '', 'hide')
    },
    hold: 2400,
  },
  {
    say: 'The class assigns api.example.com to payments. Only that namespace may publish it.',
    draw: (s) => {
      on(s, '#pay', '#to-pay')
      cls(s, '#class-h1, #pay-h', '', 'hide')
    },
    hold: 2000,
  },
  {
    say: 'Shop has no name yet. An Ingress there is refused until the class assigns one.',
    draw: (s) => cls(s, '#shop', 'bad'),
    hold: 2000,
  },
  {
    say: 'Assign a name on the class that is already there.',
    cmd: 'bin/kvoadm kvo ingress assign public --host shop.example.com=shop',
    admin: true,
    out: ['ok:→ IngressClass public assigns shop.example.com to shop'],
    draw: (s) => {
      cls(s, '#shop', 'on', 'bad')
      on(s, '#to-shop')
      cls(s, '#class-h2, #shop-h', '', 'hide')
    },
    hold: 2800,
  },
]

export const ingressControllers: Lesson = {
  id: 'admin/ingress',
  title: 'Ingress controllers',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Traffic</span>
      <h1>Ingress <span class="grad">controllers</span></h1>
      <p class="lead">Teams write an Ingress for their site. Before one can work, you make the
      <strong>controller</strong>, a silo running a stock proxy, and its <strong>class</strong>, which says which
      namespace may publish which host name.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm kvo</code></span></p>

      <p>Both commands go through the API, so they are <code>kvo</code> commands. They create objects in
      <code>kevaso-system</code> and a cluster-wide class, so they need a cluster admin. From the cluster folder that is
      <code>bin/kvoadm kvo ingress …</code>. A person bound to <code>cluster-admin</code> runs <code>kvo ingress …</code>,
      and <code>--context</code> picks the cluster.</p>

      <h2 id="install"><span class="step">1</span>Install a controller, assign host names</h2>
      ${labHTML('lab-ingress', 'A controller, its class, and who may publish what', svg, beats)}
      <p>The silo is named <code>ingress-CLASS</code>, in the namespace <code>kevaso-system</code>, requesting 100m CPU
      and 128Mi, and capped at 1 CPU and 256Mi. Anything that already exists is left as it is.</p>

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th><th>Default</th></tr>
        <tr><td><code>--class NAME</code></td><td>The IngressClass to make</td><td><code>public</code></td></tr>
        <tr><td><code>--driver NAME</code></td><td>The proxy: <code>nginx</code>, <code>caddy</code> or <code>kong</code></td><td><code>nginx</code></td></tr>
        <tr><td><code>--public</code></td><td>The class is reachable from the internet</td><td>private</td></tr>
        <tr><td><code>--host-port internal|external</code></td><td>Open the proxy's ports at its worker, on that address</td><td><code>external</code></td></tr>
        <tr><td><code>--provider PROVIDER</code></td><td>Put a balancer from that installed provider in front instead. Not with <code>--host-port</code></td><td></td></tr>
        <tr><td><code>--host NAME=NAMESPACE[,NAMESPACE]</code></td><td>Assign that host name to those namespaces. Repeat it for another name</td><td>none</td></tr>
        <tr><td><code>--image REF</code></td><td>Another image for the proxy</td><td>the driver's stock image</td></tr>
        <tr><td><code>--runtime NAME</code></td><td>The silo's runtime</td><td><code>docker</code></td></tr>
        <tr><td><code>--option K=V</code></td><td>One of the driver's options. Repeat it for another</td><td>none</td></tr>
      </table></div>
      <p>Without <code>--host</code>, the class assigns no name yet, and <code>install</code> says so with the
      <code>kvo ingress assign</code> command to run.</p>

      <h2 id="class"><span class="step">2</span>The class</h2>
      <p>The assignment lives in the <code>IngressClass</code>, and only a cluster admin writes one.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: IngressClass
<span class="k">metadata</span>: { name: public }
<span class="k">spec</span>:
  <span class="k">controller</span>:
    <span class="k">driver</span>: nginx
    <span class="k">namespace</span>: kevaso-system
    <span class="k">silo</span>: ingress-public
  <span class="k">public</span>: true
  <span class="hl">hosts</span>:
    - { host: api.example.com, namespaces: [payments] }
    - { host: "*.example.com", namespaces: [payments, shop] }</pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Meaning</th></tr>
        <tr><td><code>controller.driver</code></td><td>The proxy's driver: <code>nginx</code>, <code>caddy</code> or <code>kong</code></td></tr>
        <tr><td><code>controller.namespace</code></td><td>The namespace of the controller silo (required)</td></tr>
        <tr><td><code>controller.silo</code> or <code>controller.siloSet</code></td><td>The silo, or the SiloSet whose instances all run the proxy</td></tr>
        <tr><td><code>controller.options</code></td><td>The driver's options, such as <code>client-max-body-size: 32m</code> for nginx</td></tr>
        <tr><td><code>public</code></td><td>Reachable from the internet</td></tr>
        <tr><td><code>hosts</code></td><td>Which namespaces may publish which names. <code>*.example.com</code> matches <code>a.example.com</code>, and neither <code>example.com</code> nor <code>b.a.example.com</code></td></tr>
        <tr><td><code>dns</code></td><td><code>{ provider, ttl }</code>: publish every host name of the class through a DNS provider</td></tr>
      </table></div>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>A stock proxy runs in a silo, and Kevaso writes its configuration from outside. The class decides who may
      publish a name. Teams never touch the proxy.</p></div>

      <div class="callout warn"><strong class="t">Publishing on a public class is its own permission</strong>
      <p>It is <code>create</code> on <code>ingresses/publish-public</code> in the namespace. Namespace
      <code>admin</code>s have it and <code>editor</code>s don't, so nobody puts something on the internet by accident.
      Also: <code>install</code> on a class that already exists leaves it as it is. Add the host with
      <code>kvo ingress assign</code>. The same host list decides which names a namespace may give its
      <a href="#/use/dns-records">DNS records</a>.</p></div>

      <p>The site still needs a certificate. Next: <a href="#/admin/certificates">Certificates</a>.</p>`
    return runLab(root, 'lab-ingress', beats)
  },
}
