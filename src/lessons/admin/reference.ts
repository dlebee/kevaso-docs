import type { Lesson } from '../types.ts'
import { esc } from '../../ui/dom.ts'

/** One row: the command as typed, and what it does (may hold markup). */
type Row = [cmd: string, does: string]

const table = (rows: Row[]) =>
  `<div class="table"><table><tr><th>Command</th><th>Does</th></tr>${rows
    .map(([cmd, does]) => `<tr><td><code>${esc(cmd)}</code></td><td>${does}</td></tr>`)
    .join('')}</table></div>`

const c = (s: string) => `<code>${esc(s)}</code>`

/** Marks a command kvo has too. */
const alsoKvo = (cmd: string) => ` <span class="chip ok">also kvo</span> ${c(cmd)}`

const folder: Row[] = [
  [
    'kvoadm init [--ssh-key PATH] [--cluster NAME] [--cluster-dir PATH]',
    `Make the <a href="#/admin/cluster-folder">cluster folder</a>: ${c('cluster.yaml')} (the team's, to commit), ${c('local.yaml')} (this computer's) and ${c('.gitignore')}, with your SSH key recorded. It touches no machine. Every later command logs in with that key`,
  ],
  [
    'kvoadm init --from [USER@]ADDRESS[:PORT] [--from …]… [--ssh-key PATH] [--name USER] [--api-server URL] [--yes]',
    `Rebuild a lost folder from the machines: a new admin certificate (the old one is revoked) and a new signing key. Refused if the folder is already there. With the control plane down, name every machine with ${c('--from')}`,
  ],
  ['kvoadm host sync', `Refresh the folder's hosts in ${c('cluster.yaml')} from the cluster. It only writes the file`],
  [
    'kvoadm host ssh NAME [list | add [USER@]ADDRESS[:PORT]… [--local] | remove ADDRESS…]',
    `A host's SSH addresses, in the order ${c('kvoadm')} tries them. ${c('add')} puts them in ${c('cluster.yaml')}, ${c('--local')} in your ${c('local.yaml')}`,
  ],
  ['kvoadm host pin-signing-key HOST|[USER@]ADDRESS', `Put the folder's signing key on a host ${c('kvoadm init --from')} couldn't reach`],
  [
    'kvoadm admins [list] | add NAME KEY.pub… | remove NAME | sync [--dry-run]',
    `The admins in ${c('cluster.yaml')} and their public keys. ${c('sync')} makes every host's ${c('authorized_keys')} block match the file. It never removes the key it is connected with`,
  ],
]

const system: Row[] = [
  [
    'kvoadm system install --host HOST [--host HOST]… --kevasod PATH [--api-server URL] [--cluster-dns NAME] [--user NAME] [--firewall=off] [--dry-run]',
    `The cluster's control plane, on 1 host or on 3 or more. 2 are refused. It looks at every machine first: a ${c('✗')} on any stops everything, and nothing changes. Then it installs the first host, joins the others to the store with no vote, and promotes them one after the other. Run it again after a failure: it goes on from what's done. It writes your kvo context and prints the recovery key. <a href="#/admin/single-node">One machine</a>, <a href="#/admin/ha">three</a>`,
  ],
  [
    'kvoadm system install --host HOST --kevasod PATH [--store sqlite|etcd] [--worker [--runtime NAME]…] [--replace-unit]',
    `What one host alone also takes. ${c('--store etcd')}: start on etcd, ready for more system nodes. ${c('--worker')}: the host runs silos too. A second install keeps the installed name, addresses, etcd peer listen and join flags, and refuses a different value unless ${c('--replace-unit')}`,
  ],
  [
    'kvoadm system add --host HOST [--host HOST]… --kevasod PATH [--cluster-dns NAME] [--firewall=off] [--dry-run]',
    'More system nodes for the cluster. Never from 1 voter to 2',
  ],
  ['kvoadm system add --host WORKER[,full|db-only][,api=URL] [--host …]…', 'A worker the cluster already has becomes a system node too'],
  [
    'kvoadm host enable-worker HOST|[USER@]ADDRESS [--runtime NAME]… [--loop-storage SIZE | --storage-device /dev/DISK]',
    `A control plane that also runs silos. What the flags leave out is found on the machine, as ${c('worker install')} does`,
  ],
  ['kvoadm host uninstall HOST control-plane', "Take the control plane off a host that is a worker too. Refused if it would lose the store's majority"],
  [
    'kvoadm upgrade --kevasod PATH [--kevasod PATH…] [--batch N] [--version V] [--dry-run]',
    `Roll a new ${c('kevasod')} over the cluster: system nodes first, then workers. One ${c('--kevasod')} per operating system and CPU in the cluster. A host with none refuses the roll before any change. A binary that reports no version, or another one than ${c('--version')}, is refused. <a href="#/admin/upgrade">Upgrade</a>`,
  ],
  ['kvoadm kms rotate HOST|[USER@]ADDRESS [--new-recovery-key]', `A new master key for secrets. ${c('--new-recovery-key')}: also replace the recovery key, because it leaked. Refused on a cluster with more than one system node, db-only ones included`],
  ['kvoadm kvo [--cluster NAME] ARGS…', `Any ${c('kvo')} command, as the cluster's admin (the certificate in the cluster folder). ${c('kvo')}'s own context is a plain user`],
]

