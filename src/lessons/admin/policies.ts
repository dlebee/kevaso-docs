import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 210" role="img" aria-label="A write passes through mutation policies, the built-in guards and validation policies before it is stored; a validation policy refuses a silo in prod that leaves out a field, then lets it through once the field is set.">
  <g class="box" id="req"><rect x="14" y="50" width="116" height="80" rx="12"/></g>
  <text x="72" y="84" text-anchor="middle" class="label">a write</text>
  <text x="72" y="106" text-anchor="middle" class="tiny" id="req-t">silo in prod</text>
  <path class="wire" id="w1" d="M130 90 L158 90"/>
  <g class="box" id="mut"><rect x="158" y="50" width="116" height="80" rx="12"/></g>
  <text x="216" y="84" text-anchor="middle" class="label">mutation</text>
  <text x="216" y="106" text-anchor="middle" class="tiny" id="mut-t">sets fields</text>
  <path class="wire" id="w2" d="M274 90 L302 90"/>
  <g class="box" id="guard"><rect x="302" y="50" width="116" height="80" rx="12"/></g>
  <text x="360" y="84" text-anchor="middle" class="label">guards</text>
  <text x="360" y="106" text-anchor="middle" class="tiny">built in</text>
  <path class="wire" id="w3" d="M418 90 L446 90"/>
  <g class="box" id="val"><rect x="446" y="50" width="116" height="80" rx="12"/></g>
  <text x="504" y="84" text-anchor="middle" class="label">validation</text>
  <text x="504" y="106" text-anchor="middle" class="tiny" id="val-t">refuses</text>
  <path class="wire" id="w4" d="M562 90 L590 90"/>
  <g class="box" id="store"><rect x="590" y="50" width="116" height="80" rx="12"/></g>
  <text x="648" y="94" text-anchor="middle" class="label">stored</text>
  <text x="360" y="28" text-anchor="middle" class="sub">inside the control plane, in this order</text>
  <text x="360" y="168" text-anchor="middle" class="tiny hide" id="msg">silos in prod must set spec.availability.onHostLoss</text>
  <text x="360" y="190" text-anchor="middle" class="tiny hide" id="msg2">refused: nothing is stored</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Apply a validation policy. From now on it runs on every write it matches.',
    cmd: 'bin/kvoadm kvo apply -f policy.yaml',
    admin: true,
    out: ['ok:validationpolicy/prod-says-what-happens-on-host-loss created'],
    draw: (s) => cls(s, '#val', 'warn'),
  },
  {
    say: 'Someone writes a silo in prod and leaves the field out. Mutation policies run first, then the built-in guards.',
    draw: (s) => on(s, '#req', '#w1', '#mut', '#w2', '#guard', '#w3'),
    hold: 2200,
  },
  {
    say: 'The expression is false, so the write is refused with your message. A refusal lists every failure at once.',
    draw: (s) => {
      off(s, '#w1', '#w2', '#w3')
      cls(s, '#val', 'bad', 'warn')
      cls(s, '#store', 'ghost')
      cls(s, '#msg, #msg2', '', 'hide')
    },
    hold: 2600,
  },
  {
    say: 'With onHostLoss set, the expression is true and the silo is stored.',
    draw: (s) => {
      cls(s, '#msg, #msg2', 'hide')
      cls(s, '#val', 'on', 'bad')
      cls(s, '#store', 'on', 'ghost')
      on(s, '#w1', '#w2', '#w3', '#w4')
      text(s, '#val-t', 'passes')
    },
    hold: 2200,
  },
  {
    say: 'A mutation policy sets fields before anything is checked. This one records who made each silo.',
    cmd: 'bin/kvoadm kvo apply -f record-who-made-it.yaml',
    admin: true,
    out: ['ok:mutationpolicy/record-who-made-it created'],
    draw: (s) => {
      off(s, '#w2', '#w3', '#w4', '#guard', '#val', '#store')
      text(s, '#mut-t', 'created-by')
    },
    hold: 2200,
  },
  {
    say: "A mutation can't get a write past a guard. What it changes is checked as if the person had sent it.",
    draw: (s) => {
      on(s, '#w2')
      cls(s, '#guard', 'warn')
    },
    hold: 2800,
  },
]

