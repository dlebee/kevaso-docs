import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A Block Storage volume in one Linode region is attached to the worker that runs the silo. When the silo moves to another worker in the region, the volume is detached and attached there. Deleting the silo leaves the volume with its claim.">
  <g class="box" id="region"><rect x="14" y="14" width="692" height="222" rx="16"/></g>
  <text x="30" y="224" class="tiny">region ca-central</text>
  <g class="box" id="hv2"><rect x="30" y="30" width="310" height="110" rx="12"/></g>
  <text x="44" y="52" class="sub">Linode worker hv2</text>
  <g class="box ghost" id="s1"><rect x="60" y="66" width="250" height="58" rx="9"/></g>
  <text x="185" y="90" text-anchor="middle" class="label hide" id="s1t">silo db</text>
  <text x="185" y="110" text-anchor="middle" class="tiny" id="m1"></text>
  <g class="box" id="hv3"><rect x="380" y="30" width="310" height="110" rx="12"/></g>
  <text x="394" y="52" class="sub">Linode worker hv3</text>
  <g class="box ghost" id="s2"><rect x="410" y="66" width="250" height="58" rx="9"/></g>
  <text x="535" y="90" text-anchor="middle" class="label hide" id="s2t">silo db</text>
  <text x="535" y="110" text-anchor="middle" class="tiny" id="m2"></text>
  <path class="wire" id="a1" d="M300 164 C 300 150 185 154 185 140"/>
  <path class="wire" id="a2" d="M420 164 C 420 150 535 154 535 140"/>
  <g class="box ghost" id="vol"><rect x="240" y="164" width="240" height="56" rx="12"/></g>
  <text x="360" y="187" text-anchor="middle" class="label">volume data · 20Gi</text>
  <text x="360" y="207" text-anchor="middle" class="tiny" id="vs"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The silo asks for a volume of class linode-block. Kevaso creates it in the region of the worker that got the silo.',
    cmd: 'kvo apply -f db.yaml',
    out: ['ok:silo/db created'],
    draw: (s) => {
      on(s, '#region')
      cls(s, '#s1', 'warn', 'ghost')
      cls(s, '#s1t', '', 'hide')
      cls(s, '#vol', 'warn', 'ghost')
      text(s, '#vs', 'created in ca-central')
    },
  },
  {
    say: 'The volume is attached to that worker, formatted once because it is empty, and mounted into the silo.',
    cmd: 'kvo describe silo db -n shop',
    out: [
      'Volumes:',
      '  NAME  CLASS         SIZE  MOUNT                      WHERE                STATE',
      '  data  linode-block  20Gi  /var/lib/postgresql/data   ca-central #1234567  mounted on hv2',
    ],
    draw: (s) => {
      cls(s, '#vol', 'on', 'warn')
      cls(s, '#s1', 'on', 'warn')
      on(s, '#hv2', '#a1')
      text(s, '#vs', '#1234567 · mounted on hv2')
      text(s, '#m1', '/var/lib/postgresql/data')
    },
    hold: 2600,
  },
  {
    say: 'Move the silo to another Linode in the region. The old worker stops it and unmounts the volume, then Kevaso detaches it.',
    cmd: 'kvo move silo db -n shop --to hv3 --recreate',
    out: ['silo/db: moving to hv3 as a fresh copy from its image; hv2 stops it first'],
    draw: (s) => {
      off(s, '#hv2', '#a1')
      cls(s, '#s1', 'ghost', 'on')
      cls(s, '#s1t', 'hide')
      text(s, '#m1', '')
      cls(s, '#vol', 'warn', 'on')
      text(s, '#vs', 'detaching from hv2')
      cls(s, '#s2', 'warn', 'ghost')
      cls(s, '#s2t', '', 'hide')
    },
    hold: 2400,
  },
  {
    say: 'The same volume attaches to hv3 with its files. It is not formatted again. MOVABLE for this silo says yes: within region ca-central (its volumes).',
    draw: (s) => {
      cls(s, '#vol', 'on', 'warn')
      cls(s, '#s2', 'on', 'warn')
      on(s, '#hv3', '#a2')
      text(s, '#vs', '#1234567 · mounted on hv3')
      text(s, '#m2', '/var/lib/postgresql/data')
    },
    hold: 2800,
  },
  {
    say: 'Deleting the silo leaves the volume: it is the claim\'s. Kevaso waits for the unmount and detaches it, and the next silo naming the claim gets it.',
    cmd: 'kvo delete silo db -n shop',
    out: ['silo/db deleted'],
    draw: (s) => {
      off(s, '#hv3', '#a2')
      cls(s, '#s2', 'ghost', 'on')
      cls(s, '#s2t', 'hide')
      text(s, '#m2', '')
      cls(s, '#vol', 'ghost', 'on')
      text(s, '#vs', 'detached, kept with its claim')
    },
    hold: 3000,
  },
]

