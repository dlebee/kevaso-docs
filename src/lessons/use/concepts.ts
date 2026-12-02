import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="A cluster holds three hosts. One runs the control plane, two are workers that run silos. The namespace demo holds silos on both workers.">
  <g class="box" id="cluster"><rect x="14" y="14" width="692" height="232" rx="16"/></g>
  <text x="30" y="38" class="sub">cluster</text>
  <g class="box" id="cp"><rect x="34" y="52" width="170" height="160" rx="14"/></g>
  <text x="50" y="76" class="sub">a host</text>
  <text x="119" y="130" text-anchor="middle" class="label">control plane</text>
  <text x="119" y="150" text-anchor="middle" class="sub">stores · decides</text>
  <path class="wire" id="d1" d="M234 132 L204 132"/>
  <path class="wire" id="d2" d="M607 212 L607 230 L119 230 L119 212"/>
  <g class="box" id="hv1"><rect x="234" y="52" width="270" height="160" rx="14"/></g>
  <text x="250" y="76" class="sub">host hv1 (a worker)</text>
  <g class="box ghost" id="web"><rect x="250" y="92" width="112" height="100" rx="12"/></g>
  <text x="306" y="136" text-anchor="middle" class="label hide silo-t">silo web</text>
  <text x="306" y="158" text-anchor="middle" class="sub hide silo-t">ns demo</text>
  <g class="box ghost" id="db"><rect x="376" y="92" width="112" height="100" rx="12"/></g>
  <text x="432" y="136" text-anchor="middle" class="label hide silo-t">silo db</text>
  <text x="432" y="158" text-anchor="middle" class="sub hide silo-t">ns shop</text>
  <g class="box" id="hv2"><rect x="524" y="52" width="166" height="160" rx="14"/></g>
  <text x="540" y="76" class="sub">host hv2 (a worker)</text>
  <g class="box ghost" id="api"><rect x="540" y="92" width="134" height="100" rx="12"/></g>
  <text x="607" y="136" text-anchor="middle" class="label hide silo-t">silo api</text>
  <text x="607" y="158" text-anchor="middle" class="sub hide silo-t">ns demo</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'A cluster is a group of machines that Kevaso manages as one. You talk to it, never to one machine.',
    draw: (s) => on(s, '#cluster'),
    hold: 2400,
  },
  {
    say: 'A host is one of those machines. One of them runs the control plane: it stores what you asked for and decides where things run.',
    draw: (s) => {
      off(s, '#cluster')
      on(s, '#cp')
    },
    hold: 2600,
  },
  {
    say: 'The other hosts are workers. A worker dials out to the control plane, so it needs no open port.',
    draw: (s) => on(s, '#hv1', '#hv2', '#d1', '#d2'),
    hold: 2600,
  },
  {
    say: 'A silo is one isolated machine on a worker: a microVM or a container, with its own disk and its own address.',
    draw: (s) => {
      off(s, '#cp', '#hv1', '#hv2', '#d1', '#d2')
      cls(s, '#web, #db, #api', '', 'ghost')
      cls(s, '.silo-t', '', 'hide')
    },
    hold: 2600,
  },
  {
    say: 'A namespace is a folder for silos. It follows your team, and its silos can be on any worker. Ask for one namespace and you get its silos, wherever they run.',
    cmd: 'kvo get silos -n demo',
    out: [
      'NAME   RUNTIME            PHASE     READY   HOST   AGE',
      'api    cloud-hypervisor   Running   yes     hv2    3h',
      'web    docker             Running   yes     hv1    5m',
    ],
    draw: (s) => on(s, '#web', '#api'),
    hold: 3200,
  },
]

