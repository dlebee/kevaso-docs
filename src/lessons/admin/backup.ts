import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="kvoadm on your computer takes a backup of the control plane over SSH. The file lands on your computer, sealed to the recovery key, which is kept somewhere else.">
  <g class="box" id="cp"><rect x="14" y="30" width="210" height="180" rx="14"/></g>
  <text x="30" y="56" class="sub">control plane hv1</text>
  <text x="30" y="92" class="label">every object</text>
  <text x="30" y="116" class="sub">secrets, still sealed</text>
  <text x="30" y="138" class="sub">the cluster CA</text>
  <text x="30" y="160" class="sub">the audit log</text>
  <text x="30" y="192" class="phase" id="cp-s">keeps running</text>

  <path class="wire" id="w" d="M300 86 L224 86"/>
  <text x="262" y="76" text-anchor="middle" class="tiny">SSH</text>
  <path class="wire hide" id="back" d="M224 150 L300 150"/>

  <g class="box" id="pc"><rect x="300" y="30" width="230" height="180" rx="14"/></g>
  <text x="316" y="56" class="sub">your computer</text>
  <g class="box" id="adm"><rect x="316" y="68" width="198" height="38" rx="9"/></g>
  <text x="415" y="92" text-anchor="middle" class="label">kvoadm backup</text>
  <g class="box ghost" id="file"><rect x="316" y="124" width="198" height="56" rx="9"/></g>
  <text x="415" y="148" text-anchor="middle" class="sub hide" id="file-t">home-2026-11-12.kvb</text>
  <text x="415" y="166" text-anchor="middle" class="tiny hide" id="file-s">sealed to the recovery key</text>

  <g class="box" id="key"><rect x="552" y="84" width="156" height="72" rx="12"/></g>
  <text x="630" y="112" text-anchor="middle" class="label">recovery key</text>
  <text x="630" y="130" text-anchor="middle" class="tiny">offline, kept</text>
  <text x="630" y="144" text-anchor="middle" class="tiny">somewhere else</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The control plane holds the cluster: every object, the secrets, the cluster CA.',
    draw: (s) => on(s, '#cp'),
  },
  {
    say: 'kvoadm takes the backup over SSH. The control plane keeps running meanwhile.',
    cmd: 'bin/kvoadm backup hv1 --output home-2026-11-12.kvb',
    admin: true,
    draw: (s) => on(s, '#adm', '#w'),
  },
  {
    say: 'The file lands on your computer, readable only by you. An existing file is never overwritten.',
    out: ['ok:→ backup written to home-2026-11-12.kvb (212 KiB), sealed to your recovery key'],
    draw: (s) => {
      off(s, '#w')
      cls(s, '#back', 'on', 'hide')
      cls(s, '#file', 'on', 'ghost')
      cls(s, '#file-t, #file-s', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'Only the recovery key opens it. Keep the file and the key in different places.',
    draw: (s) => {
      off(s, '#back')
      cls(s, '#key', 'warn')
    },
    hold: 2800,
  },
]

export const backup: Lesson = {
  id: 'admin/backup',
  title: 'Back up',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Keep it running</span>
      <h1>Take a <span class="grad">backup</span></h1>
      <p class="lead">With one control-plane machine, losing it loses the cluster, unless you have a backup and the
      recovery key. <code>kvoadm backup</code> writes the backup as one small file.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="take"><span class="step">1</span>Take one</h2>
      ${labHTML('lab-backup', 'One command, one sealed file', svg, beats)}
      <p>The machine's name is enough: the <a href="#/admin/cluster-folder">cluster folder</a> has its SSH address, its host
      key and your key. Give each backup its own file name.</p>

      <h2 id="holds"><span class="step">2</span>What a backup holds</h2>
      <div class="table"><table>
        <tr><th>In it</th><th>Not in it</th></tr>
        <tr><td>Every object: namespaces, silos, secrets, egress policies, ingresses, roles, users</td><td>What's inside silos: their disks and volumes</td></tr>
        <tr><td>Secrets, still sealed</td><td>The master key file (rebuilt from the recovery key)</td></tr>
        <tr><td>The cluster CA, so certificates and <code>kvo</code> contexts keep working</td><td>Workers' own state (they rebuild it)</td></tr>
        <tr><td>The audit log</td><td></td></tr>
      </table></div>
      <p>Silo data is yours to back up, from inside the silo: a database dump, or your volumes' snapshots.</p>

      <h2 id="daily"><span class="step">3</span>Every day, by itself</h2>
      <p>Take one after every change you'd hate to redo, and at least daily. Keep it off the machine.</p>
      <div class="table"><table>
        <tr><th>Your computer</th><th>What runs it</th><th>How</th></tr>
        <tr><td>macOS</td><td>crontab</td><td>A line added with <code>crontab -e</code></td></tr>
        <tr><td>Linux</td><td>crontab</td><td>The same line</td></tr>
        <tr><td>Windows</td><td>Task Scheduler</td><td>A small script, <code>backup.ps1</code>, and one <code>schtasks</code> command. The task runs while you are signed in</td></tr>
      </table></div>
      <p>macOS and Linux, at 03:00, with the date in the file name:</p>
      <pre>0 3 * * * ~/kevaso/bin/kvoadm backup hv1 --output ~/backups/home-$(date +\\%F).kvb</pre>
      <p>Windows: save this line as <code>backup.ps1</code> in your home folder.</p>
      <pre>kvoadm backup hv1 --output "$HOME\\backups\\home-$(Get-Date -Format yyyy-MM-dd).kvb"</pre>
      <p>Then, in PowerShell, have it run at 03:00 every day:</p>
      <pre>schtasks /Create /SC DAILY /ST 03:00 /TN "Kevaso backup" /TR "powershell -NoProfile -File $HOME\\backup.ps1"</pre>
      <p>A scheduled run can't type a passphrase. Put the SSH key in <code>ssh-agent</code>, or use a key without one, kept
      just for this.</p>

      <h2 id="key"><span class="step">4</span>The recovery key</h2>
      <p>The <strong>recovery key</strong> is the <code>KVR1-…</code> key that <code>kvoadm system install</code> printed once. The
      control plane can make a backup without it, but only the key opens one.</p>
      <div class="table"><table>
        <tr><th>Someone has</th><th>They can read</th></tr>
        <tr><td>A backup alone</td><td>Nothing</td></tr>
        <tr><td>The recovery key alone</td><td>Nothing</td></tr>
        <tr><td>Both</td><td>Every secret in that backup</td></tr>
      </table></div>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>You have the cluster in a file that is useless on its own, and a key that is useless on its own. Together they bring
      the control plane back on a fresh machine.</p></div>

      <div class="callout warn"><strong class="t">If the recovery key leaks</strong>
      <p>Replace it, and save the new key it prints:</p>
      <pre>bin/kvoadm kms rotate hv1 <span class="hl">--new-recovery-key</span></pre>
      <p>Then take a new backup, delete the backups taken before (the leaked key opens them), and change the secrets that
      matter.</p>
      <p>Rotating works on a cluster with one system node only. With more, each keeps its own copy of the master key, and
      the rotate is refused before any key is made: <code>the master key can't be rotated on a cluster with 3 system nodes
      yet: each keeps its own copy</code>. A db-only system node counts.</p></div>

      <p>A backup you never restored is a hope. Next: <a href="#/admin/restore">restore one onto a fresh machine</a>.</p>`
    return runLab(root, 'lab-backup', beats)
  },
}
