import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="One system node moves from SQLite to etcd, then two more system nodes join as learners and become voters. When the leader is lost, another leads and the worker keeps reporting to the others.">
  <g class="box" id="n1"><rect x="14" y="20" width="212" height="110" rx="14"/></g>
  <text x="30" y="46" class="label">hv1</text>
  <text x="30" y="66" class="sub" id="st1">store: SQLite</text>
  <text x="30" y="86" class="phase" id="r1">leader</text>
  <text x="30" y="106" class="tiny" id="a1">serves the API</text>

  <path class="wire hide" id="p12" d="M226 75 L254 75"/>
  <g class="box ghost" id="n2"><rect x="254" y="20" width="212" height="110" rx="14"/></g>
  <text x="270" y="46" class="label hide" id="t2">sys2</text>
  <text x="270" y="66" class="sub hide" id="st2">store: etcd</text>
  <text x="270" y="86" class="phase hide" id="r2">learner</text>
  <text x="270" y="106" class="tiny hide" id="a2">serves the API</text>

  <path class="wire hide" id="p23" d="M466 75 L494 75"/>
  <g class="box ghost" id="n3"><rect x="494" y="20" width="212" height="110" rx="14"/></g>
  <text x="510" y="46" class="label hide" id="t3">sys3</text>
  <text x="510" y="66" class="sub hide" id="st3">store: etcd</text>
  <text x="510" y="86" class="phase hide" id="r3">learner</text>
  <text x="510" y="106" class="tiny hide" id="a3">serves the API</text>

  <path class="wire" id="k1" d="M300 180 L160 130"/>
  <path class="wire hide" id="k2" d="M360 180 L360 130"/>
  <path class="wire hide" id="k3" d="M420 180 L560 130"/>
  <g class="box on" id="wk"><rect x="254" y="180" width="212" height="56" rx="12"/></g>
  <text x="360" y="204" text-anchor="middle" class="label">hv2 · worker</text>
  <text x="360" y="222" text-anchor="middle" class="tiny">silos keep running</text>
</svg>`

const join = (s: SVGElement, n: string) => {
  cls(s, `#n${n}`, 'warn', 'ghost')
  cls(s, `#t${n}, #st${n}, #r${n}`, '', 'hide')
}
const voter = (s: SVGElement, n: string) => {
  cls(s, `#n${n}`, 'on', 'warn')
  text(s, `#r${n}`, 'voter')
  cls(s, `#a${n}`, '', 'hide')
  cls(s, `#k${n}`, 'on', 'hide')
}