const hostSyntax: Row[] = [
  ['NAME=', `The host's name in Kevaso. Without it, its address`],
  ['USER@ADDRESS:PORT', `How to log in. The user defaults to ${c('root')}, the port to 22`],
  [',full', 'A control plane: the API, the controllers and a vote in the store. The default'],
  [',db-only', 'A vote in the store and nothing else'],
  [',api=URL', `Where admins reach that host's API (it goes in ${c('kvoadm')}'s and ${c('kvo')}'s contexts). Without it, the address the host reports`],
  [',internal-ip=IP / ,external-ip=IP', "The host's address on its own network, and the one reachable from outside"],
  [',host-key=SHA256:…', "The machine's SSH fingerprint"],
  [',region=R / ,zone=Z', 'Where the host is'],
]

const workers: Row[] = [
  [
    'kvoadm worker install --host [NAME=][USER@]ADDRESS[:PORT] --kevasod PATH [--runtime NAME]… [--storage-device /dev/DISK | --loop-storage SIZE] [--region R] [--zone Z] [--label KEY=VALUE]… [--behind-nat] [--firewall=off] [--server URL] [--internal-ip IP] [--external-ip IP] [--host-key SHA256:…] [--dry-run]',
    `A machine that runs silos. It looks at the machine and proposes the runtimes it can run and where silo disks go. In a terminal it asks for what the flags leave out. Without one it never asks and takes what it proposes. It prints the full command that asks nothing. One ${c('--host')} at a time. ${c('--runtime none')}: no runtime yet. A ${c('kevaso.com/')} label is refused. <a href="#/admin/workers">Workers</a>`,
  ],
  [
    'kvoadm host list [--cluster NAME]',
    `Every host, both of its IPs, its role and its labels, and the folder's hosts the cluster doesn't know.${alsoKvo('kvo host list')}`,
  ],
  [
    'kvoadm host drain NAME',
    `Stop new silos landing on the host, and start a fresh copy elsewhere of each silo with ${c('onHostLoss: Recreate')}. The others are listed and stay.${alsoKvo('kvo host drain NAME')}`,
  ],
  ['kvoadm host uncordon NAME', `The host takes new silos again.${alsoKvo('kvo host uncordon NAME')}`],
  [
    'kvoadm host remove HOST [--confirm-off]',
    `Remove a host from the cluster. With silos still on it, it asks whether the machine is off or wiped (${c('--confirm-off')}: yes). A system node leaves the store first, and the removal is refused if it would lose the majority`,
  ],
  [
    'kvoadm host confirm-off NAME [--yes|--confirm-off]',
    `Say a host the restored history waits on is off or wiped. Asks first unless ${c('--yes')} or ${c('--confirm-off')}. <a href="#/admin/restore">Restore</a>`,
  ],
  ['kvoadm host reconnect HOST|[USER@]ADDRESS [--server URL]', 'Point a worker at the control plane again, after a restore onto another address'],
  [
    'kvoadm host trust-control-plane HOST|[USER@]ADDRESS [--data DIR] [--yes]',
    `Set aside a worker's record of its control plane and restart ${c('kevasod')}, so it trusts the control plane it reaches next. For an unreadable record, or a hold on an older control plane. <a href="#/admin/control-plane-loss">When the control plane is lost</a>`,
  ],
  [
    'kvoadm host addresses HOST add NAME ADDRESS --external|--internal | remove NAME | list',
    `A host's extra addresses, IPv4 or IPv6. An IP of type ${c('Host')} reserves one, and removing a reserved one is refused. <a href="#/admin/addresses">Addresses</a>`,
  ],
  [
    'kvoadm reset HOST|[USER@]ADDRESS [--host-key SHA256:…] [--dry-run] [--yes] [--force] [--wipe-storage]',
    `Take Kevaso off a machine again. It shows what it will remove and keep, and asks first (${c('--yes')}: don't ask). Refused while silos are on the machine (${c('--force')}: go ahead, their data is lost). Volumes with no silo on the host are refused unless ${c('--wipe-storage')}. <a href="#/admin/reset">Reset</a>`,
  ],
]

