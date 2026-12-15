import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="The StorageClass shared names the juicefs Provider and its driver. Worker hv2 runs the provider's node side and lists the driver in its mount drivers; hv1 does not. A silo with a volume of the class goes to hv2. Deleting the class, then the Provider, is refused while they are in use.">
  <g class="box ghost" id="cls"><rect x="14" y="14" width="220" height="96" rx="12"/></g>
  <text x="28" y="38" class="sub">StorageClass</text>
  <text x="28" y="64" class="label">shared</text>
  <text x="28" y="90" class="tiny" id="cls-s">juicefs · driver juicefs</text>
  <path class="wire" id="w-cp" d="M124 110 L124 140"/>
  <g class="box" id="prov"><rect x="14" y="140" width="220" height="96" rx="12"/></g>
  <text x="28" y="164" class="sub">Provider</text>
  <text x="28" y="190" class="label">juicefs</text>
  <text x="28" y="216" class="tiny" id="prov-s">node side on hv2</text>
  <path class="wire" id="w-h2" d="M234 188 L290 188"/>
  <g class="box" id="h1"><rect x="290" y="14" width="416" height="96" rx="12"/></g>
  <text x="304" y="38" class="sub">worker hv1</text>
  <text x="304" y="64" class="tiny">no juicefs node side</text>
  <text x="304" y="86" class="tiny" id="h1m"></text>
  <g class="box" id="h2"><rect x="290" y="140" width="416" height="96" rx="12"/></g>
  <text x="304" y="164" class="sub">worker hv2</text>
  <text x="304" y="190" class="tiny">juicefs node side</text>
  <text x="304" y="212" class="tiny" id="h2m"></text>
  <g class="box ghost" id="silo"><rect x="510" y="156" width="182" height="64" rx="9"/></g>
  <text x="601" y="184" text-anchor="middle" class="label hide" id="silo-t">silo notes</text>
  <text x="601" y="204" text-anchor="middle" class="tiny hide" id="silo-s">data on shared</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'A cluster admin applies the class. It names the juicefs Provider, its driver, and the driver\'s parameters, secrets only as references.',
    cmd: 'kvo apply -f shared.yaml',
    out: ['ok:storageclass/shared created'],
    draw: (s) => {
      cls(s, '#cls', 'on', 'ghost')
      on(s, '#w-cp', '#prov')
    },
  },
  {
    say: 'Each host lists the storage drivers its node sides mount. hv2 runs the juicefs node side. hv1 runs none.',
    cmd: 'kvo get host hv2 -o yaml',
    out: ['status:', '  mountDrivers:', '    - juicefs/juicefs'],
    draw: (s) => {
      on(s, '#w-h2', '#h2')
      text(s, '#h2m', 'mountDrivers: [juicefs/juicefs]')
      text(s, '#h1m', 'mountDrivers: none')
    },
    hold: 2400,
  },
  {
    say: 'A silo asks for a volume of class shared. The scheduler places it only on a host that mounts the driver: hv2.',
    cmd: 'kvo apply -f notes.yaml -n demo',
    out: ['ok:silo/notes created'],
    draw: (s) => {
      cls(s, '#silo', 'on', 'ghost')
      cls(s, '#silo-t, #silo-s', '', 'hide')
    },
    hold: 2400,
  },
  {
    say: 'The class can\'t go while a silo\'s volume is on it. Its volumes would have nothing left to reach them.',
    cmd: 'kvo delete storageclass shared',
    out: ['err:kvo: InUse (409): StorageClass shared is in use: silo demo/notes, claim demo/data are on it; delete the silos, then their claims (each claim\'s Volume follows its reclaimPolicy; its data is deleted through its class)'],
    draw: (s) => cls(s, '#cls', 'warn', 'on'),
    hold: 2800,
  },
  {
    say: 'Nor can the Provider while a class names it.',
    cmd: 'kvo delete provider juicefs',
    out: ['err:kvo: InUse (409): provider juicefs is in use: StorageClass shared names it; delete those classes first (each is refused while a silo\'s volume is on it)'],
    draw: (s) => {
      cls(s, '#cls', 'on', 'warn')
      cls(s, '#prov', 'warn')
    },
    hold: 3200,
  },
]

