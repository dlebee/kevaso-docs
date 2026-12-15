import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A replicated volume: the bucket holds its data, a copy of its metadata and a lease. Worker hv2 holds the lease and mounts the volume. When hv2 dies, hv3 waits until nobody renews the lease, takes it, restores the metadata from the bucket and mounts the volume. When hv2 comes back, the lease is hv3's and hv2 writes nothing.">
  <g class="box" id="bk"><rect x="220" y="14" width="280" height="80" rx="12"/></g>
  <text x="360" y="36" text-anchor="middle" class="label">the bucket</text>
  <text x="360" y="54" text-anchor="middle" class="tiny">data · metadata copy, every second</text>
  <text x="360" y="74" text-anchor="middle" class="tiny" id="ls">lease: nobody</text>
  <path class="wire" id="a1" d="M300 94 C 300 112 179 106 179 124"/>
  <path class="wire" id="a2" d="M420 94 C 420 112 541 106 541 124"/>
  <g class="box" id="hv2"><rect x="14" y="124" width="330" height="112" rx="12"/></g>
  <text x="28" y="146" class="sub">worker hv2</text>
  <text x="330" y="146" text-anchor="end" class="tiny" id="h2s">juicefs node side</text>
  <g class="box ghost" id="s1"><rect x="44" y="158" width="270" height="60" rx="9"/></g>
  <text x="179" y="182" text-anchor="middle" class="label hide" id="s1t">silo cache-1</text>
  <text x="179" y="202" text-anchor="middle" class="tiny" id="m1"></text>
  <g class="box" id="hv3"><rect x="376" y="124" width="330" height="112" rx="12"/></g>
  <text x="390" y="146" class="sub">worker hv3</text>
  <text x="692" y="146" text-anchor="end" class="tiny">juicefs node side</text>
  <g class="box ghost" id="s2"><rect x="406" y="158" width="270" height="60" rx="9"/></g>
  <text x="541" y="182" text-anchor="middle" class="label hide" id="s2t">silo cache-1</text>
  <text x="541" y="202" text-anchor="middle" class="tiny" id="m2"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The silo starts on hv2. Its node side takes the volume\'s lease in the bucket, makes the file system, and mounts it. The metadata goes to the bucket every second.',
    cmd: 'kvo apply -f cache-1.yaml',
    out: ['ok:volumeclaim/cache-1-data created', 'ok:silo/cache-1 created'],
    draw: (s) => {
      on(s, '#bk', '#hv2', '#a1')
      text(s, '#ls', 'lease: hv2, renewed every 2.5 s')
      cls(s, '#s1', 'on', 'ghost')
      cls(s, '#s1t', '', 'hide')
      text(s, '#m1', '/data: mounted, metadata copied out')
    },
    hold: 2600,
  },
  {
    say: 'hv2 dies. Kevaso starts no second copy while hv2 might still be running. Once you know it is off, move the silo yourself.',
    cmd: 'kvo move silo cache-1 -n tools --to hv3 --recreate --confirm-fenced',
    out: ['silo/cache-1: moving to hv3 as a fresh copy from its image'],
    draw: (s) => {
      off(s, '#hv2', '#a1')
      cls(s, '#s1', 'bad', 'on')
      text(s, '#m1', 'host lost')
      text(s, '#h2s', 'down')
      text(s, '#ls', 'lease: hv2, not renewed')
      cls(s, '#s2', 'warn', 'ghost')
      cls(s, '#s2t', '', 'hide')
      text(s, '#m2', 'waiting for the lease (20 s)')
    },
    hold: 2600,
  },
  {
    say: 'Nobody renewed the lease for 20 seconds, so hv3 takes it, restores the metadata from the bucket and mounts the volume. About the last second of writes on hv2 is gone.',
    cmd: 'kvo get silos -n tools -o wide',
    out: [
      'NAME      RUNTIME   PHASE     READY   HOST   SILO IP     SILO IPV6   MOVABLE           ON-CP-LOSS   AGE',
      'cache-1   docker    Running   yes     hv3    10.64.3.2   -           yes: any worker   -            9m',
    ],
    draw: (s) => {
      cls(s, '#s2', 'on', 'warn')
      on(s, '#hv3', '#a2')
      text(s, '#ls', 'lease: hv3, renewed every 2.5 s')
      text(s, '#m2', '/data: restored from the bucket')
    },
    hold: 3000,
  },
  {
    say: 'hv2 comes back. Its copy of the silo is removed, and the lease is hv3\'s, so hv2 never writes to the volume again.',
    draw: (s) => {
      on(s, '#hv2')
      text(s, '#h2s', 'back: writes nothing')
      cls(s, '#s1', 'ghost', 'bad')
      cls(s, '#s1t', 'hide')
      text(s, '#m1', '')
    },
    hold: 3400,
  },
]

