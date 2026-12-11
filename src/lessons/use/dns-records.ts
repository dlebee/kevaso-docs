import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="Two DNSRecords feed the record controller: one written by hand for www.example.com, one made by the Ingress api for api.example.com. The controller writes both into the DNS provider's zone. Deleting the hand-written one removes its record.">
  <g class="box" id="ing"><rect x="14" y="14" width="190" height="64" rx="12"/></g>
  <text x="28" y="40" class="sub">Ingress</text>
  <text x="28" y="62" class="label">api</text>
  <path class="wire on" id="w-made" d="M109 78 L109 100"/>
  <g class="box on" id="r-api"><rect x="14" y="100" width="190" height="64" rx="12"/></g>
  <text x="28" y="126" class="sub">DNSRecord</text>
  <text x="28" y="148" class="label">api-dns-d0c43d38</text>
  <g class="box ghost" id="r-www"><rect x="14" y="176" width="190" height="64" rx="12"/></g>
  <text x="28" y="202" class="sub">DNSRecord</text>
  <text x="28" y="224" class="label">www</text>
  <path class="wire on" id="w-api" d="M204 132 L270 132"/>
  <path class="wire" id="w-www" d="M204 208 C 240 208 240 150 270 150"/>
  <g class="box" id="ctl"><rect x="270" y="96" width="170" height="72" rx="12"/></g>
  <text x="355" y="128" text-anchor="middle" class="label">record controller</text>
  <text x="355" y="148" text-anchor="middle" class="sub">provider: cloud</text>
  <path class="wire on" id="w-zone" d="M440 132 L480 132"/>
  <g class="box" id="zone"><rect x="480" y="40" width="226" height="184" rx="12"/></g>
  <text x="494" y="64" class="sub">zone example.com</text>
  <text x="494" y="100" class="sub">A     api</text>
  <text x="494" y="118" class="tiny">203.0.113.10</text>
  <text x="494" y="154" class="sub hide" id="z1">CNAME www</text>
  <text x="494" y="172" class="tiny hide" id="z2">api.example.com</text>
  <text x="494" y="208" class="tiny" id="zn">marked as namespace payments'</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Write a record by hand: www.example.com as another name for api.example.com.',
    cmd: 'kvo apply -f www.yaml',
    out: ['ok:dnsrecord/www created'],
    draw: (s) => {
      cls(s, '#r-www', 'on', 'ghost')
      on(s, '#w-www')
      cls(s, '#z1, #z2', '', 'hide')
    },
  },
  {
    say: 'Every record of the namespace, with who made it. The first one belongs to the Ingress api.',
    cmd: 'kvo get dnsrecords -n payments',
    out: [
      'NAME               RECORD            TYPE    VALUES            PROVIDER   FROM          PUBLISHED   AGE',
      'api-dns-d0c43d38   api.example.com   A       203.0.113.10      cloud      ingress/api   yes         3s',
      'www                www.example.com   CNAME   api.example.com   cloud      -             yes         3s',
    ],
    draw: () => {},
    hold: 3600,
  },
  {
    say: 'Delete it. The record goes from the zone first, then the object.',
    cmd: 'kvo delete dnsrecord www -n payments',
    out: ['dnsrecord/www is being deleted, waiting on dns.kevaso.com/record'],
    draw: (s) => {
      cls(s, '#r-www', 'ghost', 'on')
      off(s, '#w-www')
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
      <p class="lead">A <strong>DNSRecord</strong> is one DNS record, kept in your cluster and written to a DNS provider.
      Write one by hand, or let an Ingress make one for each of its host names.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="what"><span class="step">1</span>Two ways a record is made</h2>
      <ul>
        <li><strong>By an Ingress.</strong> On a class with a DNS provider, every host name of an Ingress gets a
        DNSRecord pointing at the class's address. The Ingress owns it: delete the Ingress and the record goes.</li>
        <li><strong>By hand.</strong> For anything else: a TXT to prove you own a domain, a CNAME, a name for a
        silo's own port. It stays until you delete it.</li>
      </ul>

      <h2 id="write"><span class="step">2</span>Write one</h2>
      <p>Save as <code>www.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: DNSRecord
<span class="k">metadata</span>: { name: www, namespace: payments }
<span class="k">spec</span>:
  provider: cloud              <span class="cm"># a DNS provider of your cluster</span>
  <span class="hl">name: www.example.com</span>
  <span class="hl">type: CNAME</span>
  <span class="hl">values: [api.example.com]</span>
  ttl: 300                     <span class="cm"># seconds; 300 when left out</span></pre>
      <div class="table"><table>
        <tr><th>Type</th><th>Values</th></tr>
        <tr><td><code>A</code></td><td>IPv4 addresses</td></tr>
        <tr><td><code>AAAA</code></td><td>IPv6 addresses</td></tr>
        <tr><td><code>TXT</code></td><td>Text, up to 2048 characters each</td></tr>
        <tr><td><code>CNAME</code></td><td>Exactly one host name</td></tr>
      </table></div>
      <p>Two rules decide whether <code>apply</code> takes it. You need <code>create</code> on
      <code>dnsrecords/publish</code> in the namespace: the built-in <code>admin</code> role has it, <code>editor</code>
      doesn't. And the name must be assigned to your namespace on an ingress class, the same list Ingress hosts are
      checked against.</p>

      ${labHTML('lab-dns-records', 'A record by hand, beside an Ingress\'s', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The record controller wrote <code>www.example.com</code> to the provider and marked the name as your
      namespace's with a TXT record beside it. Records of different types at one name live together when they are
      the same namespace's, so a TXT you write at <code>api.example.com</code> sits next to the Ingress's A record.</p></div>

      <h2 id="status"><span class="step">3</span>When it isn't published</h2>
      <p><code>PUBLISHED</code> shows the reason, and <code>kvo describe dnsrecord www -n payments</code> the message.</p>
      <div class="table"><table>
        <tr><th>Reason</th><th>Means</th></tr>
        <tr><td><span class="chip ok">Published</span></td><td>The provider has it</td></tr>
        <tr><td><span class="chip bad">OwnedElsewhere</span></td><td>The name has records someone else made, outside Kevaso or in another namespace. They are left alone</td></tr>
        <tr><td><span class="chip warn">Duplicate</span></td><td>An older DNSRecord of your namespace has the same name and type. It is the one published</td></tr>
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
