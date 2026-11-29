import type { Lesson } from '../types.ts'
import { esc } from '../../ui/dom.ts'

/** One row: the command as typed, and what it does (may hold markup). */
type Row = [cmd: string, does: string]

const table = (rows: Row[]) =>
  `<div class="table"><table><tr><th>Command</th><th>Does</th></tr>${rows
    .map(([cmd, does]) => `<tr><td><code>${esc(cmd)}</code></td><td>${does}</td></tr>`)
    .join('')}</table></div>`

const c = (s: string) => `<code>${esc(s)}</code>`

const cluster: Row[] = [
  [
    'kvoadm init [USER@]ADDR --ssh-key KEY --host-key SHA256:… --kevasod BIN [--name N] [--cluster C] [--api-server URL] [--store sqlite|etcd] [--worker] [--storage-device /dev/DISK | --loop-storage SIZE] [--replace-unit]',
    `Create the cluster (the only command that does), install the control plane, write the cluster folder (${c('~/.kevaso/clusters/C/')}, your admin certificate) and your kvo context (a plain user, ${c('editor')} in every namespace), and print the recovery key. ${c('--store etcd')}: start on etcd, ready for <a href="#/admin/ha">more system nodes</a>. ${c('--worker')}: the machine runs silos too. A second run keeps the installed worker, runtimes, storage, store, host name, addresses, etcd peer listen and join flags. A different value is refused unless ${c('--replace-unit')}`,
  ],
  ['kvoadm host enable-worker [USER@]ADDR --ssh-key KEY [--runtime R]… [--loop-storage SIZE | --storage-device /dev/DISK]', 'The control-plane host runs silos too'],
  ['kvoadm store migrate [USER@]ADDR --ssh-key KEY', 'Move a SQLite control plane onto etcd, with a peer listener'],
  [
    'kvoadm upgrade --kevasod BIN [--kevasod BIN…] [--ssh-key KEY] [--batch N] [--version V] [--dry-run]',
    `Roll a new ${c('kevasod')} over the cluster: system nodes (light first, leader last), then workers. One ${c('--kevasod')} per operating system and CPU in the cluster. A host with none refuses the roll before any change. A binary that does not report its own version, or reports a different one from ${c('--version')}, is refused. Build it with ${c('-ldflags "-X kevaso.com/core/internal/version.Version=vX.Y.Z"')}. <a href="#/admin/upgrade">Upgrade</a>`,
  ],
  ['kvoadm kvo ARGS…', `Any ${c('kvo')} command, as the cluster's admin (the certificate in the cluster folder)`],
  [
    'kvoadm reset HOST|[USER@]ADDR [--ssh-key KEY] [--host-key SHA256:…] [--ssh-port N] [--dry-run] [--yes] [--force] [--wipe-storage]',
    `Take Kevaso off a machine again. It shows what it will remove and keep, and asks first (${c('--yes')}: don't ask). Then it stops ${c('kevasod')} and the fence and looks again: if a silo or volume appeared since, it starts ${c('kevasod')} again and removes nothing. Refused while silos are on the machine, after waiting up to 30 s for ones still stopping (${c('--force')}: go ahead, their data is lost). Volumes with no silo on the host are refused unless ${c('--wipe-storage')}, which also removes the silo storage on a real disk. When Kevaso installed Docker, Docker goes too, with its containers, volumes, images and ${c('DOCKER*')} firewall chains. A failed step fails the reset and keeps the install record`,
  ],
]

