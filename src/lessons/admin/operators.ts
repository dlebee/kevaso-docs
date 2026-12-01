import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="Two KindDefinitions make the API serve Session; the operator's controller runs in a silo as its service account, holds a LeaderLease, watches a session and makes its silos, one then two, and removes them when the session is deleted.">
  <g class="box ghost" id="kinds"><rect x="14" y="30" width="220" height="64" rx="12"/></g>
  <text x="124" y="54" text-anchor="middle" class="sub hide" id="kinds-k">KindDefinition</text>
  <text x="124" y="78" text-anchor="middle" class="label hide" id="kinds-t">sessions.example.dev</text>
  <g class="box ghost" id="sess"><rect x="14" y="118" width="220" height="64" rx="12"/></g>
  <text x="124" y="142" text-anchor="middle" class="sub hide" id="sess-k">Session</text>
  <text x="124" y="166" text-anchor="middle" class="label hide" id="sess-t">fix-login-bug</text>
  <path class="wire hide" id="watch" d="M234 150 L270 110"/>
  <g class="box ghost" id="ctl"><rect x="270" y="30" width="200" height="152" rx="12"/></g>
  <text x="370" y="62" text-anchor="middle" class="label hide" id="ctl-t">controller</text>
  <text x="370" y="88" text-anchor="middle" class="tiny hide" id="ctl-1">silo · sessions-system</text>
  <text x="370" y="108" text-anchor="middle" class="tiny hide" id="ctl-2">as sessions-controller</text>
  <text x="370" y="128" text-anchor="middle" class="tiny hide" id="ctl-3">2 copies, 1 leads</text>
  <path class="wire hide" id="holds" d="M370 182 L370 200"/>
  <g class="box ghost" id="lease"><rect x="270" y="200" width="200" height="46" rx="10"/></g>
  <text x="370" y="228" text-anchor="middle" class="sub hide" id="lease-t">LeaderLease</text>
  <path class="wire hide" id="make0" d="M470 62 L506 62"/>
  <g class="box ghost" id="s0"><rect x="506" y="30" width="200" height="64" rx="12"/></g>
  <text x="606" y="54" text-anchor="middle" class="sub hide" id="s0-k">Silo</text>
  <text x="606" y="78" text-anchor="middle" class="label hide" id="s0-t">fix-login-bug-0</text>
  <path class="wire hide" id="make1" d="M470 150 L506 150"/>
  <g class="box ghost" id="s1"><rect x="506" y="118" width="200" height="64" rx="12"/></g>
  <text x="606" y="142" text-anchor="middle" class="sub hide" id="s1-k">Silo</text>
  <text x="606" y="166" text-anchor="middle" class="label hide" id="s1-t">fix-login-bug-1</text>
