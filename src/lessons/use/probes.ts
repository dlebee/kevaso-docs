import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="The silo's host runs three probes against the silo: startup, readiness and liveness. Traffic to the silo is held until readiness passes, then routed.">
  <g class="box" id="host"><rect x="14" y="80" width="150" height="70" rx="12"/></g>
  <text x="89" y="112" text-anchor="middle" class="label">host hv1</text>
  <text x="89" y="132" text-anchor="middle" class="sub">runs the probes</text>
  <path class="wire" id="h1" d="M164 100 L192 100 L192 45 L220 45"/>
  <path class="wire" id="h2" d="M164 115 L220 115"/>
  <path class="wire" id="h3" d="M164 130 L192 130 L192 185 L220 185"/>
  <g class="box" id="startup"><rect x="220" y="20" width="200" height="50" rx="12"/></g>
  <text x="236" y="50" class="label">startup</text>
  <text x="408" y="50" text-anchor="end" class="sub" id="st-startup"></text>
  <g class="box" id="readiness"><rect x="220" y="90" width="200" height="50" rx="12"/></g>
  <text x="236" y="120" class="label">readiness</text>
  <text x="408" y="120" text-anchor="end" class="sub" id="st-readiness"></text>
  <g class="box" id="liveness"><rect x="220" y="160" width="200" height="50" rx="12"/></g>
  <text x="236" y="190" class="label">liveness</text>
  <text x="408" y="190" text-anchor="end" class="sub" id="st-liveness"></text>
  <path class="wire" id="p1" d="M420 45 L480 45"/>
  <path class="wire" id="p2" d="M420 115 L480 115"/>
  <path class="wire" id="p3" d="M420 185 L480 185"/>
  <g class="box ghost" id="silo"><rect x="480" y="20" width="226" height="190" rx="14"/></g>
  <text x="593" y="62" text-anchor="middle" class="label">silo api</text>
  <text x="593" y="84" text-anchor="middle" class="sub">port web 8080</text>
  <text x="593" y="134" text-anchor="middle" class="phase" id="traffic"></text>
  <text x="593" y="160" text-anchor="middle" class="tiny" id="note"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The silo has three probes. Its own host runs them, never the control plane. Until startup passes, the other two are Disabled.',
    cmd: 'kvo apply -f api.yaml',
    out: ['ok:silo/api created'],
    draw: (s) => {
      on(s, '#host')
      cls(s, '#silo', 'warn', 'ghost')
      text(s, '#st-startup', 'Pending')
      text(s, '#st-readiness', 'Disabled')
      text(s, '#st-liveness', 'Disabled')
      text(s, '#traffic', 'traffic: held')
    },
    hold: 2200,
  },
  {
    say: 'startup asks "has it come up?". Every 5 seconds the host tries to connect to port web, for up to 2 minutes.',
    draw: (s) => {
      cls(s, '#startup', 'warn')
      on(s, '#h1', '#p1')
    },
    hold: 2400,
  },
  {
    say: 'The port accepts a connection: startup passes. Readiness and liveness begin. The app answers 503 on /ready, so traffic is still held.',
    cmd: 'kvo describe silo api -n payments',
    out: [
      'Route when:  ready',
      'Traffic:',
      '  PORT      TRAFFIC',
      "warn:  web 8080  held since 40s (not ready: readiness hasn't passed yet: HTTP 503)",
      'Probes:',
      '  PROBE      CHECK                                EVERY                    STATE            LAST            REASON',
      '  startup    tcp web                              5s, within 2m0s          Passing for 1m   Success 1m ago  -',
      'warn:  readiness  http web/ready                       10s                      Pending for 40s  Failure 4s ago  HTTP 503',
      '  liveness   exec /usr/local/bin/api healthcheck  10s, on failure restart  Passing for 30s  Success 8s ago  -',
    ],
    draw: (s) => {
      off(s, '#h1', '#p1')
      cls(s, '#startup', 'on', 'warn')
      text(s, '#st-startup', 'Passing')
      cls(s, '#readiness', 'warn')
      text(s, '#st-readiness', 'Pending')
      cls(s, '#liveness', 'on')
      text(s, '#st-liveness', 'Passing')
      on(s, '#h2', '#p2')
      text(s, '#note', 'HTTP 503')
    },
    hold: 3200,
  },
  {
    say: 'GET /ready answers 2xx: readiness passes. The silo is Ready, and routeWhen: ready lets traffic through.',
    cmd: 'kvo get silos -n payments',
    out: ['NAME   RUNTIME   PHASE     READY   HOST   AGE', 'ok:api    docker    Running   yes     hv1    2m'],
    draw: (s) => {
      off(s, '#h2', '#p2')
      cls(s, '#readiness', 'on', 'warn')
      text(s, '#st-readiness', 'Passing')
      cls(s, '#silo', 'on', 'warn')
      text(s, '#traffic', 'traffic: routed')
      text(s, '#note', '')
    },
    hold: 2800,
  },
  {
    say: 'Later the health check fails three times in a row. The silo is Degraded and, with onFailure: restart, it is restarted on the same disk and address.',
    draw: (s) => {
      on(s, '#h3', '#p3')
      cls(s, '#liveness', 'bad', 'on')
      text(s, '#st-liveness', 'Failing')
      cls(s, '#silo', 'warn', 'on')
      text(s, '#note', 'Degraded · restarting')
    },
    hold: 3200,
  },
]

