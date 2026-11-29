import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="The host's agent looks inside the silo api. It keeps the daemons web and worker running, and runs the upkeep tasks stale-lock and certs. A failed upkeep task makes the silo Degraded.">
  <g class="box" id="agent"><rect x="14" y="90" width="150" height="70" rx="12"/></g>
  <text x="89" y="122" text-anchor="middle" class="label">host agent</text>
  <text x="89" y="142" text-anchor="middle" class="sub">looks inside</text>
  <path class="wire" id="w" d="M164 125 L200 125"/>
  <g class="box" id="silo"><rect x="200" y="14" width="506" height="222" rx="16"/></g>
  <text x="216" y="38" class="sub">silo api</text>
  <text x="690" y="38" text-anchor="end" class="phase" id="cond"></text>
  <g class="box ghost" id="web"><rect x="220" y="50" width="220" height="72" rx="12"/></g>
  <text x="236" y="80" class="label">web</text>
  <text x="236" y="102" class="sub">daemon · always</text>
  <text x="426" y="80" text-anchor="end" class="sub" id="st-web"></text>
  <g class="box ghost" id="worker"><rect x="466" y="50" width="220" height="72" rx="12"/></g>
  <text x="482" y="80" class="label">worker</text>
  <text x="482" y="102" class="sub">daemon · onFailure</text>
  <text x="672" y="80" text-anchor="end" class="sub" id="st-worker"></text>
  <g class="box ghost" id="lock"><rect x="220" y="146" width="220" height="72" rx="12"/></g>
  <text x="236" y="176" class="label">stale-lock</text>
  <text x="236" y="198" class="sub">upkeep · every 6h</text>
  <text x="426" y="176" text-anchor="end" class="sub" id="st-lock"></text>
  <g class="box ghost" id="certs"><rect x="466" y="146" width="220" height="72" rx="12"/></g>
  <text x="482" y="176" class="label">certs</text>
  <text x="482" y="198" class="sub">upkeep · every 24h</text>
  <text x="672" y="176" text-anchor="end" class="sub" id="st-certs"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The silo names two daemons and two upkeep tasks. Nothing starts until its init steps are done.',
    cmd: 'kvo apply -f api.yaml',
    out: ['ok:silo/api created'],
    draw: (s) => {
      on(s, '#agent', '#w')
      cls(s, '#web, #worker, #lock, #certs', '', 'ghost')
      text(s, '#st-web', 'Pending')
      text(s, '#st-worker', 'Pending')
      text(s, '#st-lock', 'Pending')
      text(s, '#st-certs', 'Pending')
    },
    hold: 2200,
  },
  {
    say: 'The host’s agent starts each daemon by running an ordinary command inside the silo. Each upkeep check runs once, and passes.',
    draw: (s) => {
      on(s, '#web', '#worker', '#lock', '#certs')
      text(s, '#st-web', 'Running')
      text(s, '#st-worker', 'Running')
      text(s, '#st-lock', 'OK')
      text(s, '#st-certs', 'OK')
    },
    hold: 2400,
  },
  {
    say: 'worker ends with exit code 1. Its policy is onFailure, so it will be started again. The wait doubles each time: 10 seconds, 20, 40, up to 5 minutes.',
    draw: (s) => {
      off(s, '#w')
      cls(s, '#worker', 'warn', 'on')
      text(s, '#st-worker', 'Waiting')
    },
    hold: 2800,
  },
  {
    say: 'Six hours on, the stale-lock check fails. Its fix runs and exits 0, and the check passes this time. The task is Fixed.',
    draw: (s) => {
      on(s, '#w')
      text(s, '#st-lock', 'Fixed')
    },
    hold: 2800,
  },
  {
    say: 'The certs fix fails, so the task is Failed. That marks the silo Degraded. It is a warning: the silo keeps running and stays Ready.',
    cmd: 'kvo describe silo api -n payments',
    out: [
      'Daemons:',
      '  NAME    STATE    RESTARTS  LAST EXIT',
      '  web     Running  0         -',
      'warn:  worker  Waiting  3         1',
      'Upkeep:',
      '  NAME        EVERY  STATE   LAST CHECK  MESSAGE',
      '  stale-lock  6h     Fixed   2h ago      -',
      'err:  certs       24h    Failed  3h ago      renew-certs: cannot reach the CA',
      'Conditions:',
      '  TYPE      STATUS  REASON        SINCE  MESSAGE',
      'warn:  Degraded  True    UpkeepFailed  3h     upkeep failed: certs',
    ],
    draw: (s) => {
      off(s, '#w')
      cls(s, '#certs', 'bad', 'on')
      text(s, '#st-certs', 'Failed')
      cls(s, '#silo', 'warn')
      text(s, '#cond', 'Degraded')
    },
    hold: 3400,
  },
  {
    say: 'Read a daemon’s output from its log file inside the silo.',
    cmd: 'kvo exec silo api -n payments -- tail -n 50 /run/kevaso/daemons/web.log',
    draw: (s) => on(s, '#agent', '#w'),
    hold: 2400,
  },
]

