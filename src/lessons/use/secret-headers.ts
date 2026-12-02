import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="The silo agent sends a request with no key to its host. The host adds the API key as a header and makes the HTTPS call to api.example.com itself. The key never enters the silo.">
  <g class="box" id="silo"><rect x="14" y="60" width="200" height="110" rx="12"/></g>
  <text x="114" y="94" text-anchor="middle" class="label">silo agent</text>
  <text x="114" y="116" text-anchor="middle" class="sub">no key inside</text>
  <text x="114" y="148" text-anchor="middle" class="phase" id="req"></text>
  <path class="wire" id="w1" d="M214 115 L270 115"/>
  <g class="box" id="host"><rect x="270" y="40" width="200" height="150" rx="12"/></g>
  <text x="370" y="70" text-anchor="middle" class="sub">host hv1</text>
  <text x="370" y="104" text-anchor="middle" class="label" id="what">egress proxy</text>
  <text x="370" y="128" text-anchor="middle" class="sub" id="where">169.254.42.1:3128</text>
  <text x="370" y="162" text-anchor="middle" class="phase" id="adds"></text>
  <path class="wire" id="w2" d="M470 115 L526 115"/>
  <g class="box ghost" id="api"><rect x="526" y="60" width="180" height="110" rx="12"/></g>
  <text x="616" y="104" text-anchor="middle" class="label">api.example.com</text>
  <text x="616" y="128" text-anchor="middle" class="sub hide" id="got">gets the header</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The silo names the key and the one host it is for. The secret must allow proxy.',
    cmd: 'kvo apply -f agent.yaml',
    out: ['ok:silo/agent created'],
    draw: (s) => {
      on(s, '#silo')
      text(s, '#req', 'deliver: proxy')
    },
  },
  {
    say: 'A program in the silo sends plain HTTP to its host, with the API host in the path. It sends no key.',
    cmd: 'kvo exec silo agent -n shop -- curl -sS http://169.254.42.1:3128/proxy/api.example.com/v1/models',
    draw: (s) => {
      on(s, '#w1', '#host')
      text(s, '#req', 'GET /v1/models')
    },
    hold: 2400,
  },
  {
    say: 'The host adds Authorization: Bearer and the key, then makes the HTTPS call itself, checking the host’s certificate.',
    draw: (s) => {
      text(s, '#adds', '+ Authorization')
      on(s, '#w2')
      cls(s, '#api', 'on', 'ghost')
      cls(s, '#got', '', 'hide')
    },
    hold: 2600,
  },
  {
    say: 'With intercept, the program calls https://api.example.com as it always did. The host’s egress gate takes the connection and adds the header the same way.',
    draw: (s) => {
      off(s, '#w2')
      text(s, '#what', 'egress gate')
      text(s, '#where', 'the silo’s own HTTPS')
      text(s, '#req', 'GET https://…')
      on(s, '#w2')
    },
    hold: 3000,
  },
]

export const secretHeaders: Lesson = {
  id: 'use/secret-headers',
  title: 'Keys the silo never holds',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Secrets and access</span>
      <h1>Keys the silo <span class="grad">never holds</span></h1>
      <p class="lead">An API key is usually sent as a header to one host. With <code>proxy</code> or
      <code>intercept</code>, the silo's host adds that header on the way out. The key never enters the silo, so nothing
      in it can leak the key.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="entry"><span class="step">1</span>Name the key and the host</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: agent, namespace: shop }