export const juicefsReplicated: Lesson = {
  id: 'providers/juicefs-replicated',
  title: 'Volumes with no metadata server',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · JuiceFS</span>
      <h1>Volumes with <span class="grad">no metadata server</span></h1>
      <p class="lead">The <code>juicefs-replicated</code> driver needs only a bucket. Each volume keeps its metadata on the
      worker that mounts it and copies it to the bucket every second. You run no database, and the silo can still move
      to any worker. The price: when a worker dies, it loses about its last second of writes.</p>
      <p><span class="who">runs as <b>a cluster admin</b>, then <b>you</b> · <code>kvo</code></span></p>

      <h2 id="pick"><span class="step">1</span>Which JuiceFS driver</h2>
      <div class="table"><table>
        <tr><th></th><th><code>juicefs</code></th><th><code>juicefs-replicated</code></th></tr>
        <tr><td>Metadata</td><td>A database you run (Postgres, Redis), which every worker must reach</td><td>A file on the worker that mounts the volume, copied to the bucket every second</td></tr>
        <tr><td>To run besides the bucket</td><td>The database, kept up: while it's down, every volume of the class stalls</td><td>Nothing</td></tr>
        <tr><td>When a worker dies</td><td>Nothing written is lost</td><td>The writes of about its last second are lost, up to a few seconds on a far bucket</td></tr>
        <tr><td>A planned move</td><td>Nothing lost</td><td>Nothing lost: the old worker copies out the last changes first</td></tr>
        <tr><td>Good for</td><td>Any data</td><td>Caches, build trees, work you can redo, a database with its own backups or replication</td></tr>
      </table></div>

      <h2 id="class"><span class="step">2</span>The class</h2>
      <p>A cluster admin installs the JuiceFS provider (see <a href="#/providers/juicefs-install">Install the provider</a>),
      makes sure <code>litestream</code> is on every worker's PATH next to <code>juicefs</code>, and makes a Secret with the
      bucket's key pair:</p>
      <pre>kvo create secret juicefs-replicated -n kevaso-system --from-file access-key=access-key.txt --from-file secret-key=secret-key.txt</pre>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: StorageClass
<span class="k">metadata</span>: { name: replicated }
<span class="k">spec</span>:
  provider: juicefs
  <span class="hl">driver: juicefs-replicated</span>
  allowVolumeExpansion: true
  parameters:
    bucket: https://objects.example.com/kevaso-volumes   <span class="cm"># https://ENDPOINT/BUCKET</span>
    region: us-east-1                                    <span class="cm"># the bucket's signing region</span>
  secretRef: { name: juicefs-replicated }</pre>
      <div class="table"><table>
        <tr><th>Parameter</th><th></th></tr>
        <tr><td><code>bucket</code></td><td>The bucket's address, as <code>https://ENDPOINT/BUCKET</code>. Required</td></tr>
        <tr><td><code>region</code></td><td>The region the bucket signs requests for. Default <code>us-east-1</code></td></tr>
        <tr><td><code>trashDays</code></td><td>How long deleted files stay in JuiceFS's trash. Default 1, and never 0: a restored volume may still need data deleted just before the worker died</td></tr>
        <tr><td><code>cacheSizeMiB</code></td><td>The worker's local cache for the volume</td></tr>
      </table></div>
      <div class="callout warn"><strong class="t">The bucket must support conditional writes</strong>
      <p>Each volume's lease is an object written only if it hasn't changed since it was read. Amazon S3 and
      Cloudflare R2 document these writes, and OVHcloud Object Storage was tested with them. Before it puts a volume in
      a bucket, the provider checks this and refuses a bucket that doesn't.</p></div>

      <h2 id="use"><span class="step">3</span>Use it</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: VolumeClaim
<span class="k">metadata</span>: { name: cache-1-data, namespace: tools }
<span class="k">spec</span>: { <span class="hl">class: replicated</span>, size: 20Gi }
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: cache-1, namespace: tools }
<span class="k">spec</span>:
  runtime: docker
  container: { image: ghcr.io/example/cache:2.1 }
  volumes:
    - { name: data, claim: cache-1-data, mountPath: /data }
  availability: { onHostLoss: Recreate }</pre>
      <p>The <code>size</code> is the volume's capacity: writes past it fail. A bigger size reaches the worker within 30 seconds.</p>

      <h2 id="loss"><span class="step">4</span>When a worker dies</h2>
      ${labHTML('lab-juicefs-replicated', 'One writer at a time, through the bucket', svg, beats)}
      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Only one worker can write a volume at a time, and the bucket alone decides which, so it still holds if the control plane
      is down or wrong. The worker that mounts a volume renews its <strong>lease</strong>, an object in the bucket,
      every 2.5 seconds. Another worker takes the lease only after nobody renewed it for 20 seconds. A worker that can't
      renew its lease for 10 seconds, because it is cut off from the bucket, stops the volume itself: the silo gets I/O
      errors, and nothing more from that worker reaches the bucket. Then the next worker restores the metadata
      from the bucket, about a second's work.</p></div>
      <p><strong>What is lost:</strong> the writes the dead worker acknowledged in about its last second, up to about 3
      seconds when the bucket is far or slow. Older writes come back whole. A file being written at that moment can come
      back empty. Moving the silo yourself while its worker is up loses nothing.</p>

      <h2 id="cost"><span class="step">5</span>What it costs the bucket</h2>
      <p>A volume writes small objects to the bucket all the time: about 4,600 a day when idle and about one a second when
      busy. Its metadata copy stays small next to its data. On a bucket that bills no requests that's free. On one
      that bills them, it's about $1 per idle volume a month, and $16 to $18 for a busy one.</p>

      <h2 id="not"><span class="step">6</span>What isn't handled</h2>
      <div class="table"><table>
        <tr><th>Case</th><th>Today</th></tr>
        <tr><td>Moving a container silo after its worker died</td><td>Yours to do, with <code>--confirm-fenced</code>, once you know the worker is off. If you are wrong, the lease still keeps that worker from writing</td></tr>
        <tr><td>One volume shared by several silos</td><td>Not possible: one worker writes a volume at a time</td></tr>
        <tr><td>Changing a volume's driver</td><td>Not possible: make a new volume and copy the data</td></tr>
      </table></div>

      <p>Back to <a href="#/providers/juicefs-volumes">volumes that follow a silo</a>, or to
      <a href="#/providers/storage-classes">storage classes</a>.</p>`
    return runLab(root, 'lab-juicefs-replicated', beats)
  },
}