const hosts: Row[] = [
  [
    'kvoadm host add [USER@]ADDR --ssh-key KEY --kevasod BIN --install worker [--name N] [--region R] [--zone Z] [--label K=V] [--runtime R]… [--server URL] [--behind-nat] [--internal-ip IP] [--external-ip IP] [--storage-device /dev/DISK | --loop-storage SIZE]',
    `Add a worker. ${c('--storage-device')}: a whole, empty disk for the silos' volume group, when the host has none. ${c('--loop-storage')}: development only, a sparse file instead. With neither and no ${c('kevaso')} volume group, the microVM runtime stops with a message. ${c('--server URL')}: the API address as this host reaches it (default: the context's). ${c('--runtime')} repeats, and ${c('--runtime none')} makes a worker with no runtime yet`,
  ],
  [
    'kvoadm host add [USER@]ADDR … --install control-plane [--state-only] [--cluster-dns NAME] [--internal-ip IP] [--external-ip IP]',
    `A second or third <a href="#/admin/ha">system node</a>. ${c('--state-only')}: a light node (a vote only)`,
  ],
  ['kvoadm host install HOST control-plane [--state-only] [--ssh-key KEY]', 'Make an existing worker a system node too'],
  ['kvoadm host uninstall HOST control-plane', "Take the control plane off a host that is a worker too. Refused if it would lose the store's majority"],
  [
    'kvoadm host remove HOST [--confirm-off]',
    `Remove a host from the cluster. With silos still on it, it lists which start elsewhere and which stay ${c('HostDeleted')}, then asks whether the machine is off or wiped (${c('--confirm-off')}: yes). A host an open restore still needs cannot be removed without that confirmation. Its old certificate is refused afterwards. A system node leaves the store first, and the removal is refused if it would lose the majority`,
  ],
  [
    'kvoadm host confirm-off NAME [--yes|--confirm-off]',
    `Say a host the restored history is waiting on is off or wiped. Asks ${c('Is NAME off or wiped? [y/N]')} unless ${c('--yes')} or ${c('--confirm-off')}. The name does not have to be a Host object. <a href="#/admin/restore">Restore</a>`,
  ],
  ['kvoadm host list', 'Hosts, both of their IPs, their region, zone and labels, and their state'],
  [
    'kvoadm host label HOST [KEY=VALUE]… [KEY-]… [--cluster NAME]',
    "Set a worker's labels, remove one (<code>KEY-</code>) or, with none given, list them. A silo's <code>placement.hostSelector</code> picks workers by them. Silos already placed stay; a waiting silo that matches now is placed. Refused on a host that isn't a worker. After v0.1.0-rc.15",
  ],
  [
    'kvoadm host drain NAME',
    `Stop new silos landing on the host, and start a fresh copy elsewhere of each silo with ${c('onHostLoss: Recreate')}. The others are listed and stay`,
  ],
  ['kvoadm host uncordon NAME', 'The host takes new silos again'],
  [
    'kvoadm host reconnect HOST|[USER@]ADDR [--ssh-key KEY] [--server URL]',
    'Point a worker at the control plane again, after a restore onto another address',
  ],
  [
    'kvoadm host trust-control-plane [USER@]ADDR --ssh-key PATH [--host-key SHA256:…] [--ssh-port N] [--data DIR] [--yes]',
    `Set aside a worker's record of its control plane and restart ${c('kevasod')}, so it trusts the control plane it reaches next. It does this for an unreadable record, or for a hold on an older control plane. A readable record that is not a hold is left alone. A hold on an older control plane ends only this way, or when ${c('kvoadm init --restore')} starts a new history. <a href="#/admin/control-plane-loss">When the control plane is lost</a>`,
  ],
  [
    'kvoadm host kept [USER@]ADDR --ssh-key PATH [--host-key SHA256:…] [--ssh-port N] [--data DIR] [--remove NAMESPACE/NAME/UID [--yes]]',
    `Silo copies this worker still has though the control plane doesn't know them (a delete it never saw, or a restore that forgot them). ${c('--remove')} deletes that copy, its disk and its volumes, after you type ${c('NAMESPACE/NAME')} (${c('--yes')}: don't ask). Give at least the UID's first 8 characters`,
  ],
  [
    'kvoadm host addresses HOST add NAME ADDRESS --external|--internal',
    `Name one of the extra addresses routed to a host, IPv4 or IPv6. An IP of type ${c('Host')} reserves it by that name`,
  ],
  ['kvoadm host addresses HOST remove NAME', 'Refused for an address an IP reserves: delete the IP first'],
  ['kvoadm host addresses HOST list', 'Each name, its kind and address, and which IP reserves it'],
  [
    'kvoadm host ssh NAME [add ADDR… [--local] | remove ADDR…]',
    `A host's SSH addresses, in the order ${c('kvoadm')} tries them. ${c('add')} puts them in the team's ${c('cluster.yaml')}, ${c('--local')} in your ${c('local.yaml')} (tried first)`,
  ],
  [
    'kvoadm admins [list] | add NAME KEY.pub… | remove NAME | sync [--dry-run]',
    `The admins in ${c('cluster.yaml')} and their public keys. ${c('sync')} puts them on every host's ${c('authorized_keys')} and takes removed ones off`,
  ],
]