<span class="k">spec</span>:
  runtime: docker
  container: { image: ghcr.io/example/agent:1.0 }
  secrets:
    - name: api-key
      key: token
      <span class="hl">deliver: proxy</span>                 <span class="cm"># or intercept</span>
      <span class="hl">to: { host: api.example.com }</span></pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Means</th><th>Default</th></tr>
        <tr><td><code>key</code></td><td>The one key the header carries. Required</td><td></td></tr>
        <tr><td><code>to.host</code></td><td>The one host it is added for: a host name, no wildcard, no address</td><td></td></tr>
        <tr><td><code>to.header</code></td><td>The header's name</td><td><code>Authorization</code></td></tr>
        <tr><td><code>to.format</code></td><td>The header's value. <code>{{value}}</code>, once, stands for the key's value</td><td><code>Bearer {{value}}</code></td></tr>
      </table></div>
      <p>A silo always reaches its own <code>proxy</code> and <code>intercept</code> hosts, even when an
      <a href="#/use/egress">EgressPolicy</a> doesn't list them.</p>

      <h2 id="watch"><span class="step">2</span>Watch the header added</h2>
      ${labHTML('lab-secret-headers', 'The request leaves without the key and arrives with it', svg, beats)}

      <h2 id="proxy"><span class="step">3</span><code>proxy</code>: plain HTTP to the host</h2>
      <p>The silo sends plain <code>http://</code> to its host's egress proxy, at <code>http://169.254.42.1:3128</code>.
      The proxy adds the header and makes the <code>https://</code> call itself, checking the host. No certificate is
      put in the silo. Kevaso sets no variable: point the program at the proxy in whichever of these ways it takes.</p>
      <div class="table"><table>
        <tr><th>The program takes</th><th>Set it to</th></tr>
        <tr><td>A forward proxy</td><td><code>HTTP_PROXY=http://169.254.42.1:3128</code>, and <code>http://api.example.com/…</code> URLs. Plain <code>http://</code>: a header can't be added to an <code>https://</code> tunnel</td></tr>
        <tr><td>A base URL</td><td><code>http://169.254.42.1:3128/proxy/api.example.com</code>: what an SDK's base-URL setting takes</td></tr>
        <tr><td>A base URL and a Host header</td><td><code>http://169.254.42.1:3128</code>, with <code>Host: api.example.com</code></td></tr>
      </table></div>
      <p>A host with no <code>proxy</code> entry answers <code>403</code>, and an <code>https://</code> URL to the proxy
      <code>400</code>. On OpenShell the proxy is at <code>https://10.66.0.1:15443/proxy/HOST</code>, with the header
      <code>Kevaso-Token: $KEVASO_TOKEN</code>.</p>

      <h2 id="intercept"><span class="step">4</span><code>intercept</code>: the silo's own HTTPS</h2>
      <p>The program calls <code>https://api.example.com</code> unchanged. The host's egress gate ends that TLS
      connection with a certificate authority of the silo's own, adds the header, and calls the host. The host puts the
      silo's CA in the silo's trust store: <code>/etc/kevaso/intercept-ca.crt</code> on a microVM, the CA bundle
      <code>SSL_CERT_FILE</code> names on a container, the System keychain on a Mac.</p>
      <div class="table"><table>
        <tr><th>The silo's CA</th><th></th></tr>
        <tr><td>Signs for</td><td>Only the hosts the silo's <code>intercept</code> entries name (name constraints)</td></tr>
        <tr><td>Lasts</td><td>7 days. The next one is given with 3 days left, and signs from 1 day left</td></tr>
        <tr><td>Belongs to</td><td>One silo, and goes with it</td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">When intercept can't work</strong>
      <p>A client that pins certificates, or trusts only its own CA list, refuses the gate's certificate, and the host's
      log says to use <code>proxy</code>, <code>broker</code> or <code>env</code> instead. <code>intercept</code> is
      refused on OpenShell, whose own proxy ends the sandbox's TLS:
      <code>secret api-key: deliver: intercept is not supported by this runtime (openshell): use proxy, broker or env instead</code>.</p></div>

      <div class="callout ok"><strong class="t">Which to pick</strong>
      <p><code>proxy</code> when you can point the program at a base URL or proxy: nothing about TLS changes in the silo.
      <code>intercept</code> when you can't change the program at all.</p></div>

      <p>Next: <a href="#/use/service-accounts">Service accounts and pull secrets</a>. After that, a key every use of
      which waits for a person's yes: <a href="#/use/secrets-approvals">Approvals</a>.</p>`
    return runLab(root, 'lab-secret-headers', beats)
  },
}
