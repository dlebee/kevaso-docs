import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="One host runs three silos: a cloud-hypervisor microVM and a docker container, both on the silo bridge, and an OpenShell sandbox with no network card that reaches out only through its policy.">
  <g class="box" id="host"><rect x="14" y="14" width="692" height="222" rx="16"/></g>
  <text x="30" y="38" class="sub">host hv1 (a worker)</text>
  <g class="box ghost" id="dev"><rect x="34" y="52" width="206" height="106" rx="12"/></g>
  <text x="137" y="86" text-anchor="middle" class="label hide dev-t">silo dev</text>
  <text x="137" y="108" text-anchor="middle" class="sub hide dev-t">cloud-hypervisor</text>
  <text x="137" y="132" text-anchor="middle" class="tiny hide dev-t">microVM · its own kernel</text>
  <path class="wire" id="wd" d="M137 158 L137 192"/>
  <g class="box ghost" id="web"><rect x="257" y="52" width="206" height="106" rx="12"/></g>
  <text x="360" y="86" text-anchor="middle" class="label hide web-t">silo web</text>
  <text x="360" y="108" text-anchor="middle" class="sub hide web-t">docker</text>
  <text x="360" y="132" text-anchor="middle" class="tiny hide web-t">container · any image</text>
  <path class="wire" id="ww" d="M360 158 L360 192"/>
  <g class="box" id="bridge"><rect x="34" y="192" width="429" height="30" rx="10"/></g>
  <text x="248" y="212" text-anchor="middle" class="sub">silo bridge · TCP and UDP, in and out</text>
  <g class="box ghost" id="worker"><rect x="480" y="52" width="206" height="106" rx="12"/></g>
  <text x="583" y="86" text-anchor="middle" class="label hide wk-t">silo worker</text>
  <text x="583" y="108" text-anchor="middle" class="sub hide wk-t">openshell</text>
  <text x="583" y="132" text-anchor="middle" class="tiny hide wk-t">microVM · no network card</text>
  <path class="wire" id="wp" d="M583 158 L583 192"/>
  <g class="box ghost" id="policy"><rect x="480" y="192" width="206" height="30" rx="10"/></g>
  <text x="583" y="212" text-anchor="middle" class="sub hide wk-t">policy · outbound TCP</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'cloud-hypervisor is the default choice: a real Linux machine with its own kernel, its own disk and a real network card.',
    cmd: 'kvo apply -f dev.yaml',
    out: ['ok:silo/dev created'],
    draw: (s) => {
      cls(s, '#dev', 'on', 'ghost')
      cls(s, '.dev-t', '', 'hide')
      on(s, '#wd', '#bridge')
    },
  },
  {
    say: 'docker (or podman) is a container from any registry image. It sits on the same silo bridge, so the same networking rules apply.',
    cmd: 'kvo apply -f web.yaml',
    out: ['ok:silo/web created'],
    draw: (s) => {
      off(s, '#wd')
      cls(s, '#web', 'on', 'ghost')
      cls(s, '.web-t', '', 'hide')
      on(s, '#ww')
    },
  },
  {
    say: 'openshell is a sandbox with no network card at all. Nothing connects in. Programs inside reach only what an EgressPolicy or an OpenShell policy allows.',
    cmd: 'kvo apply -f worker.yaml',
    out: ['ok:silo/worker created'],
    draw: (s) => {
      off(s, '#ww', '#bridge')
      cls(s, '#worker', 'on', 'ghost')
      cls(s, '#policy', 'on', 'ghost')
      cls(s, '.wk-t', '', 'hide')
      on(s, '#wp')
    },
    hold: 2400,
  },
  {
    say: 'To you they are the same kind of thing: one list, and the same commands on each.',
    cmd: 'kvo get silos -n demo',
    out: [
      'NAME     RUNTIME            PHASE     READY   HOST   AGE',
      'dev      cloud-hypervisor   Running   yes     hv1    2m',
      'web      docker             Running   yes     hv1    1m',
      'worker   openshell          Running   yes     hv1    40s',
    ],
    draw: (s) => {
      off(s, '#wp')
      on(s, '#host')
    },
    hold: 3000,
  },
]

