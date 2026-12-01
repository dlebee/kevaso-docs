import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

/** One table line, padded the way kvo pads its columns. */
const row = (widths: number[], ...cells: string[]) => cells.map((c, i) => c.padEnd(widths[i] ?? 0)).join('').trimEnd()
const W = [13, 10, 10, 8, 7]

const inst = (i: number, x: number, y: number) => `
  <g class="box ghost" id="i${i}"><rect x="${x}" y="${y}" width="150" height="84" rx="12"/>
    <text x="${x + 75}" y="${y + 36}" text-anchor="middle" class="label">api-pool-${i}</text>
  </g>
  <text x="${x + 75}" y="${y + 60}" text-anchor="middle" class="phase" id="p${i}"></text>`

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="The SiloSet api-pool makes three silos from one template, grows to five, then shrinks back to three.">
  <g class="box" id="set"><rect x="14" y="60" width="190" height="110" rx="12"/></g>
  <text x="109" y="100" text-anchor="middle" class="label">SiloSet api-pool</text>
  <text x="109" y="122" text-anchor="middle" class="sub" id="want">instances: 3</text>
  <text x="109" y="146" text-anchor="middle" class="tiny">one template</text>
  <path class="wire" id="w" d="M204 115 L232 115"/>
  ${inst(0, 232, 20)}${inst(1, 392, 20)}${inst(2, 552, 20)}${inst(3, 232, 124)}${inst(4, 392, 124)}
