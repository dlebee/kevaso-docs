import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="An Ingress in namespace payments gets a Certificate; Kevaso sends a signing request through the Issuer to Let's Encrypt, the ingress controller answers the HTTP-01 check, and the certificate is stored in a Secret.">
  <g class="box" id="ing"><rect x="14" y="30" width="170" height="64" rx="12"/></g>
  <text x="99" y="56" text-anchor="middle" class="label">Ingress api</text>
  <text x="99" y="76" text-anchor="middle" class="tiny" id="ing-h">namespace payments</text>
  <path class="wire" id="makes" d="M99 94 L99 140"/>
  <g class="box ghost" id="cert"><rect x="14" y="140" width="170" height="80" rx="12"/></g>
  <text x="99" y="168" text-anchor="middle" class="label hide" id="cert-t">Certificate api-tls</text>
  <text x="99" y="192" text-anchor="middle" class="tiny hide" id="cert-s">not issued yet</text>
  <path class="wire" id="asks" d="M184 160 L270 84"/>
  <g class="box" id="iss"><rect x="270" y="30" width="180" height="64" rx="12"/></g>
  <text x="360" y="56" text-anchor="middle" class="label">Issuer letsencrypt</text>
  <text x="360" y="76" text-anchor="middle" class="tiny">cert-controller: acme</text>
  <path class="wire" id="csr" d="M450 62 L536 62"/>
  <text x="493" y="20" text-anchor="middle" class="tiny hide" id="csr-t">a signing request, never the key</text>
  <g class="box" id="acme"><rect x="536" y="30" width="170" height="64" rx="12"/></g>
  <text x="621" y="56" text-anchor="middle" class="label">Let's Encrypt</text>
  <text x="621" y="76" text-anchor="middle" class="tiny">an ACME server</text>
  <path class="wire" id="check" d="M580 94 L450 152"/>
  <g class="box" id="ctl"><rect x="270" y="140" width="180" height="80" rx="12"/></g>
  <text x="360" y="168" text-anchor="middle" class="label">ingress controller</text>
  <text x="360" y="192" text-anchor="middle" class="tiny hide" id="ctl-t">serves the token on :80</text>
  <g class="box ghost" id="sec"><rect x="536" y="140" width="170" height="80" rx="12"/></g>
  <text x="621" y="168" text-anchor="middle" class="label hide" id="sec-t">Secret</text>
  <text x="621" y="192" text-anchor="middle" class="tiny hide" id="sec-s">key + certificate</text>
  <path class="wire hide" id="stores" d="M99 220 L99 238 L621 238 L621 220"/>