export const runtimes: Lesson = {
  id: 'use/runtimes',
  title: 'Runtimes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1><span class="grad">Runtimes</span></h1>
      <p class="lead">A silo is always the same thing to you: you create it, exec into it, give it services and
      secrets. The <strong>runtime</strong> is how it is made. You pick one per silo with <code>spec.runtime</code>.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="three"><span class="step">1</span>Three silos, three runtimes</h2>
      ${labHTML('lab-runtimes', 'One host, three ways to make a silo', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>You changed one field and got a different kind of isolation. The microVM and the container share the silo
      bridge, so ports, services, secrets and egress policies work the same on both. The sandbox has no network card, so it can only
      call out, and only where you allowed.</p></div>

      <h2 id="glance"><span class="step">2</span>At a glance</h2>
      <div class="table"><table>
        <tr><th></th><th><code>cloud-hypervisor</code></th><th><code>openshell</code></th><th><code>openshell-container</code></th><th><code>docker</code> / <code>podman</code></th></tr>
        <tr><td>Isolation</td><td>MicroVM, own kernel</td><td>MicroVM (OpenShell)</td><td>Container (OpenShell)</td><td>Container</td></tr>
        <tr><td>Needs KVM</td><td>Yes</td><td>Yes</td><td>No</td><td>No</td></tr>
        <tr><td>Network</td><td>Real network card: TCP and UDP, in and out</td><td>None: outbound TCP through OpenShell's policy only</td><td>None: same</td><td>Its own namespace on the silo bridge: TCP and UDP</td></tr>
        <tr><td>Inbound services</td><td>Yes</td><td>No</td><td>No</td><td>Yes</td></tr>
        <tr><td>Persists</td><td>Its own disk, and volumes</td><td><code>/sandbox</code></td><td><code>/sandbox</code></td><td>Volumes</td></tr>
        <tr><td>Root inside</td><td>Yes</td><td>No (a sandbox user)</td><td>No</td><td>The image's user</td></tr>
        <tr><td>Good for</td><td>Dev boxes, servers, Docker inside</td><td>Untrusted code</td><td>The same, on hosts without KVM</td><td>Apps packaged as images</td></tr>
      </table></div>
      <p>A Mac worker has one more, <code>tart</code>: a macOS VM. At most two run per Mac. It has no silo IP, and
      <code>ports</code>, <code>services</code> and volumes are refused on it. Secrets and egress policies work, through
      the Mac's own packet filter.</p>

      <h2 id="from"><span class="step">3</span>What each one starts from</h2>
      <p><code>cloud-hypervisor</code> boots a disk image, named in a <code>vm:</code> block. Every other runtime starts
      from a registry image, named in a <code>container:</code> block.</p>
      <pre><span class="k">spec</span>:
  runtime: cloud-hypervisor
  <span class="hl">vm: { image: ubuntu-24.04 }</span>           <span class="cm"># a built-in OS image or a VMImage</span></pre>
      <pre><span class="k">spec</span>:
  runtime: docker
  <span class="hl">container:
    image: docker.io/library/python:3.12-slim
    command: [python3, -m, http.server, "8080", --directory, /data]</span>
  volumes: [{ name: data, claim: web-data, mountPath: /data }]   <span class="cm"># a VolumeClaim (Volumes)</span>
  ports: [{ name: http, port: 8080 }]</pre>
      <p>Without <code>container.command</code>, the image's own main process runs. For <code>ubuntu-24.04</code> that is
      one that sleeps, so you get a machine to <code>exec</code> into. On a container, init steps run as
      <strong>init containers</strong>: each in a container of its own, before the main one starts.</p>
      <p>An image in a private registry needs a pull secret, and only <code>docker</code> and <code>podman</code> take one.
      OpenShell pulls through its own gateway, so <code>container.pull</code> is refused on <code>openshell</code> and
      <code>openshell-container</code>: see <a href="#/use/service-accounts">Service accounts and pull secrets</a>.</p>

      <h2 id="policy"><span class="step">4</span>What a sandbox may reach</h2>
      <p>An <a href="#/use/egress">EgressPolicy</a> opens a host and a port. An <strong>OpenShellPolicy</strong> is finer:
      a path, read-only or read-write access, REST, and which programs may use the rule. The silo lists policies by name
      in <code>openshellPolicies</code>.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: OpenShellPolicy
<span class="k">metadata</span>: { name: example, namespace: dev }
<span class="k">spec</span>:
  networkPolicies:
    - name: web
      endpoints:
        - host: example.com
          port: 443
          <span class="hl">protocol: rest
          path: /
          access: read-only</span>     <span class="cm"># a GET passes, a POST is refused</span>
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: worker, namespace: dev }
<span class="k">spec</span>:
  runtime: openshell
  container: { image: ubuntu-24.04 }
  <span class="hl">openshellPolicies: [example]</span></pre>
      <p>Change the policy and apply: Kevaso pushes it to the running sandbox. A sandbox no EgressPolicy selects and that
      lists no policy reaches nothing outside: unlike the other runtimes, OpenShell starts closed. On a host without KVM, set <code>runtime: openshell-container</code>.</p>

      <div class="callout warn"><strong class="t">What is refused, and what waits</strong>
      <p>Only the OpenShell runtimes take policies. On another runtime, apply says
      <code>openshellPolicies is only for runtime openshell or openshell-container; docker can't use one</code>.
      A name that doesn't exist is refused too:
      <code>silo worker: openshell policy "missing" doesn't exist in namespace dev</code>.</p>
      <p><code>openshell-container</code> needs Docker Engine 28 or later and Linux 6.2 or later on the host. Until a
      host has both, its silos stay <code>Pending</code>, with reason <code>Unschedulable</code>
      (<code>runtime openshell-container not Ready</code>). A container silo cannot ping: <code>NET_RAW</code> is
      dropped.</p></div>

      <p>The silo runs. Next, tell Kevaso how to know that what is inside it works: <a href="#/use/probes">probes</a>.</p>`
    return runLab(root, 'lab-runtimes', beats)
  },
}