export const storageClasses: Lesson = {
  id: 'providers/storage-classes',
  title: 'Storage classes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · How providers fit</span>
      <h1>Storage <span class="grad">classes</span></h1>
      <p class="lead">A <strong>StorageClass</strong> is a named kind of volume. It picks a provider's storage driver
      and the settings that driver gets. A silo's volume names the class, and never the provider.</p>
      <p><span class="who">made by <b>a cluster admin</b> · <code>kvo</code></span>
      <span class="who">used by <b>you</b> · <code>kvo</code></span></p>

      <h2 id="class"><span class="step">1</span>The class</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: StorageClass
<span class="k">metadata</span>: { name: shared }
<span class="k">spec</span>:
  <span class="hl">provider: juicefs</span>                <span class="cm"># a Provider's name</span>
  <span class="hl">driver: juicefs</span>                  <span class="cm"># a storage driver that Provider serves</span>
  parameters:                       <span class="cm"># the driver's own shape</span>
    data:
      bucket: https://objects.example.com/kevaso-volumes
      <span class="hl">accessKey: { secretRef: { name: s3, key: access-key } }</span>   <span class="cm"># a key of a Secret in kevaso-system</span>
      <span class="hl">secretKey: { secretRef: { name: s3, key: secret-key } }</span>
    metadata:
      replicated: { trashDays: 1 }</pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Means</th></tr>
        <tr><td><code>provider</code>, <code>driver</code></td><td>Who makes the volumes. Fixed once set: make a new class to change them</td></tr>
        <tr><td><code>parameters</code></td><td>What the driver needs, in the shape it defines: values, lists and nested objects. Handed to the driver with every call, on both sides. A secret is never written here, only referenced: see the next section</td></tr>
        <tr><td><code>reclaimPolicy</code></td><td>What happens to a Volume's data when its claim is deleted (set on each Volume when it is made). <code>Retain</code>, the default, keeps it where it lives, <code>Released</code>: at the provider, or on its host's disk. <code>Delete</code> removes it. Deleting a silo never deletes its claims' data; a silo's own disk is never kept</td></tr>
        <tr><td><code>allowVolumeExpansion</code></td><td><code>true</code> lets a claim of the class grow when its <code>size</code> is raised. Default <code>false</code>. A claim never shrinks. <a href="#/use/volumes">Volumes</a> says how each class grows</td></tr>
      </table></div>
      <p>A StorageClass is cluster-scoped. The class <code>local</code>, the host's own disk, is built in and needs no
      object; its claims' data is on the host their first silo ran on, deleted by that host's agent. An object named
      <code>local</code> may set only its <code>reclaimPolicy</code> and <code>allowVolumeExpansion</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: StorageClass
<span class="k">metadata</span>: { name: local }
<span class="k">spec</span>: { <span class="hl">reclaimPolicy: Delete, allowVolumeExpansion: true</span> }</pre>

      <h2 id="secrets"><span class="step">2</span>Secrets in parameters</h2>
      <p>Wherever a driver wants a secret value, write a <strong>secretRef</strong> in its place: the name of a Secret
      in <code>kevaso-system</code> and one of its keys.</p>
      <pre>accessKey: <span class="hl">{ secretRef: { name: s3, key: access-key } }</span></pre>
      <div class="table"><table>
        <tr><th>Rule</th><th></th></tr>
        <tr><td>Where</td><td>Anywhere in <code>parameters</code>, at any depth, in place of a value. It stands alone: <code>{ secretRef: … }</code> with nothing beside it</td></tr>
        <tr><td><code>name</code>, <code>key</code></td><td>A Secret in <code>kevaso-system</code>, and one of its keys. Both required. A Secret in any other namespace is refused when the class is applied</td></tr>
        <tr><td>What the driver gets</td><td>The key's value, in place of the reference, read again on every call: a rotated Secret reaches the next call. The driver never sees a reference, and the value never appears in the class</td></tr>
        <tr><td>Who sees what</td><td>Reading the class (<code>kvo get storageclass NAME -o yaml</code>) shows only the references. Workers may read the Secrets a class references, because their node sides need them to mount</td></tr>
        <tr><td>Missing</td><td>A call whose Secret or key isn't there fails and says which: <code>parameters.data.accessKey: secret s3 has no key access-key</code></td></tr>
      </table></div>
      <p>Make the Secret before a silo uses the class:</p>
      <pre>kvo create secret s3 -n kevaso-system --from-file access-key=access-key.txt --from-file secret-key=secret-key.txt</pre>

      <h2 id="use"><span class="step">3</span>A claim names it</h2>
      <pre><span class="k">kind</span>: VolumeClaim
<span class="k">metadata</span>: { name: data, namespace: demo }
<span class="k">spec</span>: { <span class="hl">class: shared</span>, size: 10Gi }
---
<span class="k">kind</span>: Silo
<span class="k">spec</span>:
  volumes:
    - { name: data, claim: data, mountPath: /data }
  disk: { <span class="hl">class: shared</span>, size: 40Gi }     <span class="cm"># a microVM's own disk, lost with the silo</span></pre>
      <p>A volume on a provider's class is a claim's (<a href="#/use/volumes">Volumes</a>), with a <code>size</code>. Each
      driver says what the size does. A microVM's own disk names the class directly: it is the silo's, and goes with
      it.</p>

      <h2 id="watch"><span class="step">4</span>Where its silos go</h2>
      ${labHTML('lab-classes', 'A class, the hosts that mount it, and what it holds', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>A driver that mounts its volumes needs its provider's node side on the silo's host. Each host lists those
      drivers in <code>status.mountDrivers</code> as <code>PROVIDER/DRIVER</code>, and the scheduler reads it. When no
      host has one, the silo waits, and says <code>class shared needs the juicefs provider's node side on the host</code>.</p></div>

      <h2 id="kinds"><span class="step">5</span>Classes you can make</h2>
      <div class="table"><table>
        <tr><th>Class</th><th>Driver</th><th>A silo can move</th></tr>
        <tr><td><code>local</code></td><td>Built in</td><td>No: its Volume's data stays on its host, and its silos run there</td></tr>
        <tr><td><a href="#/providers/linode-volumes"><code>linode-block</code></a></td><td>Linode Block Storage</td><td>Within the volume's region</td></tr>
        <tr><td><a href="#/providers/juicefs-install">JuiceFS, metadata in Postgres</a></td><td>JuiceFS</td><td>To any host that runs the node side</td></tr>
        <tr><td><a href="#/providers/juicefs-install">JuiceFS, metadata replicated</a></td><td>JuiceFS</td><td>To any host that runs the node side; a dead host loses about its last second of writes</td></tr>
      </table></div>
      <p>A silo can mix classes. The narrowest one decides where it can go.</p>

      <div class="callout warn"><strong class="t">A class's secrets reach its hosts</strong>
      <p>The node side needs the secrets to mount, so any worker may read the Secrets a StorageClass references. Give
      tenants that must not share data classes of their own, each referencing its own Secrets.</p></div>

      <p>Next: <a href="#/providers/linode-install">install the Linode provider</a>, or
      <a href="#/providers/juicefs-install">install JuiceFS</a>.</p>`
    return runLab(root, 'lab-classes', beats)
  },
}