export const concepts: Lesson = {
  id: 'use/concepts',
  title: 'Concepts in five minutes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Start</span>
      <h1>Concepts in five <span class="grad">minutes</span></h1>
      <p class="lead">A few words come back in every lesson. Here they are once, from the outside in: cluster, host,
      silo, namespace.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="picture"><span class="step">1</span>The picture</h2>
      ${labHTML('lab-concepts', 'Cluster, host, silo, namespace', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>You asked for a namespace and got silos from two hosts. Hosts are where silos run. Namespaces are how they are
      grouped and who may touch them. The two don't depend on each other.</p></div>

      <h2 id="words"><span class="step">2</span>The words</h2>
      <div class="table"><table>
        <tr><th>Word</th><th>What it is</th></tr>
        <tr><td><strong>Host</strong></td><td>A machine Kevaso manages. It runs the control plane, a worker, or both</td></tr>
        <tr><td><strong>Silo</strong></td><td>One isolated machine: a microVM, a container, an OpenShell sandbox or a macOS VM, with its own disk or volumes and its own address, the <strong>silo IP</strong></td></tr>
        <tr><td><strong>Runtime</strong></td><td>What a silo is made of: <code>cloud-hypervisor</code>, <code>docker</code>, <code>podman</code>, <code>openshell</code>, <code>openshell-container</code>, <code>tart</code></td></tr>
        <tr><td><strong>Namespace</strong></td><td>A folder for silos and the things they use: secrets, egress policies, roles. Access is given per namespace</td></tr>
        <tr><td><strong>Port</strong></td><td>A silo declares the ports it has in <code>spec.ports</code>. Nothing can reach one that isn't declared</td></tr>
        <tr><td><strong>Service</strong></td><td>One named way in to some of a silo's declared ports: <code>Internal</code> (the default), <code>HostPort</code> or <code>LoadBalancer</code></td></tr>
        <tr><td><strong>Secret</strong></td><td>A value kept encrypted, such as an API key. A silo names the secrets it uses in its own spec, and how each reaches it</td></tr>
        <tr><td><strong>EgressPolicy</strong></td><td>Where the silos it selects may go outside the cluster. A silo no policy selects goes anywhere outside</td></tr>
        <tr><td><strong>Probe</strong></td><td>A check Kevaso runs against a silo to know it started, is ready and is still alive</td></tr>
        <tr><td><strong>Context</strong></td><td>In <code>kvo</code>, a saved cluster, identity and default namespace</td></tr>
      </table></div>

      <h2 id="change"><span class="step">3</span>How a change happens</h2>
      <p>Every object has a <strong>spec</strong>, which is what you want, and a <strong>status</strong>, which is what
      is. You change the spec. Kevaso makes the status match, and keeps it so.</p>
      <div class="cards">
        <div class="card"><span class="tag">1 · you</span><h4>Apply</h4><p><code>kvo apply</code> sends a silo. The API checks it and your permissions, then stores it.</p></div>
        <div class="card"><span class="tag">2 · control plane</span><h4>Place</h4><p>The scheduler picks a host that fits: the runtime, enough CPU and memory, labels, region.</p></div>
        <div class="card"><span class="tag">3 · worker</span><h4>Run</h4><p>That host creates the silo, starts it, runs its init steps and reports <code>Running</code> and <code>Ready</code>.</p></div>
        <div class="card"><span class="tag">4 · worker</span><h4>Keep</h4><p>If the silo dies or the host restarts, the host puts it back.</p></div>
      </div>
      <p><code>kvo watch silos</code> shows these steps as they happen.</p>

      <div class="callout warn"><strong class="t">Nothing gets in by default</strong>
      <p>No other silo reaches a new silo, and nothing outside does: <code>allowFrom</code> on a service port says who
      reaches it. Going out, a silo reaches anything outside the cluster until an EgressPolicy selects it. If a silo
      "can't connect", look at those two first.</p></div>

      <h2 id="two"><span class="step">4</span>Two tools</h2>
      <div class="table"><table>
        <tr><th></th><th><code>kvo</code></th><th><code>kvoadm</code></th></tr>
        <tr><td>For</td><td>Using the platform</td><td>Running the platform</td></tr>
        <tr><td>Talks to</td><td>The API, as you</td><td>Machines over SSH for setup, and the API as a cluster admin</td></tr>
        <tr><td>Examples</td><td><code>apply</code>, <code>get</code>, <code>exec</code>, <code>login</code></td><td><code>init</code>, <code>worker install</code>, <code>upgrade</code></td></tr>
      </table></div>
      <p>A plain <code>kvo</code> user is an <code>editor</code>: you make and change silos and what goes with them.
      Namespaces, roles, hosts and opening things to the outside are an admin's. A cluster admin does those with
      <code>kvo</code> too: labelling hosts, inviting people, installing ingress classes.</p>

      <p>That is the whole vocabulary. Now make <a href="#/use/first-silo">your first silo</a>.</p>`
    return runLab(root, 'lab-concepts', beats)
  },
}
