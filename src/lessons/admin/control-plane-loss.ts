import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const cutSvg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="Worker hv1 loses the control plane. The silo api keeps running. The silo signer, which asked for Stop, is killed by the fence after two minutes, and starts on hv1 again when contact returns. Nothing is started on hv2.">
  <g class="box" id="cp"><rect x="14" y="20" width="180" height="70" rx="14"/></g>
  <text x="104" y="50" text-anchor="middle" class="label">control plane</text>
  <text x="104" y="70" text-anchor="middle" class="tiny hide" id="cp-s">marks hv1 Unknown</text>
  <path class="wire" id="link" d="M194 55 L250 55"/>
  <path class="wire" id="link2" d="M104 90 L104 215 L250 215"/>

  <g class="box" id="hv1"><rect x="250" y="20" width="456" height="150" rx="14"/></g>
  <text x="266" y="44" class="sub">worker hv1</text>
  <g class="box" id="api"><rect x="266" y="54" width="200" height="66" rx="9"/></g>
  <text x="366" y="76" text-anchor="middle" class="label">api</text>
  <text x="366" y="93" text-anchor="middle" class="tiny">Continue (the default)</text>
  <text x="366" y="110" text-anchor="middle" class="phase">Running</text>
  <g class="box" id="sg"><rect x="486" y="54" width="204" height="66" rx="9"/></g>
  <text x="588" y="76" text-anchor="middle" class="label">signer</text>
  <text x="588" y="93" text-anchor="middle" class="tiny">Stop · after: 2m</text>
  <text x="588" y="110" text-anchor="middle" class="phase" id="sg-p">Running</text>
  <g class="box" id="fence"><rect x="266" y="128" width="424" height="32" rx="9"/></g>
  <text x="478" y="149" text-anchor="middle" class="sub" id="fence-t">the fence · watches the last contact</text>

  <g class="box" id="hv2"><rect x="250" y="184" width="456" height="62" rx="14"/></g>
  <text x="266" y="219" class="sub">worker hv2</text>
  <g class="box ghost" id="sg2"><rect x="486" y="192" width="204" height="46" rx="9"/></g>
  <text x="588" y="212" text-anchor="middle" class="label hide" id="sg2-t">signer</text>
  <text x="588" y="229" text-anchor="middle" class="phase hide" id="sg2-p">Running</text>
</svg>`

const cutBeats: Beat[] = [
  {
    say: 'Two silos on hv1. api keeps the default. signer asked to be stopped when its worker is cut off.',
    draw: (s) => on(s, '#cp', '#link', '#link2', '#api', '#sg'),
    hold: 2200,
  },
  {
    say: 'hv1 can no longer reach the control plane. By default nothing changes: every silo keeps running.',
    draw: (s) => {
      off(s, '#link')
      cls(s, '#hv1', 'warn')
    },
    hold: 2200,
  },
  {
    say: 'After 40 seconds without a heartbeat, the control plane marks the host Unknown. It starts no other copy.',
    cmd: 'bin/kvoadm kvo get silos -n payments -o wide',
    admin: true,
    out: [
      'NAME     RUNTIME            PHASE     READY   HOST   SILO IP     SILO IPV6   MOVABLE                                    ON-CP-LOSS       AGE',
      'warn:api      cloud-hypervisor   Unknown   yes     hv1    10.64.1.5   -           no: pinned to hv1 (its disks stay there)   -                3d',
      'warn:signer   docker             Unknown   yes     hv1    10.64.1.6   -           yes: any worker                            stops after 2m   3d',
    ],
    draw: (s) => cls(s, '#cp-s', '', 'hide'),
    hold: 2600,
  },
  {
    say: 'Two minutes after the last contact, the fence kills signer. It is a kill, not a shutdown. api is not touched.',
    draw: (s) => {
      cls(s, '#fence', 'warn')
      cls(s, '#sg', 'bad', 'on')
      text(s, '#sg-p', 'stopped by the fence')
      cls(s, '#sg-p', 'tiny', 'phase')
    },
    hold: 2600,
  },
  {
    say: 'Contact returns, and signer starts again on hv1. Nothing was started on hv2: only a person can move it while hv1 is cut off.',
    draw: (s) => {
      on(s, '#link')
      cls(s, '#hv1, #fence', '', 'warn')
      cls(s, '#cp-s', 'hide')
      cls(s, '#sg', '', 'bad')
      text(s, '#sg-p', 'Running')
      cls(s, '#sg-p', 'phase', 'tiny')
    },
    hold: 3200,
  },
]

const holdSvg = `<svg class="viz" viewBox="0 0 720 220" role="img" aria-label="A worker keeps a record of the highest change number it saw. When the control plane answers with a lower one, the worker holds and its silo keeps running, until kvoadm host trust-control-plane sets the record aside.">
  <g class="box" id="cp"><rect x="14" y="50" width="240" height="110" rx="14"/></g>
  <text x="30" y="80" class="label">control plane</text>
  <text x="30" y="102" class="sub" id="cp-t">numbers every change</text>
  <text x="30" y="124" class="tiny hide" id="cp-n">now answers with a lower number</text>
  <path class="wire" id="hw" d="M254 105 L420 105"/>

  <g class="box" id="wk"><rect x="420" y="20" width="286" height="180" rx="14"/></g>
  <text x="436" y="44" class="sub">worker baremetal-1</text>
  <text x="690" y="44" text-anchor="end" class="sub hide" id="held">Held</text>
  <g class="box" id="rec"><rect x="436" y="56" width="254" height="54" rx="9"/></g>
  <text x="563" y="78" text-anchor="middle" class="sub">control-plane-watermark.json</text>
  <text x="563" y="96" text-anchor="middle" class="tiny" id="rec-s">the highest change number it saw</text>
  <g class="box on" id="silo"><rect x="436" y="122" width="254" height="62" rx="9"/></g>
  <text x="563" y="148" text-anchor="middle" class="label">silo web</text>
  <text x="563" y="168" text-anchor="middle" class="phase">Running</text>
