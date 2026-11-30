import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="The old control-plane machine is gone. kvoadm restores the backup onto a new machine with the recovery key and points worker hv2 at it; hv3, which joined after the backup, is installed again as a worker by hand. Their silos keep running the whole time.">
  <g class="box" id="pc"><rect x="14" y="20" width="200" height="100" rx="14"/></g>
  <text x="30" y="44" class="sub">your computer</text>
  <text x="30" y="68" class="label">system install --restore</text>
  <text x="30" y="88" class="tiny">home-2026-11-12.kvb</text>
  <text x="30" y="104" class="tiny">+ the recovery key</text>

  <path class="wire" id="w" d="M214 70 L270 70"/>

  <g class="box ghost" id="new"><rect x="270" y="20" width="200" height="100" rx="14"/></g>
  <text x="286" y="44" class="sub">a fresh machine</text>
  <text x="286" y="68" class="label hide" id="new-t">hv1</text>
  <text x="286" y="88" class="tiny hide" id="new-s">control plane · same CA</text>
  <text x="286" y="104" class="tiny hide" id="new-h">a new history</text>

  <g class="box" id="old"><rect x="516" y="20" width="190" height="100" rx="14"/></g>
  <text x="532" y="44" class="sub">the old machine</text>
  <text x="532" y="68" class="label">hv1</text>
  <text x="532" y="88" class="tiny" id="old-s">control plane</text>

  <path class="wire hide" id="n2" d="M260 170 L340 120"/>
  <path class="wire hide" id="n3" d="M510 170 L400 120"/>

  <g class="box on" id="hv2"><rect x="150" y="170" width="220" height="76" rx="12"/></g>
  <text x="166" y="192" class="label">hv2</text>
  <text x="166" y="212" class="phase">shop/web · Running</text>
  <text x="166" y="232" class="tiny" id="r2">reports to the old address</text>

  <g class="box on" id="hv3"><rect x="400" y="170" width="220" height="76" rx="12"/></g>
  <text x="416" y="192" class="label">hv3</text>
  <text x="416" y="212" class="tiny">joined after the backup</text>
  <text x="416" y="232" class="tiny" id="r3">reports to the old address</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The control-plane machine is gone. The workers keep every silo running.',
    draw: (s) => {
      cls(s, '#old', 'bad')
      text(s, '#old-s', 'gone')
    },
    hold: 2000,
  },
  {
    say: 'kvoadm asks for the recovery key and checks it against the file, on your computer, before it touches the machine.',
    cmd: 'bin/kvoadm system install --host 198.51.100.7 --kevasod bin/kevasod-linux-amd64 --restore home-2026-11-12.kvb --host-added hv3',
    admin: true,
    out: ['→ backup of cluster "home" (control plane hv1), taken 2026-11-12 03:00:04: the recovery key opens it'],
    draw: (s) => on(s, '#pc'),
    hold: 2200,
  },
  {
    say: 'It installs kevasod and puts the backup in. The master key is rebuilt from the recovery key.',
    out: [
      '→ kevasod installed (signature verified on the host)',
      '→ backup restored into /var/lib/kevaso: store, cluster CA, and the master key rebuilt with the recovery key',
      '→ control plane started (kevasod.service)',
      'ok:→ host hv1 is Ready. Try: kvoadm host list',
    ],
    draw: (s) => {
      on(s, '#w')
      cls(s, '#new', 'on', 'ghost')
      cls(s, '#new-t, #new-s, #new-h', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'It logs in to each worker the backup knows, changes the address the worker reports to, and waits for it.',
    out: ['→ worker hv2 reconnected (https://198.51.100.7:6443)'],
    draw: (s) => {
      cls(s, '#n2', 'on', 'hide')
      text(s, '#r2', 'reports to 198.51.100.7:6443')
    },
    hold: 2200,
  },
  {
    say: 'Last, the restore account. A running copy stays running. Nothing new starts until its silo is settled.',
    out: [
      'restore: history 7c1e9a2b4d6f80a1c3e5b7091d2f4a68',
      'warn:hosts that have not reported: hv2, hv3',
      'warn:unsettled silos: shop/web',
      'frozen silos: none',
    ],
    draw: (s) => cls(s, '#hv2, #hv3', 'warn', 'on'),
    hold: 2600,
  },
  {
    say: "The backup has no record of hv3, so hv3 can't report, and nothing contacts it. Install it again as a worker: that gives it a record and a new join token.",
    cmd: 'bin/kvoadm worker install --host hv3=root@198.51.100.23 --kevasod bin/kevasod-linux-amd64',
    admin: true,
    draw: (s) => {
      cls(s, '#n3', 'on', 'hide')
      text(s, '#r3', 'installed again')
    },
    hold: 2200,
  },
  {
    say: 'Each host reports the copies it holds. Then every silo is settled, and the cluster carries on.',
    cmd: 'bin/kvoadm restore status',
    admin: true,
    out: [
      'restore: history 7c1e9a2b4d6f80a1c3e5b7091d2f4a68',
      'ok:hosts that have not reported: none',
      'ok:unsettled silos: none',
      'ok:frozen silos: none',
    ],
    draw: (s) => cls(s, '#hv2, #hv3', 'on', 'warn'),
    hold: 3000,
  },
]

export const restore: Lesson = {
  id: 'admin/restore',
  title: 'Restore',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Keep it running</span>
      <h1>Restore onto a <span class="grad">fresh machine</span></h1>
      <p class="lead">The control-plane machine is gone. With a backup file and the recovery key,
      <code>kvoadm system install --restore</code> brings the same cluster back on a new one.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="machine"><span class="step">1</span>A new machine</h2>
      <p>Prepare it like the first one: your Kevaso SSH key on it, its fingerprint written down. It can have the old
      machine's address or a new one. It must not already have a control plane on it. Run the restore from the
      <a href="#/admin/cluster-folder">cluster folder</a> of the backup's cluster: a backup of another cluster is refused
      before the machine is touched.</p>

      <h2 id="restore"><span class="step">2</span>Restore onto it</h2>
      <p>A restore goes onto one host. You also say which hosts joined since the backup was taken. That statement is
      required, and there is exactly one.</p>
      ${labHTML('lab-restore', 'A restore, start to finish', svg, beats)}

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--restore FILE</code></td><td>The backup to restore. <code>kvoadm</code> then asks for the recovery key, hidden as you type</td></tr>
        <tr><td><code>--no-hosts-added</code></td><td>No host joined since the backup</td></tr>
        <tr><td><code>--host-added NAME</code></td><td>A host that did join since. Repeat it for each. Not together with <code>--no-hosts-added</code></td></tr>
        <tr><td><code>--store sqlite</code></td><td>Restore onto the SQLite store. Without <code>--store</code>, the restore uses the store the backed-up host had</td></tr>
        <tr><td><code>--host NAME=ADDRESS</code></td><td>A name for the new host. Without <code>NAME=</code>, it takes the backed-up host's name</td></tr>
      </table></div>
      <p>In a script, pass the recovery key on stdin, never as an argument.</p>

      <h2 id="store"><span class="step">3</span>Which store it comes back on</h2>
      <p>A restore keeps the backed-up host's <strong>store</strong>. If that host ran etcd, the new one is installed with
      <code>--store etcd</code>, and its first start moves the restored objects into etcd, once. Add
      <code>--store sqlite</code> to come back on SQLite instead. Either way it is one system node: add more after with
      <a href="#/admin/ha"><code>kvoadm system add</code></a>.</p>

      <h2 id="settle"><span class="step">4</span>Wait until each silo is settled</h2>
      <p>A restore starts a <strong>new history</strong> of the same cluster. Workers accept it. They may stop silos, and
      they start nothing that isn't already running until that silo is settled.</p>
      <div class="table"><table>
        <tr><th>A silo is</th><th>When</th><th>What you do</th></tr>
        <tr><td><span class="chip ok">settled</span></td><td>Every host from the backup, and every host you named, reported the copies it holds</td><td>Nothing</td></tr>
        <tr><td><span class="chip warn">unsettled</span></td><td>A host has not reported yet</td><td>Wait. If that host is off or wiped, say so: <code>bin/kvoadm host confirm-off hv3</code></td></tr>
        <tr><td><span class="chip bad">frozen</span></td><td>Two or more copies, or a move since the backup</td><td>Pick the host that keeps it: <code>bin/kvoadm restore settle web -n shop --to hv2</code></td></tr>
      </table></div>
      <p>A host you named with <code>--host-added</code> can't report on its own: the restored store has no record of it.
      Until you install it again with <code>kvoadm worker install</code>, or confirm it off, every silo the backup knew stays
      unsettled. Silos made after the restore settle at once.</p>
      <p>After a settle, the copies on the other hosts are deleted, with their own disks. A silo the restored state doesn't
      have is assumed lost: its copy is deleted too. Its local volumes stay on that host. Data on a class that travels
      comes back the normal way, from its storage.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The cluster CA came back with the backup, so the workers and every <code>kvo</code> context still trust the control
      plane. Secrets open again. The recovery key is still the one you restored with.</p></div>

      <div class="callout warn"><strong class="t">What a restore does not bring back</strong>
      <p>Anything changed after the backup was taken is gone: apply it again. A silo whose only copy was on the lost machine
      starts from its spec with an empty disk. On a new address, sign-in tokens and service-account tokens from before don't
      verify: people sign in again.</p>
      <p>A wrong key stops before the machine is touched:
      <code>restore: this recovery key doesn't open this backup (or the file was changed)</code>.</p></div>

      <h2 id="workers"><span class="step">5</span>A worker it couldn't reach</h2>
      <p>If <code>kvoadm</code> can't log in to a worker the backup knows, it lists it with the command to run:</p>
      <pre>bin/kvoadm host reconnect hv2 <span class="hl">--server https://198.51.100.7:6443</span></pre>
      <p>Your key comes from the cluster folder. Add <code>--ssh-key PATH</code> only to use another one, once.</p>
      <p>Practise this every few months on a throwaway machine. It also proves the recovery key you saved is the right one.</p>

      <p>A restore still means an outage. Next: <a href="#/admin/ha">more control planes</a>, so losing one machine stops
      nothing.</p>`
    return runLab(root, 'lab-restore', beats)
  },
}
