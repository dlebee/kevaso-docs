import type { Lesson } from '../types.ts'

/** One row: the command (plain text, shown as code) and what it does (HTML). */
type Row = [string, string]

const c = (s: string) => `<code>${s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</code>`

const table = (rows: Row[], head: [string, string] = ['Command', 'Does']) =>
  `<div class="table"><table>
    <tr><th>${head[0]}</th><th>${head[1]}</th></tr>
    ${rows.map(([cmd, does]) => `<tr><td>${c(cmd)}</td><td>${does}</td></tr>`).join('\n    ')}
  </table></div>`

const everywhere: Row[] = [
  ['-n NS', 'Picks a namespace. The default is your context\'s (<code>kvo ns</code>)'],
  ['-A', 'Every namespace, on <code>get</code>, <code>watch</code> and <code>top</code>'],
  ['--context NAME', 'Uses another context for one command'],
  ['--server URL', 'Talks to a plain-HTTP server. <code>$KVO_SERVER</code> says the same'],
]

const objects: Row[] = [
  ['kvo apply -f FILE', 'Create or update every object in a YAML or JSON file. <code>-f -</code> reads stdin. A field the kind doesn\'t have is an error, never dropped: fix the name and apply again. Says <code>unchanged</code> when the server would store the same object it already has'],
  ['kvo get KIND [NAME] [-n NS | -A] [-o yaml|json]', 'List or show objects. <code>-o json</code> is always a JSON array, whether the list has none, one or many'],
  ['kvo get kinds', 'Every kind the cluster serves, built-in and defined, with its group and version'],
  ['kvo describe KIND NAME', 'Everything about one object, for people'],
  ['kvo watch KIND [-n NS | -A]', 'Print the current state, then every change'],
  ['kvo delete KIND NAME', 'Delete it'],
  ['kvo delete KIND NAME --uid UID [--resource-version V]', 'Delete only that object as you saw it. Another object under the name, or one changed since, is refused (409)'],
  ['kvo delete all [-n NS] [--yes]', 'Delete everything in the namespace, secrets included, in order. The namespace stays. Asks once. Refuses, deleting nothing, if you may not delete something in it'],
  ['kvo delete namespace NAME [--yes]', 'Delete the namespace and everything in it, in order (silos, balancers, IPs, the rest, secrets and access), after one question listing what it holds. <code>--yes</code> answers it. A step that stops leaves it <code>Terminating</code>: run it again to carry on. Cluster admin'],
  ['kvo delete host NAME --confirm-off', 'Delete a Host that still has silos, confirming the machine is off or wiped. Refused without the flag. Cluster admin'],
]

