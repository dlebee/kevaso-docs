import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="One system node on SQLite. One kvoadm system add moves it to etcd, joins two more hosts as learners, one full and one db-only, then promotes them to voters. When the leader is lost, another leads and the worker keeps reporting to the others.">
  <g class="box" id="n1"><rect x="14" y="20" width="212" height="110" rx="14"/></g>
  <text x="30" y="46" class="label">hv1</text>
  <text x="30" y="66" class="sub" id="st1">store: SQLite</text>
  <text x="30" y="86" class="phase" id="r1">leader</text>
  <text x="30" y="106" class="tiny" id="a1">serves the API</text>

  <path class="wire hide" id="p12" d="M226 75 L254 75"/>
  <g class="box ghost" id="n2"><rect x="254" y="20" width="212" height="110" rx="14"/></g>
  <text x="270" y="46" class="label hide" id="t2">sys2 · full</text>
  <text x="270" y="66" class="sub hide" id="st2">store: etcd</text>
  <text x="270" y="86" class="phase hide" id="r2">learner</text>
  <text x="270" y="106" class="tiny hide" id="a2">serves the API</text>

  <path class="wire hide" id="p23" d="M466 75 L494 75"/>
  <g class="box ghost" id="n3"><rect x="494" y="20" width="212" height="110" rx="14"/></g>
  <text x="510" y="46" class="label hide" id="t3">vote · db-only</text>
  <text x="510" y="66" class="sub hide" id="st3">store: etcd</text>
  <text x="510" y="86" class="phase hide" id="r3">learner</text>
  <text x="510" y="106" class="tiny hide" id="a3">a vote, no API</text>

  <path class="wire" id="k1" d="M300 180 L160 130"/>
  <path class="wire hide" id="k2" d="M360 180 L360 130"/>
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
}

