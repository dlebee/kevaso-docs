import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="An IngressClass names linode as its DNS provider. When an Ingress of that class lists a host name, it gets a DNSRecord, and the linode provider writes an A record and an owner TXT record in Linode DNS. Deleting the Ingress removes them.">
  <g class="box" id="cls"><rect x="14" y="14" width="200" height="76" rx="12"/></g>
  <text x="28" y="36" class="sub">IngressClass</text>
  <text x="28" y="58" class="label">public</text>
  <text x="28" y="78" class="tiny" id="cd">no dns</text>
  <g class="box ghost" id="ing"><rect x="14" y="150" width="200" height="76" rx="12"/></g>
  <text x="28" y="172" class="sub">Ingress api</text>
  <text x="28" y="194" class="label">api.example.com</text>
  <text x="28" y="214" class="tiny" id="ic"></text>
  <path class="wire" id="wc" d="M214 52 C 245 52 245 105 270 105"/>
  <path class="wire" id="wi" d="M214 188 C 245 188 245 135 270 135"/>
  <g class="box" id="plug"><rect x="270" y="84" width="150" height="72" rx="12"/></g>
  <text x="345" y="116" text-anchor="middle" class="label">linode</text>
  <text x="345" y="136" text-anchor="middle" class="tiny">provider</text>
  <path class="wire" id="wz" d="M420 120 L470 120"/>
  <g class="box" id="zone"><rect x="470" y="14" width="236" height="212" rx="12"/></g>
  <text x="484" y="38" class="sub">Linode DNS: example.com</text>
  <g class="box ghost" id="r1"><rect x="484" y="54" width="208" height="70" rx="9"/></g>
  <text x="498" y="82" class="sub hide" id="r1a">A  api</text>
  <text x="498" y="104" class="tiny hide" id="r1b">198.51.100.40 · ttl 300</text>
  <g class="box ghost" id="r2"><rect x="484" y="140" width="208" height="70" rx="9"/></g>
  <text x="498" y="168" class="sub hide" id="r2a">TXT  _kevaso-owner.api</text>
  <text x="498" y="190" class="tiny hide" id="r2b">marks the name as payments'</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Give the IngressClass a DNS provider. Nothing is written yet: records follow Ingresses.',
    cmd: 'kvo apply -f public.yaml',
    out: ['ok:ingressclass/public configured'],
    draw: (s) => {
      on(s, '#cls', '#wc', '#plug')
      text(s, '#cd', 'dns: { provider: linode }')
    },
  },
  {
    say: 'A user adds an Ingress with a host name. It gets a DNSRecord, and the provider writes an A record to the controller\'s address, with a TXT record beside it that marks the name as the namespace\'s.',
    cmd: 'kvo apply -f api.yaml',
    out: ['ok:ingress/api created'],
    draw: (s) => {
      cls(s, '#ing', 'on', 'ghost')
      on(s, '#wi', '#wz', '#zone')
      cls(s, '#r1', 'on', 'ghost')
      cls(s, '#r2', 'on', 'ghost')
      cls(s, '#r1a, #r1b, #r2a, #r2b', '', 'hide')
      text(s, '#ic', 'DNS: Published')
    },
    hold: 3200,
  },
  {
    say: 'Delete the Ingress and its records go with it. A record Kevaso didn\'t create is never changed.',
    cmd: 'kvo delete ingress api -n payments',
    out: ['ingress/api deleted'],
    draw: (s) => {
      off(s, '#wi', '#wz', '#zone')
      cls(s, '#ing', 'ghost', 'on')
      text(s, '#ic', '')
      cls(s, '#r1', 'ghost', 'on')
      cls(s, '#r2', 'ghost', 'on')
      cls(s, '#r1a, #r1b, #r2a, #r2b', 'hide')
    },
    hold: 2800,
  },
]

