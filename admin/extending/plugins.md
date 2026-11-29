---
title: Plugins
permalink: /admin/extending/plugins/
redirect_from: /extending/plugins/
---

# Plugins

A plugin adds to Kevaso from outside. There are two sorts, and `kvoadm plugin` installs both:

| Sort | Adds | Example |
|---|---|---|
| **Provider plugin** | A cloud or a storage system: load balancers, addresses, block volumes, a shared file system, DNS | The cloud and storage pages under Providers, such as [JuiceFS]({{ '/admin/providers/juicefs/' | relative_url }}) |
| **Plugin operator** | New [kinds]({{ '/admin/extending/kinds/' | relative_url }}), their [policies]({{ '/admin/extending/policies/' | relative_url }}), and a controller that acts on them | [The example below](#the-example-sessions) |

Either way, a plugin never gets more than it shows you first.

---

## Install a provider plugin

A plugin reads its secrets from its credential directory. You store them as a cluster secret, then allow that plugin's service account to read that name and no other. A cluster secret can hold several values under names, its keys, like a [Secret]({{ '/use/secrets/#keys' | relative_url }}): a key pair is one cluster secret with two keys.

Each side of a plugin has its own service account in the namespace `kevaso-system`: `plugin-NAME` for the controller side, on the control plane, and `plugin-NAME-node` for the node side, on the workers. A host fetches a value for a plugin's side only when that side's account may read the name, and a worker only ever fetches for the node side. So bind a secret to the side that uses it: a cloud API token only the controller needs goes to `plugin-NAME` and never reaches a worker. A secret both sides need is bound to both accounts.

Save the value in a file only you can read, in the folder you run `kvoadm` from:

```bash
chmod 600 cloud-token.txt
```

```bash
kvoadm kvo create clustersecret cloud --from-file token=cloud-token.txt
```

Cluster secrets, and the role below, are a cluster admin's, so these steps run as `kvoadm kvo …` (or plain `kvo` if you signed in as a cluster admin).

`--from-file KEY=FILE` names a key; repeat it for each key (`KEY=-` reads one from stdin). A `--from-file` without a key is refused: every key is named.

Save this as `cloud-secrets.yaml`. `resourceNames` lists exactly this plugin's secrets. A rule with no names grants none. A name allows every key of that secret.

```yaml
apiVersion: kevaso/v1
kind: ClusterRole
metadata: { name: cloud-secrets }
rules:
  - verbs: [get]
    resources: [clustersecrets/value]
    resourceNames: [cloud]
---
apiVersion: kevaso/v1
kind: ClusterRoleBinding
metadata: { name: cloud-secrets }
roleRef: { kind: ClusterRole, name: cloud-secrets }
subjects:
  - { kind: ServiceAccount, name: plugin-cloud, namespace: kevaso-system }
```

```bash
kvoadm kvo apply -f cloud-secrets.yaml
```

```bash
kvoadm plugin install root@203.0.113.10 --name cloud --binary ./kevaso-provider-cloud-linux-amd64 --cluster-secret cloud
```

Install creates the service account `plugin-cloud` in the namespace `kevaso-system` and prints the account to bind. It records the name. It does not copy the file. Each host fetches the keys and keeps them in a folder only root can read, one file per key. systemd gives the plugin each key as the credential `NAME_KEY` in its credential directory: here `cloud_token`. Repeat `--cluster-secret` once for each name.

To replace one key, keeping the others:

```bash
kvoadm kvo set clustersecret cloud --from-file token=cloud-token.txt
```

To remove a key:

```bash
kvoadm kvo set clustersecret cloud --remove-key old-token
```

Each host writes the new copy and restarts the plugin. The same bytes again leave the plugin running.

| Flag | Meaning |
|---|---|
| `--name NAME` | What to call it (lower case, digits and `-`) |
| `--binary FILE` | The plugin's program, built for the host. `kvoadm` signs it; the host checks the signature before it installs it |
| `--cluster-secret NAME` | A cluster secret this side loads, every key of it (as `NAME_KEY`). Repeat for each name. A name, not a file |
| `--config FILE` | Its settings (not secret) |
| `--side controller\|node` | `controller` on a control plane (default), `node` on a worker |
| `--manifest FILE` | What the plugin needs from the host: [below](#what-a-manifest-asks-for) |
| `--yes` | Grant the privileges the manifest asks for |

To remove one:

```bash
kvoadm plugin remove root@203.0.113.10 --name cloud
```

Removing the last side on a host deletes the service account. The cluster secret and the role stay until you delete them.

```bash
kvoadm kvo delete clustersecret cloud
```

### The default is small

Without a manifest, a plugin runs as its own throwaway user, with no privileges, no devices, a
read-only system, its own `/tmp`, and only the network and its own socket. That is enough for
a plugin that calls a cloud's API.

### What a manifest asks for

A plugin that has to mount file systems can't live in that. Its package carries a
`kevaso-plugin.json` that says what **each side** needs:

```json
{
  "name": "juicefs",
  "controller": { "root": true, "capabilities": ["CAP_SYS_ADMIN"], "devices": ["/dev/fuse"], "writePaths": ["/var/lib/kevaso-provider-juicefs"] },
  "node": { "root": true, "capabilities": ["CAP_SYS_ADMIN"], "devices": ["/dev/fuse"], "hostMounts": true }
}
```

| Field | Gives the side |
|---|---|
| `root` | Runs as root, not a throwaway user |
| `capabilities` | Exactly these, and no others (like `CAP_SYS_ADMIN` to mount) |
| `devices` | Read-write access to these devices, and no others (like `/dev/fuse`) |
| `hostMounts` | The host's own mount namespace, so what it mounts is seen by `kevasod`, the container runtime and `virtiofsd`. Needs `root`. **It costs the read-only system and the private `/tmp`**, since those need a namespace of their own |
| `writePaths` | Folders it may write; the rest of the system stays read-only. Not with `hostMounts`. A write path on its own is a privilege: install shows it and waits for `--yes`, or for `y` on a terminal |
| `socket` | `plugin.sock` or `node.sock`: the only two `kevasod` looks for |

One field sits at the top level, beside `name`, for the whole plugin:

| Field | Means |
|---|---|
| `devicePrefixes` | Where its attached volumes' devices appear: the start of a name under `/dev/disk/by-id/` (for example `/dev/disk/by-id/scsi-0Example_Volume_`). `kevasod` refuses any device answer outside them, and a plugin that declares none can attach no volume |

A plugin may ask to write only its own folder, one level under one of four roots. Anything else is refused, so a plugin cannot be given `/var/lib/kevaso`, another plugin's folder, or a folder inside its own. For a plugin named `db`:

| Root | Folders |
|---|---|
| `/var/lib` | `/var/lib/kevaso-plugin-db`, `/var/lib/kevaso-provider-db` |
| `/var/cache` | `/var/cache/kevaso-plugin-db`, `/var/cache/kevaso-provider-db` |
| `/var/log` | `/var/log/kevaso-plugin-db`, `/var/log/kevaso-provider-db` |
| `/srv` | `/srv/db` |

```text
kevaso-plugin.json: plugin manifest: controller: write path "/etc": plugin db may write only its own folder: /var/lib/kevaso-plugin-db, /var/lib/kevaso-provider-db, /var/cache/kevaso-plugin-db, /var/cache/kevaso-provider-db, /var/log/kevaso-plugin-db, /var/log/kevaso-provider-db, /srv/db
```

A path that is not a clean absolute folder is `write path "…": a clean absolute folder`. On the host, a symlink in the path is `PATH is a symlink: refusing to grant it`, and something that is not a folder is `PATH is not a folder: refusing to grant it`.

A manifest naming something `kvoadm` doesn't know is refused, so a need is never dropped silently.

**`kvoadm` shows you what you'd grant, and refuses to go on without `--yes`:**

```bash
kvoadm plugin install root@203.0.113.20 --name juicefs --side node --binary ./kevaso-provider-juicefs-linux-amd64 --manifest ./kevaso-plugin.json
```

```text
→ plugin juicefs, node side:
    runs as root (uid 0)
    capabilities: CAP_SYS_ADMIN (all others dropped)
    devices: /dev/fuse (no others)
    the host's mount namespace: its mounts are the host's, and the host's files aren't read-only to it
kvoadm: plugin juicefs's node side asks for the privileges above (manifest ./kevaso-plugin.json): add --yes to grant them
```

A side that asks for nothing extra installs without `--yes`. A side that only asks for a folder to
write does not: the folder is shown (`writes /var/lib/kevaso-plugin-db (made for it if missing)`,
then `the rest is read-only`) and install stops unless you pass `--yes` or answer `y` or `yes`.
Off a terminal the refusal is `plugin db's controller side asks for the privileges above (manifest FILE): add --yes to grant them`.
Everything else a unit has (a system-call filter, no new privileges, no realtime, …) stays on.

Read it before you say yes: root with `CAP_SYS_ADMIN` and the host's mount namespace is a lot to
give a program, and this one handles your storage.

### Every call has a deadline

Every call to a provider plugin has a deadline. A call that does not answer ends then. A plugin
that misses one is left alone for a while, so it holds a worker for at most one deadline at a time.

| Call | Deadline |
|---|---|
| A question: what the plugin is, or which hosts it recognises | 10 seconds |
| A call that changes something: a volume, an address, a load balancer, a DNS record, or a mount | 1 minute |

| After that | |
|---|---|
| The call that ran out | `plugin db: EnsureVolume: no answer within 1m0s: plugin unresponsive` |
| Later calls, except asking what the plugin is | Not made, for 30 seconds, doubling up to 5 minutes, until one answer arrives. `plugin db: EnsureVolume not called: its EnsureVolume had no answer within 1m0s; next try in 30s: plugin unresponsive` |
| Calls already waiting | At most 3. Another waits 5 seconds, then `plugin db: EnsureVolume not called: 3 calls already waiting on it: plugin unresponsive` |

The object the call was for is reported and tried again. Asking what the plugin is still has the
10 second deadline, and a miss there does not pause the other calls.

### A plugin from another release

`kevasod` accepts a plugin of revision 1 or 2. Any other revision is refused, and the line is
logged once. Install does not check this. The plugin is refused when `kevasod` connects to it.

```text
plugin db 0.1.0 at /run/kevaso-plugins/db/plugin.sock refused: built against an sdk from before wire revisions; this kevasod serves revisions 1 to 2: rebuild the plugin against this release's kevaso.com/core/sdk
```

```text
plugin db 0.1.0 at /run/kevaso-plugins/db/plugin.sock refused: built against sdk wire revision 3; this kevasod serves revisions 1 to 2: rebuild the plugin against this release's kevaso.com/core/sdk (or upgrade kevasod)
```

The first is a plugin from before revisions. The second is a revision this `kevasod` doesn't serve.
Rebuild the plugin for this release, or run a `kevasod` that serves the revision the plugin was
built with. A revision 1 plugin still runs, but declares nothing about networking (next), so its
`LoadBalancer` services and `Provider` IPs are refused until it is rebuilt.

### What a provider declares about networking

A provider plugin that reserves IPs or makes load balancers says so in its info, and Kevaso checks
every service and IP against it when it is applied
([Host addresses and providers]({{ '/admin/addresses/#providers' | relative_url }})):

| Field | Means |
|---|---|
| `providerIPs` | It reserves IPs of type `Provider` (IPv4) |
| `providerIPv6` | Its Provider IPs can also be IPv6 (`family: IPv6`), each one address that follows its holder. Needs `providerIPs`. Without it, an IPv6 Provider IP, or a `Dynamic` IPv6 IP set, naming it is refused at apply |
| `noProviderIPv6` | Why it can't float an IPv6 address, said in that refusal (Linode: `a /64 moves as one unit`). Not with `providerIPv6` |
| `loadBalancers` | It makes the balancers of `LoadBalancer` services |
| `frontWithIP` | A kept `Provider` IP can front one of its balancers (`loadBalancer: { ip: NAME }`). Needs both of the above. Without it the balancer has its own address |
| `keepsClientIP` | The silo sees the client's address behind its balancers |
| `reach` | Where its IPs and balancers reach a silo: `host`, `region` (the default) or `global`. Silos using them are placed and moved within it |
| `regions` | The regions it serves; an IP's region must be one. Empty: any |
| `ownHostsOnly` | Only its own machines can be behind its IPs and balancers |
| `annotations` | Every annotation it accepts: a key, a description, a type (`string`, `int`, `bool` or `enum`), the values, a pattern or bounds, and whether it goes on a service, an IP or both |

An annotation is declared without its domain. Its full name is the install name's domain and the
key: installed as `linode`, the key `nodebalancer` is `linode.kevaso.com/nodebalancer`; installed
as `linode-work`, it is `linode-work.kevaso.com/nodebalancer`. A declaration Kevaso can't check (a
bad key, a key twice, `frontWithIP` without both) is refused when the plugin registers.

A balancer that answers on IPv6 too reports its IPv6 address beside its IPv4 one (`addressIPv6`).
Kevaso shows it as `loadBalancerIPv6` in the silo's or Service's status. A plugin is asked to
reserve an IPv6 address only when it declares `providerIPv6`.

A balancer that can't filter clients by address gets no port that has `sources`: the silo's
`LoadBalancer` condition is `SourcesNotEnforced` and names the ports. A port that someone narrowed
is never quietly opened to everyone.

---

## Plugin operators

A plugin operator brings kinds of its own and a controller for them. You install it from a
**package**: a folder of plain files you can read.

```text
sessions/
  plugin.yaml          the package: name, version, the controller, the files below
  kinds.yaml           KindDefinitions
  policies.yaml        ValidationPolicies and MutationPolicies, on the package's own kinds
  roles.yaml           what the controller may do
  bin/kevaso-operator-session     the controller, built for the host
```

`plugin.yaml`:

```yaml
apiVersion: kevaso/v1
kind: PluginPackage
metadata:
  name: sessions
spec:
  version: 0.1.0
  description: Sessions, each a set of silos made from a template
  controller:
    binary: bin/kevaso-operator-session
  resources:
    - kinds.yaml
    - policies.yaml
    - roles.yaml
```

| Field | Meaning |
|---|---|
| `metadata.name` | Lower case, digits and `-`, at most 31 characters. It starts the name of every policy and role in the package |
| `spec.version` | A semantic version (`0.1.0`) |
| `spec.controller.binary` | The controller program: a file in the package, built for the host |
| `spec.resources` | The YAML files of the package. Only `KindDefinition`, `ValidationPolicy`, `MutationPolicy`, `ClusterRole` and `Role` objects. Anything else is refused |

### What a package may not do

`kvoadm` checks all of this **before it writes anything**:

- **Policies reach only the package's own kinds**, by resource (`sessions.example.dev`). Never a
  built-in kind, never `*`. Installing a plugin can't change how the cluster's own objects are
  checked.
- **Roles are small.** Never `*` as a verb or resource. Never RBAC (`roles`, `rolebindings`,
  `clusterroles`, `clusterrolebindings`), never `serviceaccounts/token`, `kinddefinitions`,
  `validationpolicies`, `mutationpolicies` or `plugins`, and never `read-value` or `approve` on
  secrets, or `approve` on `silos/exposure`. Install refuses with, for example,
  `approve on silos/exposure is for people, never a plugin`. The controller can't make itself
  more than its package says, and is never `cluster-admin`.
- **Names say whose they are.** Policies and roles are named `PLUGIN-…`.

### Install

Build the controller, and install:

```bash
kvoadm plugin install root@203.0.113.10 --package ./sessions
```

It prints **every rule the controller will have**, each role and where it applies, and what
every controller gets to run at all (read its own `Plugin`, report its heartbeat, renew its own
token). It installs only when you type `yes`.

| Flag | Meaning |
|---|---|
| `--package DIR` | The package folder |
| `--binary FILE` | The controller, if not the one the package names |
| `--api-server URL` | How the host reaches the API, if that isn't how your computer does |
| `--adopt` | Take over objects of the same names that no plugin owns |
| `--yes` | Don't ask |
| `--ssh-key`, `--host-key`, `--ssh-port` | As for [other `kvoadm` commands]({{ '/reference/' | relative_url }}) |
| `--cluster NAME` | The cluster folder to act from (its admin certificate and signing key) |

What it does:

1. Makes a service account, `kevaso-system/plugin-NAME`, bound to **exactly** the package's roles.
2. Makes the kinds, policies and roles. Each is owned by a `Plugin` object named after the package.
   Install decides object by object: missing, create; this plugin's, update (an upgrade); another
   plugin's, refused; nobody's, refused unless `--adopt`. An upgrade deletes what the new
   version no longer has.
3. Gives the host an **hour-long token**, with the API address and the cluster CA, in
   `/etc/kevaso/plugins/NAME/`, readable by root only, and runs the controller as a service
   with its own throwaway user, the same sandbox as provider plugins, and its credentials
   through systemd (never on a command line or in its environment).
4. The controller **renews the token itself**, at half its life. If it is down longer than a
   token lasts, install again: that gives it a new one.

Deleting the service account ends every token it has.

### List and uninstall

```bash
kvoadm plugin list
```

```text
NAME      VERSION  KINDS                                         CONTROLLER  HOST
sessions  0.1.0    sessions.example.dev,sessiontemplates.example.dev  running     root@203.0.113.10
```

`running` means a heartbeat in the last 90 seconds. Otherwise it says `not running` and when it was
last seen.

```bash
kvoadm plugin uninstall sessions
```

**Uninstall is refused while objects of its kinds exist**, and tells you how many. Delete them, or:

```bash
kvoadm plugin uninstall sessions --force
```

`--force` deletes the objects (waiting up to 30 seconds for a running controller to clean up),
stops and removes the controller's service, program and credentials, and deletes everything the
plugin owns. Run again, it finishes an uninstall that stopped half-way. While a plugin is
installed, its kinds can't be deleted on their own. The person who uninstalls can remove the
finalizer `kevaso.com/plugin-uninstall`.

### The example: sessions

Core's repository has a complete one in `examples/operator-session`: two kinds, `SessionTemplate`
and `Session`, and a controller that gives each session `spec.replicas` silos made from its
template, named `SESSION-0`, `SESSION-1`…. Its README walks through it. The controller uses only Kevaso's
published API and SDK packages.

```bash
kvoadm plugin install root@203.0.113.10 --package examples/operator-session
```

```bash
kvo apply -f examples/operator-session/sample.yaml -n dev
```

```bash
kvo get sessions -n dev
```

```bash
kvo scale session fix-login-bug --replicas 2 -n dev
```

### Writing a controller

Use `sdk/operator` on top of `sdk/controller` ([Defining your own kind]({{ '/admin/extending/kinds/#a-controller' | relative_url }})):

| | |
|---|---|
| `operator.FromEnv()` | The credentials systemd hands the service in its credential directory (`$CREDENTIALS_DIRECTORY`) |
| `creds.Client(ctx)` | An API client that signs in with the token and renews it |
| `operator.Heartbeat(ctx, c, name, version)` | Reports every 30 seconds, so `plugin list` can say `running` |

### Scale and transition rules

Two features of [defined kinds]({{ '/admin/extending/kinds/' | relative_url }}) that operators use:

- **A scale subresource**, so `kvo scale` works on your kind:
  `subresources: { scale: { specReplicasPath: .spec.replicas, statusReplicasPath: .status.replicas } }`.
- **Transition rules** with `oldSelf` in `x-kevaso-validations`: `self == oldSelf` (it can't change),
  `self >= oldSelf` (it only grows). They run on updates only.

### What's not here

- **Signed packages.** The program is signed for the host, but a package isn't signed as a whole.
- A controller in a **container or a silo**, or more than one copy with leader election.
- Cleaning up what a plugin made by owner references (the example uses a finalizer for its silos).
- Installing the controller on every control-plane host.
