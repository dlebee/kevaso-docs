import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, type Beat } from '../../ui/lab.ts'

const DIR = '/Users/you/.kevaso/clusters/home'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="kvoadm init makes the cluster folder on your computer, with cluster.yaml, local.yaml and .gitignore, and touches no machine. Later, kvoadm host sync fills cluster.yaml's hosts from the cluster.">
  <g class="box" id="pc"><rect x="14" y="20" width="440" height="214" rx="14"/></g>
  <text x="30" y="44" class="sub">your computer</text>
  <g class="box" id="adm"><rect x="34" y="80" width="160" height="42" rx="9"/></g>
  <text x="114" y="106" text-anchor="middle" class="label">kvoadm</text>
  <text x="324" y="66" text-anchor="middle" class="tiny hide" id="dir-t">~/.kevaso/clusters/home</text>
  <g class="box ghost" id="cy"><rect x="214" y="80" width="220" height="44" rx="9"/></g>
  <text x="324" y="99" text-anchor="middle" class="sub hide" id="cy-t">cluster.yaml</text>
  <text x="324" y="115" text-anchor="middle" class="tiny hide" id="cy-s">the team's: commit it</text>
  <g class="box ghost" id="ly"><rect x="214" y="132" width="220" height="44" rx="9"/></g>
  <text x="324" y="151" text-anchor="middle" class="sub hide" id="ly-t">local.yaml</text>
  <text x="324" y="167" text-anchor="middle" class="tiny hide" id="ly-s">yours: your key, your certificate</text>
  <g class="box ghost" id="gi"><rect x="214" y="184" width="220" height="36" rx="9"/></g>
  <text x="324" y="207" text-anchor="middle" class="sub hide" id="gi-t">.gitignore</text>
  <path class="wire hide" id="sync" d="M480 102 L434 102"/>
  <g class="box ghost" id="m"><rect x="480" y="20" width="226" height="214" rx="14"/></g>
  <text x="496" y="44" class="sub">the machines</text>
  <text x="593" y="124" text-anchor="middle" class="label" id="m-t">not touched</text>
  <text x="593" y="144" text-anchor="middle" class="tiny hide" id="m-s">the cluster lists its hosts</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'kvoadm init makes the folder and records your SSH key in it. It logs in to nothing.',
    cmd: 'bin/kvoadm init --ssh-key ~/.ssh/kevaso_ed25519 --cluster home',
    admin: true,
    out: [
      `ok:→ cluster folder ${DIR} made for cluster home: cluster.yaml is the team's (never a secret), local.yaml is this machine's`,
      `→ SSH key /Users/you/.ssh/kevaso_ed25519 recorded in ${DIR}/local.yaml: no command needs --ssh-key from here on`,
      "→ if you keep this folder in git, commit cluster.yaml only: local.yaml and the keys beside it must be ignored (the folder's .gitignore names them)",
      '→ next, the first machine: kvoadm system install --host [USER@]ADDRESS --kevasod PATH',
    ],
    draw: (s) => {
      on(s, '#adm')
      cls(s, '#dir-t', '', 'hide')
      show(s, '#cy', '#cy-t', '#cy-s')
      show(s, '#ly', '#ly-t', '#ly-s')
      show(s, '#gi', '#gi-t')
    },
    hold: 3000,
  },
  {
    say: 'cluster.yaml names the cluster. The API and the CA come once a machine is installed.',
    cmd: 'cat ~/.kevaso/clusters/home/cluster.yaml',
    out: ['cluster: home', 'server: ""', 'ca: ""'],
    draw: (s) => off(s, '#adm'),
  },
  {
    say: 'local.yaml is only yours.',
    cmd: 'cat ~/.kevaso/clusters/home/local.yaml',
    out: ['sshKey: /Users/you/.ssh/kevaso_ed25519'],
  },
  {
    say: 'Later, a teammate adds a worker. Your cluster.yaml lacks it until you sync. Sync only writes the file.',
    cmd: 'bin/kvoadm host sync',
    admin: true,
    out: [
      '→ hv2: added (worker; root@198.51.100.20:22)',
      `ok:→ ${DIR}/cluster.yaml updated from the cluster: 2 host(s). No machine was touched; commit the file for the team`,
    ],
    draw: (s) => {
      cls(s, '#m', 'on', 'ghost')
      cls(s, '#m-t', 'hide')
      cls(s, '#m-s', '', 'hide')
      cls(s, '#sync', 'on', 'hide')
    },
    hold: 3000,
  },
]