const silos: Row[] = [
  ['kvo get silos [-o wide]', '<code>NAME</code>, <code>RUNTIME</code>, <code>PHASE</code>, <code>READY</code>, <code>HOST</code>, <code>AGE</code>. <code>-o wide</code> adds <code>SILO IP</code>, <code>SILO IPV6</code>, <code>MOVABLE</code> (where each silo could go) and <code>ON-CP-LOSS</code>. A silo on a silent host has phase <code>Unknown</code>'],
  ['kvo get services [-n NS | -A]', '<code>TYPE</code>, <code>CLUSTER IP</code>, <code>LOAD-BALANCER IP</code>, <code>PORTS</code>, <code>ENDPOINTS</code>, <code>SILO</code>. Each service a silo declares is a Service here too, named as the service, with its silo in <code>SILO</code>. It changes and goes with the silo: edit or delete it on its own and kvo says no. A standalone Service, one in front of a SiloSet, has no <code>SILO</code>. It counts a silo it selects only for the ports one of that silo\'s own services opens, since nothing reaches any other port. If no silo is left, its <code>Ready</code> condition is False with reason <code>PortNotOpen</code>, naming the silos and the ports they don\'t open'],
  ['kvo describe silo NAME', 'Its state, probes, what it starts from, its <code>Service account</code> and, for a <code>docker</code> or <code>podman</code> silo, the <code>Pull secret</code> its image is pulled with, what it does when its host loses the control plane, its <code>Silo IPv6</code> and <code>Egress IPv6</code>, its conditions, each port with its addresses and lease, then what it uses now (<code>Usage</code>)'],
  ['kvo exec silo NAME -- CMD [ARGS…]', 'Run a command inside. Exits with its code. Stdin passes through'],
  ['kvo exec -it silo NAME -- CMD [ARGS…]', 'The same on a terminal (<code>-t</code>; <code>-i</code> is accepted and changes nothing)'],
  ['kvo ssh silo NAME', 'A login shell on a terminal (<code>bash -l</code> or <code>sh -l</code>). It is the same channel as <code>exec</code>, with no SSH involved'],
  ['kvo cp SRC DST [--max-size SIZE]', 'Copy a file or folder in or out. One side is <code>silo/NAME:/ABSOLUTE/PATH</code>. Default limit <code>1GiB</code>'],
  ['kvo ui silo NAME [--no-browser]', 'A web page on <code>127.0.0.1</code> with the silo\'s terminal and files. Ctrl-C stops it'],
  ['kvo reset silo NAME', 'Back onto its image: stopped, a fresh disk or container, volumes kept. A set\'s instance goes onto the set\'s current image. It sets the silo\'s spec.reset to a new value; only a new value resets, so applying an old manifest again or emptying the field never resets it a second time'],
  ['kvo restart silo NAME', 'Stopped and started again where it is: the same disk or container, its volumes. Unlike reset, nothing is made afresh. Refused while it moves'],
  ['kvo protect silo NAME [--off]', 'Sets <code>spec.protected</code>: a set\'s scale-in never removes it. <code>--off</code> clears it'],
  ['kvo move silo NAME --to HOST [--recreate] [--confirm-fenced [--insist]] [-n NS]', 'Move it, with its data when its storage allows. A plain move needs <code>create</code> on <code>silos/move</code>. A container\'s own files are never kept: a plain move is refused, and a fresh copy needs <code>onHostLoss: Recreate</code> and <code>--recreate</code>. <code>--confirm-fenced</code>: its host is lost and you know the old copy is off. Without it a move from a lost host is refused. It is also refused while that host claimed a start of this silo less than 30 seconds ago; <code>--insist</code>, with <code>--confirm-fenced</code>, overrides that. Both flags need <code>create</code> on <code>hosts/confirm-off</code>, which only <code>cluster-admin</code> has by default'],
  ['kvo top silos [NAME] [-n NS | -A] [-o json|yaml] [--watch]', 'What they use now: <code>CPU</code> (cores over the last 15 s, of its cap: a container\'s <code>limits.cpu</code>, a VM\'s vCPUs), <code>MEMORY</code> (of its limit, <code>near</code> above 80%), <code>OOM</code> kills'],
  ['kvo top hosts [NAME] [-o json|yaml] [--watch]', 'Each host: the machine\'s CPU and memory, its silos\' requests and use, its allocatable. Cluster admin'],
  ['kvo open silo NAME --port PORT [--port PORT]… [--for D] [--no-wait]', 'Open leased ports for a while. Each port is its own lease, on its own terms. If a lease needs a yes, it waits for it (<code>--no-wait</code>: don\'t). A refused port doesn\'t stop the others, and the command exits non-zero'],
  ['kvo close silo NAME --port PORT [--port PORT]…', 'Close them early'],
  ['kvo get leases [-n NS | -A]', 'The leased ports and their state: <code>SILO</code>, <code>PORT</code>, <code>PHASE</code>, <code>WHEN</code>, <code>BY</code>'],
]

const sets: Row[] = [
  ['kvo scale siloset NAME --instances N', 'Grow or shrink. Shrinking lists the instances it deletes and needs <code>--yes</code>'],
  ['kvo reset siloset NAME --rolling', 'Reset every instance onto the current image, a few at a time'],
  ['kvo restart siloset NAME --rolling', 'Restart every instance where it is, one at a time (<code>maxUnavailable</code>)'],
  ['kvo scale KIND NAME --replicas N', 'The same for a kind your administrator defined that declares a scale. <code>--replicas</code> and <code>--instances</code> are one flag'],
]

const panes: Row[] = [
  ['kvo get panes [-n NS | -A]', 'The panes silos report: <code>SILO</code>, <code>PANE</code>, <code>KIND</code>, <code>STATE</code>, <code>UPDATED</code>'],
  ['kvo pane watch SILO', 'Print a silo\'s panes, then every change, as plain text'],
  ['kvo pane bundle SILO.PANE -o FILE', 'Save an HTML pane\'s page to a file (never printed)'],
]