export const linodeVolumes: Lesson = {
  id: 'providers/linode-volumes',
  title: 'Volumes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · Linode</span>
      <h1>Volumes on <span class="grad">Block Storage</span></h1>
      <p class="lead">The storage class <code>linode-block</code> gives a silo a Linode Block Storage volume. The volume
      lives in one region, so the silo can move between your Linodes there and keep its files.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="ask"><span class="step">1</span>Ask for one</h2>
      <pre><span class="k">kind</span>: VolumeClaim
<span class="k">metadata</span>: { name: pg-data, namespace: payments }
<span class="k">spec</span>: { <span class="hl">class: linode-block</span>, size: 20Gi }
---
<span class="k">kind</span>: Silo
<span class="k">spec</span>:
  runtime: docker
  volumes:
    - { name: data, claim: pg-data, mountPath: /var/lib/postgresql/data }</pre>
      <p>You never create, attach or format the volume yourself. Kevaso makes it when the first silo using the claim is
      placed, in that Linode's region, and keeps it with the claim: deleting the silo leaves it. The
      <a href="#/providers/storage-classes">StorageClass</a> <code>linode-block</code> is the one applied when the
      <a href="#/providers/linode-install">provider was installed</a>: provider <code>linode</code>, driver
      <code>linode-block</code>, no parameters:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: StorageClass
<span class="k">metadata</span>: { name: linode-block }
<span class="k">spec</span>:
  provider: linode
  driver: linode-block
  <span class="hl">allowVolumeExpansion: true</span>   <span class="cm"># a claim may grow</span></pre>

      <h2 id="watch"><span class="step">2</span>Watch it follow the silo</h2>
      ${labHTML('lab-linode-volumes', 'One volume, one region, two workers', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The provider's controller side asked Linode for the volume and attached it. The worker formatted it once and
      mounted it. On the move, the worker let go first, and the same volume was attached to the next Linode.</p></div>

      <h2 id="limits"><span class="step">3</span>What to know</h2>
      <div class="table"><table>
        <tr><th>Rule</th><th>Detail</th></tr>
        <tr><td>Size</td><td>10 GiB at least. That is Linode's minimum.</td></tr>
        <tr><td>Growing</td><td>Raise the claim's <code>size</code>. The class must say <code>allowVolumeExpansion: true</code>, as <code>linode-block</code> does. Linode resizes the volume, attached or not. The worker it is attached to grows its file system with the silo running, or the next one to mount it does. The claim says <code>Bound, resizing 20Gi→40Gi</code> until both are done. Linode never shrinks a volume.</td></tr>
        <tr><td>Region</td><td>The volume can't leave its region. The silo stays on your Linodes there.</td></tr>
        <tr><td>Format</td><td>Once, and only when the volume is empty.</td></tr>
        <tr><td>Lifetime</td><td>The claim's: kept when the silo restarts, moves or is deleted. Deleting the claim follows the class's <code>reclaimPolicy</code>.</td></tr>
        <tr><td>Mixed classes</td><td>A silo can mix classes. The narrowest one decides where it can go.</td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">A detach can take minutes</strong>
      <p>Linode sometimes takes minutes to detach a volume. Kevaso keeps asking, and the volume's
      <code>STATE</code> says <code>detaching from hv2</code> meanwhile.</p></div>

      <p>For a volume that follows a silo to any host, in any region, see
      <a href="#/providers/juicefs-volumes">JuiceFS volumes</a>. Next:
      <a href="#/providers/linode-nodebalancers">NodeBalancers</a>.</p>`
    return runLab(root, 'lab-linode-volumes', beats)
  },
}
