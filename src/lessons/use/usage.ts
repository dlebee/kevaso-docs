import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

/** One table line, padded the way kvo pads its columns. */
const row = (widths: number[], ...cells: string[]) => cells.map((c, i) => c.padEnd(widths[i] ?? 0)).join('').trimEnd()
const TOP = [6, 6, 10, 15, 10]
const HOSTS = [6, 11, 14, 7, 22, 22]

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="Host hv1 reads what its silos web and api use. kvo top asks the control plane, which asks the host, and shows the latest reading.">
  <g class="box" id="you"><rect x="14" y="80" width="110" height="70" rx="12"/></g>
  <text x="69" y="112" text-anchor="middle" class="label">you</text>
  <text x="69" y="132" text-anchor="middle" class="sub">kvo top</text>
  <path class="wire" id="w1" d="M124 115 L176 115"/>
  <g class="box" id="cp"><rect x="176" y="70" width="170" height="90" rx="12"/></g>
  <text x="261" y="108" text-anchor="middle" class="label">control plane</text>
  <text x="261" y="128" text-anchor="middle" class="sub">stores no usage</text>
  <path class="wire" id="w2" d="M346 115 L406 115"/>
  <g class="box" id="host"><rect x="406" y="20" width="300" height="190" rx="14"/></g>
  <text x="422" y="46" class="sub">host hv1</text>
  <text x="690" y="46" text-anchor="end" class="tiny hide" id="tick">reads every 15s</text>
  <g class="box" id="web"><rect x="420" y="66" width="132" height="124" rx="12"/></g>
  <text x="486" y="98" text-anchor="middle" class="label">silo web</text>
  <text x="486" y="124" text-anchor="middle" class="sub hide" id="web-cpu">cpu 0.41 / 4</text>
  <text x="486" y="144" text-anchor="middle" class="sub hide" id="web-mem">5.1Gi / 8Gi</text>
  <text x="486" y="172" text-anchor="middle" class="phase" id="web-pct"></text>
  <g class="box" id="api"><rect x="560" y="66" width="132" height="124" rx="12"/></g>
  <text x="626" y="98" text-anchor="middle" class="label">silo api</text>
  <text x="626" y="124" text-anchor="middle" class="sub hide" id="api-cpu">cpu 0.02 / 1</text>
  <text x="626" y="144" text-anchor="middle" class="sub hide" id="api-mem">210Mi / 256Mi</text>
  <text x="626" y="172" text-anchor="middle" class="phase" id="api-pct"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Each host reads its own silos every 15 seconds, and keeps only its latest reading.',
    draw: (s) => {
      on(s, '#host', '#web', '#api')
      cls(s, '#tick, #web-cpu, #web-mem, #api-cpu, #api-mem', '', 'hide')
    },
    hold: 2400,
  },
  {
    say: 'kvo top asks for that reading. CPU is cores used, of its cap: a container\'s CPU limit, a VM\'s vCPUs. Memory is what it holds, of its limit.',
    cmd: 'kvo top silos -n demo',
    out: [
      row(TOP, 'NAME', 'HOST', 'CPU', 'MEMORY', '', 'OOM'),
      row(TOP, 'web', 'hv1', '0.41 / 4', '5.1Gi / 8Gi', '64%', '-'),
      'warn:' + row(TOP, 'api', 'hv1', '0.02 / 1', '210Mi / 256Mi', '82% near', '3'),
    ],
    draw: (s) => {
      on(s, '#you', '#w1', '#cp', '#w2')
      text(s, '#web-pct', '64%')
      cls(s, '#api', 'warn', 'on')
      text(s, '#api-pct', '82% near')
    },
    hold: 3000,
  },
  {
    say: 'Above 80% of its limit a silo says near. api is a container, and a process inside it was killed 3 times for going past its memory.',
    cmd: 'kvo top silos api -n demo',
    out: [row(TOP, 'NAME', 'HOST', 'CPU', 'MEMORY', '', 'OOM'), 'warn:' + row(TOP, 'api', 'hv1', '0.02 / 1', '210Mi / 256Mi', '82% near', '3')],
    draw: (s) => off(s, '#web'),
    hold: 2600,
  },
  {
    say: 'describe ends with the same numbers, in a Usage block.',
    cmd: 'kvo describe silo api -n demo',
    out: ['Usage:', row([14], '  CPU:', '0.02 / 1'), row([14], '  Memory:', '210Mi / 256Mi  82% near'), row([14], '  OOM kills:', '3 since it started')],
    hold: 2800,
  },
]