export const daemons: Lesson = {
  id: 'use/daemons',
  title: 'Daemons and upkeep',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1>Daemons and <span class="grad">upkeep</span></h1>
      <p class="lead">Two optional lists keep the inside of a silo the way you want. A <strong>daemon</strong> is a
      process that must keep running. An <strong>upkeep</strong> task is a check that runs now and then, with a fix that
      runs only when the check fails.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="daemons"><span class="step">1</span>Daemons</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: api, namespace: payments }
<span class="k">spec</span>:
  runtime: docker
  container: { image: "ghcr.io/acme/api:1.4" }
  <span class="hl">daemons:
    - name: web
      run: /usr/local/bin/api --port 8080
    - name: worker
      run: exec /usr/local/bin/api-worker
      user: app
      restart: onFailure</span></pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Meaning</th><th>Default</th></tr>
        <tr><td><code>name</code></td><td>Lower-case letters, digits and <code>-</code>. Unique in the silo</td><td>required</td></tr>
        <tr><td><code>run</code></td><td>A script, run as <code>SHELL -c 'SCRIPT'</code></td><td>required</td></tr>
        <tr><td><code>shell</code></td><td>The shell to run it with</td><td><code>sh</code></td></tr>
        <tr><td><code>user</code></td><td>Run as this user</td><td><code>root</code></td></tr>
        <tr><td><code>restart</code></td><td><code>always</code>, <code>onFailure</code> or <code>never</code></td><td><code>always</code></td></tr>
      </table></div>
      <div class="table"><table>
        <tr><th><code>restart</code></th><th>Ends with exit code 0</th><th>Ends any other way</th></tr>
        <tr><td><code>always</code></td><td>Started again</td><td>Started again</td></tr>
        <tr><td><code>onFailure</code></td><td>Stays stopped (<code>Exited</code>)</td><td>Started again</td></tr>
        <tr><td><code>never</code></td><td>Stays stopped (<code>Exited</code>)</td><td>Stays stopped (<code>Exited</code>)</td></tr>
      </table></div>

      <h2 id="upkeep"><span class="step">2</span>Upkeep</h2>
      <pre><span class="k">spec</span>:
  <span class="hl">upkeep:
    - name: stale-lock
      every: 6h
      check: test ! -e /data/tmp/stale.lock
      fix: rm -f /data/tmp/stale.lock
    - name: certs
      every: 24h
      check: test -s /etc/ssl/app.pem
      fix: /usr/local/bin/renew-certs
      user: app</span></pre>
      <p><code>name</code>, <code>every</code>, <code>check</code> and <code>fix</code> are required. <code>every</code> is
      a duration like <code>30m</code> or <code>6h</code>, at least <code>1m</code>. <code>shell</code> and
      <code>user</code> work as for daemons. Each time a task is due:</p>
      <div class="cards">
        <div class="card"><span class="tag">1</span><h4>Check</h4><p>Exit code 0: the task is <code>OK</code>, and nothing else happens.</p></div>
        <div class="card"><span class="tag">2</span><h4>Fix</h4><p>Runs only when the check failed.</p></div>
        <div class="card"><span class="tag">3</span><h4>Check again</h4><p>Passing now: <code>Fixed</code>. Anything else: <code>Failed</code>, and the silo is <code>Degraded</code>.</p></div>
      </div>

      <h2 id="watch"><span class="step">3</span>Watch them work</h2>
      ${labHTML('lab-daemons', 'Kept running, checked, fixed', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Nothing of Kevaso's was installed in the silo. The host's agent started and checked everything with ordinary
      commands, the way <code>kvo exec</code> does. It looks at a running daemon every 15 seconds. A daemon that ran
      for 10 minutes before dying starts its backoff over at 10 seconds.</p></div>

      <div class="table"><table>
        <tr><th>Daemon state</th><th>Means</th></tr>
        <tr><td><span class="chip">Pending</span></td><td>Not looked at yet</td></tr>
        <tr><td><span class="chip ok">Running</span></td><td>Up</td></tr>
        <tr><td><span class="chip warn">Waiting</span></td><td>Died, will be started again after its backoff</td></tr>
        <tr><td><span class="chip bad">Exited</span></td><td>Died, and its restart policy says to leave it</td></tr>
      </table></div>
      <p><code>Degraded</code> clears by itself the next time every task passes. Kevaso never restarts or moves a silo
      because of it.</p>

      <div class="callout warn"><strong class="t">What catches people</strong>
      <p>Changing a running daemon's <code>run</code>, <code>user</code> or <code>shell</code> doesn't restart it. Take
      it out of the list, apply, put it back and apply again.</p>
      <p>The image must have <code>sh</code>, and <code>su</code> when <code>user</code> isn't <code>root</code>. With
      <code>setsid</code>, stopping a daemon takes its children too. An image with no shell can't use daemons or
      upkeep.</p></div>

      <p>One silo now looks after itself. The next lessons give it a way in: ports, services and names.</p>`
    return runLab(root, 'lab-daemons', beats)
  },
}