const people: Row[] = [
  [
    'kvoadm users invite NAME [-n NS --role role/NAME|clusterrole/NAME | --cluster-role NAME] [--group G]… [--ttl D]',
    `A one-time sign-in code, and the ${c('kvo login')} line to send with it. With no role flag, no role. ${c('--ttl')} defaults to 15m, at most 168h.${alsoKvo('kvo users invite NAME …')}`,
  ],
  ['kvoadm users list', `Everyone who can sign in.${alsoKvo('kvo users list')}`],
  ['kvoadm users disable NAME', `Cut someone off now.${alsoKvo('kvo users disable NAME')}`],
  [
    'kvoadm users resign HOST|[USER@]ADDRESS --name USER [--kvo | --revoke-older]',
    `Sign a new client certificate over SSH: the admin's, into the cluster folder, or with ${c('--kvo')} the plain user's, into the kvo context. The key is made on this computer. ${c('--revoke-older')}: every older certificate of USER, admin or kvo's, is refused from then on`,
  ],
]

const backups: Row[] = [
  ['kvoadm backup HOST|[USER@]ADDRESS --output FILE', 'A <a href="#/admin/backup">backup</a> of the control plane, sealed to the recovery key'],
  [
    'kvoadm system install --host HOST --kevasod PATH --restore BACKUP (--no-hosts-added | --host-added NAME…)',
    `A fresh machine from a backup. It asks for the recovery key, then reconnects the workers. Exactly one of ${c('--no-hosts-added')} and ${c('--host-added NAME')} (repeat it for each host joined since the backup). It starts a new history of the same cluster. <a href="#/admin/restore">Restore</a>`,
  ],
  ['kvoadm restore status [--cluster NAME]', 'Where the restore stands: the hosts that have not reported back yet'],
]

const daemon: Row[] = [
  [
    'kevasod control-plane --name N [--internal-ip IP] [--external-ip IP] [--worker --runtime R…]',
    'The control plane (and worker). Give at least one of the two IPs',
  ],
  [
    'kevasod worker --name N --server URL[,URL…] [--runtime R]… [--storage-device /dev/DISK | --loop-storage FILE]',
    `A worker-only host. Several URLs: every system node, and it fails over between them. ${c('--runtime none')}: no runtime yet`,
  ],
  [
    'kevasod fence-watch [--runtime R]… [--fence-after D] [--dir DIR] [--data DIR]',
    `A worker's <a href="#/admin/control-plane-loss">fence</a>, its own unit: it stops the silos with ${c('onControlPlaneLoss: Stop')} when the agent's last contact is older than each one's ${c('after')}`,
  ],
  ['kevasod version', 'Its version'],
  ['kevasod platforms', `The operating systems this build supports (${c('kvoadm')} reads the same list)`],
  ['kevasod dev [--listen ADDR] [--data PATH]', `The API without authentication on loopback (default ${c('127.0.0.1:8080')}), for trying ${c('kvo')} locally`],
]

const daemonAdmin: Row[] = [
  ['kevasod admin recovery-key', 'Through the admin socket, as root'],
  ['kevasod admin kms-rotate [--new-recovery-key]', 'Through the admin socket, as root'],
  ['kevasod admin backup', 'Through the admin socket, as root'],
  ['kevasod admin hosts', `The cluster's hosts as one JSON line, through the admin socket (${c('kvoadm init --from')} reads it)`],
  [
    'kevasod admin create-cluster --cluster NAME [--data DIR]',
    `Make this machine belong to cluster NAME: writes its record and nothing else (${c('kvoadm system install')} runs it)`,
  ],
  ['kevasod admin restore [--data DIR]', `Put a backup, read from stdin, into a fresh data directory and mark it a deliberate restore (${c('kvoadm system install --restore')} runs it)`],
  [
    'kevasod admin sign-user --name NAME [--role user] [--replace]',
    `Sign a user's certificate request from stdin: a cluster-admin's, or with ${c('--role user')} a plain user's. ${c('--replace')}: revoke every older certificate of that name. ${c('kvoadm users resign')} runs it over SSH`,
  ],
]

