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
    say: 'hv1 is labelled disk=hdd, so it is skipped. The reason names the label.',
    draw: (s) => {
      on(s, '#to1')
      cls(s, '#h1', 'bad')
      text(s, '#why1', 'label disk=nvme missing')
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
    say: 'describe shows what the silo asked for.',
    cmd: 'kvo describe silo db -n demo',
    out: ['Host selector:  disk=nvme'],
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
      has. Labels are put on a worker by an administrator, when the worker is added.</p></div>

      <h2 id="fields"><span class="step">2</span>Everything placement takes</h2>
      <div class="table"><table>
        <tr><th>Field</th><th>Means</th></tr>
        <tr><td><code>hostSelector</code></td><td>Labels the worker must carry. All must match exactly</td></tr>
        <tr><td><code>region</code></td><td>Only workers in this region</td></tr>
        <tr><td><code>zone</code></td><td>Only workers in this zone</td></tr>
        <tr><td><code>spread</code></td><td>Prefer workers (or zones, or regions) with fewer of the silos it selects: <code>by: host | zone | region</code> and a <code>selector</code> of silo labels. It is a preference, never a reason to wait</td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">When no worker matches</strong>
      <p>The silo stays <code>Pending</code>. Its <code>Scheduled</code> condition is false with reason
      <code>Unschedulable</code>, and the message says why each host was skipped, for example
      <code>label disk=nvme missing</code>, or <code>in region region-1, not region-2</code>. It goes ahead by itself
      once a worker fits.</p></div>

      <p>Placement decides where a silo starts. Whether it can go elsewhere later is the next lesson: moves.</p>`
    return runLab(root, 'lab-place', beats)
  },
}
