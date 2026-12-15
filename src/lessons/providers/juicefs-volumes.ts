import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A volume is a folder in a JuiceFS file system kept in a bucket and a metadata database. The worker that runs the silo mounts the folder. When the silo moves to another worker, that worker mounts the same folder.">
  <g class="box" id="fs"><rect x="220" y="14" width="280" height="74" rx="12"/></g>
  <text x="360" y="38" text-anchor="middle" class="label">class juicefs</text>
  <text x="360" y="56" text-anchor="middle" class="tiny">a bucket and a metadata database</text>
  <text x="360" y="76" text-anchor="middle" class="tiny" id="fd"></text>
  <path class="wire" id="a1" d="M300 88 C 300 108 179 102 179 122"/>
  <path class="wire" id="a2" d="M420 88 C 420 108 541 102 541 122"/>
  <g class="box" id="hv2"><rect x="14" y="122" width="330" height="114" rx="12"/></g>
  <text x="28" y="144" class="sub">worker hv2</text>
  <text x="330" y="144" text-anchor="end" class="tiny">juicefs node side</text>
  <g class="box ghost" id="s1"><rect x="44" y="156" width="270" height="62" rx="9"/></g>
  <text x="179" y="181" text-anchor="middle" class="label hide" id="s1t">silo db-1</text>
  <text x="179" y="202" text-anchor="middle" class="tiny" id="m1"></text>
  <g class="box" id="hv3"><rect x="376" y="122" width="330" height="114" rx="12"/></g>
  <text x="390" y="144" class="sub">worker hv3</text>
  <text x="692" y="144" text-anchor="end" class="tiny">juicefs node side</text>
  <g class="box ghost" id="s2"><rect x="406" y="156" width="270" height="62" rx="9"/></g>
  <text x="541" y="181" text-anchor="middle" class="label hide" id="s2t">silo db-1</text>
  <text x="541" y="202" text-anchor="middle" class="tiny" id="m2"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The silo asks for a volume of class juicefs. The controller side creates one folder for it in the class\'s file system, with a quota of its size.',
    cmd: 'kvo apply -f db-1.yaml',
    out: ['ok:silo/db-1 created'],
    draw: (s) => {
      on(s, '#fs')
      text(s, '#fd', 'folder data · quota 200Gi')
      cls(s, '#s1', 'warn', 'ghost')
      cls(s, '#s1t', '', 'hide')
    },
  },
  {
    say: 'The node side on the silo\'s worker mounts only that folder, and the silo sees it at /data. MOVABLE says yes: any worker.',
    cmd: 'kvo get silos -n payments -o wide',
    out: [
      'NAME   RUNTIME   PHASE     READY   HOST   SILO IP     SILO IPV6   MOVABLE           ON-CP-LOSS   AGE',
      'db-1   docker    Running   yes     hv2    10.64.2.4   -           yes: any worker   -            3m',
    ],
    draw: (s) => {
      cls(s, '#s1', 'on', 'warn')
      on(s, '#hv2', '#a1')
      text(s, '#m1', '/data: mounted from the class')
    },
    hold: 2800,
  },
  {
    say: 'Move it as a fresh container. The old worker stops the silo and unmounts the folder first.',
    cmd: 'kvo move silo db-1 -n payments --to hv3 --recreate',
    out: ['silo/db-1: moving to hv3 as a fresh copy from its image; hv2 stops it first'],
    draw: (s) => {
      off(s, '#hv2', '#a1')
      cls(s, '#s1', 'ghost', 'on')
      cls(s, '#s1t', 'hide')
      text(s, '#m1', '')
      cls(s, '#s2', 'warn', 'ghost')
      cls(s, '#s2t', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'hv3 mounts the same folder. The container is new, and the files in /data came with it. Two hosts never have the volume mounted at once.',
    draw: (s) => {
      cls(s, '#s2', 'on', 'warn')
      on(s, '#hv3', '#a2')
      text(s, '#m2', '/data: the same files')
    },
    hold: 3400,
  },
]

export const juicefsVolumes: Lesson = {
  id: 'providers/juicefs-volumes',
  title: 'Volumes that follow a silo',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · JuiceFS</span>
      <h1>Volumes that <span class="grad">follow</span> a silo</h1>
      <p class="lead">A volume on a JuiceFS <a href="#/providers/storage-classes">StorageClass</a> with its metadata in
      Postgres is a folder in that class's file system; with replicated metadata, a file system of its own. Either way
      any worker that runs the node side can mount it, in any region, so the silo can move to any of them with its
      data. This page follows a Postgres class; a replicated one is used the same way.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="ask"><span class="step">1</span>Ask for one</h2>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: VolumeClaim
<span class="k">metadata</span>: { name: db-1-data, namespace: payments }
<span class="k">spec</span>: { <span class="hl">class: juicefs</span>, <span class="hl">size: 200Gi</span> }
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: db-1, namespace: payments }
<span class="k">spec</span>:
  runtime: docker
  container:
    image: ghcr.io/example/db:5.2
  volumes:
    - { name: data, claim: db-1-data, mountPath: /data }
  availability: { onHostLoss: Recreate }</pre>
      <p><code>size</code> is required. It is a quota on the volume's folder, in whole GiB, rounded up. Writes past it
      fail.</p>
      <p>To grow it, raise the claim's <code>size</code> and apply it again. The class must say
      <code>allowVolumeExpansion: true</code>, as the example class does. The provider raises the folder's quota at once, on every host, with the silo running. There is nothing to
      grow on the host: the file system is JuiceFS's. <code>kvo get volumeclaims -n payments</code> says
      <code>Bound, resizing 200Gi→300Gi</code> until the quota is raised, then <code>CAPACITY</code> is
      <code>300Gi</code>.</p>

      <h2 id="move"><span class="step">2</span>Move it, data and all</h2>
      ${labHTML('lab-juicefs-volumes', 'One folder, any worker', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Nothing was attached to a host, and nothing was copied. The data stayed in the bucket. The volume is the folder
      <code>volumes/CLAIM-UID/db-1-data</code>, and the silo's <code>status.volumes</code> shows it as the handle. The new worker's node
      side mounted the volume's folder, and the silo got only that folder. It never sees another volume's files or a
      credential.</p></div>

      <p>A container's own files are never kept, so a plain <code>kvo move</code> of a container silo is refused. Use
      <code>--recreate</code>. When the old host is lost, add <code>--confirm-fenced</code> once you know its copy
      is off.</p>

      <h2 id="microvm"><span class="step">3</span>MicroVMs get it over virtiofs</h2>
      <p>For a <code>cloud-hypervisor</code> silo, the node side mounts the folder on the host and shares it into the
      VM over <strong>virtiofs</strong>. No credential enters the VM. The VM's own disk can live on the class too, as
      an image file on a volume, so the whole VM moves anywhere:</p>
      <pre><span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  <span class="hl">disk: { class: juicefs, size: 40Gi }</span>
  volumes:
    - { name: home, claim: dev-home, mountPath: /home/dev }   <span class="cm"># a VolumeClaim on juicefs</span>
  availability: { onHostLoss: Move }</pre>

      <h2 id="not"><span class="step">4</span>What isn't handled</h2>
      <div class="table"><table>
        <tr><th>Case</th><th>Today</th></tr>
        <tr><td>A silo that doesn't run as root</td><td>Not handled. The volume's folder is owned by root with mode <code>0711</code>, so a program running as another user can't write to it</td></tr>
        <tr><td>One volume shared by several silos</td><td>Not possible. The API has no such field</td></tr>
        <tr><td>A volume with no <code>size</code></td><td>Refused at apply: <code>a volume on a plugin's storage class needs a size (e.g. 10Gi)</code></td></tr>
        <tr><td>Deleting the class while a silo's volume is on it</td><td>Refused: <code>StorageClass juicefs is in use: silo payments/db-1, claim payments/db-1-data are on it; delete the silos, then their claims (each claim's Volume follows its reclaimPolicy; its data is deleted through its class)</code>. The Provider can't go while a class names it</td></tr>
      </table></div>

      <h2 id="classes"><span class="step">5</span>Which class goes where</h2>
      <div class="table"><table>
        <tr><th>Class</th><th>Where it lives</th><th>Can the silo move?</th></tr>
        <tr><td><code>local</code></td><td>On the host its first silo ran on</td><td>No: pinned to that host</td></tr>
        <tr><td><code>linode-block</code></td><td>A volume in one region</td><td>Another host in the same region</td></tr>
        <tr><td>JuiceFS, metadata in Postgres</td><td>A bucket and a Postgres database</td><td>Any host that runs the node side</td></tr>
        <tr><td>JuiceFS, metadata replicated</td><td>A bucket only: see <a href="#/providers/juicefs-install">the provider and its classes</a></td><td>Any host that runs the node side; a dead host loses about its last second of writes</td></tr>
      </table></div>
      <p>A silo can mix classes. The narrowest one decides where it can go.</p>

      <div class="callout warn"><strong class="t">When the Postgres database is down</strong>
      <p>Reads and writes on the volume wait, then fail with an I/O error once JuiceFS gives up. The silo isn't marked
      failed, so a program that doesn't expect a stalled disk can look frozen. Check the silo's
      <code>VolumesResponding</code> condition: <code>NotAnswering</code> or <code>Failing</code>.</p></div>

      <p>Back to <a href="#/providers/what">what a provider is</a>, or see the region-bound kind:
      <a href="#/providers/linode-volumes">Linode volumes</a>.</p>`
    return runLab(root, 'lab-juicefs-volumes', beats)
  },
}
