import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A browser connects to the ingress controller on ports 80 and 443. The controller ends TLS and sends requests for api.example.com to silo api. Another site, silo web, sits behind the same controller.">
  <g class="box" id="browser"><rect x="14" y="90" width="140" height="64" rx="12"/></g>
  <text x="84" y="118" text-anchor="middle" class="label">a browser</text>
  <text x="84" y="137" text-anchor="middle" class="sub">outside</text>
  <path class="wire" id="w-in" d="M154 122 L250 122"/>
  <g class="box" id="ctl"><rect x="250" y="56" width="210" height="136" rx="12"/></g>
  <text x="355" y="86" text-anchor="middle" class="label">ingress controller</text>
  <text x="355" y="106" text-anchor="middle" class="sub">ports 80 and 443</text>
  <text x="355" y="126" text-anchor="middle" class="sub hide" id="addr">203.0.113.10</text>
  <text x="355" y="166" text-anchor="middle" class="phase" id="cert"></text>
  <path class="wire" id="w-api" d="M460 100 L500 100 L500 70 L540 70"/>
  <path class="wire" id="w-web" d="M460 150 L500 150 L500 190 L540 190"/>
  <g class="box ghost" id="api"><rect x="540" y="30" width="166" height="80" rx="12"/></g>
  <text x="623" y="64" text-anchor="middle" class="label">silo api</text>
  <text x="623" y="84" text-anchor="middle" class="sub">http 8080</text>
  <text x="623" y="134" text-anchor="middle" class="tiny" id="route"></text>
  <g class="box" id="web"><rect x="540" y="150" width="166" height="80" rx="12"/></g>
  <text x="623" y="184" text-anchor="middle" class="label">silo web</text>
  <text x="623" y="204" text-anchor="middle" class="sub">another site</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'One file holds the silo and its Ingress. The silo stays private: its service is Internal, with no allowFrom.',
    cmd: 'kvo apply -f api.yaml',
    out: ['ok:silo/api created', 'ok:ingress/api created'],
    draw: (s) => {
      cls(s, '#api', 'on', 'ghost')
      text(s, '#route', 'api.example.com → http')
    },
  },
  {
    say: 'The Ingress opens one path through the firewall: from the controller to the silo\'s http port. It shows the address to point DNS at.',
    cmd: 'kvo get ingresses -n payments',
    out: [
      'NAME  CLASS   HOSTS            ADDRESS       READY                    AGE',
      'warn:api   public  api.example.com  203.0.113.10  no (CertificatePending)  1m',
    ],
    draw: (s) => {
      cls(s, '#ctl', 'warn')
      cls(s, '#addr', '', 'hide')
      on(s, '#w-api')
      text(s, '#cert', 'CertificatePending')
    },
    hold: 2600,
  },
  {
    say: 'At your DNS provider, you make an A record: api.example.com to 203.0.113.10. Browsers now find the controller.',
    draw: (s) => on(s, '#browser', '#w-in'),
    hold: 2400,
  },
  {
    say: 'With the name in place, Kevaso gets a certificate, stores it in a Secret and renews it by itself.',
    cmd: 'kvo get certificates -n payments',
    out: ['NAME     HOSTS            ISSUER       EXPIRES     READY  AGE', 'ok:api-tls  api.example.com  letsencrypt  2027-02-10  yes    2m'],
    draw: (s) => {
      cls(s, '#ctl', 'on', 'warn')
      text(s, '#cert', 'TLS ends here')
    },
    hold: 2400,
  },
  {
    say: 'https://api.example.com reaches the silo. http:// is redirected to it with a 308.',
    cmd: 'kvo get ingresses -n payments',
    out: ['NAME  CLASS   HOSTS            ADDRESS       READY  AGE', 'ok:api   public  api.example.com  203.0.113.10  yes    3m'],
    hold: 3000,
  },
]

export const ingressSites: Lesson = {
  id: 'use/ingress',
  title: 'Ingress',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Networking</span>
      <h1>HTTPS sites with an <span class="grad">Ingress</span></h1>
      <p class="lead">One address, ports 80 and 443, many sites. An <strong>ingress controller</strong> reads HTTP, ends
      TLS, and sends each request to the right service by host name and path. Your silos stay private.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="before"><span class="step">1</span>What must exist first</h2>
      <p>An administrator sets up three things. Ask for them:</p>
      <div class="table"><table>
        <tr><th>Needed</th><th>How you see it</th></tr>
        <tr><td>A controller and its <strong>class</strong></td><td><code>kvo get ingressclasses</code> lists the classes there are. A class's <code>spec.controller</code> names its driver and the silo that runs the proxy</td></tr>
        <tr><td>Your host name assigned to your namespace on that class</td><td>Without it, your Ingress is refused</td></tr>
        <tr><td>On a public class, the permission to publish</td><td><code>create</code> on <code>ingresses/publish-public</code>. Namespace <code>admin</code>s have it, <code>editor</code>s don't</td></tr>
      </table></div>

      <h2 id="site"><span class="step">2</span>A site and its Ingress</h2>
      <p>The silo declares its port, and a service opens it. The <strong>Ingress</strong> names that service and one of
      its ports. Save both as <code>api.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: api, namespace: payments }
