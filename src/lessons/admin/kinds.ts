import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="A KindDefinition makes the API server serve a new kind, Database; an object of that kind is stored, a write that breaks the schema's rule is refused, and a controller you write watches the objects and reports their status.">
  <g class="box ghost" id="def"><rect x="14" y="30" width="220" height="70" rx="12"/></g>
  <text x="124" y="56" text-anchor="middle" class="sub hide" id="def-k">KindDefinition</text>
  <text x="124" y="80" text-anchor="middle" class="label hide" id="def-t">databases.acme.dev</text>
  <path class="wire hide" id="defines" d="M234 65 L290 65"/>
  <g class="box" id="api"><rect x="290" y="30" width="200" height="180" rx="14"/></g>
  <text x="306" y="54" class="sub">API server</text>
  <text x="390" y="88" text-anchor="middle" class="label hide" id="api-k">serves Database</text>
  <text x="390" y="114" text-anchor="middle" class="tiny hide" id="api-1">create · read · update</text>
  <text x="390" y="132" text-anchor="middle" class="tiny hide" id="api-2">delete · watch</text>
  <text x="390" y="150" text-anchor="middle" class="tiny hide" id="api-3">roles · audit log</text>
  <text x="390" y="168" text-anchor="middle" class="tiny hide" id="api-4">kvo get · kvo apply</text>
  <path class="wire hide" id="stores" d="M490 65 L546 65"/>
  <g class="box ghost" id="obj"><rect x="546" y="30" width="160" height="70" rx="12"/></g>
  <text x="626" y="56" text-anchor="middle" class="sub hide" id="obj-k">Database</text>
  <text x="626" y="80" text-anchor="middle" class="label hide" id="obj-t">orders</text>
  <path class="wire hide" id="refuses" d="M490 175 L546 175"/>
  <g class="box ghost" id="no"><rect x="546" y="140" width="160" height="70" rx="12"/></g>
  <text x="626" y="166" text-anchor="middle" class="sub hide" id="no-k">engine: mysql</text>
  <text x="626" y="188" text-anchor="middle" class="tiny hide" id="no-t">mysql needs a size</text>
  <path class="wire hide" id="watches" d="M234 175 L290 175"/>
  <g class="box ghost" id="ctl"><rect x="14" y="140" width="220" height="70" rx="12"/></g>
  <text x="124" y="166" text-anchor="middle" class="label hide" id="ctl-t">your controller</text>
  <text x="124" y="188" text-anchor="middle" class="tiny hide" id="ctl-s">watches, then writes …/status</text>
