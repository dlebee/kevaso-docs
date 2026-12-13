import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="Two DNSRecords feed the record controller: one made by the Ingress shop, pointing at the Ingress, and one written by hand, pointing at the service api. The controller writes each at its target's outside address into the DNS provider's zone: an A record for shop, and an A and an AAAA record for api. Deleting the hand-written one removes its records.">
  <g class="box" id="ing"><rect x="14" y="14" width="190" height="64" rx="12"/></g>
  <text x="28" y="40" class="sub">Ingress</text>
  <text x="28" y="62" class="label">shop</text>
  <path class="wire on" id="w-made" d="M109 78 L109 100"/>
  <g class="box on" id="r-shop"><rect x="14" y="100" width="190" height="64" rx="12"/></g>
  <text x="28" y="126" class="sub">DNSRecord → ingress/shop</text>
  <text x="28" y="148" class="label">shop-dns-1f2e3d4c</text>
  <g class="box ghost" id="r-api"><rect x="14" y="176" width="190" height="64" rx="12"/></g>
  <text x="28" y="202" class="sub">DNSRecord → service/api</text>
  <text x="28" y="224" class="label">api</text>
  <path class="wire on" id="w-shop" d="M204 132 L270 132"/>
  <path class="wire" id="w-api" d="M204 208 C 240 208 240 150 270 150"/>
  <g class="box" id="ctl"><rect x="270" y="96" width="170" height="72" rx="12"/></g>
  <text x="355" y="128" text-anchor="middle" class="label">record controller</text>
  <text x="355" y="148" text-anchor="middle" class="sub">provider: cloud</text>
  <path class="wire on" id="w-zone" d="M440 132 L480 132"/>
  <g class="box" id="zone"><rect x="480" y="40" width="226" height="184" rx="12"/></g>
  <text x="494" y="64" class="sub">zone example.com</text>
  <text x="494" y="100" class="sub">A     shop</text>
  <text x="494" y="118" class="tiny">203.0.113.20</text>
  <text x="494" y="150" class="sub hide" id="z1">A, AAAA   api</text>
  <text x="494" y="168" class="tiny hide" id="z2">203.0.113.10, 2001:db8::10</text>
  <text x="494" y="208" class="tiny" id="zn">marked as namespace payments'</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Point api.example.com at the service api. No type, no address: they come from the service.',
    cmd: 'kvo apply -f api.yaml',
    out: ['ok:dnsrecord/api created'],
    draw: (s) => {
      cls(s, '#r-api', 'on', 'ghost')
      on(s, '#w-api')
      cls(s, '#z1, #z2', '', 'hide')
    },
  },
  {
    say: 'Every record of the namespace: what it points at, what is published, and who made it.',
    cmd: 'kvo get dnsrecords -n payments',
    out: [
      'NAME                RECORD             TARGET         TYPE     VALUES                      PROVIDER   FROM           PUBLISHED        AGE',
      'api                 api.example.com    service/api    A,AAAA   203.0.113.10,2001:db8::10   cloud      -              yes              3s',
      'db                  db.example.com     service/db     -        -                           cloud      -              no (NoAddress)   3s',
      'shop-dns-1f2e3d4c   shop.example.com   ingress/shop   A        203.0.113.20                cloud      ingress/shop   yes              3s',
      'verify              example.com        -              TXT      site-check=4f1c             cloud      -              yes              3s',
    ],
    draw: () => {},
    hold: 4200,
  },
  {
    say: 'Delete it. Its records go from the zone first, then the object.',
    cmd: 'kvo delete dnsrecord api -n payments',
    out: ['dnsrecord/api is being deleted, waiting on dns.kevaso.com/record'],
    draw: (s) => {
      cls(s, '#r-api', 'ghost', 'on')
      off(s, '#w-api')
      cls(s, '#z1, #z2', 'hide')
      text(s, '#zn', "marked as namespace payments'")
    },
    hold: 2800,
  },
]