<span class="k">spec</span>:
  runtime: docker
  container:
    image: docker.io/library/python:3.12-slim
    command: [python3, -m, http.server, "8080"]
  ports:
    - { name: http, port: 8080 }
  services:
    - ports: [{ port: http }]        <span class="cm"># Internal, no allowFrom: only the Ingress reaches it</span>
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Ingress
<span class="k">metadata</span>: { name: api, namespace: payments }
<span class="k">spec</span>:
  <span class="hl">ingressClass: public</span>
  <span class="hl">hosts: [api.example.com]</span>
  rules:
    - { path: /, <span class="hl">service: { name: api, port: http }</span> }</pre>

      <h2 id="watch"><span class="step">3</span>Apply, point DNS, get a certificate</h2>
      ${labHTML('lab-ingress', 'From a host name to a silo, over HTTPS', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>You wrote a host name and a service. Kevaso opened the one path from the controller to your silo, and got the
      certificate once the name pointed at the controller. It renews at two thirds of the certificate's life. A request
      for a host no Ingress names gets a <code>404</code>.</p></div>

      <h2 id="fields"><span class="step">4</span>Hosts, paths and TLS</h2>
      <div class="table"><table>
        <tr><th>Field</th><th>Means</th></tr>
        <tr><td><code>ingressClass</code></td><td>The class that serves it (required)</td></tr>
        <tr><td><code>hosts</code></td><td>The names this Ingress answers for</td></tr>
        <tr><td><code>rules[].path</code></td><td>A path prefix, starting with <code>/</code>. The longest matching one wins. Default <code>/</code></td></tr>
        <tr><td><code>rules[].service</code></td><td><code>{ name, port }</code>: a service's name and one of its ports, by name</td></tr>
        <tr><td><code>tls.issuer</code></td><td>The Issuer its certificate comes from. Without one: the cluster's default for the class, <code>letsencrypt</code> on public classes and <code>internal-ca</code> on private ones</td></tr>
        <tr><td><code>tls.secretName</code></td><td>A certificate you keep yourself, in that Secret (chain and key, PEM). No certificate is made</td></tr>
        <tr><td><code>tls.none</code></td><td><code>true</code>: plain HTTP, on private classes only</td></tr>
      </table></div>
      <p>Set at most one of the three <code>tls</code> fields. Two Ingresses that claim the same host and path: the
      first by name keeps it.</p>

      <h2 id="ready"><span class="step">5</span>When it isn't ready</h2>
      <p><code>kvo get ingresses</code> shows the reason in <code>READY</code>, and
      <code>kvo describe ingress api -n payments</code> shows the message.</p>
      <div class="table"><table>
        <tr><th>Reason</th><th>Means</th></tr>
        <tr><td><span class="chip warn">CertificatePending</span></td><td>The certificate isn't issued yet. Check that the name points at the address</td></tr>
        <tr><td><span class="chip bad">NoClass</span></td><td>The class doesn't exist</td></tr>
        <tr><td><span class="chip bad">NoDriver</span></td><td>The class names a proxy driver this cluster doesn't have</td></tr>
        <tr><td><span class="chip bad">Refused</span></td><td>The class's driver refuses an annotation or a value</td></tr>
        <tr><td><span class="chip bad">Rejected</span></td><td>The proxy's own test blamed this Ingress</td></tr>
      </table></div>
      <p>One broken Ingress holds back only itself. Every other Ingress of the class keeps being served, and one that
      was already served stays in its last good version.</p>

      <div class="callout warn"><strong class="t">A name must be assigned to your namespace</strong>
      <p>If the class doesn't assign the host to your namespace, <code>apply</code> refuses the Ingress:
      <code>Ingress api: host "api.example.com" is not assigned to namespace payments on ingress class public: set IngressClass.spec.hosts, or add one with: kvo ingress assign public --host api.example.com=payments</code>.
      The fix is a cluster admin's: <code>kvo ingress install</code> and <code>kvo ingress assign</code> are theirs. A wildcard such as <code>*.internal.example.com</code> needs its own
      <code>Certificate</code> and an Issuer with a DNS solver, which an administrator makes.</p></div>

      <p>That is every way into a silo: from another silo, at the worker, behind a balancer, and by host name.</p>`
    return runLab(root, 'lab-ingress', beats)
  },
}