const beats: Beat[] = [
  {
    say: 'One system node, on the SQLite store. Lose it and the control plane is down until it is back.',
    draw: (s) => on(s, '#n1', '#k1'),
    hold: 2000,
  },
  {
    say: 'Add two hosts in one command: one full, one db-only. kvoadm looks at both machines first.',
    cmd: 'bin/kvoadm system add --host sys2=203.0.113.11 --host vote=203.0.113.12,db-only --kevasod bin/kevasod-linux-amd64',
    admin: true,
    draw: (s) => on(s, '#n1'),
    hold: 2000,
  },
  {
    say: 'More system nodes need etcd. The cluster moves there first, once. The API restarts; silos keep running.',
    out: [
      '→ cluster home keeps its state in sqlite on hv1, with no peer listener: moving it to etcd first (the API restarts once; silos keep running)',
      '→ hv1 restarted with --store etcd (store.db moves into etcd on this start; watchers re-list)',
    ],
    draw: (s) => text(s, '#st1', 'store: etcd'),
    hold: 2400,
  },
  {
    say: 'Each host joins the store as a learner: it copies the data and has no vote yet.',
    out: [
      'sys2: joining the store as a learner (full)',
      '→ host sys2 registered (full)',
      '→ kevasod started on sys2: it joins the store as a learner',
      'vote: joining the store as a learner (db-only)',
      '→ host vote registered (db-only)',
      '→ kevasod started on vote: it joins the store as a learner',
      '→ sys2, vote joined the store as learner(s): no vote yet, the cluster still decides with the voters it had',
    ],
    draw: (s) => {
      join(s, '2')
      join(s, '3')
      cls(s, '#p12, #p23', 'on', 'hide')
    },
    hold: 2600,
  },
  {
    say: 'Then they are promoted, one after the other. The cluster goes from one voter to three.',
    out: [
      'ok:→ sys2 promoted: it votes in the store',
      'ok:→ vote promoted: it votes in the store (db-only: no API, no controllers)',
      "ok:→ cluster home's control plane: 3 voter(s): hv1 (full), sys2 (full), vote (db-only)",
    ],
    draw: (s) => {
      voter(s, '2')
      voter(s, '3')
      cls(s, '#k2', 'on', 'hide')
    },
    hold: 2600,
  },
  {
    say: 'The leader is lost. After 15 seconds of silence sys2 leads. The API answers there.',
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
      <p class="lead">One control-plane machine is one point of failure. With three votes, you can lose one machine and
      nothing stops: the API answers, silos are scheduled, <code>kvo exec</code> works.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <p>A machine that runs the control plane is a <strong>system node</strong>. It has a role. A <code>full</code> one
      (the default) serves the API and has a vote in the store. A <code>db-only</code> one has a vote and nothing else:
      no API, no controllers, no silos. One full node, the <strong>leader</strong>, also runs the controllers and the
      scheduler.</p>

      <div class="table"><table>
        <tr><th>Voters</th><th>Lose one</th></tr>
        <tr><td>1 (one host)</td><td>The control plane is down until it's back</td></tr>
        <tr><td>3: three full, or two full and one <code>db-only</code></td><td>Nothing stops</td></tr>
        <tr><td>2</td><td><span class="chip bad">refused</span> Two voters need both, so losing either stops the store</td></tr>
        <tr><td>4 or 6</td><td>Allowed, with a warning: an odd number survives as many losses with one machine less</td></tr>
      </table></div>

      <h2 id="store"><span class="step">1</span>The store</h2>
      <p>Every object in the cluster lives in the control plane's <strong>store</strong>.</p>
      <div class="table"><table>
        <tr><th>Store</th><th>Where</th><th>For</th></tr>
        <tr><td>SQLite</td><td>One file, <code>/var/lib/kevaso/store.db</code></td><td>One system node (the default with one host)</td></tr>
        <tr><td>etcd</td><td>An etcd member inside <code>kevasod</code>, in <code>/var/lib/kevaso/etcd/</code></td><td>Several system nodes</td></tr>
      </table></div>
      <p>You never switch it by hand. <code>kvoadm system add</code> moves a SQLite cluster to etcd before the first host
      joins. <a href="#/admin/backup">Take a backup</a> first.</p>

      <h2 id="add"><span class="step">2</span>Add system nodes</h2>
      ${labHTML('lab-ha', 'From one voter to three', svg, beats)}
      <p>The cluster never goes from one voter to two. Adding one host to a single node is refused:</p>
      <pre>adding sys2 would leave the cluster with 2 voters (hv1, sys2): the store needs a majority of its voters to agree, and of two that is both, so losing either one stops the cluster. Add two hosts in the same command; the third can be db-only (--host NAME=ADDRESS,db-only)</pre>

      <div class="table"><table>
        <tr><th>In <code>--host</code></th><th>Meaning</th></tr>
        <tr><td><code>NAME=</code></td><td>The host's name (default: its address with dashes)</td></tr>
        <tr><td><code>,full</code> or <code>,db-only</code></td><td>Its role (default <code>full</code>)</td></tr>
        <tr><td><code>,api=URL</code></td><td>Where admins reach this host's API. It goes in your <code>kvoadm</code> and <code>kvo</code> contexts. Full hosts only</td></tr>
        <tr><td><code>,internal-ip=IP</code>, <code>,external-ip=IP</code></td><td>The host's addresses</td></tr>
      </table></div>
      <p>Add <code>--dry-run</code> to only look. If a run stops, run the same command again: it goes on from what is
      done, and a learner keeps no vote until it is promoted.</p>

      <h2 id="install"><span class="step">3</span>Three from the start, or a worker</h2>
      <p>A new cluster can start with three or more hosts. The first is installed in full, the others join as learners,
      then they are promoted:</p>
      <pre>bin/kvoadm system install --host hv1=203.0.113.10 --host sys2=203.0.113.11 --host vote=203.0.113.12,db-only --kevasod bin/kevasod-linux-amd64</pre>
      <p>A worker the cluster has becomes a system node by its name, with no address and no <code>--kevasod</code>. A full
      one keeps running its silos:</p>
      <pre>bin/kvoadm system add --host hv2</pre>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The cluster sent each new node its CA, and the master key to each full one, sealed so that only that node can
      open them. <code>kvoadm</code> never saw them. <code>status.controlPlane</code> in
      <code>bin/kvoadm kvo get host sys2 -o yaml</code> says whether a node is a learner or a voter, and whether it leads.</p></div>

      <h2 id="lose"><span class="step">4</span>Losing a node</h2>
      <div class="table"><table>
        <tr><th>You lose</th><th>What happens</th></tr>
        <tr><td>One voter of three</td><td>The others keep a majority. If the lost one led, another takes over after 15 seconds of silence</td></tr>
        <tr><td>Two of three</td><td>The store has no majority and takes no changes. Silos keep running. Bring one back</td></tr>
      </table></div>
      <p>A node that comes back catches up by itself. To take one out for good, run <code>bin/kvoadm host remove sys2</code>.
      It is refused when it would lose the store's healthy majority, or when it is the last node serving the API.</p>

      <div class="callout warn"><strong class="t">What goes wrong</strong>
      <p>Open TCP 2380 between the system nodes only. Members talk over it with mutual TLS. A Mac can't be a system
      node: control planes run on Linux. Rotating the secrets' master key is refused while there is more than one system
      node.</p></div>

      <p>Several system nodes protect the control plane. Next: what silos do
      <a href="#/admin/control-plane-loss">when a worker can't reach it</a>.</p>`
    return runLab(root, 'lab-ha', beats)
  },
}