export const dnsRecords: Lesson = {
  id: 'use/dns-records',
  title: 'DNS records',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Networking</span>
      <h1>Names in <span class="grad">DNS</span></h1>
      <p class="lead">A <strong>DNSRecord</strong> is a name in DNS, kept in your cluster and written to a DNS
      provider. Point it at a service or an Ingress, and it follows that thing's outside address. You never pick
      A or AAAA, and never type an IP.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="what"><span class="step">1</span>Three ways a record is made</h2>
      <ul>
        <li><strong>Pointing at a service.</strong> Any service with an outside address, with or without an Ingress:
        a web app, a game server, a database you reach from outside.</li>
        <li><strong>By an Ingress.</strong> On a class with a DNS provider, every host name of an Ingress gets a
        DNSRecord pointing at the Ingress. The Ingress owns it: delete the Ingress and the record goes.</li>
        <li><strong>With values.</strong> For names that point outside Kevaso: a TXT to prove you own a domain, or a
        CNAME to a host elsewhere.</li>
      </ul>

      <h2 id="write"><span class="step">2</span>Point a name at a service</h2>
      <p>Save as <code>api.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: DNSRecord
<span class="k">metadata</span>: { name: api, namespace: payments }
<span class="k">spec</span>:
  provider: cloud              <span class="cm"># a DNS provider of your cluster</span>
  <span class="hl">name: api.example.com</span>
  <span class="hl">target: { service: api }</span>    <span class="cm"># or { ingress: shop }</span>
  ttl: 300                     <span class="cm"># seconds; 300 when left out</span></pre>
      <p>The service is one in the same namespace: a Service, or a service a silo declares. What the record points at:</p>
      <div class="table"><table>
        <tr><th>Target</th><th>The record</th></tr>
        <tr><td>A <code>LoadBalancer</code> service</td><td>The balancer's IPv4 as <code>A</code>, its IPv6 as <code>AAAA</code></td></tr>
        <tr><td>A silo's <code>HostPort</code> service</td><td>The public IP of the host the silo runs on. It moves with the silo</td></tr>
        <tr><td>An Ingress</td><td>The Ingress's address</td></tr>
        <tr><td>An <code>Internal</code> service</td><td>Nothing. Its address only works inside the cluster, so the record says <code>NoAddress</code></td></tr>
      </table></div>
      <p>Ports play no part: DNS gives an address, and clients still connect to the service's port.</p>

      <h2 id="values"><span class="step">3</span>Names that point outside Kevaso</h2>
      <pre><span class="k">spec</span>:
  provider: cloud
  name: example.com
  <span class="hl">type: TXT</span>                    <span class="cm"># or CNAME</span>
  <span class="hl">values: ["site-check=4f1c"]</span>    <span class="cm"># a CNAME has exactly one host name</span></pre>
      <div class="table"><table>
        <tr><th>Type</th><th>Values</th></tr>
        <tr><td><code>TXT</code></td><td>Text, up to 2048 characters each</td></tr>
        <tr><td><code>CNAME</code></td><td>Exactly one host name</td></tr>
      </table></div>
      <p>Two rules decide whether <code>apply</code> takes a record. You need <code>create</code> on
      <code>dnsrecords/publish</code> in the namespace: the built-in <code>admin</code> role has it, <code>editor</code>
      doesn't. And the name must be assigned to your namespace on an ingress class, the same list Ingress hosts are
      checked against.</p>

      ${labHTML('lab-dns-records', 'A record by hand, beside an Ingress\'s', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The record controller read the service's outside address and wrote <code>api.example.com</code> to the
      provider: an A record for its IPv4 and an AAAA record for its IPv6. It marked the name as your namespace's with
      a TXT record beside it. When the service's address changes, the record changes with it; when the service goes,
      so does the record. Records of different types at one name live together when they are the same namespace's,
      so a TXT you write at <code>shop.example.com</code> sits next to the Ingress's A record.</p></div>

      <h2 id="status"><span class="step">4</span>When it isn't published</h2>
      <p><code>PUBLISHED</code> shows the reason, and <code>kvo describe dnsrecord db -n payments</code> the message.</p>
      <div class="table"><table>
        <tr><th>Reason</th><th>Means</th></tr>
        <tr><td><span class="chip ok">Published</span></td><td>The provider has it</td></tr>
        <tr><td><span class="chip warn">NoAddress</span></td><td>The target has no outside address: an <code>Internal</code> service, or a balancer still getting its address</td></tr>
        <tr><td><span class="chip bad">TargetMissing</span></td><td>No service or Ingress of that name in your namespace</td></tr>
        <tr><td><span class="chip bad">OwnedElsewhere</span></td><td>The name has records someone else made, outside Kevaso or in another namespace. They are left alone</td></tr>
        <tr><td><span class="chip warn">Duplicate</span></td><td>An older DNSRecord of your namespace has the same name and kind (both pointing at something, or the same type). It is the one published</td></tr>
        <tr><td><span class="chip bad">ProviderMissing</span></td><td>No provider of the cluster serves that DNS provider name</td></tr>
        <tr><td><span class="chip bad">Failed</span></td><td>The provider refused it; the message says why</td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">A name must be assigned to your namespace</strong>
      <p>Otherwise <code>apply</code> refuses it:
      <code>DNSRecord mail: record name "mail.other.org" is not assigned to namespace payments on an ingress class: ask a cluster admin to assign it (IngressClass spec.hosts, or kvo ingress assign CLASS --host mail.other.org=payments)</code>.
      An assigned <code>*.example.com</code> covers names one label under it, such as <code>www.example.com</code>,
      and not <code>example.com</code> itself.</p></div>

      <p>Which DNS providers your cluster has is on the <a href="#/providers/what">Providers</a> pages.</p>`
    return runLab(root, 'lab-dns-records', beats)
  },
}
