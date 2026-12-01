import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A Secret in kevaso-system holds three keys and a StorageClass names it. The juicefs controller side on worker hv1 and the node side on each worker get the class's parameters and secret with every call, and reach the bucket and the metadata database.">
  <g class="box ghost" id="sec"><rect x="14" y="14" width="200" height="96" rx="12"/></g>
  <text x="28" y="36" class="sub">Secret juicefs</text>
  <text x="28" y="58" class="tiny">access-key</text>
  <text x="28" y="76" class="tiny">secret-key</text>
  <text x="28" y="94" class="tiny">meta-password</text>
  <path class="wire" id="w-sc" d="M114 110 L114 140"/>
  <g class="box ghost" id="cls"><rect x="14" y="140" width="200" height="96" rx="12"/></g>
  <text x="28" y="162" class="sub">StorageClass</text>
  <text x="28" y="186" class="label">juicefs</text>
  <text x="28" y="208" class="tiny">metadataURL, bucket</text>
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
  <text x="618" y="204" text-anchor="middle" class="tiny">Postgres or Redis</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Store the file system\'s three credentials as keys of one Secret in kevaso-system.',
    cmd: 'kvo create secret juicefs -n kevaso-system --from-file access-key=access-key.txt --from-file secret-key=secret-key.txt --from-file meta-password=meta-password.txt',
    out: ['ok:secret/juicefs created (version 1, keys access-key, meta-password, secret-key)'],
    draw: (s) => cls(s, '#sec', 'on', 'ghost'),
  },
  {
    say: 'Apply the Provider and its StorageClass, one file. The class says where the file system is and names the Secret.',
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

export const juicefsInstall: Lesson = {
  id: 'providers/juicefs-install',
  title: 'Install the provider',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · JuiceFS</span>
      <h1>Install the <span class="grad">JuiceFS</span> provider</h1>
      <p class="lead">JuiceFS keeps a volume's data in a bucket and its metadata in a database. Any host that reaches
      both can mount the volume. You apply one Provider, and one StorageClass for each file system.</p>
      <p><span class="who">runs as <b>a cluster admin</b> · <code>kvo</code></span></p>

      <h2 id="before"><span class="step">1</span>Bring three things</h2>
      <div class="table"><table>
        <tr><th>Thing</th><th>What it must be</th></tr>
        <tr><td>A <strong>bucket</strong></td><td>Any S3-compatible object store, with its access key and secret key</td></tr>
        <tr><td>A <strong>metadata database</strong></td><td>Postgres, Redis or another JuiceFS engine, that every worker can reach. Kevaso doesn't run it for you</td></tr>
        <tr><td>The <code>juicefs</code> program</td><td>Version 1.4 or later, on the PATH of every worker</td></tr>
      </table></div>

      <h2 id="build"><span class="step">2</span>Build it and serve it</h2>
      <p>Serve <code>bin/</code> where every worker can fetch it. <code>make</code> writes the Provider with those URLs
      and the binaries' sha256s:</p>
      <pre>git clone https://github.com/dlebee/kevaso-provider-juicefs
cd kevaso-provider-juicefs
make provider.yaml BASE_URL=https://downloads.example.com/juicefs</pre>
      <p>That writes <code>bin/provider.yaml</code>: the Provider, then an example StorageClass. Set the class's
      <code>metadataURL</code> and <code>bucket</code> to yours.</p>

      <h2 id="class"><span class="step">3</span>One class, one file system</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: StorageClass
<span class="k">metadata</span>: { name: juicefs }
<span class="k">spec</span>:
  provider: juicefs
  driver: juicefs
  parameters:
    <span class="hl">metadataURL: postgres://juicefs@10.63.0.1:5432/juicefs</span>   <span class="cm"># no password: the secret's meta-password</span>
    <span class="hl">bucket: https://objects.example.com/kevaso-volumes</span>
  secretRef: { name: juicefs }
  allowVolumeExpansion: true      <span class="cm"># a claim may grow</span></pre>
      <div class="table"><table>
        <tr><th>Parameter</th><th>Means</th><th>Default</th></tr>
        <tr><td><code>metadataURL</code></td><td>The metadata database, without a password. A URL with one is refused</td><td>required</td></tr>
        <tr><td><code>bucket</code></td><td>The object store's URL</td><td>required</td></tr>
        <tr><td><code>storage</code></td><td>The object store's type</td><td><code>s3</code></td></tr>
        <tr><td><code>fileSystem</code></td><td>The JuiceFS file system's name</td><td><code>kevaso</code></td></tr>
        <tr><td><code>cacheSizeMiB</code></td><td>The node side's local cache, in MiB</td><td>JuiceFS's own</td></tr>
      </table></div>
      <p>An unknown parameter is refused. The Secret's keys <code>access-key</code>, <code>secret-key</code> and
      <code>meta-password</code> are each optional. For a second file system, apply a second class with its own
      database, bucket and Secret.</p>

      <h2 id="install"><span class="step">4</span>Apply it</h2>
      ${labHTML('lab-juicefs-install', 'One Secret, one class, two sides', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The Provider has no secret of its own. Each call to either side carries the class's parameters and Secret.
      They reach the <code>juicefs</code> command through its environment, never its command line, and never reach a
      silo.</p></div>

      <h2 id="needs"><span class="step">5</span>What each side is given</h2>
      <div class="table"><table>
        <tr><th>Side</th><th><code>needs</code> in <code>provider.yaml</code></th></tr>
        <tr><td>controller</td><td>Root, <code>CAP_SYS_ADMIN</code> only, <code>/dev/fuse</code> only, its own mount namespace, writes only <code>/var/lib/kevaso-provider-juicefs</code></td></tr>
        <tr><td>node</td><td>Root, <code>CAP_SYS_ADMIN</code> only, <code>/dev/fuse</code> only, and <code>hostMounts</code>: its mounts are the host's, so kevasod, the container runtimes and virtiofsd see them</td></tr>
      </table></div>
      <p>Both sides run as <code>runtime: process</code>: a hardened systemd unit on the host.
      <code>kvo get hostdaemons</code> shows each side on each worker, and its state.</p>
      <p>Its <code>config</code> is optional: <code>stateDir</code>, <code>volumesDir</code> and
      <code>juicefsBinary</code>.</p>

      <div class="callout warn"><strong class="t">A class is one trust domain</strong>
      <p>Root on any worker that runs the node side can read, change and delete every volume of the class, in the
      whole cluster. Put on one class only silos whose hosts you trust with each other's data.</p></div>

      <div class="callout warn"><strong class="t">Look after the metadata database</strong>
      <p>While it is down, calls into the volumes wait. After about 40 seconds of retries they fail with an I/O error
      until it is back. The silo isn't marked failed: its <code>VolumesResponding</code> condition says
      <code>NotAnswering</code> while calls wait and <code>Failing</code> once they fail.</p></div>

      <p>Next: <a href="#/providers/juicefs-volumes">volumes that follow a silo</a>.</p>`
    return runLab(root, 'lab-juicefs-install', beats)
  },
}
