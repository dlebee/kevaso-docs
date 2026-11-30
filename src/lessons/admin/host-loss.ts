import type { Lesson } from '../types.ts'
import { labHTML, runLab, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="Host hv2 goes quiet and is marked Unknown, then is drained: the silo web is handed to hv1 while the silo db stays, and removing hv2 leaves db unschedulable.">
  <g class="box on" id="hv1"><rect x="14" y="30" width="300" height="206" rx="14"/></g>
  <text x="30" y="56" class="sub">hv1</text>
  <text x="298" y="56" text-anchor="end" class="phase">Ready</text>
  <g class="box ghost" id="web2"><rect x="34" y="76" width="260" height="60" rx="9"/></g>
  <text x="164" y="102" text-anchor="middle" class="label hide" id="web2-t">web</text>
  <text x="164" y="122" text-anchor="middle" class="tiny hide" id="web2-s">waiting for hv2 to let go</text>
  <path class="wire hide" id="move" d="M426 106 L294 106"/>
  <text x="360" y="96" text-anchor="middle" class="tiny hide" id="move-t">hand-off</text>
  <g class="box on" id="hv2"><rect x="406" y="30" width="300" height="206" rx="14"/></g>
  <text x="422" y="56" class="sub">hv2</text>
  <text x="690" y="56" text-anchor="end" class="phase" id="hv2-s">Ready</text>
  <g class="box on" id="web"><rect x="426" y="76" width="260" height="60" rx="9"/></g>
  <text x="556" y="102" text-anchor="middle" class="label" id="web-t">web</text>
  <text x="556" y="122" text-anchor="middle" class="tiny" id="web-s">onHostLoss: Recreate</text>
  <g class="box on" id="db"><rect x="426" y="156" width="260" height="60" rx="9"/></g>
  <text x="556" y="182" text-anchor="middle" class="label">db</text>
  <text x="556" y="202" text-anchor="middle" class="tiny" id="db-s">onHostLoss: Move · local disk</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'hv2 stops reporting. After 40 seconds it is marked Unknown. Nothing is moved: its silos may still be running.',
    draw: (s) => {
      cls(s, '#hv2', 'warn', 'on')
      text(s, '#hv2-s', 'Unknown')
    },
    hold: 2600,
  },
  {
    say: 'It was only cut off, and it reports again. Now take it out on purpose, while it is up.',
    draw: (s) => {
      cls(s, '#hv2', 'on', 'warn')
      text(s, '#hv2-s', 'Ready')
    },
  },
  {
    say: 'Drain cordons the host, then hands off each silo that has onHostLoss: Recreate. The others stay.',
    cmd: 'bin/kvoadm host drain hv2',
    admin: true,
    out: [
      '→ hv2 is cordoned: no new silos land on it',
      '→ demo/web: recreated elsewhere (onHostLoss: Recreate)',
      'warn:→ demo/db stays: onHostLoss Move pins it to hv2 (its disk is local). Delete it, or change its policy, to empty the host',
    ],
    draw: (s) => {
      cls(s, '#hv2', 'warn', 'on')
      text(s, '#hv2-s', 'cordoned')
      cls(s, '#web', 'warn', 'on')
      cls(s, '#web2', 'warn', 'ghost')
      cls(s, '#web2-t, #web2-s, #move-t', '', 'hide')
      cls(s, '#move', 'on', 'hide')
    },
    hold: 2800,
  },
  {
    say: 'hv1 starts web only after hv2 has stopped it and let go, so two copies never run. It starts from its image.',
    draw: (s) => {
      off(s, '#move')
      cls(s, '#move, #move-t', 'hide')
      cls(s, '#web', 'ghost', 'warn')
      cls(s, '#web-t, #web-s', 'hide')
      cls(s, '#web2', 'on', 'warn')
      text(s, '#web2-s', 'Running, from its image')
    },
    hold: 2200,
  },
  {
    say: 'Now remove hv2 for good. A silo is still placed on it, so kvoadm lists what happens and asks.',
    cmd: 'bin/kvoadm host remove hv2',
    admin: true,
    out: [
      '→ deleting hv2 starts these silos elsewhere:',
      '→   (none)',
      '→ these stay unschedulable:',
      '→   demo/db',
      'warn:→ Is hv2 off or wiped? [y/N]',
    ],
    hold: 2800,
  },
  {
    say: 'You answer y. The host is gone from the cluster. db stays in the cluster, running nowhere, and its disk is out of reach.',
    out: ['→ host hv2 removed from the cluster; the machine itself is yours (stop it: systemctl disable --now kevasod)'],
    draw: (s) => {
      cls(s, '#hv2', 'bad', 'warn')
      text(s, '#hv2-s', 'removed')
      cls(s, '#db', 'bad', 'on')
      text(s, '#db-s', 'Unschedulable · HostDeleted')
    },
    hold: 3200,
  },
]

