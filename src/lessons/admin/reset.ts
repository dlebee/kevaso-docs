import type { Lesson } from '../types.ts'
import { labHTML, runLab, cls, text, type Beat } from '../../ui/lab.ts'

const FP = 'SHA256:kVvp5Yv9fNU4r4yX2P7+O99SU45jwdxC60ylimGFta4'

const svg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="kvoadm reset reads the install record on the machine, shows a plan, then removes Kevaso's units, files and network, and keeps the volume group on a real disk, sshd and your SSH keys.">
  <g class="box on" id="m"><rect x="14" y="16" width="692" height="230" rx="14"/></g>
  <text x="30" y="40" class="sub">machine hv2 · 198.51.100.20</text>
  <text x="690" y="40" text-anchor="end" class="phase hide" id="m-s">clean</text>
  <g class="box on" id="rec"><rect x="34" y="54" width="200" height="46" rx="9"/></g>
  <text x="134" y="74" text-anchor="middle" class="sub">install record</text>
  <text x="134" y="90" text-anchor="middle" class="tiny" id="rec-s">the machine as it was</text>
  <g class="box on" id="units"><rect x="254" y="54" width="432" height="46" rx="9"/></g>
  <text x="470" y="74" text-anchor="middle" class="sub">kevasod · fence · kevaso-* units</text>
  <text x="470" y="90" text-anchor="middle" class="tiny" id="units-s">running</text>
  <g class="box on" id="files"><rect x="34" y="112" width="316" height="46" rx="9"/></g>
  <text x="192" y="132" text-anchor="middle" class="sub">files · users · packages · Docker</text>
  <text x="192" y="148" text-anchor="middle" class="tiny" id="files-s">what Kevaso installed</text>
  <g class="box on" id="net"><rect x="370" y="112" width="316" height="46" rx="9"/></g>
  <text x="528" y="132" text-anchor="middle" class="sub">links · nftables · DOCKER* chains</text>
  <text x="528" y="148" text-anchor="middle" class="tiny" id="net-s">Kevaso's network</text>
  <g class="box on" id="vg"><rect x="34" y="178" width="316" height="52" rx="9"/></g>
  <text x="192" y="200" text-anchor="middle" class="sub">volume group kevaso · /dev/nvme1n1</text>
  <text x="192" y="218" text-anchor="middle" class="tiny" id="vg-s">silo disks, on a real disk</text>
  <g class="box on" id="ssh"><rect x="370" y="178" width="316" height="52" rx="9"/></g>
  <text x="528" y="200" text-anchor="middle" class="sub">sshd and your SSH keys</text>
  <text x="528" y="218" text-anchor="middle" class="tiny" id="ssh-s">never touched</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Reset looks at the machine first, and reads the record of how it was before Kevaso.',
    cmd: `bin/kvoadm reset root@198.51.100.20 --host-key ${FP}`,
    admin: true,
    out: [`→ connected to root@198.51.100.20 (host key ${FP})`],
    draw: (s) => cls(s, '#rec', 'warn', 'on'),
  },
  {
    say: 'It prints what it will remove and what it will keep. Nothing is changed before you type yes.',
    out: [
      'kvoadm reset 198.51.100.20 will:',
      "  - delete Kevaso's links (kvbr*, kvt*, kevaso*) and :kv addresses, and the kevaso-* users",
      '  - Docker was installed by Kevaso: every container, volume and image goes, then Docker itself',
      "ok:  - KEEP the volume group kevaso (it sits on /dev/nvme1n1, not Kevaso's loop file) and its volumes (none); --wipe-storage removes them",
      '  - the cluster still lists this host until you run kvoadm host remove for it',
      "It never touches sshd or your SSH keys, the host's own firewall tables, packages Kevaso didn't install, or data outside Kevaso's paths.",
      'warn:Type yes to reset 198.51.100.20: ',
    ],
    draw: (s) => {
      cls(s, '#units, #files, #net', 'warn', 'on')
      text(s, '#vg-s', 'kept, unless --wipe-storage')
    },
    hold: 3600,
  },
  {
    say: 'After yes, it stops kevasod and the fence, then looks again. A silo or volume that appeared meanwhile stops the reset.',
    draw: (s) => text(s, '#units-s', 'stopped'),
    hold: 2200,
  },
  {
    say: "It removes Kevaso's units, containers, network, files and users, and what the record says Kevaso installed.",
    draw: (s) => {
      cls(s, '#units, #files, #net', 'ghost', 'warn')
      text(s, '#units-s', 'removed')
      text(s, '#files-s', 'removed')
      text(s, '#net-s', 'removed')
    },
    hold: 2200,
  },
  {
    say: 'Last, a checklist. The install record goes only when every step passed.',
    out: ['ok:→ 198.51.100.20 is clean: every checklist item passed. kvoadm system install or worker install can set it up again.'],
    draw: (s) => {
      cls(s, '#rec', 'ghost', 'warn')
      text(s, '#rec-s', 'removed')
      cls(s, '#m-s', '', 'hide')
    },
    hold: 2800,
  },
  {
    say: 'Reset does not talk to the cluster. Take the host out of it yourself.',
    cmd: 'bin/kvoadm host remove hv2',
    admin: true,
    out: ['→ host hv2 removed from the cluster; the machine itself is yours (stop it: systemctl disable --now kevasod)'],
    hold: 2800,
  },
]

