import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="A cluster admin stores a Cloudflare token as a secret and applies the cloudflare Provider. An IngressClass names cloudflare as its DNS provider. When an Ingress of that class lists a host name, the provider writes a DNS-only A record and an owner TXT record in the Cloudflare zone. Deleting the Ingress removes them.">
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
  <g class="box ghost" id="plug"><rect x="270" y="84" width="150" height="72" rx="12"/></g>
  <text x="345" y="116" text-anchor="middle" class="label">cloudflare</text>
  <text x="345" y="136" text-anchor="middle" class="tiny" id="pt">provider</text>
  <path class="wire" id="wz" d="M420 120 L470 120"/>
  <g class="box" id="zone"><rect x="470" y="14" width="236" height="212" rx="12"/></g>
  <text x="484" y="38" class="sub">Cloudflare: example.com</text>
  <g class="box ghost" id="r1"><rect x="484" y="54" width="208" height="70" rx="9"/></g>
  <text x="498" y="82" class="sub hide" id="r1a">A  api · DNS only</text>
  <text x="498" y="104" class="tiny hide" id="r1b">198.51.100.40 · ttl 300</text>
  <g class="box ghost" id="r2"><rect x="484" y="140" width="208" height="70" rx="9"/></g>
  <text x="498" y="168" class="sub hide" id="r2a">TXT  _kevaso-owner.api</text>
  <text x="498" y="190" class="tiny hide" id="r2b">marks the name as payments'</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Store the token as a Secret in kevaso-system, under the key token.',
    cmd: 'kvo create secret cloudflare -n kevaso-system --from-file token=cloudflare-token.txt',
    out: ['ok:secret/cloudflare created (version 1, key token)'],
    draw: () => {},
  },
  {
    say: 'Apply the Provider. One worker runs its controller side, which alone gets the token. It has no node side.',
    cmd: 'kvo apply -f kevaso-provider-cloudflare/bin/provider.yaml',
    out: ['ok:provider/cloudflare created'],
    draw: (s) => {
      cls(s, '#plug', 'on', 'ghost')
      text(s, '#pt', 'controller side')
    },
  },
  {
    say: 'Give the IngressClass the DNS provider. Nothing is written yet: records follow Ingresses.',
    cmd: 'kvo apply -f public.yaml',
    out: ['ok:ingressclass/public configured'],
    draw: (s) => {
      on(s, '#cls', '#wc')
      text(s, '#cd', 'dns: { provider: cloudflare }')
    },
  },
  {
    say: 'A user adds an Ingress with a host name. It gets a DNSRecord, and the provider writes a DNS-only A record to the controller\'s address, with a TXT record beside it that marks the name as the namespace\'s.',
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

export const cloudflareDns: Lesson = {
  id: 'providers/cloudflare-dns',
  title: 'DNS',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · Cloudflare</span>
      <h1>Host names in <span class="grad">Cloudflare</span> DNS</h1>
      <p class="lead">The Cloudflare provider writes DNS records in your Cloudflare zones: for DNSRecords, for the host
      names of your Ingresses, and for DNS-01 certificates. It brings nothing else: no machines, volumes or load
      balancers.</p>
      <p><span class="who">set up by <b>a cluster admin</b> · <code>kvo</code></span>
      <span class="who">used by <b>you</b> · <code>kvo</code></span></p>

      <h2 id="before"><span class="step">1</span>Before you start</h2>
      <ul>
        <li>Your domain is a zone in Cloudflare, with Cloudflare's name servers set for it at your registrar.</li>
        <li>An <strong>API token</strong> for it. In the Cloudflare dashboard, open <em>My Profile</em>, then
        <em>API Tokens</em>, and create a token from the <em>Edit zone DNS</em> template. Under <em>Zone Resources</em>,
        pick your zone. The token then has one permission, <strong>Zone, DNS, Edit</strong>: it reads and writes that
        zone's records and nothing else.</li>
      </ul>
      <p>Copy the token, then save it in a file only you can read:</p>
      <div class="table"><table>
        <tr><th>System</th><th>Lines</th></tr>
        <tr><td>macOS</td><td><code>pbpaste > cloudflare-token.txt</code><br><code>chmod 600 cloudflare-token.txt</code></td></tr>
        <tr><td>Linux</td><td><code>read -rs TOKEN</code> (paste it, then press Enter)<br><code>printf '%s' "$TOKEN" > cloudflare-token.txt</code><br><code>chmod 600 cloudflare-token.txt</code></td></tr>
        <tr><td>Windows (PowerShell)</td><td><code>Get-Clipboard | Set-Content -NoNewline cloudflare-token.txt</code></td></tr>
      </table></div>

      <h2 id="build"><span class="step">2</span>Build it and serve it</h2>
      <p>The workers fetch the binary from a URL. Build it, serve <code>bin/</code> where every worker can reach it, and
      write the Provider with that URL and the binaries' sha256s:</p>
      <pre>git clone https://github.com/dlebee/kevaso-provider-cloudflare
cd kevaso-provider-cloudflare
make provider BASE_URL=https://downloads.example.com/cloudflare</pre>
      <p>That writes <code>bin/provider.yaml</code>. It needs no config:</p>
      <pre><span class="k">spec</span>:
  drivers: [kdi]
  <span class="hl">secretRef: { name: cloudflare }</span>      <span class="cm"># the token: controller side only</span>
  controllerSide: { placement: { on: workers }, <span class="hl">runtime: process</span>, sources: [ … ] }</pre>

      <h2 id="class"><span class="step">3</span>Apply it, and name it on the class</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: IngressClass
<span class="k">metadata</span>: { name: public }
<span class="k">spec</span>:
  controller: { driver: nginx, silo: ingress-public, namespace: kevaso-system }
  public: true
  hosts:
    - { host: "*.example.com", namespaces: [payments] }
  <span class="hl">dns: { provider: cloudflare }</span></pre>

      ${labHTML('lab-cloudflare-dns', 'A token, a Provider, an Ingress and its record', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The controller side reads the token as the systemd credential <code>token</code>, so it is never on a command
      line, and it talks only HTTPS to the Cloudflare API. The Ingress made one <a href="#/use/dns-records">DNSRecord</a>
      per host name, pointing at its address, and the provider wrote each one: <code>kvo get dnsrecords -n payments</code>
      lists them with <code>cloudflare</code> as their provider.</p></div>

      <h2 id="records"><span class="step">4</span>What is written</h2>
      <div class="table"><table>
        <tr><th>Record</th><th>Value</th></tr>
        <tr><td><code>A</code> for each host name (<code>AAAA</code> when the address is IPv6)</td><td>The controller's address: its load balancer's, else its host's external IP</td></tr>
        <tr><td><code>TXT</code> named <code>_kevaso-owner.NAME</code></td><td>The namespace whose records are at that name</td></tr>
        <tr><td>Proxy status</td><td><strong>DNS only</strong>, always: the name resolves to the address Kevaso publishes, never to Cloudflare's proxy. A record someone switches to proxied is switched back the next time Kevaso writes it</td></tr>
        <tr><td>Time to live</td><td>300 seconds. Set <code>ttl</code> beside <code>provider</code> to change it. Below 60 it is 60, the shortest Cloudflare takes outside its Enterprise plan</td></tr>
      </table></div>
      <p>The record goes in the most specific zone the token can see: <code>api.shop.example.com</code> goes in a zone
      <code>shop.example.com</code> if you have one, else in <code>example.com</code>.</p>

      <h2 id="byhand"><span class="step">5</span>Records of your own</h2>
      <p>A <a href="#/use/dns-records">DNSRecord</a> you write names <code>cloudflare</code> the same way. Point it at a
      service, and the zone gets the service's outside address:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: DNSRecord
<span class="k">metadata</span>: { name: game, namespace: payments }
<span class="k">spec</span>:
  <span class="hl">provider: cloudflare</span>
  name: play.example.com
  <span class="hl">target: { service: game }</span></pre>
      <p>For a name that points outside Kevaso, give a <code>TXT</code> or <code>CNAME</code> with its values:</p>
      <pre><span class="k">spec</span>:
  provider: cloudflare
  name: www.example.com
  type: CNAME
  values: ["shop.example.net"]</pre>

      <h2 id="acme"><span class="step">6</span>Wildcard certificates</h2>
      <p>The same provider answers DNS-01 challenges, which a wildcard certificate needs. Cloudflare's name servers
      have the challenge record within seconds, so the default wait of 60 seconds is enough.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Issuer
<span class="k">metadata</span>: { name: letsencrypt }
<span class="k">spec</span>:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: you@example.com
    solvers:
      - <span class="hl">dns01: { provider: cloudflare }</span></pre>

      <div class="callout warn"><strong class="t">A record you made by hand stays yours</strong>
      <p>Kevaso only writes a name that carries its own <code>_kevaso-owner</code> record. If the name already has an
      A, AAAA, TXT or CNAME record you created, or is another namespace's, the DNSRecord's <code>DNS</code> condition is
      <code>False</code> with the reason <code>OwnedElsewhere</code>, and the zone is left alone. If Cloudflare refuses
      the token, the reason is <code>Failed</code>, and the message ends with <code>(is the token valid, with permission
      Zone, DNS, Edit on this zone?)</code>.</p></div>

      <p>That is all of Cloudflare. Next: <a href="#/providers/juicefs-install">install JuiceFS</a>, for volumes that
      follow a silo anywhere.</p>`
    return runLab(root, 'lab-cloudflare-dns', beats)
  },
}