export const hostLoss: Lesson = {
  id: 'admin/host-loss',
  title: 'When a host is lost',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Machines</span>
      <h1>When a host is <span class="grad">lost</span></h1>
      <p class="lead">Machines fail and need maintenance. Kevaso never guesses that a quiet machine is off: you take a
      host out on purpose, by draining it or by removing it.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="cards">
        <div class="card"><h4>Unknown</h4><p>A host that stops reporting for 40 seconds. Nothing is moved because of it.</p></div>
        <div class="card"><h4>Drain</h4><p>For maintenance. The host takes no new silos and hands off the ones that allow it.</p></div>
        <div class="card"><h4>Remove</h4><p>For good. You confirm the machine is off or wiped.</p></div>
      </div>

      <h2 id="watch"><span class="step">1</span>Drain, then remove</h2>
      ${labHTML('lab-host-loss', 'A host goes quiet, is drained, then removed', svg, beats)}

      <p><code>drain</code> does not wait: it returns once the new state is written. <code>kvoadm host list</code> shows the
      host as <code>cordoned</code>. Bring it back with:</p>
      <pre>bin/kvoadm host uncordon hv2</pre>
      <p><code>drain</code>, <code>uncordon</code> and <code>host list</code> go through the API, so a cluster admin can also
      run them as <code>kvo host drain hv2</code>. <code>host remove</code> is <code>kvoadm</code>'s alone.</p>
      <p>A <strong>hand-off</strong> is how a silo changes host: the old host stops it and lets go, then the new host
      starts it. A container silo is handed off only with <code>onHostLoss: Recreate</code>.</p>

      <h2 id="silos"><span class="step">2</span>What happens to the silos of a removed host</h2>
      <div class="table"><table>
        <tr><th>The silo</th><th>After the host is removed</th></tr>
        <tr><td><code>onHostLoss: Recreate</code></td><td>A fresh copy starts on another host, from its image</td></tr>
        <tr><td><code>onHostLoss: Move</code>, and every disk and volume can attach elsewhere</td><td>It starts on another host with its data</td></tr>
        <tr><td>Anything else, for example a microVM with a local root disk</td><td>It stays in the cluster, running nowhere, with the condition <code>Unschedulable</code>, reason <code>HostDeleted</code></td></tr>
        <tr><td>Moving from the removed host</td><td>The hand-off ends, and the silo starts on its new host</td></tr>
      </table></div>
      <p>Removing a host never deletes a volume. To run a <code>HostDeleted</code> silo again, start a fresh copy:</p>
      <pre>kvo move silo db -n demo --to hv1 <span class="hl">--recreate</span></pre>
      <p>A host with no silos is removed at once, with no question. In a script, answer yes with
      <code>--confirm-off</code>:</p>
      <pre>bin/kvoadm host remove hv2 <span class="hl">--confirm-off</span></pre>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Your "yes, it is off" is what lets the silos start somewhere else, since Kevaso can't stop the old copies itself.
      From that moment the removed host's certificate is refused. If the machine is still on after all, its
      <code>kevasod</code> stops every silo it runs and keeps every disk.</p></div>

      <div class="callout warn"><strong class="t">When the old host is dead</strong>
      <p>A hand-off waits for the old host to let go. If <code>hv2</code> is down, the silo stays in <code>Moving</code>.
      Once you know the old copy is off, end the hand-off yourself:</p>
      <pre>bin/kvoadm kvo move silo web -n demo --to hv1 --confirm-fenced</pre>
      <p><code>kvoadm host drain</code> has no such flag: drain a host while it is up.</p></div>

      <h2 id="again"><span class="step">3</span>Use the machine again</h2>
      <p>Add it again with <code>kvoadm worker install</code>, under the same name. The old certificate folder is moved aside and
      the machine joins with a new one. A silo marked <code>HostDeleted</code> stays that way. To start clean, with the
      old silos' disks gone, <a href="#/admin/reset">reset the machine</a> first.</p>`
    return runLab(root, 'lab-host-loss', beats)
  },
}