</svg>`

const beats: Beat[] = [
  {
    say: 'A certificate is signed only for a name the class assigns to the namespace. So you assign it first.',
    cmd: 'bin/kvoadm kvo ingress assign public --host api.example.com=payments',
    admin: true,
    out: ['ok:→ IngressClass public assigns api.example.com to payments'],
    draw: (s) => {
      on(s, '#ing')
      text(s, '#ing-h', 'api.example.com')
    },
  },
  {
    say: 'The site owner applies an Ingress with TLS. Kevaso makes a Certificate for it, and the private key.',
    draw: (s) => {
      on(s, '#makes')
      cls(s, '#cert', 'warn', 'ghost')
      cls(s, '#cert-t, #cert-s', '', 'hide')
    },
    hold: 2000,
  },
  {
    say: 'The Issuer names a cert-controller. It gets a signing request and never sees the key.',
    draw: (s) => {
      off(s, '#makes')
      on(s, '#asks', '#iss', '#csr', '#acme')
      cls(s, '#csr-t', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: "Let's Encrypt checks the name: it fetches a token over HTTP, and the ingress controller answers.",
    draw: (s) => {
      off(s, '#asks', '#csr')
      on(s, '#check', '#ctl')
      cls(s, '#ctl-t', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'The certificate goes into a Secret and the controller serves it. Kevaso renews it at two thirds of its life.',
    draw: (s) => {
      off(s, '#check')
      cls(s, '#cert', 'on', 'warn')
      text(s, '#cert-s', 'Ready')
      cls(s, '#cert-s', 'phase', 'tiny')
      cls(s, '#sec', 'on', 'ghost')
      cls(s, '#sec-t, #sec-s', '', 'hide')
      cls(s, '#stores', 'on', 'hide')
    },
    hold: 2200,
  },
  {
    say: "This shows the certificate's dates and, if something is wrong, why.",
    cmd: 'bin/kvoadm kvo describe certificate api-tls -n payments',
    admin: true,
    hold: 2600,
  },
]

export const certificates: Lesson = {
  id: 'admin/certificates',
  title: 'Certificates',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Traffic</span>
      <h1><span class="grad">Certificates</span></h1>
      <p class="lead">An Ingress gets its certificate from an <strong>Issuer</strong>. Kevaso decides when one is
      needed, makes the private key, renews it and keeps the result in a Secret.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="issuers"><span class="step">1</span>Issuers</h2>
      <p>An Issuer names a <strong>cert-controller</strong>: the part that turns a signing request into a certificate.
      A cert-controller is a driver of <strong>KCI</strong>, Kevaso's certificate interface. Two ship with Kevaso.</p>
      <div class="table"><table>
        <tr><th>Cert-controller</th><th>Gets certificates from</th></tr>
        <tr><td><code>acme</code></td><td>An ACME server: Let's Encrypt, or your own. Proves each host with an HTTP-01 or DNS-01 solver</td></tr>
        <tr><td><code>internal-ca</code></td><td>A CA of its own, for private names. No proof needed</td></tr>
      </table></div>
      <p>Two Issuers exist from the start: <code>letsencrypt</code> and <code>internal-ca</code>. An Ingress picks one
      with <code>tls.issuer</code>. Without it, a public class uses <code>letsencrypt</code> and a private class uses
      <code>internal-ca</code>.</p>

      <h2 id="flow"><span class="step">2</span>How a certificate is issued</h2>
      ${labHTML('lab-cert', 'From an Ingress to a certificate', svg, beats)}

      <h2 id="names"><span class="step">3</span>Which names are allowed</h2>
      <p>A name is kept only when an IngressClass assigns it to that namespace, or when it is one of the namespace's
      own service names (<code>NAME.payments.kevaso</code>). Otherwise the API refuses the Certificate:</p>
      <pre>Certificate api-tls: host "api.example.com" is not assigned to namespace payments on an ingress class, and is not one of its service names (NAME.payments.kevaso): ask a cluster admin to assign it</pre>
      <p>No Issuer ever signs a name of a host in the cluster: a host's name, its internal and external IP, and the
      host of its API URL.</p>

      <h2 id="acme"><span class="step">4</span>Let's Encrypt for wildcards: a DNS-01 solver</h2>
      <p>Before an ACME server signs, you prove you control each name. An Issuer lists <strong>solvers</strong>, and
      each host uses the most specific one that matches it.</p>
      <div class="table"><table>
        <tr><th>Solver</th><th>How the proof works</th><th>Good for</th></tr>
        <tr><td><code>http01</code></td><td>The ACME server fetches a token from <code>http://HOST/.well-known/acme-challenge/…</code>. The ingress controller answers</td><td>Any public host pointing at the controller. The default</td></tr>
        <tr><td><code>dns01</code></td><td>A <code>TXT</code> record at <code>_acme-challenge.HOST</code></td><td>Wildcards, and hosts nothing can reach on port 80</td></tr>
      </table></div>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Issuer
<span class="k">metadata</span>: { name: letsencrypt-dns }
<span class="k">spec</span>:
  <span class="k">acme</span>:
    <span class="k">server</span>: https://acme-v02.api.letsencrypt.org/directory
    <span class="k">email</span>: ops@example.com
    <span class="hl">solvers</span>:
      - <span class="k">http01</span>: {}
      - <span class="k">selector</span>:
          <span class="k">dnsZones</span>: [internal.example.com]
        <span class="k">dns01</span>:
          <span class="k">provider</span>: bind</pre>
      <p>A <code>dns01</code> solver names a <strong>DNS provider</strong>: a program in
      <code>/etc/kevaso/dns-providers/</code> on the control-plane host, named after its file. Kevaso runs it with
      <code>present</code> and <code>cleanup</code>. An Issuer can only name a program that whoever runs the host
      installed, and DNS credentials stay in files on that host.</p>

      <h2 id="internal"><span class="step">5</span>The internal CA</h2>
      <p><code>internal-ca</code> signs with its own CA, kept in <code>/var/lib/kevaso/pki/</code>. It is a different
      CA from the cluster CA. Its public certificate is served at <code>/internal-ca.crt</code>.</p>
      <div class="table"><table>
        <tr><th>Runs in</th><th>Trusts the internal CA</th></tr>
        <tr><td>A <code>docker</code> or <code>podman</code> silo</td><td>Yes: it is in the CA bundle the host mounts at <code>/etc/ssl/certs/kevaso-ca-bundle.crt</code></td></tr>
        <tr><td>A microVM</td><td>No: its trust store is the image's</td></tr>
      </table></div>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>You assigned a name, and the rest ran by itself. The Issuer only ever saw a signing request. The key stayed
      in Kevaso, in a Secret.</p></div>

      <div class="callout warn"><strong class="t">What goes wrong</strong>
      <p>A stored Certificate whose name is no longer allowed is not issued: <code>Ready</code> is false, with the
      reason <code>HostNotAllowed</code>. A host that matches no solver fails, and
      <code>kvo describe certificate</code> says so. The control plane refuses to start if a DNS provider program, or
      its folder, can be changed by another user.</p></div>

      <p>That is traffic. Next, the parts of Kevaso a provider can add to:
      <a href="#/providers/interfaces">interfaces, drivers and providers</a>.</p>`
    return runLab(root, 'lab-cert', beats)
  },
}