</svg>`

const beats: Beat[] = [
  {
    say: 'You apply one SiloSet. It makes three silos from its template, named api-pool-0 to api-pool-2.',
    cmd: 'kvo apply -f api-pool.yaml',
    out: ['ok:siloset/api-pool created'],
    draw: (s) => {
      on(s, '#set', '#w')
      cls(s, '#i0, #i1, #i2', 'warn', 'ghost')
      text(s, '#p0, #p1, #p2', 'Starting')
    },
  },
  {
    say: 'Each instance is a normal silo, with its own disk and its own volumes.',
    cmd: 'kvo get silos -n payments',
    out: [
      row(W, 'NAME', 'RUNTIME', 'PHASE', 'READY', 'HOST', 'AGE'),
      row(W, 'api-pool-0', 'docker', 'Running', 'yes', 'hv1', '2m'),
      row(W, 'api-pool-1', 'docker', 'Running', 'yes', 'hv2', '2m'),
      row(W, 'api-pool-2', 'docker', 'Running', 'yes', 'hv1', '2m'),
    ],
    draw: (s) => {
      cls(s, '#i0, #i1, #i2', 'on', 'warn')
      text(s, '#p0, #p1, #p2', 'Running')
    },
  },
  {
    say: 'Grow the set. Two more instances are made from the same template.',
    cmd: 'kvo scale siloset api-pool --instances 5 -n payments',
    out: ['ok:siloset/api-pool scaled to 5'],
    draw: (s) => {
      text(s, '#want', 'instances: 5')
      cls(s, '#i3, #i4', 'warn', 'ghost')
      text(s, '#p3, #p4', 'Starting')
    },
  },
  {
    say: 'The first three were never touched.',
    draw: (s) => {
      cls(s, '#i3, #i4', 'on', 'warn')
      text(s, '#p3, #p4', 'Running')
    },
    hold: 1400,
  },
  {
    say: 'Shrinking deletes instances and their disks, so kvo names them first and changes nothing.',
    cmd: 'kvo scale siloset api-pool --instances 3 -n payments',
    out: ['err:kvo: scaling api-pool to 3 deletes api-pool-4, api-pool-3 and their disks; run again with --yes to go ahead (kvo protect silo NAME keeps one)'],
    draw: (s) => {
      cls(s, '#i3, #i4', 'warn', 'on')
      text(s, '#p3, #p4', 'would be deleted')
    },
    hold: 2400,
  },
  {
    say: 'Say yes, and the newest two go, with their disks.',
    cmd: 'kvo scale siloset api-pool --instances 3 --yes -n payments',
    out: ['ok:siloset/api-pool scaled to 3'],
    draw: (s) => {
      text(s, '#want', 'instances: 3')
      cls(s, '#i3, #i4', 'ghost', 'warn')
      text(s, '#p3, #p4', '')
    },
    hold: 2400,
  },
]

export const sets: Lesson = {
  id: 'use/sets',
  title: 'Sets of silos',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1><span class="grad">Sets</span> of silos</h1>
      <p class="lead">A <strong>SiloSet</strong> is many identical silos made from one template. Each one is a normal silo
      with a stable name, its own disk and its own volumes.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="from"><span class="step">1</span>What a silo starts from</h2>
      <p>A silo, alone or in a set, names what it starts from in exactly one block. Its runtime decides which. Kevaso
      refuses the wrong block and says which one to use.</p>
      <div class="table"><table>
        <tr><th>Runtime</th><th>Block</th><th>What it names</th></tr>
        <tr><td><code>docker</code>, <code>podman</code>, <code>openshell</code>, <code>openshell-container</code></td><td><code>container:</code></td><td><code>image</code>: a registry image, used as it is</td></tr>
        <tr><td><code>cloud-hypervisor</code></td><td><code>vm:</code></td><td><code>image</code>: a VMImage's <code>NAME[:VERSION]</code>, or the built-in <code>ubuntu-24.04</code>. Or <code>disk</code>: an <code>https://</code> <code>url</code> and its <code>sha256</code></td></tr>
      </table></div>
      <p>A <strong>VMImage</strong> is a named list of disk versions in your namespace. A version never changes once
      added, so a new release is a new version. A registry tag can move: pin a container image by digest
      (<code>…@sha256:…</code>) if it must never change under you.</p>

      <h2 id="set"><span class="step">2</span>Describe the set</h2>
      <p>Save this as <code>api-pool.yaml</code>. The <code>template</code> is each instance's silo spec.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: SiloSet
<span class="k">metadata</span>: { name: api-pool, namespace: payments }
<span class="k">spec</span>:
  <span class="hl">instances: 3</span>
  spread: host                  <span class="cm"># different hosts where possible</span>
  volumeClaimTemplates: [{ name: data, spec: { class: local, size: 10Gi } }]
  <span class="hl">template:</span>
    labels: { app: api }
    runtime: docker
    container: { image: docker.io/library/python:3.12-slim }
    volumes: [{ name: data, claim: data, mountPath: /data }]
    ports: [{ name: http, port: 8080 }]</pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Meaning</th></tr>
        <tr><td><code>instances</code></td><td>How many silos the set keeps</td></tr>
        <tr><td><code>spread</code></td><td><code>host</code>, <code>zone</code> or <code>region</code>: put instances on different ones where possible</td></tr>
        <tr><td><code>standby</code></td><td>Extra instances, booted and idle. Growing uses them first</td></tr>
        <tr><td><code>upgradePolicy</code></td><td><code>Manual</code> (the default) or <code>Rolling</code> (step 4)</td></tr>
        <tr><td><code>scaleInPolicy</code></td><td>Which instances go first when shrinking: <code>NewestFirst</code> (the default) or <code>OldestFirst</code></td></tr>
        <tr><td><code>template</code></td><td>The silo spec every instance gets</td></tr>
        <tr><td><code>volumeClaimTemplates</code></td><td>A claim each instance gets its own copy of, <code>NAME-SILO</code> (here <code>data-api-pool-0</code>, …), named in the template's volumes (<code>claim: data</code>). On <code>local</code>, each instance stays on the host its data is on. The claims stay when an instance or the set goes</td></tr>
      </table></div>

      <h2 id="scale"><span class="step">3</span>Create it, grow it, shrink it</h2>
      ${labHTML('lab-sets', 'One template, three silos, then five, then three', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The set made silos named <code>api-pool-0</code>, <code>api-pool-1</code> and so on, and scaling only added or
      removed instances at the end. Nothing is replaced to heal one: if an instance breaks, its host restarts it in
      place. To keep one instance through any scale-in, run <code>kvo protect silo api-pool-0 -n payments</code>. It sets
      <code>spec.protected: true</code> on that instance, and a rollout keeps it there. <code>kvo describe silo</code>
      then says <code>Protected: yes</code>, and <code>--off</code> takes it away.</p></div>

      <div class="callout warn"><strong class="t">Scaling in deletes disks</strong>
      <p>An instance removed by a scale-in is deleted with its disk. That is why <code>kvo scale</code> lists the
      instances first and wants <code>--yes</code>.</p></div>

      <h2 id="rollout"><span class="step">4</span>Roll out a new image</h2>
      <p>The set has no image of its own. Change the template's <code>container.image</code>, <code>vm.image</code> or
      <code>vm.disk</code> and apply. An instance gets the new image by a <strong>reset</strong>: it is stopped first,
      its disk is made fresh from the image, and its name, address and volumes are kept.</p>
      <div class="table"><table>
        <tr><th><code>upgradePolicy</code></th><th>What happens</th></tr>
        <tr><td><code>Manual</code> (default)</td><td>New instances get the new image. An existing one gets it when you run <code>kvo reset silo api-pool-1 -n payments</code></td></tr>
        <tr><td><code>Rolling</code></td><td>Instances are reset onto it a few at a time. By default at most one is down at a time</td></tr>
      </table></div>
      <p><code>kvo reset siloset api-pool --rolling -n payments</code> resets every instance onto the current image,
      whatever the policy. <code>kvo describe siloset api-pool -n payments</code> shows how many are ready.</p>
      <p><code>kvo restart siloset api-pool --rolling -n payments</code> restarts every instance where it is, one at a
      time, each on its own disk: nothing is made afresh. <code>kvo restart silo api-pool-1 -n payments</code> restarts
      one.</p>

      <h2 id="grow-claims"><span class="step">5</span>Grow every instance's volume</h2>
      <p>Raise a <code>volumeClaimTemplates</code> entry's <code>size</code> and apply. Where the class allows a claim
      to grow (<code>allowVolumeExpansion: true</code>), every existing instance's claim grows with it, and new
      instances get the new size. The instances keep running and nothing is made again. Each claim grows as in
      <a href="#/use/volumes">Volumes</a>: on a microVM, once you restart it, which
      <code>kvo restart siloset api-pool --rolling -n payments</code> does for all of them.</p>
      <pre>  volumeClaimTemplates: [{ name: data, spec: { class: local, <span class="hl">size: 20Gi</span> } }]   <span class="cm"># was 10Gi</span></pre>
      <p>Kubernetes keeps a StatefulSet's claims as they were made. Kevaso grows them, on purpose. A claim you already
      grew by hand past the template's size keeps its size.</p>

      <div class="callout warn"><strong class="t">What a template refuses</strong>
      <p><code>volumeClaimTemplate data: its size can only grow (20Gi to 10Gi): a Volume never shrinks</code>.</p>
      <p><code>volumeClaimTemplate data: only its size can change (its instances' claims were made on class local): add a template under another name</code>.</p>
      <p><code>SiloSet api-pool: volumeClaimTemplate data: class local doesn't allow a claim to grow (its StorageClass says allowVolumeExpansion: true when it does)</code>:
      ask your administrator to allow it.</p></div>

      <p>A reset keeps a silo on its host. Next: what it takes for a silo to move to another one.</p>`
    return runLab(root, 'lab-sets', beats)
  },
}
