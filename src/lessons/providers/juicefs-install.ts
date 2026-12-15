import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="Secrets in kevaso-system hold the bucket's keys and the database's password, and a StorageClass references them. The juicefs controller side on worker hv1 and the node side on each worker get the class's parameters, secrets in place, with every call, and reach the bucket and the metadata database.">
  <g class="box ghost" id="sec"><rect x="14" y="14" width="200" height="96" rx="12"/></g>
  <text x="28" y="36" class="sub">Secrets</text>
  <text x="28" y="58" class="tiny">s3: access-key, secret-key</text>
  <text x="28" y="76" class="tiny">juicefs-postgres: password</text>
  <text x="28" y="94" class="tiny">in kevaso-system</text>
  <path class="wire" id="w-sc" d="M114 110 L114 140"/>
  <g class="box ghost" id="cls"><rect x="14" y="140" width="200" height="96" rx="12"/></g>
  <text x="28" y="162" class="sub">StorageClass</text>
  <text x="28" y="186" class="label">juicefs</text>
  <text x="28" y="208" class="tiny">data, metadata: secretRefs</text>
  <path class="wire" id="c1" d="M214 170 C 232 170 232 62 250 62"/>
  <path class="wire" id="c2" d="M214 196 L250 196"/>
  <g class="box" id="h1"><rect x="250" y="14" width="220" height="96" rx="12"/></g>
  <text x="264" y="36" class="sub">worker hv1</text>
  <text x="264" y="62" class="tiny" id="h1a"></text>
  <text x="264" y="80" class="tiny" id="h1b"></text>
  <text x="264" y="100" class="phase" id="h1p"></text>
  <g class="box" id="h2"><rect x="250" y="140" width="220" height="96" rx="12"/></g>
  <text x="264" y="162" class="sub">worker hv2</text>
  <text x="264" y="188" class="tiny" id="h2a"></text>
  <text x="264" y="226" class="phase" id="h2p"></text>
  <path class="wire" id="b1" d="M470 52 L530 52"/>
  <path class="wire" id="d1" d="M470 80 C 500 80 500 170 530 170"/>
  <path class="wire" id="b2" d="M470 180 C 500 180 500 80 530 80"/>
  <path class="wire" id="d2" d="M470 206 L530 206"/>
  <g class="box" id="bkt"><rect x="530" y="14" width="176" height="96" rx="12"/></g>
  <text x="618" y="58" text-anchor="middle" class="label">bucket</text>
  <text x="618" y="78" text-anchor="middle" class="tiny">the volumes' data</text>
  <g class="box" id="db"><rect x="530" y="140" width="176" height="96" rx="12"/></g>
  <text x="618" y="184" text-anchor="middle" class="label">metadata database</text>
  <text x="618" y="204" text-anchor="middle" class="tiny">Postgres</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Store the credentials as Secrets in kevaso-system: the bucket\'s key pair, and the database\'s password.',
    cmd: 'kvo create secret s3 -n kevaso-system --from-file access-key=access-key.txt --from-file secret-key=secret-key.txt',
    out: ['ok:secret/s3 created (version 1, keys access-key, secret-key)'],
    draw: (s) => cls(s, '#sec', 'on', 'ghost'),
  },
  {
    say: 'Apply the Provider and its StorageClass, one file. The class says where the data and the metadata are, and references the Secrets.',
    cmd: 'kvo apply -f kevaso-provider-juicefs/bin/provider.yaml',
    out: ['ok:provider/juicefs created', 'ok:storageclass/juicefs created'],
    draw: (s) => {
      cls(s, '#cls', 'on', 'ghost')
      on(s, '#w-sc')
      cls(s, '#h1, #h2', 'warn')
      text(s, '#h1p', 'Fetching')
      text(s, '#h2p', 'Fetching')
    },
  },
  {
    say: 'Every worker runs the node side. One runs the controller side: it formats the class\'s file system once, and makes and removes volumes\' folders.',
    draw: (s) => {
      cls(s, '#h1', 'on', 'warn')
      on(s, '#c1', '#b1', '#d1')
      text(s, '#h1a', 'controller side')
      text(s, '#h1b', 'node side')
      text(s, '#h1p', 'Running')
    },
    hold: 2400,
  },
  {
    say: 'A worker whose node side registered lists the driver. Silos with volumes of the class go only to such workers.',
    cmd: 'kvo get host hv2 -o yaml',
    out: ['status:', '  mountDrivers:', '    - juicefs/juicefs'],
    draw: (s) => {
      cls(s, '#h2', 'on', 'warn')
      on(s, '#c2', '#b2', '#d2')
      text(s, '#h2a', 'node side')
      text(s, '#h2p', 'Running')
    },
    hold: 3200,
  },
]