const daemonFlags: Row[] = [
  ['--listen ADDR', `The API address (default ${c('0.0.0.0:6443')})`],
  ['--data DIR', `The data directory (default ${c('/var/lib/kevaso')})`],
  ['--cluster NAME', `The cluster's name (default ${c('kevaso')})`],
  ['--dns-suffix SUFFIX', `The last label of the cluster's names (default ${c('kevaso')}): ${c('SERVICE.NAMESPACE.SUFFIX')}`],
  ['--store sqlite|etcd', `Where objects live: SQLite (default) or an embedded etcd member. The first ${c('etcd')} start moves ${c('store.db')} into it`],
  ['--etcd-client-listen ADDR', `With ${c('--store etcd')}: the member's client address (default ${c('127.0.0.1:2379')}; keep it on loopback)`],
  ['--etcd-peer-listen ADDR / --etcd-advertise-peer ADDR', `With ${c('--store etcd')}: where the member listens for the others, and the address they dial. Without ${c('--etcd-peer-listen')}, no peer port is opened`],
  ['--join URL[,URL…] [--join-token-file F] [--ca-file F]', `First start of a new system node: join the cluster through one of these. ${c('kvoadm system add')} writes this`],
  ['--state-only', `A db-only system node: the etcd member only. Needs ${c('--store etcd')}`],
  ['--cluster-dns NAME', "The control plane's DNS name, one record per system node: in the API certificate and the token issuer"],
  ['--extra-name NAME…', 'More names or IPs for the API certificate'],
  ['--mesh=false', 'No WireGuard mesh (on by default)'],
  ['--lease-max D / --lease-default-max D', `The longest a leased port may be open (default ${c('24h')}), and the longest for a silo that sets no ${c('lease.max')} (default ${c('1h')})`],
  [
    '--approval-wait D / --approval-max-wait D / --approval-access D / --approval-max-access D',
    `How long a request for a yes waits (default ${c('10m')}, at most ${c('1h')}), and how long approved access lasts (default ${c('15m')}, at most ${c('12h')})`,
  ],
  ['--default-issuer-public NAME / --default-issuer-private NAME', `The Issuer of Ingresses that name none, on public classes (default ${c('letsencrypt')}) and private ones (default ${c('internal-ca')})`],
  ['--plugins-dir DIR', `Where providers' sockets are (default ${c('/run/kevaso/providers')})`],
  ['--cert-controller N=PROGRAM / --dns-provider N=PROGRAM', `Register programs (also picked up from ${c('/etc/kevaso/cert-controllers/')} and ${c('/etc/kevaso/dns-providers/')})`],
]

const flagTable = (rows: Row[], head = 'Flag') => table(rows).replace('<th>Command</th>', `<th>${head}</th>`).replace('<th>Does</th>', '<th>Meaning</th>')