const beats: Beat[] = [
  {
    say: 'One system node, on the default SQLite store. Lose it and the control plane is down until it is back.',
    draw: (s) => on(s, '#n1', '#k1'),
    hold: 2000,
  },
  {
    say: 'More system nodes need the etcd store. One command switches, once. The API is away for a moment.',
    cmd: 'bin/kvoadm store migrate root@203.0.113.10 --ssh-key ~/.ssh/kevaso_ed25519',
    admin: true,
    out: ['→ hv1 restarted with --store etcd (store.db moves into etcd on this start; watchers re-list)'],
    draw: (s) => text(s, '#st1', 'store: etcd'),
    hold: 2200,
  },
  {
    say: 'Add a second system node. It joins the store as a learner and catches up.',
    cmd: 'bin/kvoadm host add root@203.0.113.11 --ssh-key ~/.ssh/kevaso_ed25519 --kevasod bin/kevasod-linux-amd64 --install control-plane --name sys2',
    admin: true,
    out: ['→ host sys2 registered (system node)', "→ kevasod started: joining the store as a learner (it's promoted once it has caught up)"],
    draw: (s) => {
      join(s, '2')
      cls(s, '#p12', 'on', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'When it has caught up, the leader makes it a voter. It serves the API, and your kvo context lists it too.',
    draw: (s) => voter(s, '2'),
    hold: 2000,
  },
  {
    say: 'The third joins the same way, one at a time. Three votes: the cluster can lose one machine.',
    cmd: 'bin/kvoadm host add root@203.0.113.12 --ssh-key ~/.ssh/kevaso_ed25519 --kevasod bin/kevasod-linux-amd64 --install control-plane --name sys3',
    admin: true,
    out: ['→ host sys3 registered (system node)', "→ kevasod started: joining the store as a learner (it's promoted once it has caught up)"],
    draw: (s) => {
      join(s, '3')
      cls(s, '#p23', 'on', 'hide')
    },
    hold: 1800,
  },
  {
    say: 'Now the worker keeps a connection to every system node.',
    draw: (s) => voter(s, '3'),
    hold: 2000,
  },
  {
    say: 'The leader is lost. After 15 seconds of silence another one leads. The API answers at the others.',
    draw: (s) => {
      cls(s, '#n1', 'bad', 'on')
      text(s, '#r1', 'no answer')
      cls(s, '#r1', 'tiny', 'phase')
      cls(s, '#a1', 'hide')
      off(s, '#k1', '#p12')
      text(s, '#r2', 'leader')
    },
    hold: 3200,
  },
]

export const ha: Lesson = {
  id: 'admin/ha',
  title: 'More control planes',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Keep it running</span>
      <h1>More <span class="grad">control planes</span></h1>
      <p class="lead">One control-plane machine is one point of failure. With three, you can lose one and nothing stops:
      the API answers, silos are scheduled, <code>kvo exec</code> works.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <p>A machine that runs the control plane is a <strong>system node</strong>. Every system node serves the API. One of
      them, the <strong>leader</strong>, also runs the controllers and the scheduler.</p>

      <div class="table"><table>
        <tr><th>Setup</th><th>Machines</th><th>Lose one</th></tr>
        <tr><td>One system node (default)</td><td>1</td><td>The control plane is down until it's back</td></tr>
        <tr><td>Three system nodes</td><td>3</td><td>Nothing stops</td></tr>
        <tr><td>Two system nodes and a light node</td><td>3 (one small)</td><td>Nothing stops</td></tr>
        <tr><td>Two system nodes only</td><td>2</td><td><span class="chip bad">don't</span> Losing either stops the store: two voters need both</td></tr>
      </table></div>

      <h2 id="store"><span class="step">1</span>The store</h2>
      <p>Every object in the cluster lives in the control plane's <strong>store</strong>. There are two.</p>
      <div class="table"><table>
        <tr><th>Store</th><th>Where</th><th>For</th></tr>
        <tr><td>SQLite (default)</td><td>One file, <code>/var/lib/kevaso/store.db</code></td><td>One control plane</td></tr>
        <tr><td>etcd</td><td>An etcd member inside <code>kevasod</code>, in <code>/var/lib/kevaso/etcd/</code></td><td>A control plane of several machines</td></tr>
      </table></div>
      <p>A new cluster starts on etcd with <code>kvoadm init … --store etcd</code>. A cluster on SQLite is switched with
      <code>kvoadm store migrate</code>. There is no switch back, so <a href="#/admin/backup">take a backup</a> first.</p>

      <h2 id="add"><span class="step">2</span>Add system nodes</h2>
      ${labHTML('lab-ha', 'From one system node to three', svg, beats)}

      <div class="table"><table>
        <tr><th>Flag of <code>host add</code></th><th>Meaning</th></tr>
        <tr><td><code>--install control-plane</code></td><td>A system node, not a worker</td></tr>
        <tr><td><code>--state-only</code></td><td>A light node: a vote only</td></tr>
        <tr><td><code>--cluster-dns NAME</code></td><td>A DNS name with one record per system node. It goes in every node's certificate, and it is the token issuer</td></tr>
        <tr><td><code>--internal-ip IP</code>, <code>--external-ip IP</code></td><td>The node's addresses. Give neither and the SSH address is its internal IP</td></tr>
      </table></div>
      <p>An existing worker can become a system node too, and keeps its worker part:</p>
      <pre>bin/kvoadm host install hv2 control-plane --ssh-key ~/.ssh/kevaso_ed25519</pre>

      <h2 id="light"><span class="step">3</span>The light node, for two machines</h2>
      <p>A <strong>light node</strong> runs only a vote in the store: no API, no controllers, no silos. Two big machines and
      the smallest one you have make three votes.</p>
      <pre>bin/kvoadm host add root@203.0.113.12 --ssh-key ~/.ssh/kevaso_ed25519 --kevasod bin/kevasod-linux-amd64 --install control-plane <span class="hl">--state-only</span> --name vote</pre>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The cluster sent each new node its CA and master key, sealed so that only that node can open them.
      <code>kvoadm</code> never saw them. <code>status.controlPlane</code> in
      <code>bin/kvoadm kvo get host sys2 -o yaml</code> says whether a node is a learner or a voter, and whether it leads.</p></div>

      <h2 id="lose"><span class="step">4</span>Losing a node</h2>
      <div class="table"><table>
        <tr><th>You lose</th><th>What happens</th></tr>
        <tr><td>A system node, of three</td><td>The others keep a majority. If the lost one led, another takes over after 15 seconds of silence</td></tr>
        <tr><td>The light node</td><td>Nothing stops, but now losing either of the other two stops the store. Fix it soon</td></tr>
        <tr><td>Two of three</td><td>The store has no majority and takes no changes. Silos keep running. Bring one back</td></tr>
      </table></div>
      <p>A node that comes back catches up by itself. To take one out for good, run <code>bin/kvoadm host remove sys3</code>.
      It is refused when it would lose the store's healthy majority.</p>

      <div class="callout warn"><strong class="t">What goes wrong</strong>
      <p>Open TCP 2380 between the system nodes only. Members talk over it with mutual TLS.</p>
      <p><code>host add … --install control-plane</code> refuses a cluster on SQLite and prints the
      <code>store migrate</code> command. Rotating the secrets' master key is refused while there is more than one system
      node.</p></div>

      <p>Several system nodes protect the control plane. Next: what silos do
      <a href="#/admin/control-plane-loss">when a worker can't reach it</a>.</p>`
    return runLab(root, 'lab-ha', beats)
  },
}