const ingress: Row[] = [
  [
    'kvoadm ingress install [--class NAME] [--driver nginx|caddy|kong] [--public] [--host-port internal|external | --provider PROVIDER] [--host NAME=NAMESPACE[,NAMESPACE]]… [--image REF] [--runtime NAME] [--option K=V]…',
    `Start a stock proxy as a silo, and the ${c('IngressClass')} that drives it. ${c('--host')} assigns a name (or a one-label suffix ${c('*.example.com')}) to those namespaces. Defaults: class ${c('public')}, driver ${c('nginx')}, runtime ${c('docker')}, ports on the host's external IP. A host is published only when the class assigns it`,
  ],
  [
    'kvoadm ingress assign CLASS --host NAME=NAMESPACE[,NAMESPACE]…',
    `Add host assignments to an IngressClass that is already there. ${c('NAME')} may be a suffix ${c('*.example.com')}`,
  ],
]

const people: Row[] = [
  [
    'kvoadm users invite NAME [--group G]… [-n NS --role role/NAME|clusterrole/NAME | --cluster-role NAME] [--ttl D] [--cluster NAME]',
    `A one-time sign-in code, and the ${c('kvo login')} line to send with it. Cluster-admin only. The role flags are those of ${c('kvo invite')}. With none, no role. ${c('--ttl')} defaults to 15m, at most 168h`,
  ],
  ['kvoadm users list', 'Everyone who can sign in'],
  ['kvoadm users disable NAME', 'Cut someone off now'],
  [
    'kvoadm users resign HOST|[USER@]ADDRESS --name USER [--kvo]',
    `Sign a new client certificate over SSH: the admin's, into the cluster folder, or with ${c('--kvo')} the plain user's, into the kvo context. The key is made on this computer. Use it when ${c('kvo')} says the client certificate has expired, or is nearly expired and could not be renewed`,
  ],
]

const keys: Row[] = [
  ['kvoadm kms rotate [USER@]ADDR --ssh-key KEY', 'A new master key for secrets. Refused with more than one system node'],
  ['kvoadm kms rotate [USER@]ADDR --ssh-key KEY --new-recovery-key', 'Also replace the recovery key, because it leaked'],
]

const backups: Row[] = [
  ['kvoadm backup [USER@]ADDR --ssh-key KEY --output FILE', 'A <a href="#/admin/backup">backup</a> of the control plane, sealed to the recovery key'],
  [
    'kvoadm init [USER@]ADDR … --restore FILE (--no-hosts-added | --host-added NAME)',
    `A fresh machine from a backup. It asks for the recovery key (or reads it from stdin), then reconnects the workers. Exactly one of ${c('--no-hosts-added')} and repeatable ${c('--host-added NAME')}. It starts a new history of the same cluster. Workers may stop silos. They do not start a copy that is not already running until that silo is settled. It prints four lines: ${c('restore: history ID')}, ${c('hosts that have not reported')}, ${c('unsettled silos')}, ${c('frozen silos')}. Silos the restored state does not know are kept, never deleted. <a href="#/admin/restore">Restore</a>`,
  ],
  ['kvoadm restore status', 'The same four lines, after the restore'],
  [
    'kvoadm restore settle SILO -n NS --to HOST',
    `Place a frozen silo on a host that reported a copy. Cluster-admin only. Other copies stay stopped with their disks. The same write is ${c('kvo restore settle SILO --to HOST [-n NS]')}`,
  ],
]