const secretRows: Row[] = [
  ['kvo create secret NAME --from-file KEY=F [--from-file KEY=F]…', 'Store keys, one per flag, each named. <code>KEY=-</code> reads one from stdin. A <code>--from-file</code> without a key is refused. <code>--from-literal KEY=VALUE</code> is refused unless you add <code>--i-know</code>: the value is on the command line'],
  ['kvo create secret NAME --generate KEY [--type ed25519|ecdsa-p256]', 'Let Kevaso make the key <code>KEY</code>. A signing key\'s is <code>private-key</code>'],
  ['… --allow MODES, --write-only, -l KEY=VALUE', 'Restrict how silos may use it (<code>env</code>, <code>file</code>, <code>once</code>, <code>broker</code>, <code>sign</code>, <code>proxy</code>, <code>intercept</code>, comma-separated), make write-only, label'],
  ['kvo create secret NAME --type registry --server HOST --username U --from-file password=-', 'A private registry\'s credential: write-only, the password (its key <code>password</code>) on stdin. On this command <code>--server</code> is the registry (<code>--registry</code> says the same). A silo pulls with it through <code>container.pull.secrets</code> or its service account\'s <code>imagePullSecrets</code>'],
  ['kvo secret set NAME --from-file KEY=F…', 'Change these keys, keep the others. Every silo using the secret follows. <code>KEY=-</code> reads one from stdin'],
  ['kvo secret set NAME --remove-key KEY…', 'Remove keys, alone or with <code>--from-file KEY=F</code> in the same write'],
  ['kvo get secret NAME --reveal --key KEY', 'Print one key\'s bytes. Needs <code>read-value</code>; never for write-only. <code>--key "*"</code> prints every key as <code>KEY: VALUE</code>. <code>--reveal</code> without <code>--key</code> is refused'],
  ['kvo get approvals', 'Silos waiting for a person\'s yes. <code>kvo watch approvals</code> follows them. The <code>REQUEST</code> column is 32 hex digits, the start of the request\'s 64-digit id'],
  ['kvo approve NAME [--request ID]', 'Say yes. Needs <code>approve</code> on that secret; people only. <code>--request</code> is that column, a longer prefix, or the full 64 hex digits: at least 32. On a terminal you can omit it: the request is shown and the yes is for what was shown'],
  ['kvo deny NAME [--reason R]', 'Say no'],
]

const labels: Row[] = [
  ['kvo label KIND NAME KEY=VALUE … [KEY- …] [-n NS]', 'Set labels on any object. <code>KEY-</code> removes one. Prints <code>KIND/NAME labelled …</code>. A <code>kevaso.com/</code> key is Kevaso\'s own and is refused. If the object changed while it was read, nothing is written: run it again'],
  ['kvo label host NAME KEY=VALUE … [KEY- …]', 'A host\'s labels, for <code>placement.hostSelector</code>. Silos already on it stay; a waiting silo that matches now is placed. Cluster admin'],
]

const hosts: Row[] = [
  ['kvo get hosts', 'Every host, as objects'],
  ['kvo host list', '<code>NAME</code>, <code>INTERNAL IP</code>, <code>EXTERNAL IP</code>, <code>REGION</code>, <code>ZONE</code>, <code>LABELS</code> (people\'s labels only), <code>ROLE</code>, <code>STATUS</code>'],
  ['kvo host drain NAME', 'Cordon it, so no new silo lands on it, and move off every silo with <code>onHostLoss: Recreate</code>. The others stay'],
  ['kvo host uncordon NAME', 'Make it schedulable again'],
  ['kvo describe host NAME', 'Everything about one host, its <code>Labels</code> on one line'],
]

const ingress: Row[] = [
  ['kvo ingress install [--class NAME] [--driver nginx|caddy|kong]', 'An IngressClass and the silo that runs its proxy, in <code>kevaso-system</code>. Default class <code>public</code>, driver <code>nginx</code>'],
  ['… [--public] [--host-port internal|external | --provider PROVIDER]', 'Reachable from the internet; its ports on its worker\'s address (default <code>external</code>), or behind a provider\'s balancer'],
  ['… [--host NAME=NAMESPACE[,NAMESPACE]]… [--image REF] [--runtime NAME] [--option K=V]…', 'Host names it serves, per namespace; the proxy\'s image (default the driver\'s) and runtime (default <code>docker</code>); the driver\'s own options'],
  ['kvo ingress assign CLASS --host NAME=NAMESPACE[,NAMESPACE]…', 'Let those namespaces publish that host name (or a suffix <code>*.example.com</code>) on the class'],
]

