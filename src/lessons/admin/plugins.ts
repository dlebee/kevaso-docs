import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A cluster admin applies a Provider and an operator through the API; kevasod on a worker runs the provider's side next to its built-in drivers, and the operator's controller runs in a silo; a kvo plugin stays on the admin's computer.">
  <g class="box" id="pc"><rect x="14" y="30" width="220" height="80" rx="12"/></g>
  <text x="124" y="62" text-anchor="middle" class="label">your computer</text>
  <text x="124" y="86" text-anchor="middle" class="tiny hide" id="pc-t">kvo plugin: only here</text>
  <path class="wire" id="send" d="M124 110 L124 140"/>
  <g class="box" id="api"><rect x="14" y="140" width="220" height="90" rx="12"/></g>
  <text x="124" y="170" text-anchor="middle" class="label">API</text>
  <text x="124" y="194" text-anchor="middle" class="tiny hide" id="api-p">Provider cloud</text>
  <text x="124" y="212" text-anchor="middle" class="tiny hide" id="api-k">KindDefinitions · SiloSet</text>
  <path class="wire" id="down" d="M234 185 L300 185"/>
  <g class="box" id="host"><rect x="300" y="30" width="406" height="200" rx="14"/></g>
  <text x="316" y="54" class="sub">worker hv1</text>
  <g class="box" id="kd"><rect x="316" y="70" width="180" height="70" rx="10"/></g>
  <text x="406" y="98" text-anchor="middle" class="label">kevasod</text>
  <text x="406" y="120" text-anchor="middle" class="tiny">built-in drivers</text>
  <g class="box ghost" id="prov"><rect x="512" y="70" width="180" height="70" rx="10"/></g>
  <text x="602" y="98" text-anchor="middle" class="label hide" id="prov-t">provider cloud</text>
  <text x="602" y="120" text-anchor="middle" class="tiny hide" id="prov-s">sha256 checked</text>
  <g class="box ghost" id="op"><rect x="316" y="152" width="376" height="62" rx="10"/></g>
  <text x="504" y="178" text-anchor="middle" class="label hide" id="op-t">silo: the operator's controller</text>
  <text x="504" y="200" text-anchor="middle" class="tiny hide" id="op-s">runs as its service account</text>
</svg>`

const show = (s: SVGElement, box: string, state: string, ...texts: string[]) => {
  cls(s, box, state, 'ghost on warn')
  if (texts.length) cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'A provider is one object, a Provider. A cluster admin applies it.',
    cmd: 'bin/kvoadm kvo apply -f provider.yaml',
    admin: true,
    out: ['ok:provider/cloud created'],
    draw: (s) => {
      on(s, '#send', '#api')
      cls(s, '#api-p', '', 'hide')
    },
  },
  {
    say: "kevasod on each matching host fetches the provider's program and checks its sha256 before it runs it.",
    draw: (s) => {
      off(s, '#send')
      on(s, '#down', '#kd')
      show(s, '#prov', 'warn', '#prov-t', '#prov-s')
    },
    hold: 2200,
  },
  {
    say: "It runs as its own hardened unit, next to the built-in drivers. Each side on each host has a HostDaemon that says how it went.",
    draw: (s) => {
      show(s, '#prov', 'on')
      text(s, '#prov-s', 'Running')
    },
    hold: 2200,
  },
  {
    say: "An operator goes the same way: its kinds, its controller's service account and roles, and the silo that runs it.",
    cmd: 'bin/kvoadm kvo apply -f operator.yaml',
    admin: true,
    out: ['ok:namespace/sessions-system created', 'ok:serviceaccount/sessions-controller created', 'ok:siloset/sessions-controller created'],
    draw: (s) => {
      off(s, '#down')
      on(s, '#send')
      cls(s, '#api-k', '', 'hide')
    },
  },
  {
    say: 'The controller is a regular silo on a worker. It acts through the API, as its service account.',
    draw: (s) => {
      off(s, '#send')
      on(s, '#down')
      show(s, '#op', 'on', '#op-t', '#op-s')
    },
    hold: 2200,
  },
  {
    say: 'A plugin is different: it adds to kvo on your own computer, and changes nothing in the cluster.',
    draw: (s) => {
      off(s, '#down')
      cls(s, '#pc-t', '', 'hide')
    },
    hold: 2800,
  },
]

export const plugins: Lesson = {
  id: 'admin/plugins',
  title: 'Extend a cluster',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Extend</span>
      <h1>Extend a <span class="grad">cluster</span></h1>
      <p class="lead">Kevaso does a fixed set of things out of the box. Everything else is added with <code>kvo apply</code>,
      as objects in the API. Nothing is installed by hand on a host.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="words"><span class="step">1</span>The words</h2>
      <div class="table"><table>
        <tr><th>Word</th><th>Means</th></tr>
        <tr><td><strong>Interface</strong></td><td>A contract Kevaso defines and calls, such as KRI for runtimes or KSI for storage</td></tr>
        <tr><td><strong>Driver</strong></td><td>A program that implements one interface. KRI's drivers are called runtimes</td></tr>
        <tr><td><strong>Built-in driver</strong></td><td>A driver that ships with Kevaso: the runtimes, <code>local</code> storage, the ingress proxies</td></tr>
        <tr><td><strong>Provider</strong></td><td>A bundle of drivers someone else ships, with one config and one secret. A <code>Provider</code> object</td></tr>
        <tr><td><strong>Operator</strong></td><td>Kinds of your own, and a silo that runs their controller</td></tr>
        <tr><td><strong>Plugin</strong></td><td>An add-on to <code>kvo</code> on your computer, such as the panes app. Only that</td></tr>
        <tr><td><strong>Extension</strong></td><td>Any of these</td></tr>
      </table></div>
      <p>Every interface, and which drivers implement it, is in <a href="#/providers/interfaces">Interfaces, drivers and providers</a>.</p>

      <h2 id="who"><span class="step">2</span>Who adds what</h2>
      <div class="table"><table>
        <tr><th>Extension</th><th>Who</th><th>How</th></tr>
        <tr><td>Built-in driver</td><td>Nobody</td><td>It is there</td></tr>
        <tr><td>Provider</td><td>A cluster admin</td><td><code>kvo apply</code> of a <code>Provider</code>, then the <a href="#/providers/storage-classes">storage classes</a> that use it</td></tr>
        <tr><td>Operator</td><td>A cluster admin</td><td><code>kvo apply</code> of its kinds, its service account and roles, and its <code>SiloSet</code>. <a href="#/admin/operators">Operators</a></td></tr>
        <tr><td>Plugin</td><td>Anyone, for themselves</td><td><code>kvo plugin install</code>. <a href="#/use/kvo-plugins">How kvo plugins work</a></td></tr>
      </table></div>
      <p>From the cluster folder, <code>kvo</code> as the cluster admin is <code>bin/kvoadm kvo</code>.</p>

      <h2 id="watch"><span class="step">3</span>Watch it</h2>
      ${labHTML('lab-extend', 'A provider, an operator and a plugin, and where each one runs', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Two files went into the API, and the cluster took them up: a provider's program on the hosts, checked before it
      ran, and an operator's controller in a silo. The plugin never left your computer.</p></div>

      <div class="callout warn"><strong class="t">What goes wrong</strong>
      <p>Only a cluster admin may write a <code>Provider</code>. A provider's program whose sha256 differs from the one in
      the <code>Provider</code> is refused, and the host says so in its status.</p></div>

      <p>Next, the first half of an operator: <a href="#/admin/kinds">Your own kinds</a>.</p>`
    return runLab(root, 'lab-extend', beats)
  },
}