const plugins: Row[] = [
  [
    'kvoadm plugin install [USER@]ADDR --name N --binary FILE [--cluster-secret NAME]… [--config FILE] [--side controller|node] [--manifest FILE [--yes]]',
    `A provider plugin as a hardened service. Each ${c('--cluster-secret')} names a cluster secret, and the flag repeats. Install creates the service account of the side it installs, ${c('plugin-NAME')} for the controller or ${c('plugin-NAME-node')} for ${c('--side node')}, in namespace ${c('kevaso-system')}, and prints the account to bind. A ClusterRole reads a value only with ${c('get')} on ${c('clustersecrets/value')} and ${c('resourceNames')} listing that name. The host fetches each cluster secret's keys and keeps them root-only, and the plugin reads each key as ${c('NAME_KEY')} from its credential directory. A manifest's privileges are shown and need ${c('--yes')}`,
  ],
  [
    'kvoadm plugin install [USER@]ADDR --package DIR [--binary FILE] [--api-server URL] [--adopt] [--yes]',
    `A plugin operator: shows every rule its controller gets, and installs on ${c('yes')}`,
  ],
  ['kvoadm plugin uninstall NAME [--force]', `Remove an operator and what it owns. Refused while objects of its kinds exist, unless ${c('--force')}`],
  ['kvoadm plugin list', 'Operators: version, kinds, whether the controller runs, host'],
  [
    'kvoadm plugin remove [USER@]ADDR --name N [--side controller|node]',
    `Removes one side (default ${c('controller')}): its unit, and the program, cached secrets and service account once no side is left`,
  ],
]

const daemon: Row[] = [
  [
    'kevasod control-plane --name N [--internal-ip IP] [--external-ip IP] [--dns-suffix SUFFIX] [--worker --runtime R… [--storage-device /dev/DISK | --loop-storage SIZE]]',
    'The control plane (and worker). Give at least one of the two IPs. It refuses to start on a machine with no cluster record, or whose store is gone',
  ],
  [
    'kevasod worker --name N --server URL[,URL…] [--storage-device /dev/DISK | --loop-storage SIZE]',
    'A worker-only host. Several URLs: every system node, and it fails over between them',
  ],
  [
    'kevasod fence-watch [--fence-after D] [--dir DIR] [--data DIR] [--runtime R]…',
    `A worker's <a href="#/admin/control-plane-loss">fence</a>: kills the silos with ${c('onControlPlaneLoss: Stop')} when the agent's last contact is older than each one's ${c('after')}. ${c('--fence-after')} (default ${c('30s')}) has no effect on the records the agent writes. Its own unit, ${c('kevaso-fence.service')}`,
  ],
  ['kevasod version', 'Its version'],
  ['kevasod platforms', `The operating systems this build supports (${c('kvoadm')} reads the same list)`],
  ['kevasod dev', `The API without authentication on loopback, for trying ${c('kvo')} locally`],
]