const repSvg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A replicated volume: the bucket holds its data, a copy of its metadata and a lease. Worker hv2 holds the lease and mounts the volume. When hv2 dies, hv3 waits until nobody renews the lease, takes it, restores the metadata from the bucket and mounts the volume. When hv2 comes back, the lease is hv3's and hv2 writes nothing.">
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

const repBeats: Beat[] = [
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

export const juicefsInstall: Lesson = {
  id: 'providers/juicefs-install',
  title: 'The provider and its classes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · JuiceFS</span>
      <h1>The <span class="grad">JuiceFS</span> provider</h1>
      <p class="lead">JuiceFS keeps a volume's data in a bucket and its metadata somewhere every worker can get it, so
      any worker can mount the volume and the silo can move anywhere. The metadata lives in one of two places: a
      <strong>Postgres</strong> database you run, or <strong>replicated</strong> to the bucket itself, with no server
      at all. You apply one Provider, and a StorageClass for each kind you want.</p>
      <p><span class="who">runs as <b>a cluster admin</b> · <code>kvo</code></span></p>

      <h2 id="pick"><span class="step">1</span>Postgres or replicated</h2>
      <div class="table"><table>
        <tr><th></th><th>Postgres</th><th>Replicated</th></tr>
        <tr><td>Metadata</td><td>A database you run, which every worker must reach</td><td>A file on the worker that mounts the volume, copied to the bucket every second</td></tr>
        <tr><td>To run besides the bucket</td><td>The database, kept up: while it's down, every volume of the class stalls</td><td>Nothing</td></tr>
        <tr><td>When a worker dies</td><td>Nothing written is lost</td><td>The writes of about its last second are lost, up to a few seconds on a far bucket</td></tr>
        <tr><td>A planned move</td><td>Nothing lost</td><td>Nothing lost: the old worker copies out the last changes first</td></tr>
        <tr><td>A class is</td><td>One JuiceFS file system, a folder per volume</td><td>A file system per volume</td></tr>
        <tr><td>Good for</td><td>Any data</td><td>Caches, build trees, work you can redo, a database with its own backups or replication</td></tr>
      </table></div>

      <h2 id="before"><span class="step">2</span>Bring what each needs</h2>
      <div class="table"><table>
        <tr><th>Thing</th><th>For</th><th>What it must be</th></tr>
        <tr><td>A <strong>bucket</strong></td><td>Both</td><td>An S3 bucket, with its access key and secret key. For replicated, one that supports conditional writes (below)</td></tr>
        <tr><td>The <code>juicefs</code> program</td><td>Both</td><td>Version 1.4 or later, on the PATH of every worker</td></tr>
        <tr><td>A <strong>Postgres database</strong></td><td>Postgres</td><td>Reachable from every worker. Kevaso doesn't run it for you</td></tr>
        <tr><td>The <code>litestream</code> program</td><td>Replicated</td><td>Version 0.5 or later, on the PATH of every worker</td></tr>
      </table></div>

      <h2 id="build"><span class="step">3</span>Build it and serve it</h2>
      <p>Serve <code>bin/</code> where every worker can fetch it. <code>make</code> writes the Provider with those URLs
      and the binaries' sha256s:</p>
      <pre>git clone https://github.com/dlebee/kevaso-provider-juicefs
cd kevaso-provider-juicefs
make provider.yaml BASE_URL=https://downloads.example.com/juicefs</pre>
      <p>That writes <code>bin/provider.yaml</code>: the Provider, then an example StorageClass of each kind. Set
      their bucket and database to yours.</p>

      <h2 id="class"><span class="step">4</span>The class</h2>
      <p>Every class says where the data is (<code>data</code>) and where the metadata is (<code>metadata</code>:
      exactly one of <code>postgres</code> or <code>replicated</code>). Secrets are
      <a href="#/providers/storage-classes">secretRefs</a>: a key of a Secret in <code>kevaso-system</code>.</p>
      <h3>Postgres</h3>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: StorageClass
<span class="k">metadata</span>: { name: juicefs }
<span class="k">spec</span>:
  provider: juicefs
  driver: juicefs
  allowVolumeExpansion: true      <span class="cm"># a claim may grow</span>
  parameters:
    data:
      bucket: https://objects.example.com/kevaso-volumes
      accessKey: { secretRef: { name: s3, key: access-key } }
      secretKey: { secretRef: { name: s3, key: secret-key } }
      cacheSizeMiB: 10240
    metadata:
      <span class="hl">postgres:</span>
        url: postgres://juicefs@10.63.0.1:5432/juicefs   <span class="cm"># no password here</span>
        password: { secretRef: { name: juicefs-postgres, key: password } }
        fileSystem: kevaso</pre>
      <h3>Replicated</h3>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: StorageClass
<span class="k">metadata</span>: { name: replicated }
<span class="k">spec</span>:
  provider: juicefs
  driver: juicefs
  allowVolumeExpansion: true
  parameters:
    data:
      bucket: https://objects.example.com/kevaso-volumes   <span class="cm"># https://ENDPOINT/BUCKET</span>
      region: us-east-1
      accessKey: { secretRef: { name: s3, key: access-key } }
      secretKey: { secretRef: { name: s3, key: secret-key } }
    metadata:
      <span class="hl">replicated:</span>
        trashDays: 1</pre>
      <div class="table"><table>
        <tr><th>Parameter</th><th>Means</th><th>Default</th></tr>
        <tr><td><code>data.bucket</code></td><td>The bucket's address. For replicated, <code>https://ENDPOINT/BUCKET</code> with nothing after the bucket</td><td>required</td></tr>
        <tr><td><code>data.region</code></td><td>The region the bucket signs requests for</td><td>Postgres: JuiceFS finds it. Replicated: <code>us-east-1</code></td></tr>
        <tr><td><code>data.accessKey</code>, <code>data.secretKey</code></td><td>The bucket's key pair, as secretRefs</td><td></td></tr>
        <tr><td><code>data.cacheSizeMiB</code></td><td>The node side's local cache, in MiB</td><td>JuiceFS's own</td></tr>
        <tr><td><code>metadata.postgres.url</code></td><td>The database, <code>postgres://USER@HOST:PORT/DATABASE</code>. A URL with a password in it is refused</td><td>required</td></tr>
        <tr><td><code>metadata.postgres.password</code></td><td>Its password, as a secretRef</td><td></td></tr>
        <tr><td><code>metadata.postgres.fileSystem</code></td><td>The JuiceFS file system's name. For a second file system, apply a second class with its own database</td><td><code>kevaso</code></td></tr>
        <tr><td><code>metadata.replicated.trashDays</code></td><td>How long deleted files stay in JuiceFS's trash. Never 0: a restored volume may still need data deleted just before its worker died</td><td>1</td></tr>
      </table></div>
      <p>An unknown parameter is refused, and so is a class with both or neither of <code>postgres</code> and
      <code>replicated</code>.</p>
      <div class="callout warn"><strong class="t">Replicated needs a bucket with conditional writes</strong>
      <p>Each replicated volume's lease is an object written only if it hasn't changed since it was read. Amazon S3
      and Cloudflare R2 document these writes, and OVHcloud Object Storage was tested with them. Before it puts a volume
      in a bucket, the provider checks this and refuses a bucket that doesn't.</p></div>

      <h2 id="install"><span class="step">5</span>Apply it</h2>
      ${labHTML('lab-juicefs-install', 'Secrets, a class, two sides', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The Provider has no secret of its own. Each call to either side carries the class's parameters, with each
      secretRef replaced by its value. The values reach <code>juicefs</code> and <code>litestream</code> through their
      environment, never their command line, and never reach a silo.</p></div>

      <h2 id="replicated"><span class="step">6</span>Replicated: when a worker dies</h2>
      ${labHTML('lab-juicefs-replicated', 'One writer at a time, through the bucket', repSvg, repBeats)}
      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Only one worker can write a volume at a time, and the bucket alone decides which, so it still holds if the
      control plane is down or wrong. The worker that mounts a volume renews its <strong>lease</strong>, an object in
      the bucket, every 2.5 seconds. Another worker takes the lease only after nobody renewed it for 20 seconds. A
      worker that can't renew its lease for 10 seconds, because it is cut off from the bucket, stops the volume
      itself: the silo gets I/O errors, and nothing more from that worker reaches the bucket. Then the next worker
      restores the metadata from the bucket, about a second's work.</p></div>
      <p><strong>What is lost:</strong> the writes the dead worker acknowledged in about its last second, up to about 3
      seconds when the bucket is far or slow. Older writes come back whole. A file being written at that moment can
      come back empty. Moving the silo yourself while its worker is up loses nothing.</p>
      <p><strong>What it costs the bucket:</strong> a replicated volume writes small objects all the time: about 4,600 a
      day when idle and about one a second when busy. That's free on a bucket that bills no requests. On one that
      bills them, it's about $1 per idle volume a month, and $16 to $18 for a busy one.</p>

      <h2 id="needs"><span class="step">7</span>What each side is given</h2>
      <div class="table"><table>
        <tr><th>Side</th><th><code>needs</code> in <code>provider.yaml</code></th></tr>
        <tr><td>controller</td><td>Root, <code>CAP_SYS_ADMIN</code> only, <code>/dev/fuse</code> only, its own mount namespace, writes only <code>/var/lib/kevaso-provider-juicefs</code></td></tr>
        <tr><td>node</td><td>Root, <code>CAP_SYS_ADMIN</code> only, <code>/dev/fuse</code> only, and <code>hostMounts</code>: its mounts are the host's, so kevasod, the container runtimes and virtiofsd see them</td></tr>
      </table></div>
      <p>Both sides run as <code>runtime: process</code>: a hardened systemd unit on the host.
      <code>kvo get hostdaemons</code> shows each side on each worker, and its state.</p>
      <p>Its <code>config</code> is optional: <code>stateDir</code>, <code>volumesDir</code>, <code>juicefsBinary</code>
      and <code>litestreamBinary</code>.</p>

      <div class="callout warn"><strong class="t">A class is one trust domain</strong>
      <p>Root on any worker that runs the node side can read, change and delete every volume of the class, in the
      whole cluster. Put on one class only silos whose hosts you trust with each other's data.</p></div>

      <div class="callout warn"><strong class="t">Postgres: look after the database</strong>
      <p>While it is down, calls into the volumes wait. After about 40 seconds of retries they fail with an I/O error
      until it is back. The silo isn't marked failed: its <code>VolumesResponding</code> condition says
      <code>NotAnswering</code> while calls wait and <code>Failing</code> once they fail.</p></div>

      <div class="table"><table>
        <tr><th>Replicated: case</th><th>Today</th></tr>
        <tr><td>Moving a container silo after its worker died</td><td>Yours to do, with <code>--confirm-fenced</code>, once you know the worker is off. If you are wrong, the lease still keeps that worker from writing</td></tr>
        <tr><td>One volume shared by several silos</td><td>Not possible: one worker writes a volume at a time</td></tr>
        <tr><td>Changing a class between Postgres and replicated</td><td>Not possible: make a new class and volume, and copy the data</td></tr>
      </table></div>

      <p>Next: <a href="#/providers/juicefs-volumes">volumes that follow a silo</a>.</p>`
    const stopInstall = runLab(root, 'lab-juicefs-install', beats)
    const stopReplicated = runLab(root, 'lab-juicefs-replicated', repBeats)
    return () => {
      stopInstall()
      stopReplicated()
    }
  },
}