</svg>`

const show = (s: SVGElement, box: string, state: string, ...texts: string[]) => {
  cls(s, box, state, 'ghost on warn bad')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'First the kinds. The API serves SessionTemplate and Session from now on.',
    cmd: 'bin/kvoadm kvo apply -f kinds.yaml',
    admin: true,
    out: ['ok:kinddefinition/sessiontemplates.example.dev created', 'ok:kinddefinition/sessions.example.dev created'],
    draw: (s) => show(s, '#kinds', 'on', '#kinds-k', '#kinds-t'),
  },
  {
    say: 'Then its policy: no session in kevaso-system.',
    cmd: 'bin/kvoadm kvo apply -f policies.yaml',
    admin: true,
    out: ['ok:validationpolicy/sessions-not-in-system created'],
  },
  {
    say: "Then the controller: its namespace, its service account and roles, and the SiloSet that runs it.",
    cmd: 'bin/kvoadm kvo apply -f operator.yaml',
    admin: true,
    out: [
      'ok:namespace/sessions-system created',
      'ok:serviceaccount/sessions-controller created',
      'ok:clusterrole/sessions-controller created',
      'ok:clusterrolebinding/sessions-controller created',
      'ok:role/sessions-controller-lease created',
      'ok:rolebinding/sessions-controller-lease created',
      'ok:siloset/sessions-controller created',
    ],
    draw: (s) => show(s, '#ctl', 'on', '#ctl-t', '#ctl-1', '#ctl-2', '#ctl-3'),
    hold: 2400,
  },
  {
    say: 'Two copies start. The one that takes the LeaderLease acts. The other waits to take over.',
    draw: (s) => {
      cls(s, '#holds', 'on', 'hide')
      show(s, '#lease', 'on', '#lease-t')
    },
    hold: 2200,
  },
  {
    say: 'Now a template and a session, in demo.',
    cmd: 'bin/kvoadm kvo apply -f sample.yaml -n demo',
    admin: true,
    out: ['ok:sessiontemplates.example.dev/claude created', 'ok:sessions.example.dev/fix-login-bug created'],
    draw: (s) => {
      off(s, '#holds')
      show(s, '#sess', 'on', '#sess-k', '#sess-t')
    },
  },
  {
    say: "The controller sees it and makes one silo from the template. The session's status lists it.",
    draw: (s) => {
      cls(s, '#watch', 'on', 'hide')
      cls(s, '#make0', 'on', 'hide')
      show(s, '#s0', 'on', '#s0-k', '#s0-t')
    },
    hold: 2200,
  },
  {
    say: 'Sessions have a scale subresource, so kvo scale works on them.',
    cmd: 'bin/kvoadm kvo scale session fix-login-bug --replicas 2 -n demo',
    admin: true,
    out: ['ok:sessions.example.dev/fix-login-bug scaled to 2'],
    draw: (s) => {
      off(s, '#make0')
      cls(s, '#make1', 'on', 'hide')
      show(s, '#s1', 'on', '#s1-k', '#s1-t')
    },
  },
  {
    say: "Delete the session. Its silos go first: the controller's finalizer holds the session until they are gone.",
    cmd: 'bin/kvoadm kvo delete session fix-login-bug -n demo',
    admin: true,
    out: ['ok:sessions.example.dev/fix-login-bug deleted'],
    draw: (s) => {
      off(s, '#watch', '#make1')
      cls(s, '#s0, #s1, #sess', 'bad', 'on')
    },
    hold: 2800,
  },
]

export const operators: Lesson = {
  id: 'admin/operators',
  title: 'Operators',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Extend</span>
      <h1><span class="grad">Operators</span></h1>
      <p class="lead">An <strong>operator</strong> is kinds of your own and the program that acts on them: a
      KindDefinition, and a silo that runs its controller as a service account. A cluster admin applies it with
      <code>kvo</code>. Nothing is installed on the hosts.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="parts"><span class="step">1</span>The parts</h2>
      <p>The example is core's <code>examples/operator-session</code>: each <code>Session</code> gets
      <code>spec.replicas</code> silos (default 1) made from a <code>SessionTemplate</code>, named
      <code>SESSION-0</code>, <code>SESSION-1</code>, …</p>
      <div class="table"><table>
        <tr><th>File</th><th>Holds</th></tr>
        <tr><td><code>kinds.yaml</code></td><td>The two <a href="#/admin/kinds">KindDefinitions</a>, with a scale subresource</td></tr>
        <tr><td><code>policies.yaml</code></td><td>A <a href="#/admin/policies">ValidationPolicy</a> on sessions</td></tr>
        <tr><td><code>operator.yaml</code></td><td>A namespace, the controller's service account, its roles, and the <code>SiloSet</code> that runs it</td></tr>
        <tr><td><code>sample.yaml</code></td><td>A template and a session</td></tr>
      </table></div>
      <p>The controller's image is built from the example's <code>Dockerfile</code> and pushed where the workers pull from.
      Its name goes in <code>operator.yaml</code>. A private registry needs a
      <a href="#/use/service-accounts">pull secret</a>.</p>

      <h2 id="controller"><span class="step">2</span>The controller's silo</h2>
      <p>The controller may do what its roles say, and nothing more. Here, its kinds and the silos it makes. Never RBAC.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: ClusterRole
<span class="k">metadata</span>: { name: sessions-controller }
<span class="k">rules</span>:
  - { verbs: [get, list, watch, update], resources: [sessions.example.dev] }
  - { verbs: [update], resources: [sessions.example.dev/status] }
  - { verbs: [get, list, watch], resources: [sessiontemplates.example.dev] }
  - { verbs: [get, list, watch, create, delete], resources: [silos] }
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: SiloSet
<span class="k">metadata</span>: { name: sessions-controller, namespace: sessions-system }
<span class="k">spec</span>:
  <span class="k">instances</span>: 2
  <span class="k">template</span>:
    <span class="k">runtime</span>: docker
    <span class="hl">serviceAccount</span>: sessions-controller
    <span class="k">container</span>:
      <span class="k">image</span>: IMAGE
    <span class="k">resources</span>: { requests: { cpu: 1, memory: 128Mi } }</pre>
      <p><code>operator.yaml</code> also binds that role, and a Role that lets the account <code>get</code>,
      <code>create</code> and <code>update</code> <code>leaderleases</code> in <code>sessions-system</code>.</p>

      <h2 id="run"><span class="step">3</span>Apply it</h2>
      ${labHTML('lab-operator', 'An operator is applied, takes a session, scales it and lets it go', svg, beats)}

      <h2 id="identity"><span class="step">4</span>Inside the silo</h2>
      <p>A silo with <code>spec.serviceAccount</code> gets an <strong>identity</strong> for the API. Its host writes it
      in <code>/run/kevaso/serviceaccount/</code>, on tmpfs, and keeps it fresh:</p>
      <div class="table"><table>
        <tr><th>File</th><th>Holds</th></tr>
        <tr><td><code>token</code></td><td>A token for the account, bound to this silo, good for an hour and renewed in place</td></tr>
        <tr><td><code>ca.crt</code></td><td>The cluster's CA</td></tr>
        <tr><td><code>namespace</code></td><td>The silo's namespace</td></tr>
        <tr><td><code>server</code></td><td><code>http://169.254.42.1/api</code>: the API, through the silo's host</td></tr>
      </table></div>
      <p>In Go, <code>client.InCluster("")</code> from <code>kevaso.com/core/api/client</code> is a client that acts as the
      account. <code>controller.LeaderElector</code> from <code>kevaso.com/core/sdk/controller</code> lets one copy act at a
      time, through a <code>LeaderLease</code>. A token stops working once its silo is deleted.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Four files made a new kind with its own controller. The controller is a regular silo on a worker, and it can do
      only what its roles allow.</p></div>

      <div class="callout warn"><strong class="t">What goes wrong</strong>
      <p>Only a cluster admin installs an operator: it defines kinds and binds a ClusterRole. A silo that names a service
      account that doesn't exist is refused, so the account comes before the SiloSet in <code>operator.yaml</code>. A silo without one gets no identity, and
      <code>client.InCluster</code> says so.</p></div>

      <p>For the drivers someone else ships, see <a href="#/providers/interfaces">Interfaces, drivers and providers</a>.</p>`
    return runLab(root, 'lab-operator', beats)
  },
}