const daemonAdmin: Row[] = [
  ['kevasod admin recovery-key', 'Through the admin socket, as root'],
  ['kevasod admin kms-rotate [--new-recovery-key]', 'Through the admin socket, as root'],
  ['kevasod admin backup', 'Through the admin socket, as root'],
  [
    'kevasod admin create-cluster --cluster NAME [--data DIR]',
    `Make this machine belong to cluster NAME: writes its record and nothing else (${c('kvoadm init')} runs it). Does nothing if the record already names NAME. Refused if it names another cluster. ${c('kevasod control-plane')} never creates a cluster`,
  ],
  [
    'kevasod admin restore [--data DIR]',
    `Put a backup into a fresh data directory and mark it a deliberate restore (${c('kvoadm init --restore')} runs it). With no host statement it still opens a new history, and no silo from before that history settles until a statement exists`,
  ],
  [
    'kevasod admin sign-user --name NAME [--role user]',
    `On a control-plane host, as root: sign a user's certificate request from stdin (a cluster-admin's, or with ${c('--role user')} a plain user's). Prints JSON ${c('{certificate, ca}')}. ${c('kvoadm users resign')} runs this over SSH`,
  ],
]

const daemonFlags: Row[] = [
  ['--dns-suffix SUFFIX', `The last label of the cluster's names (default ${c('kevaso')}): ${c('SERVICE.NAMESPACE.SUFFIX')}`],
  ['--store sqlite|etcd', `Where objects live: SQLite (default) or an embedded etcd member. The first ${c('etcd')} start moves ${c('store.db')} into it`],
  ['--etcd-client-listen ADDR', `With ${c('--store etcd')}: the member's client address (default ${c('127.0.0.1:2379')}; keep it on loopback)`],
  [
    '--etcd-peer-listen ADDR / --etcd-advertise-peer ADDR',
    `With ${c('--store etcd')}: the member listens on its internal address. It also listens on the reach address when that address is on one of its own interfaces, and it advertises the reach address. Under 1:1 NAT it listens on the internal address only. Without ${c('--etcd-peer-listen')}, no peer port is opened`,
  ],
  [
    '--join URL[,URL…] [--join-token-file F] [--ca-file F]',
    `First start of a new system node: join the cluster through one of these. ${c('kvoadm host add --install control-plane')} writes this`,
  ],
  ['--state-only', `A light system node: the etcd member only. Needs ${c('--store etcd')}`],
  [
    '--cluster-dns NAME',
    'A name with one record per system node: in the certificate, and the token issuer. Without it the issuer is this node\'s reach address (external IP, or internal IP). A restore onto a new address then invalidates tokens',
  ],
  ['--lease-max D / --lease-default-max D', `The longest a leased port may be open (default ${c('24h')}), and the longest for a silo that sets no ${c('lease.max')} (default ${c('1h')})`],
  [
    '--approval-wait D / --approval-max-wait D / --approval-access D / --approval-max-access D',
    `How long a request for a yes waits (default ${c('10m')}, at most ${c('1h')}), and how long approved access lasts (default ${c('15m')}, at most ${c('12h')})`,
  ],
  [
    '--default-issuer-public NAME / --default-issuer-private NAME',
    `The Issuer of Ingresses that name none, on public classes (default ${c('letsencrypt')}) and private ones (default ${c('internal-ca')})`,
  ],
  [
    '--listen ADDR / --data DIR / --cluster NAME / --extra-name NAME… / --mesh=false',
    `The API address (default ${c('0.0.0.0:6443')}), the data directory (default ${c('/var/lib/kevaso')}), the cluster's name, more names or IPs for the API certificate, and no WireGuard mesh (on by default)`,
  ],
  ['--plugins-dir DIR', `Where provider plugins' sockets are (default ${c('/run/kevaso-plugins')})`],
  [
    '--cert-controller N=PROGRAM / --dns-provider N=PROGRAM',
    `Register programs (also picked up from ${c('/etc/kevaso/cert-controllers/')} and ${c('/etc/kevaso/dns-providers/')})`,
  ],
]

const flagTable = (rows: Row[]) => table(rows).replace('<th>Command</th>', '<th>Flag</th>').replace('<th>Does</th>', '<th>Meaning</th>')

