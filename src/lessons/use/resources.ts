import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

/** One table line, padded the way kvo pads its columns. */
const row = (widths: number[], ...cells: string[]) => cells.map((c, i) => c.padEnd(widths[i] ?? 0)).join('').trimEnd()
const TOP = [8, 6, 12, 15, 5]
const HOSTS = [6, 11, 14, 7, 22, 22]
const RES = (v: string) => row([24], 'Resources:', v)

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="The scheduler reserves each silo's requests on host hv1. The container capped reserves 250m and 64Mi and is held to 500m and 256Mi. The VM sized is made 2 vCPUs and 2Gi, and reserves that.">
  <g class="box" id="sch"><rect x="14" y="70" width="160" height="90" rx="12"/></g>
  <text x="94" y="108" text-anchor="middle" class="label">scheduler</text>
  <text x="94" y="130" text-anchor="middle" class="sub">counts requests</text>
  <path class="wire" id="w1" d="M174 115 L216 115"/>
  <g class="box" id="host"><rect x="216" y="14" width="490" height="202" rx="14"/></g>
  <text x="232" y="38" class="sub">host hv1</text>
  <text x="690" y="38" text-anchor="end" class="tiny" id="req">requested 0 of 15 CPU</text>
  <g class="box ghost" id="c"><rect x="232" y="56" width="226" height="146" rx="12"/></g>
  <text x="345" y="86" text-anchor="middle" class="label">silo capped</text>
  <text x="345" y="106" text-anchor="middle" class="sub">a container</text>
  <text x="345" y="136" text-anchor="middle" class="tiny hide" id="c-r">reserves 250m · 64Mi</text>
  <text x="345" y="156" text-anchor="middle" class="tiny hide" id="c-l">held to 500m · 256Mi</text>
  <text x="345" y="186" text-anchor="middle" class="phase" id="c-p"></text>
  <g class="box ghost" id="v"><rect x="466" y="56" width="226" height="146" rx="12"/></g>
  <text x="579" y="86" text-anchor="middle" class="label">silo sized</text>
  <text x="579" y="106" text-anchor="middle" class="sub">a microVM</text>
  <text x="579" y="136" text-anchor="middle" class="tiny hide" id="v-r">reserves 1500m · 2Gi</text>
  <text x="579" y="156" text-anchor="middle" class="tiny hide" id="v-l">made 2 vCPUs · 2Gi</text>
  <text x="579" y="186" text-anchor="middle" class="phase" id="v-p"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'A container with requests and limits. The scheduler reserves the requests; the silo is held to the limits.',
    cmd: 'kvo describe silo capped -n demo | grep Resources',
    out: [RES('requests cpu 250m, memory 64Mi; limits cpu 500m, memory 256Mi')],
    draw: (s) => {
      on(s, '#w1')
      cls(s, '#c', 'on', 'ghost')
      cls(s, '#c-r, #c-l', '', 'hide')
      text(s, '#c-p', 'Running')
      text(s, '#req', 'requested 0.25 of 15 CPU')
    },
    hold: 2800,
  },
  {
    say: 'A microVM takes requests only. 1500m rounds up to 2 vCPUs.',
    cmd: 'kvo describe silo sized -n demo | grep Resources',
    out: [RES('requests cpu 1500m, memory 2Gi (a VM of 2 vCPU, 2Gi)')],
    draw: (s) => {
      cls(s, '#v', 'on', 'ghost')
      cls(s, '#v-r, #v-l', '', 'hide')
      text(s, '#v-p', 'Running')
      text(s, '#req', 'requested 1.75 of 15 CPU')
    },
    hold: 2800,
  },
  {
    say: 'kvo top shows what each uses, of its cap: the container\'s CPU limit, the VM\'s vCPUs.',
    cmd: 'kvo top silos -n demo',
    out: [
      row(TOP, 'NAME', 'HOST', 'CPU', 'MEMORY', '', 'OOM'),
      row(TOP, 'capped', 'hv1', '0.50 / 0.5', '1.5Mi / 256Mi', '1%', '-'),
      row(TOP, 'sized', 'hv1', '0.03 / 2', '599Mi / 2Gi', '29%', '-'),
    ],
    hold: 3000,
  },
  {
    say: 'A cluster admin sees the host: the requests add up to 1.75 CPUs, whatever the silos use.',
    cmd: 'kvo top hosts',
    out: [
      row(HOSTS, 'HOST', 'CPU', 'MEMORY', 'SILOS', 'REQUESTED (CPU, MEM)', 'SILOS USE (CPU, MEM)', 'ALLOCATABLE'),
      row(HOSTS, 'hv1', '0.64 / 16', '4.8Gi / 31Gi', '2', '1.75 / 2.1Gi', '0.53 / 600Mi', '15 / 30725Mi'),
    ],
    draw: (s) => on(s, '#sch', '#host'),
    hold: 3000,
  },
  {
    say: 'Give a VM a limit and it is refused: it uses all it was given, so there is nothing to cap.',
    cmd: 'kvo apply -f vm-with-limit.yaml',
    out: ['err:kvo: silo/bad1: Invalid (422): Silo bad1: resources.limits: runtime cloud-hypervisor runs a virtual machine, made the size it requests and using all of it: set resources.requests only (no limits)'],
    draw: (s) => cls(s, '#v', 'warn', 'on'),
    hold: 3200,
  },
]