</svg>`

const holdBeats: Beat[] = [
  {
    say: 'A worker remembers the highest change number it has seen from its control plane.',
    draw: (s) => on(s, '#cp', '#hw', '#rec'),
    hold: 2000,
  },
  {
    say: 'A disk snapshot is put back, so the control plane answers with a lower number. The worker holds: silos keep running, nothing is applied or deleted.',
    draw: (s) => {
      cls(s, '#cp', 'warn', 'on')
      cls(s, '#cp-n, #held', '', 'hide')
      off(s, '#hw')
      cls(s, '#wk', 'warn')
    },
    hold: 2800,
  },
  {
    say: "The host's ControlPlaneBehind condition is True, reason Held. Its message ends \"(it doesn't end by itself)\".",
    cmd: 'bin/kvoadm kvo describe host baremetal-1',
    admin: true,
    hold: 2600,
  },
  {
    say: 'You checked that this control plane is the newest of the cluster. The command says what it will do, and asks.',
    cmd: 'bin/kvoadm host trust-control-plane baremetal-1',
    admin: true,
    out: [
      'kvoadm will keep it as /var/lib/kevaso/control-plane-watermark.json.unreadable-TIME and restart kevasod: the worker then trusts the control plane it reaches next as its own.',
      'warn:Type yes to go on: ',
    ],
    draw: (s) => cls(s, '#rec', 'warn', 'on'),
    hold: 2600,
  },
  {
    say: 'The record is set aside and kevasod restarts. The worker trusts the control plane it reaches next.',
    out: ['ok:→ set aside; kevasod restarted on baremetal-1: it trusts the control plane it reaches next'],
    draw: (s) => {
      cls(s, '#rec', 'ghost', 'warn')
      text(s, '#rec-s', 'set aside')
      cls(s, '#wk', 'on', 'warn')
      cls(s, '#held, #cp-n', 'hide')
      cls(s, '#cp', 'on', 'warn')
      on(s, '#hw')
    },
    hold: 3000,
  },
]

export const controlPlaneLoss: Lesson = {
  id: 'admin/control-plane-loss',
  title: 'When the control plane is lost',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Keep it running</span>
      <h1>When the control plane is <span class="grad">lost</span></h1>
      <p class="lead">By default, nothing changes. A worker that can't reach the control plane keeps running every silo, and
      the control plane never starts a second copy by itself.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <p>From the control plane, a cut-off worker and a dead one look the same. A second copy elsewhere could mean two
      writers of the same data. Kevaso does not guess.</p>

      <div class="callout warn"><strong class="t">Plan for a worker that doesn't come back</strong>
      <p>A worker that comes back is a bonus, not a plan. A silo's own disk is lost with its worker. Keep what must survive
      on a volume, on a class that travels, so the silo can start again elsewhere. Don't wait for a worker to return.</p></div>

      <h2 id="cut"><span class="step">1</span>What silos do</h2>
      ${labHTML('lab-cut', 'A worker cut off from the control plane', cutSvg, cutBeats)}

      <p>A silo chooses with <code>onControlPlaneLoss</code>, under <code>spec.availability</code>:</p>
      <pre><span class="k">availability</span>:
  <span class="k">onHostLoss</span>: Recreate
  <span class="hl"><span class="k">onControlPlaneLoss</span>: Stop</span>
  <span class="hl"><span class="k">after</span>: 2m</span></pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Values</th><th>Default</th><th>Limits</th></tr>
        <tr><td><code>onControlPlaneLoss</code></td><td><code>Continue</code>, <code>Stop</code></td><td><code>Continue</code></td><td><code>Stop</code> is refused on <code>openshell</code> and <code>openshell-container</code></td></tr>
        <tr><td><code>after</code></td><td>A duration: <code>2m</code>, <code>90s</code></td><td><code>2m</code> with <code>Stop</code></td><td><code>30s</code> to <code>24h</code>. Only with <code>Stop</code></td></tr>
      </table></div>
      <p><code>after</code> counts from the last time the worker reported to the control plane.</p>

      <h2 id="fence"><span class="step">2</span>The fence</h2>
      <p>The <strong>fence</strong> is a second, small service on every worker, <code>kevaso-fence.service</code>.
      <code>kvoadm</code> installs it. It kills a <code>Stop</code> silo when the last contact is older than that silo's
      <code>after</code>, even when <code>kevasod</code> itself is not running. On a host with no <code>Stop</code> silo it
      does nothing.</p>
      <p>The control plane never starts a <code>Stop</code> silo elsewhere by itself. If its worker does come back and
      nobody moved the silo, it starts there again. If a person moved it meanwhile (step 3 below), the worker deletes its
      copy.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p><code>api</code> ran through the whole cut. <code>signer</code> was down from the kill until hv1 was back,
      so it never ran twice. That is the trade: <code>Stop</code> buys one copy at most, and pays with downtime.</p></div>

      <div class="callout warn"><strong class="t">Don't use Stop with one control plane</strong>
      <p>The silo stops every time the control plane is out of reach for <code>after</code>: a reboot, an upgrade, a network
      blip. Applying it on a cluster with exactly one system node prints a warning. Use it with
      <a href="#/admin/ha">more control planes</a>.</p></div>

      <h2 id="move"><span class="step">3</span>Moving a silo off a host you know is off</h2>
      <p>For a default silo, the proof is you. Power the machine off, or force-stop it through its provider. Then say so:</p>
      <pre>bin/kvoadm kvo move silo api -n payments --to hv2 <span class="hl">--confirm-fenced</span></pre>
      <p>Add <code>--recreate</code> for a silo with <code>onHostLoss: Recreate</code>: it starts a fresh copy from its image.
      Say it only when it is true. If the old copy still runs, you now have two.</p>
      <p>This works for a <code>Stop</code> silo too, once its fence has stopped it. If the old worker comes back, it
      deletes its copy and its own disk. Volumes on a class that travels stay with the silo.</p>

      <h2 id="held"><span class="step">4</span>A control plane older than the worker saw</h2>
      <p>The store numbers every change. If a control plane answers with a lower number than a worker already saw, the
      worker does not trust it. It <strong>holds</strong>.</p>
      ${labHTML('lab-hold', 'A held worker, and how the hold ends', holdSvg, holdBeats)}

      <div class="table"><table>
        <tr><th>A held worker</th><th></th></tr>
        <tr><td>Silos</td><td>Keep running, all of them, as they are</td></tr>
        <tr><td>Deletes</td><td>None: no silo, volume, secret file, lease or route is removed</td></tr>
        <tr><td>New desired state</td><td>None applied from that control plane</td></tr>
        <tr><td>Heartbeats</td><td>Keeps sending them</td></tr>
        <tr><td>Where you see it</td><td><code>ControlPlaneBehind</code>, status <code>True</code>, reason <code>Held</code>, in <code>bin/kvoadm kvo describe host</code></td></tr>
      </table></div>
      <p>The condition's message:</p>
      <pre>the control plane is older than what this worker saw: kept history … revision … (epoch …), seen history … revision … (epoch …). Every silo keeps running as it is and nothing is applied until a deliberate restore (kvoadm system install --restore) starts a new history, or a person who checked the control plane runs kvoadm host trust-control-plane [USER@]ADDRESS for this host <span class="hl">(it doesn't end by itself)</span></pre>
      <p>So a hold ends in two ways: a <a href="#/admin/restore">deliberate restore</a>, or
      <code>kvoadm host trust-control-plane</code>. Run it only once you know that control plane is the newest of this
      cluster, and that every silo this host runs is placed here in it.</p>

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>HOST</code> or <code>[USER@]ADDRESS</code></td><td>The worker: its name, or its address. The user defaults to <code>root</code>. Your key comes from the cluster folder</td></tr>
        <tr><td><code>--host-key SHA256:…</code></td><td>The machine's host key. Without it, you confirm the fingerprint</td></tr>
        <tr><td><code>--ssh-port N</code></td><td>The machine's SSH port (default 22)</td></tr>
        <tr><td><code>--ssh-wait D</code></td><td>How long to wait for its SSH to answer (default 60 s)</td></tr>
        <tr><td><code>--data DIR</code></td><td>The worker's data directory (default <code>/var/lib/kevaso</code>)</td></tr>
        <tr><td><code>--yes</code></td><td>Don't ask</td></tr>
      </table></div>
      <p>The same command clears a record that can't be read: reason <code>WatermarkUnreadable</code>. A record that is
      readable and not held is left alone.</p>

      <p>That is the end of Keep it running. Every command you used is in the
      <a href="#/admin/reference">kvoadm reference</a>.</p>`
    const stopCut = runLab(root, 'lab-cut', cutBeats)
    const stopHold = runLab(root, 'lab-hold', holdBeats)
    return () => {
      stopCut()
      stopHold()
    }
  },
}