export const reference: Lesson = {
  id: 'admin/reference',
  title: 'Every kvoadm command',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Reference</span>
      <h1>Every <span class="grad">kvoadm</span> command</h1>
      <p class="lead">Every administrator's command on one page: <code>kvoadm</code>, which works on your machines over SSH
      and as the cluster admin, and <code>kevasod</code>, the program it installs on them.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="common">Flags many commands share</h2>
      <div class="table"><table>
        <tr><th>Flag</th><th>On</th><th>Meaning</th></tr>
        <tr><td><code>--cluster NAME</code></td><td>Every command except <code>init</code></td><td>The cluster to act on. Else <code>$KVOADM_CLUSTER</code>, else the only folder in <code>~/.kevaso/clusters/</code> (<code>$KVOADM_HOME</code> replaces <code>~/.kevaso</code>)</td></tr>
        <tr><td><code>--ssh-key PATH</code></td><td>Every command that logs in</td><td>The key to log in with. A key with a passphrase is taken from <code>ssh-agent</code> or asked for</td></tr>
        <tr><td><code>--password</code></td><td>Every command that logs in</td><td>Typed once, or read from stdin when there's no terminal. <code>kvoadm</code> then adds a key of its own</td></tr>
        <tr><td><code>--ssh-port N</code></td><td>Every command that logs in</td><td>The machine's SSH port</td></tr>
        <tr><td><code>--host-key SHA256:…</code></td><td>Every command that logs in</td><td>The machine's fingerprint. Without it, you're asked to confirm it</td></tr>
        <tr><td><code>--dry-run</code></td><td><code>init</code>, <code>host add</code></td><td>Both look at the machine first and stop, changing nothing, if something won't work there. <code>--dry-run</code> stops after looking</td></tr>
        <tr><td><code>--user NAME</code></td><td><code>init</code></td><td>Your name in Kevaso (default: your login name on this computer)</td></tr>
        <tr><td><code>--worker</code></td><td><code>init</code></td><td>The control-plane host runs silos too</td></tr>
        <tr><td><code>--egress-extra-ca FILE</code></td><td><code>init</code>, <code>host add</code></td><td>A PEM file the egress gate also trusts, for a company TLS proxy</td></tr>
        <tr><td><code>--openshell-gateway-scope host|namespace|silo</code></td><td><code>init</code>, <code>host add</code></td><td>Written into the worker they install, as by <code>init --worker</code> and <code>host enable-worker</code></td></tr>
        <tr><td><code>--disable-password-login</code></td><td><code>init</code>, <code>host add</code></td><td>Extra hardening, only when asked for: SSH keys only</td></tr>
        <tr><td><code>--change-root-password</code></td><td><code>init</code>, <code>host add</code></td><td>Extra hardening, only when asked for: a random one nobody knows</td></tr>
        <tr><td><code>--no-extra-hardening</code></td><td><code>init</code>, <code>host add</code></td><td>Skip the hardening questions a terminal would get</td></tr>
      </table></div>
      <p>Where a command takes <code>[USER@]ADDR</code>, a host's name works too: <code>kvoadm</code> tries that host's
      addresses in order. Everything that asks has a flag, so every command runs unattended too.</p>

      <h2 id="cluster">The cluster</h2>
      ${table(cluster)}

      <h2 id="hosts">Hosts</h2>
      ${table(hosts)}

      <h2 id="ingress">Ingress</h2>
      ${table(ingress)}

      <h2 id="people">People</h2>
      ${table(people)}

      <h2 id="keys">Keys</h2>
      ${table(keys)}

      <h2 id="backups">Backup and restore</h2>
      ${table(backups)}

      <h2 id="plugins">Plugins</h2>
      ${table(plugins)}

      <h2 id="kevasod">kevasod, on the hosts</h2>
      <p>You rarely run it yourself. <code>kvoadm</code> installs it as a service.</p>
      ${table(daemon)}

      <h2 id="kevasod-admin">kevasod admin</h2>
      ${table(daemonAdmin)}

      <h2 id="kevasod-flags">More flags of kevasod control-plane</h2>
      ${flagTable(daemonFlags)}`
  },
}
