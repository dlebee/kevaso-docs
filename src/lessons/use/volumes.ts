import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="The silo db on host hv1 has its own disk and a volume named data. A reset makes the disk fresh and keeps the volume.">
  <g class="box" id="host"><rect x="14" y="14" width="692" height="212" rx="14"/></g>
  <text x="30" y="38" class="sub">host hv1</text>
  <g class="box ghost" id="silo"><rect x="40" y="54" width="400" height="150" rx="12"/>
    <text x="56" y="78" class="sub">silo db · microVM</text>
    <text x="320" y="141" text-anchor="middle" class="sub">mounted at /data</text>
  </g>
  <text x="424" y="78" text-anchor="end" class="phase" id="phase"></text>
  <g class="box ghost" id="disk"><rect x="60" y="96" width="170" height="90" rx="12"/>
    <text x="145" y="126" text-anchor="middle" class="label">own disk</text>
    <text x="145" y="146" text-anchor="middle" class="sub">from the image</text>
  </g>
  <text x="145" y="170" text-anchor="middle" class="tiny hide" id="df">/root/name</text>
  <path class="wire" id="wv" d="M390 137 L500 137"/>
  <g class="box ghost" id="vol"><rect x="500" y="84" width="180" height="104" rx="12"/>
    <text x="590" y="116" text-anchor="middle" class="label">volume data</text>
    <text x="590" y="136" text-anchor="middle" class="sub">local · 50Gi</text>
  </g>
  <text x="590" y="166" text-anchor="middle" class="tiny hide" id="vf">/data/name</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The silo gets its own disk from the image, and a volume that the host keeps apart from it.',
    cmd: 'kvo apply -f db.yaml',
    out: ['ok:volumeclaim/db-data created', 'ok:silo/db created'],
    draw: (s) => {
      on(s, '#host', '#wv')
      cls(s, '#silo, #disk, #vol', 'on', 'ghost')
      text(s, '#phase', 'Running')
    },
  },
  {
    say: 'Write one file on the volume.',
    cmd: 'kvo exec silo db -n demo -- cp /etc/hostname /data/name',
    draw: (s) => cls(s, '#vf', '', 'hide'),
    hold: 900,
  },
  {
    say: 'Write the same file on the silo’s own disk.',
    cmd: 'kvo exec silo db -n demo -- cp /etc/hostname /root/name',
    draw: (s) => cls(s, '#df', '', 'hide'),
    hold: 1200,
  },
  {
    say: 'A reset stops the silo and makes its own disk fresh from the image. The volume is left alone.',
    cmd: 'kvo reset silo db -n demo',
    out: ["silo/db: resetting onto ubuntu-24.04 (stop-first: it's stopped, its disk made fresh from the image; volumes kept)"],
    draw: (s) => {
      cls(s, '#silo, #disk', 'warn', 'on')
      cls(s, '#df', 'hide')
      text(s, '#phase', 'resetting')
    },
    hold: 2200,
  },
  {
    say: 'The silo runs again. The file on the volume is still there.',
    cmd: 'kvo exec silo db -n demo -- cat /data/name',
    out: ['ok:db'],
    draw: (s) => {
      cls(s, '#silo, #disk', 'on', 'warn')
      text(s, '#phase', 'Running')
    },
  },
  {
    say: 'The file on the silo’s own disk went with the old disk.',
    cmd: 'kvo exec silo db -n demo -- cat /root/name',
    out: ['err:cat: /root/name: No such file or directory'],
    hold: 2600,
  },
]

