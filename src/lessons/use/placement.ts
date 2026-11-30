import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="A silo asks for a worker labelled disk=nvme. Worker hv1 has no such label and is skipped. Worker hv2 has it and gets the silo.">
  <g class="box" id="silo"><rect x="14" y="76" width="190" height="88" rx="12"/></g>
  <text x="109" y="108" text-anchor="middle" class="label">silo db</text>
  <text x="109" y="128" text-anchor="middle" class="sub">hostSelector</text>
  <text x="109" y="146" text-anchor="middle" class="sub" id="want">disk: nvme</text>
  <path class="wire" id="to1" d="M204 104 C 290 104 300 62 380 62"/>
  <path class="wire" id="to2" d="M204 136 C 290 136 300 178 380 178"/>
  <g class="box" id="h1"><rect x="380" y="16" width="326" height="92" rx="14"/></g>
  <text x="396" y="42" class="sub">worker hv1</text>
  <text x="396" y="64" class="tiny">labels: disk=hdd</text>
  <text x="396" y="92" class="tiny" id="why1"></text>
  <g class="box" id="h2"><rect x="380" y="132" width="326" height="92" rx="14"/></g>
  <text x="396" y="158" class="sub">worker hv2</text>
  <text x="396" y="180" class="tiny">labels: disk=nvme</text>
  <g class="box ghost" id="placed"><rect x="566" y="168" width="124" height="42" rx="9"/></g>
  <text x="628" y="194" text-anchor="middle" class="label hide" id="placed-t">silo db</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The silo names a label a worker must carry. Every pair must match exactly.',
    cmd: 'kvo apply -f db.yaml',
    out: ['ok:silo/db created'],
    draw: (s) => on(s, '#silo'),
  },
  {
    say: 'hv1 is labelled disk=hdd, so it is skipped. The reason names the label and its value.',
    draw: (s) => {
      on(s, '#to1')
      cls(s, '#h1', 'bad')
      text(s, '#why1', 'has disk=hdd, not nvme')
    },
    hold: 2200,
  },
  {
    say: 'hv2 carries disk=nvme. The silo lands there.',
    draw: (s) => {
      off(s, '#to1')
      on(s, '#to2', '#h2')
      cls(s, '#placed', 'on', 'ghost')
      cls(s, '#placed-t', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'describe shows what the silo asked for, and where it could go.',
    cmd: 'kvo describe silo db -n demo',
    out: ['Host selector:  disk=nvme', 'Can move:       yes: workers labelled disk=nvme'],
    hold: 2800,
  },
]

export const placement: Lesson = {
  id: 'use/placement',
  title: 'Where a silo runs',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1>Where a silo <span class="grad">runs</span></h1>
      <p class="lead">By default the control plane picks any worker where the silo fits. <strong>Placement</strong> narrows
      that choice: to workers with certain labels, or in one region or zone.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="selector"><span class="step">1</span>Pick workers by label</h2>
      <p>A <strong>host selector</strong> is a list of labels. The silo runs only on a worker that carries every one of
      them, with the same value.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: db, namespace: demo }
<span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  <span class="hl">placement:
    hostSelector: { disk: nvme }</span></pre>

      ${labHTML('lab-place', 'A label decides the worker', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The scheduler checked each worker in turn. A worker without the label is not a candidate, however much room it
      has. A cluster admin puts labels on a worker with <code>kvo label host hv2 disk=nvme</code>
      (<code>disk-</code> removes one), or when the worker is added (<a href="#/admin/workers">Add a worker</a>).</p></div>

      <h2 id="kevaso"><span class="step">2</span>Labels Kevaso keeps</h2>
      <p>Every host also carries labels Kevaso sets itself, from the host. A selector can use them like any other. Nobody else can
      set or change them: pick a key of your own for your labels.</p>
      <div class="table"><table>
        <tr><th>Label</th><th>Its value</th></tr>
        <tr><td><code>kevaso.com/hostname</code></td><td>The host's name</td></tr>
        <tr><td><code>kevaso.com/region</code></td><td>The host's region, when it has one</td></tr>
        <tr><td><code>kevaso.com/zone</code></td><td>The host's zone, when it has one</td></tr>
        <tr><td><code>kevaso.com/provider</code></td><td>The provider that manages the host, when one does</td></tr>
      </table></div>
      <p><code>hostSelector: { kevaso.com/hostname: hv2 }</code> pins a silo to <code>hv2</code>.</p>

      <div class="callout"><strong class="t">Needs the release after v0.1.0-rc.15</strong>
      <p>The selector itself works in rc.15. The messages on this page, the selector in <code>MOVABLE</code> and
      <code>Can move</code>, and the check on label names come with the next release.</p></div>

      <h2 id="fields"><span class="step">3</span>Everything placement takes</h2>
      <div class="table"><table>
        <tr><th>Field</th><th>Means</th></tr>
        <tr><td><code>hostSelector</code></td><td>Labels the worker must carry. All must match exactly</td></tr>
        <tr><td><code>region</code></td><td>Only workers in this region: the same as <code>kevaso.com/region</code> in the selector</td></tr>
        <tr><td><code>zone</code></td><td>Only workers in this zone: the same as <code>kevaso.com/zone</code> in the selector</td></tr>
        <tr><td><code>spread</code></td><td>Prefer workers (or zones, or regions) with fewer of the silos it selects: <code>by: host | zone | region</code> and a <code>selector</code> of silo labels. It is a preference, never a reason to wait</td></tr>
      </table></div>

      <p>A worker must pass every rule: the selector, the region, the zone, and room for the silo. A SiloSet takes the
      same block at <code>spec.template.placement</code>.</p>

      <h2 id="nomatch"><span class="step">4</span>When no worker matches</h2>
      <p>The silo stays <code>Pending</code>. Its <code>Scheduled</code> condition is false with reason
      <code>Unschedulable</code>, and the message says what each worker lacks and how to fix it:</p>
      <pre>no worker has the labels its hostSelector asks for (disk=ssd, gpu=true): hv1 lacks disk=ssd and lacks gpu=true; hv2 lacks disk=ssd. Label a worker (kvo label host HOST disk=ssd gpu=true) or change spec.placement.hostSelector: it goes ahead once one matches</pre>
      <p>For a <code>kevaso.com/</code> key, the message says the label follows the host itself:
      <code>kevaso.com/zone=b follow the host itself (kvoadm sets its region and zone: kvoadm worker install --region, --zone)</code>.
      It goes ahead by itself as soon as a worker matches. <code>kvo get silos -o wide</code> shows the selector under
      <code>MOVABLE</code>:</p>
      <pre>NAME    RUNTIME   PHASE     READY   HOST   SILO IP     SILO IPV6   MOVABLE                                    ON-CP-LOSS   AGE
fast    docker    Pending   -       -      -           -           yes: workers labelled disk=ssd, gpu=true   -            46s
train   docker    Running   yes     hv2    10.64.2.2   -           yes: workers labelled gpu=true             -            46s</pre>

      <h2 id="later"><span class="step">5</span>Moves, and labels that change</h2>
      <ul>
        <li>A move to a worker that doesn't match is refused, and the refusal names the label:
        <code>hv2 can't take it: hostSelector: lacks disk=ssd: label it (kvo label host hv2 disk=ssd) or change the silo's spec.placement.hostSelector</code>.</li>
        <li>If a worker's labels change after the silo is placed, <strong>the silo stays</strong>. The labels count the
        next time it is placed: a move, a failover or a drain. A silo that waits is placed as soon as a new label
        matches.</li>
        <li>A selector doesn't reserve a worker for you. Other silos can still land there.</li>
      </ul>

      <div class="callout warn"><strong class="t">A bad selector is refused when you apply it</strong>
      <p>Keys and values are 1 to 63 letters and digits, with <code>- _ . /</code> between them:
      <code>placement.hostSelector: key "gpu model": want 1 to 63 letters and digits, with - _ . / between them (e.g. gpu=true, site=lan-1)</code>.
      Quote a value like <code>"true"</code> in YAML, so it stays text.</p></div>

      <p>Placement decides where a silo starts. Whether it can go elsewhere later is the next lesson: moves.</p>`
    return runLab(root, 'lab-place', beats)
  },
}