export const clusterFolder: Lesson = {
  id: 'admin/cluster-folder',
  title: 'The cluster folder',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Set up</span>
      <h1>The cluster <span class="grad">folder</span></h1>
      <p class="lead">Every <code>kvoadm</code> command acts on one cluster, and reads it from a folder on your computer.
      <code>kvoadm init</code> makes that folder first. It touches no machine.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="init"><span class="step">1</span>Make the folder</h2>
      <p>Give it your Kevaso key from <a href="#/admin/prepare">Prepare a machine</a>. Without <code>--ssh-key</code>,
      in a terminal, <code>init</code> offers the keys it finds in <code>~/.ssh</code>. The name <code>home</code> is yours
      to choose: without <code>--cluster</code> the cluster is called <code>kevaso</code>.</p>
      ${labHTML('lab-folder', 'A folder first, machines later', svg, beats)}

      <h2 id="files"><span class="step">2</span>Two files</h2>
      <div class="table"><table>
        <tr><th>File</th><th>Holds</th><th>Git</th></tr>
        <tr><td><code>cluster.yaml</code></td><td>The API addresses and the CA, the admins and their public keys, and every host with its
          role, its SSH addresses in the order to try, and its host key. Never a secret: <code>kvoadm</code> refuses one that has one</td><td>Commit it</td></tr>
        <tr><td><code>local.yaml</code></td><td>Who you are, your SSH key's path, your admin credential (<code>admin.crt</code> and
          <code>admin.key</code> beside it), and addresses only you use</td><td>Never</td></tr>
        <tr><td><code>.gitignore</code></td><td>Names <code>local.yaml</code> and the other private files</td><td>Commit it</td></tr>
      </table></div>
      <p>After an install, <code>cluster.yaml</code> looks like this:</p>
      <pre><span class="k">cluster</span>: home
<span class="k">server</span>: https://203.0.113.10:6443
<span class="k">ca</span>: |
  -----BEGIN CERTIFICATE-----
  …
<span class="k">hosts</span>:
  <span class="k">hv1</span>: {role: full, addresses: [root@203.0.113.10:22], hostKey: SHA256:…}
  <span class="k">hv2</span>: {role: worker, addresses: [root@198.51.100.20:22], hostKey: SHA256:…}
<span class="k">admins</span>:
  - <span class="k">name</span>: you
    <span class="k">sshKeys</span>: ["ssh-ed25519 AAAA… kevaso admin"]</pre>
      <p>From here on no command needs <code>--ssh-key</code>, the host key or the address: they are in the folder. The
      flag still works, to use another key once.</p>

      <h2 id="find"><span class="step">3</span>Which folder a command uses</h2>
      <div class="table"><table>
        <tr><th>Order</th><th>Where</th></tr>
        <tr><td>1</td><td><code>--cluster-dir PATH</code></td></tr>
        <tr><td>2</td><td><code>$KVOADM_CLUSTER_DIR</code></td></tr>
        <tr><td>3</td><td>A <code>cluster.yaml</code> in the current folder or a parent, the way git finds <code>.git</code>. So you can keep the folder in a repository</td></tr>
        <tr><td>4</td><td><code>~/.kevaso/clusters/NAME</code>: <code>--cluster NAME</code>, else <code>$KVOADM_CLUSTER</code>, else the only one there. <code>$KVOADM_HOME</code> replaces <code>~/.kevaso</code></td></tr>
      </table></div>
      <p>A teammate clones the repository and runs <code>kvoadm init --ssh-key PATH</code> in it: the
      <code>cluster.yaml</code> is kept, and they get a <code>local.yaml</code> of their own. <code>init</code> then names
      their next step: <code>kvoadm users resign HOST --name YOU</code>, for an admin certificate.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>You have a folder for cluster <code>home</code>, with your key in it and no machine yet. <code>kvo</code> keeps its
      own file, <code>~/.kevaso/config.yaml</code>, apart from this folder.</p></div>

      <h2 id="lost"><span class="step">4</span>When the folder is lost</h2>
      <p>A lost laptop, a deleted folder: rebuild it from the machines, over SSH as root.</p>
      <pre>bin/kvoadm init --from root@203.0.113.10 --ssh-key ~/.ssh/kevaso_ed25519</pre>
      <p>The folder is gone, so nothing knows the machine's host key yet: it shows the key and asks you to trust it.
      Check it against the fingerprint you noted when you <a href="#/admin/prepare">prepared the machine</a>, and type
      <code>yes</code>. <code>--yes</code> doesn't answer this question. Then it prints what it will write and what it
      replaces, and asks again (<code>--yes</code> answers that one). Then:</p>
      <ul>
        <li>The hosts, the CA and the admins come back from the cluster.</li>
        <li>You get a new admin certificate. Every older certificate of your name is refused: the lost folder's, and your
        plain <code>kvo</code> one.</li>
        <li>A new key signs <code>kevasod</code>, and its public half goes on every host.</li>
      </ul>
      <p>If the control plane is down, name every machine, system nodes and workers, each with its own <code>--from</code>.
      No certificate can be signed then: <code>init --from</code> prints the <code>kvoadm users resign</code> command to run
      once the control plane is up.</p>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p><code>2 clusters in /Users/you/.kevaso/clusters (home, lab): pick one with --cluster NAME or KVOADM_CLUSTER</code>:
      you have several folders, so name one.</p>
      <p>The recovery key for secrets can't be rebuilt: no machine keeps it. If it is lost too, make a new one with
      <code>kvoadm kms rotate</code> while the cluster is healthy and has one system node.</p>
      <p><code>init --from</code> refuses a folder that is already there: move it away first, or rebuild elsewhere with
      <code>--cluster-dir PATH</code>.</p></div>

      <p>Next: <a href="#/admin/single-node">install the control plane</a> on your first machine.</p>`
    return runLab(root, 'lab-folder', beats)
  },
}