export const volumes: Lesson = {
  id: 'use/volumes',
  title: 'Volumes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1><span class="grad">Volumes</span></h1>
      <p class="lead">A <strong>volume</strong> is storage a silo keeps apart from its image. It is a
      <strong>claim</strong>'s: it survives a reset and the silo itself, and its <strong>class</strong> decides whether
      it can follow the silo to another host.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="declare"><span class="step">1</span>Give a silo a volume</h2>
      <p>Ask for the storage with a <strong>VolumeClaim</strong>, then name the claim in the silo's spec. Save this as
      <code>db.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: VolumeClaim
<span class="k">metadata</span>: { name: db-data, namespace: demo }
<span class="k">spec</span>: { class: local, size: 50Gi }
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: db, namespace: demo }
<span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  <span class="hl">volumes:
    - { name: data, claim: db-data, mountPath: /data }</span></pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Meaning</th></tr>
        <tr><td>claim <code>class</code></td><td><code>local</code>, the host's own disk, or a provider's class (step 3)</td></tr>
        <tr><td>claim <code>size</code></td><td>How big. Not every runtime holds a volume to it (step 5). It can grow, never shrink (step 6)</td></tr>
        <tr><td>volume <code>name</code></td><td>The volume's name in the silo</td></tr>
        <tr><td>volume <code>claim</code></td><td>The VolumeClaim in the silo's namespace. Its class and size are filled in from it</td></tr>
        <tr><td>volume <code>mountPath</code></td><td>Where it appears inside the silo. <code>/</code> is refused on a microVM</td></tr>
      </table></div>
      <p>A volume is kept data. A cache or scratch space belongs on the silo's own disk, which is lost with the silo or
      its host.</p>

      <h2 id="reset"><span class="step">2</span>Watch a volume outlive a reset</h2>
      ${labHTML('lab-volumes', 'The disk is made fresh, the volume stays', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The reset stopped the silo and made its own disk again from the image. The volume was mounted back at
      <code>/data</code> with everything on it. Deleting the silo doesn't touch it either: the data is the claim's
      (step 4).</p></div>

      <h2 id="classes"><span class="step">3</span>The class decides where the silo can go</h2>
      <p>A claim's <code>class</code> names a <strong>StorageClass</strong>: a cluster-wide object that says which
      provider's driver keeps the data. <code>local</code> is built in: its object, if your administrator made one, only
      sets its <code>reclaimPolicy</code> and <code>allowVolumeExpansion</code>. Your administrator applies the
      others and names them (<a href="#/providers/storage-classes">Storage classes</a>); <code>kvo get storageclasses</code>
      lists them. These lessons call a provider's volume class <code>block-storage</code> and a class every host can mount
      <code>shared</code>.</p>
      <div class="table"><table>
        <tr><th>Class</th><th>Where the data lives</th><th>The silo can move to</th></tr>
        <tr><td><code>local</code></td><td>On the host the first silo using the claim ran on</td><td>Nowhere: every silo using it runs there <span class="chip warn">pinned</span></td></tr>
        <tr><td>A provider's volume (<code>block-storage</code>)</td><td>A block volume at the provider</td><td>Another host in the same region</td></tr>
        <tr><td>A class every host can mount (<code>shared</code>)</td><td>Outside the hosts</td><td>Any host that runs the class <span class="chip ok">yes: any worker</span></td></tr>
      </table></div>
      <p>A microVM's own disk is <code>local</code> by default. Put it on a class every host can mount, with
      <code>disk: { class: shared, size: 40Gi }</code>, and the whole silo can move. A provider's volume class can't
      hold a root disk yet.</p>

      <h2 id="claims"><span class="step">4</span>The data is the claim's, not the silo's</h2>
      <p>The claim is bound to a <strong>Volume</strong>, the data itself: <code>kvo get volumeclaims -n demo</code> shows
      it <code>Bound</code>. The data is made when the first silo using the claim starts: at the provider, in that
      host's region, or, for <code>local</code>, on that host's own disk. <code>kvo get volumes</code> shows a local
      Volume's <code>HOST</code>; from then on every silo naming the claim is placed there, and waits if that host is
      gone. A claim is one silo's at a time.</p>
      <div class="table"><table>
        <tr><th>You delete</th><th>What happens to the data</th></tr>
        <tr><td>The silo</td><td>Nothing. The claim keeps it, and the next silo naming the claim mounts it</td></tr>
        <tr><td>The claim</td><td>Its class's <code>reclaimPolicy</code>. <code>Retain</code>, the default: the Volume is <code>Released</code>, its data kept. <code>Delete</code>: the data is deleted</td></tr>
        <tr><td>A Released Volume (<code>kvo delete volume NAME</code>, a cluster-admin)</td><td>Its data is deleted: at the provider, or by its host's agent</td></tr>
      </table></div>
      <p>A claim in use by a silo can't go: it waits until no silo uses it. A new claim takes a Released Volume, its data
      with it, only by naming it: <code>spec: { class: block-storage, size: 50Gi, volume: vol-… }</code>. Released
      Volumes are listed by <code>kvo get volumes</code>. A <code>local</code> Volume being deleted waits in
      <code>Deleting</code> while its host is unreachable. If its host was removed, it goes at once, its data assumed
      gone with the host; should that machine join again, its agent wipes the data.</p>

      <h2 id="runtimes"><span class="step">5</span>What each runtime does with it</h2>
      <div class="table"><table>
        <tr><th>Runtime</th><th>How the volume arrives</th><th><code>size</code></th></tr>
        <tr><td><code>docker</code>, <code>podman</code></td><td>The host mounts it, and the container sees it at <code>mountPath</code></td><td>Not enforced</td></tr>
        <tr><td><code>cloud-hypervisor</code>, a <code>local</code> volume</td><td>A disk of its own. The guest formats it once with ext4, only when it holds nothing</td><td>Set when the disk is made. When the claim grows, the guest sees it at its next start (<code>kvo restart silo</code>)</td></tr>
        <tr><td><code>cloud-hypervisor</code>, any other class</td><td>A folder on the host, shared into the guest</td><td>Not enforced</td></tr>
      </table></div>
      <p>On a microVM, changing the list of volumes restarts it. <code>kvo describe silo db -n demo</code> has a
      <code>Volumes</code> table with each volume's claim, class, size, mount path and state.</p>

      <div class="callout warn"><strong class="t">What Kevaso refuses</strong>
      <p>A volume's class can't change in place:
      <code>volume data: class can't change in place (local to shared); delete the silo to drop the volume</code>.
      A claim's class can't change either: make another claim. A volume without a claim is refused:
      <code>every volume is a VolumeClaim's, local ones too</code>.</p>
      <p>On a microVM, a <code>local</code> volume larger than the host has left is refused and the silo does not
      start. A volume with no <code>size</code> counts as <code>10Gi</code>. The scheduler does not look at storage,
      so pick a host with room yourself, with <code>placement</code>.</p>
      <p>A silo with a <code>local</code> volume can't be recreated on another host, because a fresh copy would leave
      the volume's data behind.</p></div>

      <h2 id="grow"><span class="step">6</span>Grow a claim</h2>
      <p>A claim grows when its class allows it: its StorageClass says <code>allowVolumeExpansion: true</code>. The
      default is <code>false</code>, for <code>local</code> too; your administrator sets it
      (<a href="#/providers/storage-classes">Storage classes</a>). Raise the claim's size and apply it again:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: VolumeClaim
<span class="k">metadata</span>: { name: db-data, namespace: demo }
<span class="k">spec</span>: { class: local, <span class="hl">size: 100Gi</span> }   <span class="cm"># was 50Gi</span></pre>
      <p>The claim stays <code>Bound</code> and its silo keeps running. <code>kvo get volumeclaims -n demo</code> says
      <code>Bound, resizing 50Gi→100Gi</code> in its <code>STATUS</code> until the grow is done, then
      <code>CAPACITY</code> is <code>100Gi</code>. The Volume's status, in <code>kvo get volumes</code>, says what it waits for.</p>
      <div class="table"><table>
        <tr><th>Class and runtime</th><th>How it grows</th></tr>
        <tr><td>A provider's class</td><td>The provider grows the volume. On a block volume, the host that has it mounted then grows its file system, online, now or at its next mount</td></tr>
        <tr><td><code>local</code>, on <code>docker</code> or <code>podman</code></td><td>At once: the size isn't enforced there</td></tr>
        <tr><td><code>local</code>, on <code>cloud-hypervisor</code></td><td>The host grows the disk at once. The guest grows its file system at its next start. Kevaso doesn't restart the silo for it: the claim says <code>Bound, resizing 50Gi→100Gi, applies on restart</code> until you run <code>kvo restart silo db -n demo</code>. A reboot inside the guest isn't enough: the VM keeps the disk at the size it started with</td></tr>
        <tr><td>A claim no silo has used yet</td><td>Its data is made at the new size</td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">When a claim can't grow</strong>
      <p><code>VolumeClaim db-data: class local doesn't allow a claim to grow (its StorageClass says allowVolumeExpansion: true when it does)</code>:
      ask your administrator to allow it.</p>
      <p><code>a VolumeClaim's size can only grow (100Gi to 50Gi): a Volume never shrinks</code>.</p>
      <p><code>a VolumeClaim's class and the Volume it names can't change: make another claim</code>.</p>
      <p>A provider that can't grow volumes leaves the claim resizing, and its Volume says so:
      <code>its provider can't grow volumes (no ExpandVolume): it stays at 50Gi</code>.</p></div>

      <p>In a SiloSet, raise the <code>volumeClaimTemplates</code> size instead: every instance's claim grows with it
      (<a href="#/use/sets">Sets of silos</a>).</p>

      <p>One silo with one volume is a start. Next: many identical silos, each with its own claim
      (<code>volumeClaimTemplates</code>).</p>`
    return runLab(root, 'lab-volumes', beats)
  },
}