export const reference: Lesson = {
  id: 'admin/reference',
  title: 'Every kvoadm command',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Reference</span>
      <h1>Every <span class="grad">kvoadm</span> command</h1>
      <p class="lead">Every administrator's command on one page: <code>kvoadm</code>, which works on your machines over SSH
      from the cluster folder, and <code>kevasod</code>, the program it installs on them.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <p><code>kvoadm</code> puts Kevaso's agent on machines and keeps the control plane alive. Everything that goes through
      the API is <code>kvo</code>: ingress, labels, IPs, moves, secrets, policies, kinds, certificates, providers. A few
      commands are in both, marked <span class="chip ok">also kvo</span>. Run any <code>kvo</code> command as the cluster
      admin with <code>kvoadm kvo …</code>. See <a href="#/use/reference">every kvo command</a>.</p>

      <h2 id="common">Flags many commands share</h2>
      <div class="table"><table>
        <tr><th>Flag</th><th>On</th><th>Meaning</th></tr>
        <tr><td><code>--cluster-dir PATH</code></td><td>Every command</td><td>The cluster folder itself. Else <code>$KVOADM_CLUSTER_DIR</code>, else a <code>cluster.yaml</code> in this directory or a parent</td></tr>
        <tr><td><code>--cluster NAME</code></td><td>Every command except <code>init</code></td><td>Else <code>~/.kevaso/clusters/NAME</code>: this name, else <code>$KVOADM_CLUSTER</code>, else the only one (<code>$KVOADM_HOME</code> replaces <code>~/.kevaso</code>)</td></tr>
        <tr><td><code>--ssh-key PATH</code></td><td>Every command that logs in</td><td>Another key than the folder's, this once</td></tr>
        <tr><td><code>--ssh-port N</code></td><td>Every command that logs in</td><td>The machine's SSH port</td></tr>
        <tr><td><code>--host-key SHA256:…</code></td><td>Every command that logs in</td><td>The machine's fingerprint. Else the one the folder holds, else you're asked to confirm it</td></tr>
        <tr><td><code>--ssh-wait D</code></td><td>Every command that logs in, except <code>init --from</code> and <code>admins sync</code> (they wait 60 s)</td><td>How long to keep trying a machine whose SSH doesn't answer yet: <code>90s</code>, <code>2m</code>, or whole seconds. Default 60 s; <code>0</code> tries once. A refused login or a wrong host key is never tried again</td></tr>
        <tr><td><code>--firewall=off</code>, <code>--firewall=on</code></td><td><code>system install</code>, <code>system add</code>, <code>worker install</code></td><td>Kevaso's <a href="#/admin/host-firewall">host firewall</a> off for these hosts, or back on: the Host's <code>spec.firewall.mode</code>. On by default. Off is never recommended: let in what a host needs with <code>spec.firewall.allow</code> and <code>trust</code>. Off, an active ufw or firewalld is warned about rather than refused. Refused on a Host that has <code>allow</code> or <code>trust</code></td></tr>
        <tr><td><code>--password</code></td><td><code>system install</code>, <code>system add</code>, <code>worker install</code></td><td>Log in with a password once. <code>kvoadm</code> then adds its own key</td></tr>
        <tr><td><code>--dry-run</code></td><td><code>system install</code>, <code>system add</code>, <code>worker install</code>, <code>reset</code>, <code>upgrade</code></td><td>Look, and change nothing</td></tr>
        <tr><td><code>--egress-extra-ca FILE</code></td><td><code>system install</code> (one host), <code>worker install</code></td><td>A PEM file the egress gate also trusts, for a company TLS proxy</td></tr>
        <tr><td><code>--openshell-gateway-scope host|namespace|silo</code></td><td><code>system install</code> (one host), <code>worker install</code></td><td>OpenShell gateways: one per host, namespace or silo (default <code>namespace</code>)</td></tr>
        <tr><td><code>--disable-password-login</code></td><td><code>system install</code>, <code>system add</code>, <code>worker install</code></td><td>Extra hardening, only when asked for: SSH keys only</td></tr>
        <tr><td><code>--change-root-password</code></td><td><code>system install</code>, <code>system add</code>, <code>worker install</code></td><td>Extra hardening, only when asked for: a random one nobody knows</td></tr>
        <tr><td><code>--no-extra-hardening</code></td><td><code>system install</code>, <code>system add</code>, <code>worker install</code></td><td>Skip the hardening questions a terminal would get</td></tr>
      </table></div>
      <p>Where a command takes <code>HOST|[USER@]ADDRESS</code>, a host's name tries that host's SSH addresses in order.</p>

      <h2 id="folder">The cluster folder</h2>
      ${table(folder)}

      <h2 id="system">The control plane</h2>
      ${table(system)}
      <p>A <code>--host</code> of <code>system install</code> and <code>system add</code> is
      <code>[NAME=][USER@]ADDRESS[:PORT]</code> and any of these, after commas:</p>
      ${flagTable(hostSyntax, 'Part')}
      <p>With several <code>--host</code>, what is about one machine goes in its <code>--host</code>, never in a flag.</p>

      <h2 id="hosts">Workers and hosts</h2>
      ${table(workers)}
      <p>A host's labels are <code>kvo</code>'s: <code>kvoadm kvo label host NAME KEY=VALUE</code> (<code>KEY-</code> removes one).</p>

      <h2 id="people">People</h2>
      ${table(people)}

      <h2 id="backups">Backup and restore</h2>
      ${table(backups)}

      <h2 id="kevasod">kevasod, on the hosts</h2>
      <p>You rarely run it yourself. <code>kvoadm</code> installs it as a service.</p>
      ${table(daemon)}

      <h2 id="kevasod-admin">kevasod admin</h2>
      <p>On a control-plane host, as root, through the admin socket <code>/run/kevaso/admin.sock</code>.</p>
      ${table(daemonAdmin)}

      <h2 id="kevasod-flags">More flags of kevasod control-plane</h2>
      ${flagTable(daemonFlags)}`
  },
}