const ips: Row[] = [
  ['kvo create ip NAME --type Host --host-address ADDRESS-NAME', 'Reserve one of a host\'s named extra addresses, IPv4. An IPv6 one is YAML with <code>family: IPv6</code> and <code>kvo apply -f</code>. Namespace admin'],
  ['kvo create ip NAME --type Provider --provider PROVIDER --region REGION', 'Reserve an address from an installed provider, which bills it'],
  ['kvo get ips', '<code>TYPE</code>, <code>FAMILY</code>, <code>ADDRESS</code>, <code>WHERE</code>, <code>SET</code>, <code>USED BY</code>, <code>MOVES</code>'],
  ['kvo describe ip NAME', 'Its family, where it comes from, who uses it, who waits for it, where its holder can move, whether it can be deleted now'],
  ['kvo delete ip NAME', 'Release it. Refused while a silo or service uses it'],
  ['kvo get ipsets', '<code>TYPE</code>, <code>MEMBERS</code>, <code>USED</code>, <code>MAX</code>'],
  ['kvo describe ipset NAME', 'Each member by ordinal: its IP, address and the instance using it'],
]

const images: Row[] = [
  ['kvo get vmimages', 'The disk images microVM silos can start from: <code>VERSIONS</code>, <code>DISK</code>'],
]

const volumes: Row[] = [
  ['kvo get volumeclaims (vc) -n NS', 'A namespace\'s claims: <code>CLASS</code>, <code>SIZE</code>, <code>STATUS</code> (<code>Pending</code>, <code>Bound</code>, <code>Lost</code>), <code>VOLUME</code>'],
  ['kvo delete volumeclaim NAME -n NS', 'Release its Volume, once no silo uses it: its class\'s <code>reclaimPolicy</code> keeps the data (<code>Retain</code>) or deletes it (<code>Delete</code>)'],
  ['kvo get volumes (vol)', 'Every Volume, the data itself: <code>CLASS</code>, <code>SIZE</code>, <code>RECLAIM</code>, <code>STATUS</code> (<code>Bound</code>, <code>Released</code>…), <code>CLAIM</code>. A cluster-admin\'s'],
  ['kvo delete volume NAME', 'Delete a Released Volume and its data at the provider. A bound one is refused: delete its claim. A cluster-admin\'s'],
]

const plugins: Row[] = [
  ['kvo plugin search [TERM]', 'The plugins every index offers, and whether there is a build for this machine'],
  ['kvo plugin install NAME[@VERSION]', 'Install the build for this machine into your own folder, after checking its signature and hash'],
  ['kvo plugin list', 'What is installed, and from which index'],
  ['kvo plugin upgrade [NAME]', 'To the newest release. Every plugin without <code>NAME</code>'],
  ['kvo plugin remove NAME', 'Remove it'],
  ['kvo plugin index add URL --key ed25519:… [--name N]', 'Trust another publisher\'s index. Its plugins are <code>N/NAME</code>'],
  ['kvo plugin index list', 'The indexes you trust'],
  ['kvo plugin index remove N', 'Stop trusting one'],
  ['kvo plugin token [--context NAME]', 'For a plugin to call: a short-lived access token, as JSON'],
  ['kvo NAME [ARGS…]', 'Run an installed plugin in the current context'],
]

const access: Row[] = [
  ['kvo login SERVER --ca sha256:…', 'Sign in, with a browser and an invite code. <code>SERVER</code> is <code>https://</code> only. Several control planes from an invite are comma-separated: each is tried for the CA, and the whole list is kept in the context'],
  ['kvo logout', 'Forget this context\'s session'],
  ['kvo ctx [NAME]', 'List contexts, or switch'],
  ['kvo ns [NAME]', 'Show or set the default namespace'],
  ['kvo auth whoami', 'Who you are to the cluster'],
  ['kvo auth can-i VERB RESOURCE[/NAME] [-n NS]', 'Exits 0 for yes, 1 for no. <code>ssh</code>, <code>files</code>, <code>open</code>, <code>close</code> and <code>move</code> are silo subresources: <code>silos/ssh</code> is the terminal'],
  ['kvo create token SA [--duration 1h]', 'A service-account token, for CI (<code>$KVO_TOKEN</code>). Default one hour, at most 2160h (90 days). A namespace editor can\'t mint one'],
  ['kvo users invite NAME [--group G]… [-n NS --role role/NAME|clusterrole/NAME | --cluster-role NAME] [--ttl D]', 'Bring a person in: prints the <code>kvo login SERVER --ca sha256:…</code> line and a one-time code to send them. Cluster admin. <code>-n NS --role role/NAME</code>: the Role <code>NAME</code> in <code>NS</code>. <code>-n NS --role clusterrole/NAME</code>: the ClusterRole <code>NAME</code>, in <code>NS</code> only. <code>--cluster-role NAME</code>: the ClusterRole in every namespace. No role flag: no role. <code>--ttl</code> defaults to <code>15m</code>, at most <code>168h</code>'],
  ['kvo users list', '<code>NAME</code>, <code>GROUPS</code>, <code>STATUS</code>, <code>CREATED</code>. Needs <code>list</code> on users'],
  ['kvo users disable NAME', 'Disable a person: their sessions end. Needs <code>update</code> on users'],
]