export const probes: Lesson = {
  id: 'use/probes',
  title: 'Probes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1><span class="grad">Probes</span></h1>
      <p class="lead">A <strong>probe</strong> is a check the silo's host runs now and then. None is required: a silo with
      no probes is Ready as soon as it runs. Add them when you want Kevaso to know that what is inside came up, can
      take work, or went bad.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="three"><span class="step">1</span>Three questions</h2>
      <div class="table"><table>
        <tr><th>Probe</th><th>The question</th><th>While it hasn't passed</th></tr>
        <tr><td><code>startup</code></td><td>Has it come up?</td><td><code>readiness</code> and <code>liveness</code> don't run</td></tr>
        <tr><td><code>readiness</code></td><td>Can it take work right now?</td><td>The silo isn't <code>Ready</code>: its service gets no traffic, and a set's rollout waits</td></tr>
        <tr><td><code>liveness</code></td><td>Is it still healthy?</td><td>When it fails, the silo is <code>Degraded</code>. With <code>onFailure: restart</code> it is also restarted</td></tr>
      </table></div>

      <h2 id="write"><span class="step">2</span>Write them</h2>
      <p>Each probe is exactly one check. <code>port</code> is the <strong>name</strong> of a port in
      <code>spec.ports</code>, never a number. Save this as <code>api.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: api, namespace: payments }
<span class="k">spec</span>:
  runtime: docker
  container: { image: "ghcr.io/acme/api:1.4" }
  ports: [{ name: web, port: 8080 }]
  <span class="hl">probes:
    startup:   { tcp: { port: web }, period: 5s, timeout: 2m }
    readiness: { http: { port: web, path: /ready }, period: 10s }
    liveness:  { exec: { command: [/usr/local/bin/api, healthcheck] }, onFailure: restart }</span>
  services:
    - ports: [{ port: web, allowFrom: [client] }]
      <span class="hl">routeWhen: ready</span>            <span class="cm"># traffic waits for readiness</span></pre>
      <div class="table"><table>
        <tr><th>Check</th><th>Passes when</th></tr>
        <tr><td><code>exec: { command: [ARGV…] }</code></td><td>The command, run inside the silo, exits 0. There is no shell: use <code>sh -c</code> for a script</td></tr>
        <tr><td><code>tcp: { port: NAME }</code></td><td>The port accepts a connection</td></tr>
        <tr><td><code>http: { port: NAME, path: /P }</code></td><td>A <code>GET</code> answers 2xx or 3xx. <code>path</code> defaults to <code>/</code></td></tr>
      </table></div>
      <div class="table"><table>
        <tr><th>Field</th><th>Means</th><th>Default</th></tr>
        <tr><td><code>period</code></td><td>How often it runs</td><td><code>10s</code></td></tr>
        <tr><td><code>timeout</code></td><td>The limit for each run. On <code>startup</code>, the overall deadline</td><td><code>5s</code>; startup <code>5m</code></td></tr>
        <tr><td><code>successes</code></td><td>Results in a row that make it pass</td><td><code>1</code></td></tr>
        <tr><td><code>failures</code></td><td>Results in a row that make it fail. Not on <code>startup</code></td><td><code>3</code></td></tr>
        <tr><td><code>onFailure</code></td><td><code>liveness</code> only: <code>report</code> or <code>restart</code></td><td><code>report</code></td></tr>
      </table></div>

      <h2 id="watch"><span class="step">3</span>Watch them run</h2>
      ${labHTML('lab-probes', 'Startup, readiness, liveness', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The host checked the silo from next to it, on the silo's own IP. That needs no <code>allowFrom</code>, no grant
      and no open port. Traffic stayed away until the app said it was ready. Held never cuts a connection that is
      already open.</p></div>

      <h2 id="route"><span class="step">4</span>Say when traffic may come</h2>
      <div class="table"><table>
        <tr><th><code>routeWhen</code></th><th>Traffic goes to the silo</th></tr>
        <tr><td><code>ready</code></td><td>Only while its readiness probe passes</td></tr>
        <tr><td><code>running</code></td><td>As soon as it runs, whatever its probes say</td></tr>
      </table></div>
      <p>A silo with a <code>readiness</code> probe and a service must say <code>routeWhen</code> on each service.
      <code>routeWhen: ready</code> needs a <code>readiness</code> probe. A silo with no readiness probe is
      <code>running</code> and need not say it.</p>

      <h2 id="states"><span class="step">5</span>Read the states</h2>
      <p><code>kvo describe silo</code> shows each probe's state, and <code>kvo get silos</code> shows <code>READY</code>.</p>
      <p><span class="chip warn">Pending</span> not passed yet ·
      <span class="chip ok">Passing</span> ·
      <span class="chip bad">Failing</span> ·
      <span class="chip">Disabled</span> waiting for startup ·
      <span class="chip">CantRun</span> it could not run at all</p>

      <div class="callout warn"><strong class="t">When a probe can't pass</strong>
      <p>A <code>startup</code> probe that misses its deadline gives the silo the condition <code>StartFailed</code>. The
      silo stays up, so you can look inside, and the probe keeps trying.</p>
      <p><code>CantRun</code> is never counted as a failure, but a silo whose readiness probe can't run stays not Ready
      (reason <code>ReadinessCantRun</code>). The OpenShell runtimes have no network, so only <code>exec</code> probes
      work on them.</p></div>

      <p>Probes watch the silo from outside. To keep a process running inside it, go on to
      <a href="#/use/daemons">daemons and upkeep</a>.</p>`
    return runLab(root, 'lab-probes', beats)
  },
}