export const usage: Lesson = {
  id: 'use/usage',
  title: 'What silos use (kvo top)',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1>What silos <span class="grad">use</span></h1>
      <p class="lead"><code>kvo top</code> shows the CPU and memory your silos use right now, read from their hosts. It
      is part of Kevaso, with nothing to install.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <div class="callout warn"><strong class="t">Needs v0.1.0-rc.15 or later</strong>
      <p>Older releases have no <code>kvo top</code> and no <code>Usage</code> block. Your <code>kvo</code>, the control
      plane and each host need the new release, because it is each host that reads its silos.</p></div>

      <h2 id="now"><span class="step">1</span>Now, never history</h2>
      <p>Kevaso keeps no history, graphs or alerts. A host reads its silos every 15 seconds and keeps only the latest
      reading. Reading usage changes nothing: Kevaso never stops, restarts or moves a silo because of it.</p>

      <h2 id="top"><span class="step">2</span>Read it</h2>
      ${labHTML('lab-usage', 'The host reads, kvo top shows', svg, beats)}

      <div class="table"><table>
        <tr><th>Column</th><th>What it is</th></tr>
        <tr><td><code>CPU</code></td><td>Cores used over the last 15 seconds (<code>0.41</code> is 41% of one core), then its cap: a container's <code>limits.cpu</code>, a VM's vCPUs (none for a container with no CPU limit). See <a href="#/use/resources">Sizing a silo</a></td></tr>
        <tr><td><code>MEMORY</code></td><td>Memory it holds on its host, then its limit (a container's <code>limits.memory</code>, a VM's size), and how full that is. Above 80% it says <code>near</code></td></tr>
        <tr><td><code>OOM</code></td><td>How many times a process inside it was killed for going past its memory, since it started (containers)</td></tr>
      </table></div>
      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>-n NS</code></td><td>Another namespace's silos</td></tr>
        <tr><td><code>-A</code></td><td>Every namespace's. It needs a cluster-wide role</td></tr>
        <tr><td><code>-o json</code>, <code>-o yaml</code></td><td>Every number, with when it was read</td></tr>
        <tr><td><code>--watch</code>, <code>-w</code></td><td>Asks again every 5 seconds until you press Ctrl-C</td></tr>
      </table></div>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The control plane asked the silo's host for its latest reading and passed it on. Memory is what the silo costs
      its host: its memory less file cache the host can drop at once. For a microVM that is the whole VM, which follows
      the guest plus a few hundred MiB for the VM itself. Seeing a namespace's silos needs <code>get</code> and
      <code>list</code> on <code>silos/usage</code>, which the built-in <code>viewer</code>, <code>editor</code> and
      <code>admin</code> roles have.</p></div>

      <h2 id="none"><span class="step">3</span>When a row has no numbers</h2>
      <p>The row says why, in brackets. A silo started less than 15 seconds ago shows its memory and <code>-</code> for
      CPU, until its host has read it twice.</p>
      <div class="table"><table>
        <tr><th>It says</th><th>Because</th></tr>
        <tr><td><code>not running</code></td><td>The silo is stopped</td></tr>
        <tr><td><code>not on a host yet</code></td><td>It hasn't been placed</td></tr>
        <tr><td><code>host NAME isn't connected</code>, <code>didn't answer</code></td><td>Its host can't be reached right now. The other rows still show</td></tr>
        <tr><td><code>this host runs cgroup v1; usage needs cgroup v2</code></td><td>The host was booted with the old cgroup layout</td></tr>
      </table></div>

      <h2 id="hosts"><span class="step">4</span>Whole hosts</h2>
      <p><code>kvo top hosts</code> is for cluster admins: it needs <code>get</code> and <code>list</code> on
      <code>hosts/usage</code>, which <code>cluster-admin</code> has.</p>
      <pre>${row(HOSTS, 'HOST', 'CPU', 'MEMORY', 'SILOS', 'REQUESTED (CPU, MEM)', 'SILOS USE (CPU, MEM)', 'ALLOCATABLE')}
${row(HOSTS, 'hv1', '1.90 / 32', '22Gi / 125Gi', '5', '9 / 40Gi', '1.20 / 18Gi', '30 / 118Gi')}
${row(HOSTS, 'hv2', '0.60 / 16', '9Gi / 62Gi', '2', '5 / 8.3Gi', '0.43 / 5.3Gi', '14 / 58Gi')}</pre>
      <p>Whether another silo fits is <code>REQUESTED</code> against <code>ALLOCATABLE</code>: scheduling counts their
      requests (a limit alone counts as its request) and ignores what they use. <code>SILOS USE</code> against <code>REQUESTED</code> says whether they ask for
      much more than they need.</p>
      <p>For history, scrape the same numbers into your own monitoring. They are on the API, and
      <code>?format=prometheus</code> gives the Prometheus text format, for example at
      <code>/apis/kevaso/v1/namespaces/NS/silos/-/usage</code>.</p>

      <p>That is the Silos section. Next: how anything reaches a silo, in Networking.</p>`
    return runLab(root, 'lab-usage', beats)
  },
}