</svg>`

const show = (s: SVGElement, box: string, state: string, ...sel: string[]) => {
  cls(s, box, state, 'ghost')
  cls(s, sel.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'Apply the definition. Kevaso now serves the kind like a built-in one.',
    cmd: 'bin/kvoadm kvo apply -f database-kind.yaml',
    admin: true,
    out: ['ok:kinddefinition/databases.acme.dev created'],
    draw: (s) => {
      show(s, '#def', 'on', '#def-k', '#def-t', '#api-k', '#api-1', '#api-2', '#api-3', '#api-4')
      cls(s, '#defines', 'on', 'hide')
      on(s, '#api')
    },
    hold: 2200,
  },
  {
    say: 'Create an object of the new kind. The schema fills in defaults and checks every field.',
    cmd: 'bin/kvoadm kvo apply -f orders.yaml',
    admin: true,
    out: ['ok:databases.acme.dev/orders created'],
    draw: (s) => {
      off(s, '#defines')
      show(s, '#obj', 'on', '#obj-k', '#obj-t')
      cls(s, '#stores', 'on', 'hide')
    },
  },
  {
    say: 'The printer columns in the definition decide what kvo get shows. db is its short name.',
    cmd: 'bin/kvoadm kvo get db -n payments',
    admin: true,
    out: ['NAME    ENGINE    READY  AGE', 'orders  postgres  -      4s'],
    hold: 2400,
  },
  {
    say: 'A write that breaks a rule is refused with the message you wrote: mysql needs a size.',
    draw: (s) => {
      off(s, '#stores')
      show(s, '#no', 'bad', '#no-k', '#no-t')
      cls(s, '#refuses', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'READY is empty. A kind is only data until a controller acts on it: that is an operator.',
    draw: (s) => {
      show(s, '#ctl', 'warn', '#ctl-t', '#ctl-s')
      cls(s, '#watches', 'on', 'hide')
    },
    hold: 2800,
  },
]

export const kinds: Lesson = {
  id: 'admin/kinds',
  title: 'Your own kinds',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Extend</span>
      <h1>Your own <span class="grad">kinds</span></h1>
      <p class="lead">Kevaso's own kinds are fixed. When what you build needs a new one, a <code>Database</code> or a
      <code>Task</code>, you define it at runtime with a <strong>KindDefinition</strong>.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="define"><span class="step">1</span>Define a kind</h2>
      <p>Save this as <code>database-kind.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: KindDefinition
<span class="k">metadata</span>: { name: <span class="hl">databases.acme.dev</span> }
<span class="k">spec</span>:
  <span class="k">group</span>: acme.dev
  <span class="k">version</span>: v1
  <span class="k">names</span>: { kind: Database, plural: databases, singular: database, shortNames: [db] }
  <span class="k">scope</span>: Namespaced
  <span class="k">subresources</span>: { status: {} }
  <span class="k">schema</span>:
    <span class="k">type</span>: object
    <span class="k">properties</span>:
      <span class="k">spec</span>:
        <span class="k">type</span>: object
        <span class="k">properties</span>:
          <span class="k">engine</span>:   { type: string, enum: [postgres, mysql] }
          <span class="k">size</span>:     { type: string, pattern: '^[0-9]+(Gi|Ti)$' }
          <span class="k">replicas</span>: { type: integer, minimum: 1, maximum: 5, default: 1 }
        <span class="k">required</span>: [engine]
        <span class="hl">x-kevaso-validations</span>:
          - { rule: "self.engine != 'mysql' || has(self.size)", message: "mysql needs a size" }
      <span class="k">status</span>: { type: object, x-kevaso-preserve-unknown: true }
  <span class="k">printerColumns</span>:
    - { name: Engine, jsonPath: .spec.engine }
    - { name: Ready, jsonPath: '.status.conditions[?(@.type=="Ready")].status' }</pre>
      <p>And an object of it, as <code>orders.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: <span class="hl">acme.dev/v1</span>
<span class="k">kind</span>: Database
<span class="k">metadata</span>: { name: orders, namespace: payments }
<span class="k">spec</span>: { engine: postgres, size: 10Gi }</pre>
      ${labHTML('lab-kinds', 'A kind is defined, used, checked and then acted on', svg, beats)}

      <h2 id="names"><span class="step">2</span>The names</h2>
      <div class="table"><table>
        <tr><th></th><th>Rule</th></tr>
        <tr><td>Group</td><td>A domain you own, lower case, with at least one dot: <code>acme.dev</code>. <code>kevaso</code>, <code>kevaso.com</code> and anything under it are refused</td></tr>
        <tr><td>Version</td><td><code>v1</code>, <code>v2</code>, … One version per kind</td></tr>
        <tr><td><code>names.kind</code></td><td>Letters and digits, starting with a capital: <code>Database</code></td></tr>
        <tr><td><code>names.plural</code></td><td>Lower case: <code>databases</code></td></tr>
        <tr><td>The definition's name</td><td><code>PLURAL.GROUP</code>, exactly. This string is the kind's <strong>resource</strong>: what roles and policies call it</td></tr>
        <tr><td><code>apiVersion</code> of its objects</td><td><code>GROUP/VERSION</code>: <code>acme.dev/v1</code></td></tr>
      </table></div>
      <p>A defined kind can't take the name, plural or short name of a built-in kind, so
      <code>kvo get silos</code> always means Kevaso's silos. Labels under <code>kevaso.com/</code> are Kevaso's on
      every kind, yours too: only <code>kvoadm</code> and Kevaso's controllers set them.</p>

      <h2 id="schema"><span class="step">3</span>The schema</h2>
      <p>The schema is a part of OpenAPI v3. Every field must be listed. A field the schema doesn't list is refused,
      unless that node says <code>x-kevaso-preserve-unknown: true</code>.</p>
      <div class="table"><table>
        <tr><th>You can use</th><th></th></tr>
        <tr><td><code>type</code></td><td><code>object</code>, <code>array</code>, <code>string</code>, <code>integer</code>, <code>number</code>, <code>boolean</code></td></tr>
        <tr><td>Objects</td><td><code>properties</code>, <code>required</code>, <code>additionalProperties</code></td></tr>
        <tr><td>Arrays</td><td><code>items</code>, <code>minItems</code>, <code>maxItems</code></td></tr>
        <tr><td>Strings</td><td><code>enum</code>, <code>pattern</code>, <code>minLength</code>, <code>maxLength</code></td></tr>
        <tr><td>Numbers</td><td><code>minimum</code>, <code>maximum</code>, <code>exclusiveMinimum</code>, <code>exclusiveMaximum</code></td></tr>
        <tr><td>Any</td><td><code>default</code>, <code>description</code></td></tr>
        <tr><td><code>x-kevaso-validations</code></td><td>Rules in CEL on that node, each <code>rule</code> with a <code>message</code>. <code>self</code> is the node, and <code>oldSelf</code> its stored value, checked on updates only</td></tr>
      </table></div>

      <h2 id="roles"><span class="step">4</span>Status and roles</h2>
      <p>With <code>subresources: { status: {} }</code>, people write the main object and controllers write
      <code>…/status</code>, which changes only <code>status</code>. The built-in roles don't reach a defined kind,
      except <code>cluster-admin</code>. Everyone else gets a role you write, naming the resource:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Role
<span class="k">metadata</span>: { name: db-editor, namespace: payments }
<span class="k">rules</span>:
  - <span class="k">verbs</span>: [get, list, watch, create, update, delete]
    <span class="k">resources</span>: [<span class="hl">databases.acme.dev</span>]</pre>
      <p>A controller's role adds <code>update</code> on <code>databases.acme.dev/status</code>. With
      <code>scale: { specReplicasPath: .spec.replicas, statusReplicasPath: .status.replicas }</code> under
      <code>subresources</code>, <code>kvo scale</code> sets the count without knowing the schema.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>One YAML file gave the cluster a new kind at runtime, with its own checks and columns. It is served like a
      built-in kind.</p></div>

      <div class="callout warn"><strong class="t">What can't change</strong>
      <p>Once defined, the group, version, kind, plural and scope are fixed: they are in every stored object and every
      role. A definition with objects left can't be deleted. Delete the objects first.</p></div>

      <p>The schema checks one kind. For rules across kinds and namespaces, next:
      <a href="#/admin/policies">Policies</a>. To give a kind its controller, see
      <a href="#/admin/operators">Operators</a>.</p>`
    return runLab(root, 'lab-kinds', beats)
  },
}