export const policies: Lesson = {
  id: 'admin/policies',
  title: 'Policies',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Extend</span>
      <h1><span class="grad">Policies</span></h1>
      <p class="lead">A policy is a rule about what may be written to the cluster. It is written in CEL, an expression
      language, and runs inside the control plane: there is no webhook and no outside service to be down.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="table"><table>
        <tr><th>Kind</th><th>Does</th></tr>
        <tr><td><code>MutationPolicy</code></td><td><strong>Sets</strong> fields on an object before it's checked: defaults, labels, who made it</td></tr>
        <tr><td><code>ValidationPolicy</code></td><td><strong>Refuses</strong> a write whose expressions aren't true</td></tr>
      </table></div>
      <p>Both are cluster-scoped. They cover Kevaso's own kinds and kinds you define.</p>

      <h2 id="validation"><span class="step">1</span>A validation policy</h2>
      <p>Save this as <code>policy.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: ValidationPolicy
<span class="k">metadata</span>: { name: prod-says-what-happens-on-host-loss }
<span class="k">spec</span>:
  <span class="k">match</span>:
    <span class="k">kinds</span>: [Silo]
    <span class="k">namespaces</span>: [prod]
    <span class="k">operations</span>: [CREATE, UPDATE]
  <span class="hl">validations</span>:
    - <span class="k">expression</span>: "has(object.spec.availability) &amp;&amp; has(object.spec.availability.onHostLoss)"
      <span class="k">message</span>: "silos in prod must set spec.availability.onHostLoss"</pre>
      ${labHTML('lab-policies', 'The order of a write', svg, beats)}

      <div class="table"><table>
        <tr><th><code>match</code> field</th><th>Meaning</th></tr>
        <tr><td><code>kinds</code></td><td>Required. A built-in kind by name or plural, a defined kind by its resource (<code>databases.acme.dev</code>), or <code>*</code> for all</td></tr>
        <tr><td><code>namespaces</code></td><td>Empty: every namespace, and cluster-scoped objects too. Otherwise only objects in these namespaces</td></tr>
        <tr><td><code>operations</code></td><td><code>CREATE</code>, <code>UPDATE</code>. Empty: both</td></tr>
      </table></div>
      <div class="table"><table>
        <tr><th>Variable</th><th>Is</th></tr>
        <tr><td><code>object</code></td><td>The object being written, as it would be stored</td></tr>
        <tr><td><code>oldObject</code></td><td>The object as it is now, or <code>null</code> on a create</td></tr>
        <tr><td><code>request</code></td><td>Who and what: <code>user</code>, <code>groups</code>, <code>verb</code>, <code>operation</code>, <code>namespace</code>, <code>name</code>, <code>kind</code>, <code>resource</code></td></tr>
      </table></div>
      <p>Use <code>has(object.spec.x)</code> before reading a field that might not be there.</p>

      <h2 id="mutation"><span class="step">2</span>A mutation policy</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: MutationPolicy
<span class="k">metadata</span>: { name: record-who-made-it }
<span class="k">spec</span>:
  <span class="k">match</span>:
    <span class="k">kinds</span>: [Silo]
    <span class="k">operations</span>: [CREATE]
  <span class="hl">mutations</span>:
    - <span class="k">field</span>: metadata.annotations.created-by
      <span class="k">value</span>: request.user</pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Meaning</th></tr>
        <tr><td><code>field</code></td><td>A dotted path: <code>spec.size</code>, <code>metadata.labels.KEY</code>, <code>metadata.annotations.KEY</code>. Never <code>apiVersion</code>, <code>kind</code>, the rest of <code>metadata</code>, or <code>status</code></td></tr>
        <tr><td><code>value</code></td><td>A CEL expression for the new value. <code>null</code> removes the field. For the text <code>docker</code>, write <code>"'docker'"</code></td></tr>
        <tr><td><code>when</code></td><td>Optional CEL. The mutation applies only when it's true</td></tr>
      </table></div>
      <p>Matching policies run in name order. Each one sees the object as the ones before left it.</p>

      <h2 id="closed"><span class="step">3</span>Fail closed</h2>
      <p>A policy that can't be evaluated refuses every write it matches, and says which policy and why. A broken
      rule never lets things through quietly. A policy whose CEL doesn't compile is refused when you apply it.</p>
      <div class="table"><table>
        <tr><th>Policies never apply to</th><th>Why</th></tr>
        <tr><td><code>ValidationPolicy</code> and <code>MutationPolicy</code> themselves</td><td>A bad policy can always be fixed or deleted</td></tr>
        <tr><td><code>Role</code>, <code>ClusterRole</code>, <code>RoleBinding</code>, <code>ClusterRoleBinding</code></td><td>A policy can never lock people out</td></tr>
        <tr><td><code>/status</code> writes</td><td>Controllers reporting aren't blocked</td></tr>
        <tr><td>Deletes</td><td>Only creates and updates are matched</td></tr>
      </table></div>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Two YAML files changed what the cluster accepts. Every write now goes through your rules, in a fixed order,
      before it is stored.</p></div>

      <div class="callout warn"><strong class="t">What a policy can't do</strong>
      <p>It can't grant a privilege. A mutation that adds a <code>HostPort</code> service is refused unless the writer
      may open ports to the outside. A mutation that adds or changes a <code>kevaso.com/</code> label is refused unless
      the writer may set one: only <code>kvoadm</code> and Kevaso's controllers. A policy can never set a Secret's keys.
      And a policy takes no parameters: the values are in the expression.</p></div>

      <p>Kinds and policies are two parts of an operator. The third is its controller, next:
      <a href="#/admin/operators">Operators</a>.</p>`
    return runLab(root, 'lab-policies', beats)
  },
}
