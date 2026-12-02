import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="You make payments your default namespace, then empty it. Its silos, service, kept IPs and secrets go in order, and the namespace itself stays.">
  <g class="box" id="you"><rect x="14" y="80" width="120" height="70" rx="12"/></g>
  <text x="74" y="112" text-anchor="middle" class="label">you</text>
  <text x="74" y="132" text-anchor="middle" class="sub">kvo</text>
  <path class="wire" id="w1" d="M134 115 L184 115"/>
  <g class="box" id="ns"><rect x="184" y="20" width="522" height="190" rx="14"/></g>
  <text x="200" y="46" class="sub">namespace payments</text>
  <g class="box" id="silos"><rect x="200" y="64" width="116" height="92" rx="12"/></g>
  <text x="258" y="104" text-anchor="middle" class="label">3 silos</text>
  <text x="258" y="124" text-anchor="middle" class="sub">2 with disks</text>
  <g class="box" id="svc"><rect x="324" y="64" width="116" height="92" rx="12"/></g>
  <text x="382" y="104" text-anchor="middle" class="label">1 service</text>
  <text x="382" y="124" text-anchor="middle" class="sub">a balancer</text>
  <g class="box" id="ips"><rect x="448" y="64" width="116" height="92" rx="12"/></g>
  <text x="506" y="104" text-anchor="middle" class="label">2 kept IPs</text>
  <text x="506" y="124" text-anchor="middle" class="sub">addresses</text>
  <g class="box" id="secrets"><rect x="572" y="64" width="116" height="92" rx="12"/></g>
  <text x="630" y="104" text-anchor="middle" class="label">4 secrets</text>
  <text x="630" y="124" text-anchor="middle" class="sub">and access</text>
  <text x="444" y="190" text-anchor="middle" class="phase" id="nsphase"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'You make payments your default, so later commands can leave out -n.',
    cmd: 'kvo ns payments',
    out: ['ok:default namespace for kevaso-example-com is now payments'],
    draw: (s) => on(s, '#you', '#w1', '#ns'),
  },
  {
    say: 'Emptying it lists what is there and asks once. You answer y.',
    cmd: 'kvo delete all',
    out: [
      'namespace payments holds resources: 3 silos (2 with disks), 1 service, 2 kept IPs, 4 secrets.',
      'This deletes all of them (stop silos, remove load balancers, release IPs, delete the rest, delete secrets and access); the namespace stays. Are you sure? [y/N] y',
    ],
    draw: (s) => text(s, '#nsphase', 'asking once'),
    hold: 2400,
  },
  {
    say: 'Silos go first, with their disks. Each step waits until what it deleted is gone.',
    out: ['step 1/5, stop silos: waiting on 3 silos (api, ledger, worker)'],
    draw: (s) => {
      cls(s, '#silos', 'warn')
      text(s, '#nsphase', 'step 1/5 · stop silos')
    },
    hold: 2000,
  },
  {
    say: 'Then the balancers, then the kept IPs: their addresses go back.',
    out: ['step 3/5, release IPs: waiting on 2 kept IPs (front, front-2)'],
    draw: (s) => {
      cls(s, '#silos, #svc', 'ghost', 'warn')
      cls(s, '#ips', 'warn')
      text(s, '#nsphase', 'step 3/5 · release IPs')
    },
    hold: 2000,
  },
  {
    say: 'Secrets and access go last. The namespace stays, ready to use again.',
    out: ['ok:deleted everything in namespace payments'],
    draw: (s) => {
      off(s, '#w1')
      cls(s, '#ips, #secrets', 'ghost', 'warn')
      text(s, '#nsphase', 'empty · still here')
    },
    hold: 2800,
  },
]

export const namespaces: Lesson = {
  id: 'use/namespaces',
  title: 'Namespaces',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Secrets and access</span>
      <h1><span class="grad">Namespaces</span></h1>
      <p class="lead">A <strong>namespace</strong> holds a team's things: silos and sets, services, ingresses, IPs,
      secrets, egress policies and roles. Names are unique inside one, and roles are given in one.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="work"><span class="step">1</span>Work in one</h2>
      <p>An administrator makes namespaces. You work in the ones you're invited to. <code>-n NS</code> picks one for a
      single command, and <code>kvo ns</code> sets your default:</p>
      <div class="table"><table>
        <tr><th>Command</th><th>Does</th></tr>
        <tr><td><code>kvo ns</code></td><td>Shows your default namespace</td></tr>
        <tr><td><code>kvo ns payments</code></td><td>Makes <code>payments</code> the default for your current context</td></tr>
        <tr><td><code>kvo get silos -n shop</code></td><td>One command in another namespace</td></tr>
        <tr><td><code>kvo get silos -A</code></td><td>Every namespace you may read</td></tr>
      </table></div>

      <h2 id="empty"><span class="step">2</span>Empty one</h2>
      <p><code>kvo delete all</code> deletes everything in a namespace, secrets included. The namespace itself stays.</p>
      ${labHTML('lab-ns', 'Emptying a namespace, in order', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Kevaso deleted in a fixed order, and each step waited for the one before. So nothing was cut off from a secret
      or an address while it still ran. Deleting silos deleted their disks and volumes. Kept IPs were released: their
      addresses went back.</p></div>

      <div class="table"><table>
        <tr><th>Step</th><th>What goes</th></tr>
        <tr><td>1. Stop silos</td><td>SiloSets and silos, with their disks and volumes</td></tr>
        <tr><td>2. Remove load balancers</td><td>Services, Ingresses and leases. Their balancers are deleted with them</td></tr>
        <tr><td>3. Release IPs</td><td>IP sets and IPs</td></tr>
        <tr><td>4. Delete the rest</td><td>Every other kind in it, built in or your own</td></tr>
        <tr><td>5. Delete secrets and access</td><td>Egress policies, secrets, role bindings, roles, service accounts</td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">When it refuses</strong>
      <p>You need the right to delete each thing in the namespace. <code>kvo</code> checks every object first. If you may
      not delete one, it names them and deletes nothing. With no terminal to ask on, it refuses unless you add
      <code>--yes</code>. If a step stops, fix the cause and run the same command again: it carries on from that
      step.</p></div>

      <h2 id="delete"><span class="step">3</span>Delete the namespace itself</h2>
      <p>This is a cluster admin's command. It deletes what the namespace holds, in the same order, then the namespace.
      It asks once, and <code>--yes</code> answers. An empty namespace is deleted without a question.</p>
      <pre>kvo delete namespace payments</pre>
      <p>The last line is <code>namespace/payments deleted</code>. If a step stops, the namespace stays
      <span class="chip warn">Terminating</span>, holding what is left, and the error names the step and why. Run the
      same command again to carry on. This shows where it is:</p>
      <pre>kvo describe namespace payments</pre>
      <p>The yes is for what was shown. If something new appears in the namespace before the delete starts, it is
      refused and you are asked again.</p>

      <p>Next comes the reference: <a href="#/use/reference">every kvo command</a> on one page.</p>`
    return runLab(root, 'lab-ns', beats)
  },
}