export const resources: Lesson = {
  id: 'use/resources',
  title: 'Sizing a silo',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1>Sizing a <span class="grad">silo</span></h1>
      <p class="lead">A silo says how much CPU and memory it needs, the way Kubernetes does. <strong>Requests</strong> are
      what the scheduler reserves on a host. <strong>Limits</strong> are what the silo is held to.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="shape"><span class="step">1</span>The shape</h2>
      <pre><span class="k">resources</span>:
  <span class="hl">requests: { cpu: 500m, memory: 2Gi }</span>   <span class="cm"># reserved on a host</span>
  <span class="hl">limits:   { cpu: 2, memory: 4Gi }</span>      <span class="cm"># what the silo is held to</span></pre>
      <p>CPU is in CPUs: <code>500m</code> is half of one, then <code>1</code>, <code>2.5</code>, with at most three
      decimals. Memory is in bytes: <code>512Mi</code>, <code>4Gi</code>. The old <code>resources: { cpu, memory }</code>
      is refused as an unknown field.</p>

      <h2 id="containers"><span class="step">2</span>Containers: requests and limits</h2>
      <p>This is for docker, podman and openshell-container.</p>
      <div class="table"><table>
        <tr><th>You set</th><th>Reserved on the host</th><th>Held to</th></tr>
        <tr><td>requests and limits</td><td>the requests</td><td>the limits</td></tr>
        <tr><td>limits only</td><td>the limits</td><td>the limits</td></tr>
        <tr><td>requests only</td><td>the requests</td><td>nothing: it may use what the host has free</td></tr>
        <tr><td>neither</td><td>nothing (best effort)</td><td>nothing</td></tr>
      </table></div>
      <p>A container over its CPU limit is slowed down. A container over its memory limit has a process killed, and
      <code>kvo top</code> counts it in <code>OOM</code>. A limit can't be under its request. On openshell-container the
      sandbox is made the size of its limits, and its CPU limit rounds up to whole CPUs.</p>

      <h2 id="vms"><span class="step">3</span>MicroVMs and other VMs: requests only</h2>
      <pre><span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  <span class="hl">resources:
    requests: { cpu: 1500m, memory: 2Gi }</span>   <span class="cm"># a VM of 2 vCPUs and 2 GiB</span></pre>
      <p>A VM is made the size it requests, with CPU rounded up to whole vCPUs. It uses all of it, so there is nothing
      to limit: a limit is refused. A VM with no request is refused too, because it needs a size. This holds for
      cloud-hypervisor, openshell and tart.</p>

      <h2 id="see"><span class="step">4</span>See it</h2>
      ${labHTML('lab-resources', 'Requests reserved, limits held to', svg, beats)}
      <p>A container with neither says so:</p>
      <pre>$ kvo describe silo plain -n demo | grep Resources
${RES('none (best effort: nothing reserved, no cap)')}</pre>

      <div class="callout ok"><strong class="t">What the scheduler counts</strong>
      <p>A silo fits on a host when the host's requests plus its own stay within the host's allocatable. Use doesn't
      count: a host can be busy and still take a silo that fits. A best-effort container counts as nothing.</p></div>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p><code>resources.requests: runtime cloud-hypervisor runs a virtual machine, which needs a size: set both cpu and
      memory (e.g. requests: { cpu: 2, memory: 4Gi })</code>: a VM with no request.</p>
      <p><code>resources.limits.memory 1Gi is under its request 2Gi</code>: raise the limit or lower the request.</p>
      <p><code>resources.requests.cpu "lots": want CPUs as Kubernetes writes them: 500m, 1, 2.5 (at most three
      decimals)</code>. In a SiloSet the path starts with <code>template.resources</code>.</p>
      <p>When no host has room, the silo's status says what it needs against what is free:
      <code>no host fits (hv1: not enough memory (needs 12Gi; 8Gi of 16Gi free); hv2: hostSelector: lacks gpu=true)</code>.</p></div>

      <p>Next: storage that outlives a reset, in <a href="#/use/volumes">Volumes</a>.</p>`
    return runLab(root, 'lab-resources', beats)
  },
}