export const reset: Lesson = {
  id: 'admin/reset',
  title: 'Reset a machine',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Machines</span>
      <h1><span class="grad">Reset</span> a machine</h1>
      <p class="lead"><code>kvoadm reset</code> takes Kevaso off a machine, so you can use the machine again without
      reinstalling its operating system. It works on a control plane machine or a worker.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="run"><span class="step">1</span>Run reset</h2>
      <p>Name a machine of the cluster (<code>bin/kvoadm reset hv2</code>), or give an address, as here. The
      <strong>install record</strong> is a file <code>kvoadm</code> wrote on the machine before it installed anything:
      <code>/var/lib/kevaso-install/record</code>.</p>
      ${labHTML('lab-reset', 'It shows a plan, removes, then checks', svg, beats)}

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--dry-run</code></td><td>Look and print the plan, then stop: <code>dry run: nothing was changed</code></td></tr>
        <tr><td><code>--yes</code>, <code>-y</code></td><td>Don't ask for <code>yes</code>. For scripts. It still stops the agent and looks again</td></tr>
        <tr><td><code>--force</code></td><td>Go ahead although silos are on the machine. Their data is lost. Without it, reset stops and names the silos</td></tr>
        <tr><td><code>--wipe-storage</code></td><td>Also remove the <code>kevaso</code> volume group where it sits on a real disk or was there before Kevaso, and loop-file volumes no silo on the host uses</td></tr>
        <tr><td><code>--host-key</code>, <code>--ssh-port</code></td><td>The way in, for an address the cluster folder doesn't know. The key comes from the folder (<code>--ssh-key</code> to use another once). Reset never logs in with a password</td></tr>
      </table></div>

      <h2 id="removes"><span class="step">2</span>What it removes and keeps</h2>
      <div class="table"><table>
        <tr><th>Removed</th><th>Detail</th></tr>
        <tr><td>Units and processes</td><td><code>kevasod</code>, the fence, every <code>kevaso-*</code> unit, and anything of Kevaso's still running</td></tr>
        <tr><td>Containers</td><td>Kevaso's containers and their volumes, found by the label <code>kevaso.com/uid</code>, on Docker and podman</td></tr>
        <tr><td>Network</td><td>Links named <code>kvbr*</code>, <code>kvt*</code> and <code>kevaso*</code>, addresses labelled <code>:kv</code>, the nftables tables Kevaso added</td></tr>
        <tr><td>Files</td><td><code>/usr/local/bin/kevasod</code>, <code>/etc/kevaso</code>, <code>/opt/kevaso</code>, <code>/var/lib/kevaso</code>, <code>/var/cache/kevaso</code>, <code>/run/kevaso</code> and the like, and the <code>kevaso-*</code> users and groups</td></tr>
        <tr><td>From the install record</td><td>The packages Kevaso's runtimes installed, and IP forwarding set back to what it was</td></tr>
      </table></div>
      <div class="table"><table>
        <tr><th>Never touched</th></tr>
        <tr><td><code>sshd</code> and your SSH keys</td></tr>
        <tr><td>The machine's own firewall tables</td></tr>
        <tr><td>Packages Kevaso did not install</td></tr>
        <tr><td>Data outside the paths above, and <code>~/.kevaso</code> on your own computer</td></tr>
      </table></div>

      <h2 id="docker"><span class="step">3</span>Docker and its iptables chains</h2>
      <div class="table"><table>
        <tr><th>Docker on the machine</th><th>Reset does</th></tr>
        <tr><td>Kevaso installed it</td><td>Every container, volume and image goes, then Docker, <code>/var/lib/docker</code>, <code>/var/lib/containerd</code> and <code>/etc/docker</code>.
          Also <code>docker0</code> and Docker's <code>DOCKER*</code> iptables chains, IPv4 and IPv6, with the rules that jump to them or name <code>docker0</code></td></tr>
        <tr><td>It was there before</td><td>Docker stays and keeps its own chains. Its <code>daemon.json</code> is put back as it was, which restarts Docker.
          Containers that are not Kevaso's are started again: <code>started foreign container NAME again</code></td></tr>
      </table></div>

      <h2 id="storage"><span class="step">4</span>Silo disks</h2>
      <div class="table"><table>
        <tr><th>Where the <code>kevaso</code> volume group is</th><th>Reset</th><th>With <code>--wipe-storage</code></th></tr>
        <tr><td>On a real disk, or it existed before Kevaso</td><td><span class="chip ok">keeps</span> it and its volumes</td><td>Removes the volume group, every volume on it, and the disk's LVM labels</td></tr>
        <tr><td>On the loop file, with no volumes</td><td>Removes it, and deletes the file</td><td>Same</td></tr>
        <tr><td>On the loop file, with volumes and no silo on the host</td><td><span class="chip bad">refuses</span>, and names the volumes</td><td>Removes it with every volume. They are listed, and lost</td></tr>
      </table></div>
      <p><code>--wipe-storage</code> removes only LVM's records of the volume group named <code>kevaso</code>. It does not
      repartition the disk or overwrite its data.</p>

      <h2 id="checklist"><span class="step">5</span>The checklist</h2>
      <p>When the steps are done, reset checks that nothing of Kevaso is left: no unit, process, file, mount, link,
      address, nftables table, container, loop device, user or volume group, no <code>DOCKER*</code> iptables chain when
      reset removed Docker, and nothing listening on 2379, 2380 or 6443. It names anything it finds.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The machine is as it was before Kevaso, apart from what you chose to keep. <code>kvoadm system install</code> or
      <code>kvoadm worker install</code> can set it up again.</p></div>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p>A step that fails does not stop the later steps. The command fails and prints <code>Steps that failed</code>, and
      the install record is kept, so the next <code>kvoadm reset</code> still knows what to undo.</p>
      <p><code>the host changed since it was shown: …</code>: something appeared while you read the plan. Nothing was
      removed and <code>kevasod</code> is started again. Run reset again to see the new plan.</p>
      <p><code>NO INSTALL RECORD</code>: an install older than the record. Reset uses fixed lists only: it purges no
      package and leaves IP forwarding alone.</p></div>

      <p>This is the last lesson on machines. Next in Administer: day-to-day operations.</p>`
    return runLab(root, 'lab-reset', beats)
  },
}