export const linodeDns: Lesson = {
  id: 'providers/linode-dns',
  title: 'DNS',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · Linode</span>
      <h1>Host names in <span class="grad">Linode DNS</span></h1>
      <p class="lead">Name <code>linode</code> as an IngressClass's DNS provider, and every host name of its Ingresses
      gets a record in Linode DNS. The record goes when the Ingress goes.</p>
      <p><span class="who">set up by <b>a cluster admin</b> · <code>kvo</code></span>
      <span class="who">used by <b>you</b> · <code>kvo</code></span></p>

      <h2 id="before"><span class="step">1</span>Before you start</h2>
      <ul>
        <li>Add your domain in Cloud Manager, under Domains.</li>
        <li>Set Linode's name servers for it at your registrar.</li>
        <li>The provider's API token needs read/write on <em>Domains</em>
        (<a href="#/providers/linode-install">install the provider</a>).</li>
      </ul>

      <h2 id="class"><span class="step">2</span>Name the provider on the class</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: IngressClass
<span class="k">metadata</span>: { name: public }
<span class="k">spec</span>:
  controller: { driver: nginx, silo: ingress-public, namespace: kevaso-system }
  public: true
  hosts:
    - { host: "*.example.com", namespaces: [payments] }
  <span class="hl">dns: { provider: linode }</span></pre>

      ${labHTML('lab-linode-dns', 'An Ingress, and its record', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The Ingress made one <a href="#/use/dns-records">DNSRecord</a> per host name, pointing at its address, and owns
      them: <code>kvo get dnsrecords -n payments</code> lists them. The provider wrote each one. The Ingress now has
      a <code>DNS</code> condition with the reason <code>Published</code>, and its message names what was written:
      <code>api.example.com → 198.51.100.40 (linode)</code>.</p></div>

      <h2 id="records"><span class="step">3</span>What is written</h2>
      <div class="table"><table>
        <tr><th>Record</th><th>Value</th></tr>
        <tr><td><code>A</code> for each host name (<code>AAAA</code> when the address is IPv6)</td><td>The controller's address: its load balancer's, else its host's external IP</td></tr>
        <tr><td><code>TXT</code> named <code>_kevaso-owner.NAME</code></td><td>The namespace whose records are at that name</td></tr>
        <tr><td>Time to live</td><td>300 seconds. Set <code>ttl</code> beside <code>provider</code> to change it</td></tr>
      </table></div>

      <h2 id="byhand"><span class="step">4</span>Records of your own</h2>
      <p>A <a href="#/use/dns-records">DNSRecord</a> you write names <code>linode</code> the same way. Point it at a
      service, and Linode gets the service's outside address: a NodeBalancer's IPv4 as <code>A</code> and its IPv6 as
      <code>AAAA</code>, or the public IP of the Linode a <code>HostPort</code> service runs on.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: DNSRecord
<span class="k">metadata</span>: { name: game, namespace: payments }
<span class="k">spec</span>:
  <span class="hl">provider: linode</span>
  name: play.example.com
  <span class="hl">target: { service: game }</span></pre>
      <p>For a name that points outside Kevaso, give a <code>TXT</code> or <code>CNAME</code> with its values. A TXT at
      the Ingress's name sits beside its A record, as both are your namespace's.</p>
      <pre><span class="k">spec</span>:
  provider: linode
  name: api.example.com
  type: TXT
  values: ["site-verification=abc123"]</pre>

      <h2 id="acme"><span class="step">5</span>Wildcard certificates</h2>
      <p>The same provider answers DNS-01 challenges, which a wildcard certificate needs.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Issuer
<span class="k">metadata</span>: { name: letsencrypt }
<span class="k">spec</span>:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: you@example.com
    solvers:
      - <span class="hl">dns01: { provider: linode, propagationSeconds: 120 }</span></pre>

      <div class="callout warn"><strong class="t">A record you made by hand stays yours</strong>
      <p>Kevaso only changes a record set that carries its own <code>_kevaso-owner</code> record. If the name already
      has a record you created, or another namespace's, the DNSRecord's <code>DNS</code> condition is <code>False</code>
      with the reason <code>OwnedElsewhere</code>, the Ingress's says the same, and the record is left alone. Without the Domains scope, the condition shows Linode's
      <code>401</code>.</p></div>

      <p>That is all of Linode. Next: <a href="#/providers/cloudflare-dns">Cloudflare DNS</a>, the same records in a
      Cloudflare zone, or <a href="#/providers/juicefs-install">install JuiceFS</a>, for volumes that follow a silo
      anywhere.</p>`
    return runLab(root, 'lab-linode-dns', beats)
  },
}