const env: Row[] = [
  ['KVO_CONFIG', 'The config file. Default <code>~/.kevaso/config.yaml</code>'],
  ['KVO_TOKEN', 'A service-account token, for CI'],
  ['KVO_CA_FILE', 'The cluster CA, for CI'],
  ['KVO_SERVER', 'A plain-HTTP server, for local experiments'],
  ['KVO_TOKEN_STORE', 'Where sign-in tokens are kept: <code>keychain</code> (the macOS default) or <code>file</code> (<code>~/.kevaso/tokens/</code>, mode 0600; the default on Linux and Windows)'],
]

const kinds = [
  'namespaces (ns)', 'hosts', 'silos', 'silosets (ss)', 'services (svc)', 'vmimages (vmi)', 'secrets', 'egresspolicies',
  'openshellpolicies', 'ips', 'ipsets', 'ingresses (ing)', 'ingressclasses', 'certificates (cert)', 'dnsrecords (dns)', 'issuers', 'roles',
  'rolebindings', 'clusterroles', 'clusterrolebindings', 'serviceaccounts (sa)', 'approvals', 'panes',
  'kinddefinitions (kd)', 'validationpolicies', 'mutationpolicies', 'leases', 'providers', 'hostdaemons (hd)', 'storageclasses (sc)',
  'volumeclaims (vc)', 'volumes (vol)',
]

export const reference: Lesson = {
  id: 'use/reference',
  title: 'Every kvo command',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Reference</span>
      <h1>Every <span class="grad">kvo</span> command</h1>
      <p class="lead">All of <code>kvo</code> on one page, grouped by subject. What you may run depends on your role:
      <code>kvo auth can-i</code> tells you.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>
      <p>A few commands here are marked <span class="chip warn">Cluster admin</span>. They work on namespaces, hosts
      and the whole cluster, and the cluster's administrator runs them.</p>

      <h2 id="everywhere">On every command</h2>
      ${table(everywhere, ['Flag', 'Means'])}

      <h2 id="objects">Objects</h2>
      ${table(objects)}
      <p><code>KIND</code> is one of these, with its short name in brackets, or the plural of a kind your administrator
      defined (<code>PLURAL.GROUP</code> when two share one):</p>
      <p>${kinds.map((k) => `<code>${k}</code>`).join(' ')}</p>
      <p><code>get</code>, <code>describe</code> and <code>watch</code> remove terminal control characters from status
      text that silos and hosts write, so a silo can't change what your terminal shows.</p>

      <h2 id="silos">Silos</h2>
      ${table(silos)}

      <h2 id="sets">Sets</h2>
      ${table(sets)}

      <h2 id="panes">Panes</h2>
      ${table(panes)}

      <h2 id="secrets">Secrets and approvals</h2>
      ${table(secretRows)}
      <p>See <a href="#/use/secrets">Secrets</a>, <a href="#/use/secret-headers">Keys the silo never holds</a> and <a href="#/use/secrets-approvals">Approvals</a>.</p>

      <p>Registry secrets and service accounts: <a href="#/use/service-accounts">Service accounts and pull secrets</a>.</p>

      <h2 id="labels">Labels</h2>
      ${table(labels)}
      <p>See <a href="#/use/placement">Where a silo runs</a>.</p>

      <h2 id="hosts">Hosts <span class="chip warn">Cluster admin</span></h2>
      ${table(hosts)}
      <p>The rest of a host's commands act on the machine itself and are <code>kvoadm host</code>.</p>

      <h2 id="ingress">Ingress classes <span class="chip warn">Cluster admin</span></h2>
      ${table(ingress)}
      <p>See <a href="#/use/ingress">Ingress</a>.</p>

      <h2 id="ips">IPs and IP sets</h2>
      ${table(ips)}
      <p>An IP is kept until you delete it: there is no keep or release.</p>

      <h2 id="images">Silo images</h2>
      ${table(images)}

      <h2 id="volumes">Volumes</h2>
      ${table(volumes)}

      <h2 id="plugins">kvo plugins</h2>
      ${table(plugins)}
      <p>A plugin never takes the name of a <code>kvo</code> command. See <a href="#/use/kvo-plugins">kvo plugins</a>.</p>

      <h2 id="access">Access</h2>
      ${table(access)}

      <h2 id="environment">Environment</h2>
      ${table(env, ['Variable', 'Means'])}`
  },
}
