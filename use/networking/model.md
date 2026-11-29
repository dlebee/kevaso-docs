---
title: Addresses, ports and names
permalink: /use/networking/model/
redirect_from: /networking/model/
---

# Addresses, ports and names

This page is the reference for how things are addressed in Kevaso: what address a host and a silo
have, how a port becomes reachable, and what names resolve to. Every other page uses these words the
way they are defined here.

---

## The five addresses

![Two hosts with their external, internal and mesh IPs, and silos with silo IPs]({{ '/assets/addresses.svg' | relative_url }})

| Term | Belongs to | Who sets it | Meaning |
|---|---|---|---|
| **Internal IP** | A host | You, when you add the machine | Its address on its own network |
| **External IP** | A host | You, optional | Its address reachable from outside that network |
| **Mesh IP** | A host | Kevaso | Its address on the encrypted network between hosts |
| **Silo IP** | A silo | Kevaso | The silo's own address inside the cluster. It changes when the silo changes host |
| **Cluster IP** | A `Service` | Kevaso | One stable address in front of several silos. Never one silo's address |

A host has at least one of internal and external. Both are IPv4 and they can't be the same address.

A host can also have an **external IPv6** address (`externalIPv6`): its global IPv6 address, which
Kevaso finds by itself. A host without one is IPv4 only. A silo on a host with one gets a **silo
IPv6** address beside its silo IP, private to that host like the silo IP
([IPv6 at the edge]({{ '/use/networking/ipv6/' | relative_url }})). The mesh, and so the mesh IP,
stays IPv4.

```yaml
kind: Host
metadata: { name: baremetal-1 }
spec:
  internalIP: 10.0.0.5
  externalIP: 203.0.113.20
```

An administrator sets them when adding the host, as `--internal-ip` and `--external-ip`
([Adding workers]({{ '/admin/workers/#add-it' | relative_url }})). Given neither, the address used
over SSH becomes the internal IP. A machine from a provider whose plugin
reports a private address uses it as the internal IP when you set none.

| Machine | Internal IP | External IP |
|---|---|---|
| A cloud VM with a private and a public address | Yes | Yes |
| A bare-metal server with one address on the internet | No | Yes |
| A machine on a LAN, or behind NAT | Yes | No |

All three are ordinary hosts. Kevaso has no word for "public", "internet" or "LAN": it can't know
which is which, so you say.

A host can also have **named extra addresses**, beyond those two: an administrator adds them, and
an [IP of type `Host`]({{ '/use/networking/ips/' | relative_url }}) reserves one by name
([Host addresses and providers]({{ '/admin/addresses/' | relative_url }})).

A silo address is in its host's subnet, or on the default network `10.64.0.0/24`. A host with no
subnet accepts an address only on that default network.

![A cloud VM, two bare-metal hosts and three hosts on a LAN, all on one mesh]({{ '/assets/addresses-mixed-cluster.svg' | relative_url }})

---

## Ports: declare, then open

A silo **declares** its ports. Its **services** open some of them, each in one way.

```yaml
kind: Silo
metadata: { name: api-blue, namespace: payments }
spec:
  ports:
    - { name: http,    port: 8080 }
    - { name: https,   port: 8443 }
    - { name: metrics, port: 9090 }
    - { name: debug,   port: 9229 }

  services:
    - name: api
      ports:
        - { port: http, allowFrom: [nginx-public, billing/worker] }
    - name: api-public
      type: HostPort
      ports:
        - { port: https, as: 443 }
    - name: api-ops
      type: HostPort
      hostPort: { worker: internal }
      ports:
        - { port: metrics, sources: ["10.0.0.0/24"] }
        - { port: debug, lease: { max: 2h } }
```

**`spec.ports`** says what exists. Each has a `name`, a `port` and a `protocol` (`TCP`, the default, or `UDP`).

- A port that isn't declared can never be reached, by anything. A service that names one is refused.
- The program inside may listen on other ports. Nothing can connect to them.

**`spec.services`** says what is reachable, and how. Each entry is one service:

| Field | On | Meaning |
|---|---|---|
| `name` | The service | The name others use, `NAME.NAMESPACE.kevaso`. Leave it out and it's the silo's name; two unnamed services in one silo clash |
| `type` | The service | `Internal` (the default), `HostPort` or `LoadBalancer`: its one way in. See [Networking]({{ '/use/networking/' | relative_url }}#the-three-ways-in) |
| `hostPort` | A `HostPort` service | Exactly one of `worker: external` (the default) or `internal` (the worker's main IPs), `ip: NAME` (an [IP]({{ '/use/networking/ips/' | relative_url }})), `own: true` (a SiloSet instance's member of its IP set). It never answers on Kevaso's own networks (the mesh, silo and cluster ranges) |
| `loadBalancer` | A `LoadBalancer` service | `provider`: the installed provider that makes the balancer. `ip`: an IP in front, where the provider allows it |
| `annotations` | The service | The provider's settings for its balancer, such as sharing one. Checked when you apply |
| `routeWhen` | The service | When traffic is sent to the silo: `ready` or `running`. See [Probes]({{ '/use/silos/probes/' | relative_url }}) |
| `port` | A service port | Which declared port this is about |
| `allowFrom` | A service port | The silos that may connect to it on the silo IP: `NAME`, or `NAMESPACE/NAME`. A network range here is refused: ranges go in `sources` |
| `as` | A service port | The number at the worker or the balancer, when it differs from the silo's. `HostPort` and `LoadBalancer` only |
| `sources` | A service port | The network ranges (CIDRs or single addresses) that may connect at the worker or the balancer. Absent: anyone who can reach that address. `HostPort` and `LoadBalancer` only |
| `lease` | A service port | The port opens only for a time, on request. `HostPort` only. See [Port leases]({{ '/use/networking/leases/' | relative_url }}) |

**A silo with no service** has a silo IP for its own outgoing traffic, no name, and nothing anyone
can connect to. That is a normal silo: a worker that only calls out needs nothing more.

**Where a silo can run** follows from its services. A `HostPort` service on `worker: external` needs
a worker that has an external IP, or an IPv6 address when none of its ports has `sources`, and where no other silo already holds that address, number and
protocol. An IP pins the silo to its host, or keeps it within its provider's reach. The same number
on the same address twice in one silo is refused when you apply it. `kvo describe silo` says which
rule excluded each host, for example `no external IP, which port 443/TCP asks for (worker: external)`.

---

## `sources`, and IPv6

`sources` on a service port is a list of IPv4 addresses and ranges. Kevaso checks each entry when you
apply, and writes it in one form before storing it:

- an address with a mask is written with the mask applied (`10.0.0.5/24` becomes `10.0.0.0/24`);
- a single address is written without `/32`;
- the list is sorted, and a range that another entry already holds is dropped.

So a list never has a duplicate or an overlap that the host's firewall would choke on. A host's
extra addresses are written the same way. A `Grant`'s `egress` destinations are checked too, but they
take IPv6 ([Networking]({{ '/use/networking/#what-a-silo-may-reach-outside' | relative_url }})). In
`sources`, an entry that is not an IPv4 address or range is refused:

| You wrote | Refused with |
|---|---|
| `10.0.0.0/33`, `10.0.0.x`, a host name | `service web: ports[web].sources: "10.0.0.0/33" isn't an address or CIDR` |
| `2001:db8::/32`, `2001:db8::1` | `service web: ports[web].sources: "2001:db8::/32": IPv6 comes later; IPv4 for now` |
| `::ffff:10.0.0.1` (IPv4 inside IPv6), or an address with a zone | The same refusal |

**IPv6 ranges in `sources` are refused for now.** A port with `sources` is closed on IPv6: no
IPv6 client is in its list. A port without `sources` opens on IPv6 where its service answers on
IPv6 ([IPv6 at the edge]({{ '/use/networking/ipv6/' | relative_url }})). Everything not opened is
dropped over IPv6, as over IPv4. A silo can only send from its own addresses: a packet with another
source address is dropped at its port, including before its address is known.

One thing to know about hosts: the API listens on `0.0.0.0:6443` by default, which is IPv4. It does
not answer on a host's IPv6 addresses.

---

## Three ways in, on your own network

![One API behind three ingress setups: hosts with their own external IP, a LAN behind one shared external IP, and internal only]({{ '/assets/three-ways-in.svg' | relative_url }})

| Case | The service | In front | Who can reach it |
|---|---|---|---|
| Its own external IP | `HostPort`, `worker: external` | Nothing | Anyone |
| One shared external IP | `HostPort`, `worker: internal` | A balancer of yours that holds the external IP | Anyone, through the balancer |
| Internal only | `HostPort`, `worker: internal` | Nothing | Machines on that network |

The second and third are written the same way. What sits in front is your network's business:
Kevaso opens the port on the worker and stops there. When a provider should make and manage the
balancer, the service is of type `LoadBalancer` instead
([Networking]({{ '/use/networking/' | relative_url }}#behind-a-balancer-loadbalancer)), and an address
that must stay the same is an [IP you keep]({{ '/use/networking/ips/' | relative_url }}).

---

## Names

A name belongs to a service or to a host. Nothing else has one.

```text
SERVICE . NAMESPACE [ . NETWORK ] . kevaso
HOST    . NETWORK                 . kevaso
```

`NETWORK` is `mesh`, `internal` or `external`. Those three words can't be namespace names.

For the services above, on host `baremetal-1`:

| Name | Answer |
|---|---|
| `api.payments.mesh.kevaso` | `10.64.2.7`, the silo IP |
| `api-ops.payments.internal.kevaso` | `10.0.0.5`, because `api-ops` is a `HostPort` on `worker: internal` |
| `api-public.payments.external.kevaso` | `203.0.113.20`, because `api-public` is a `HostPort` on `worker: external` |
| `api.payments.kevaso` | The best of the three for whoever asks |
| `baremetal-1.mesh.kevaso` | `10.63.0.2` |
| `baremetal-1.internal.kevaso` | `10.0.0.5` |
| `baremetal-1.external.kevaso` | `203.0.113.20` |

**The plain name is dynamic.** Leave the network out and Kevaso answers with the address that works
from where you are:

| Who asks for `api.payments.kevaso` | Gets |
|---|---|
| A silo | The silo IP |
| A machine on the host's network | The host's internal IP. If the service doesn't open on it, the external IP |
| Anyone else | The host's external IP |

If the service isn't reachable from there, there is no answer. A silo that isn't running, or that
[`routeWhen`]({{ '/use/silos/probes/' | relative_url }}) is holding back, has a name with no address.

**Short names** work inside a silo: `api` in the same namespace, `api.payments` from another.

**A service name has one owner** in its namespace. Two silos can't use the same one. Several silos
behind one name is a standalone `Service`, which has a cluster IP. A SiloSet instance's services are
named after it: an unnamed one is the instance's name (`api-pool-0`), one named `web` is
`api-pool-0-web`.

A service named on an IP (`hostPort: { ip: NAME }`) answers on that IP's address, and a
`LoadBalancer` service on its balancer's.

### Who can resolve what

Having a name doesn't mean everyone can look it up.

| Who asks | Can resolve |
|---|---|
| A silo | Services, by their plain name. No host names, no internal or external answers |
| A host in the cluster, an operator | Everything |
| A machine on a host's network | Internal and external names |
| Anyone else | External names |

Two more rules:

- **Resolving a name isn't permission.** `allowFrom` decides whether a silo's connection is accepted.
- **`.kevaso` names are answered by Kevaso's own DNS**, which runs on its hosts. A machine outside
  the cluster resolves them only if it asks a Kevaso host, and only if that host is set to answer
  there ([next section](#letting-machines-outside-the-cluster-ask)). Your public hostnames stay in
  your own DNS, pointing at a host's external IP or at whatever you put in front.

A name that isn't Kevaso's (`example.com`) is forwarded upstream for a silo that lists a Grant
that exists, and never for anyone else: a Kevaso host is not an open resolver. A silo with no
Grant is refused that name. In-zone names, and a silo's short service names, are answered either
way. A refused question says nothing about whether the name exists.

### Letting machines outside the cluster ask

Each host answers on its silos' gateway and on its mesh IP, always. It answers on its own internal
IP, its external IP, or both, only when you list them:

```yaml
kind: Host
metadata: { name: baremetal-1 }
spec:
  internalIP: 10.0.0.5
  externalIP: 203.0.113.20
  network:
    dns: [internal]
```

| `network.dns` | The host also answers | Who can ask | What they get |
|---|---|---|---|
| Absent | Nothing beyond its silos and the mesh | | |
| `internal` | On its internal IP, port 53 | Machines on its network | Internal and external names |
| `external` | On its external IP, port 53 | Anyone who can reach it | External names only |

Listing `external` needs the host to have an external IP. An external listener answers anyone who
can reach it, so it is off until you ask for it. Kevaso doesn't open port 53 in the host's own
firewall: that is the administrator's to do. Hosts are an admin's: the admin changes this by
editing the Host:

```bash
kvoadm kvo get host baremetal-1 -o yaml > baremetal-1.yaml
```

Add `network.dns` to the file, then apply it:

```bash
kvoadm kvo apply -f baremetal-1.yaml
```

`describe host` shows it:

```text
Internal IP:        10.0.0.5
External IP:        203.0.113.20
Mesh IP:            10.63.0.2
Names answered on:  its silos and the mesh, its internal IP
```

### The names' last label

`kevaso` is the default. A cluster can use another by starting the control plane with
`--dns-suffix`:

```bash
kevasod control-plane --dns-suffix example.internal …
```

Every name above then ends in that word instead. Each system node publishes it, and the hosts and the
scheduler read it from there, so set it the same way on every system node.

---

---

## What `kvo describe` shows

`kvo describe silo` has a **Services** table, one line per service with its way in, and a **Ports**
table: for each declared port, where it is reachable on each network.

```bash
kvo describe silo api-blue -n payments
```

```text
Silo IP:    10.64.2.7
Silo IPv6:  fd12:3456:789a:2::7
Services:
  NAME        TYPE      WAY IN            PORTS            REACHABLE AT
  api         Internal  mesh              http             10.64.2.7:8080 from nginx-public, billing/worker
  api-public  HostPort  worker: external  https→443        203.0.113.20:443, [2001:db8:10::5]:443
  api-ops     HostPort  worker: internal  metrics, debug   10.0.0.5:9090, 10.0.0.5:9229
Ports:
  PORT     NUMBER    SILO IP (MESH)                    INTERNAL IP    EXTERNAL IP                             LOAD BALANCER  ALLOW FROM                    SOURCES
  http     8080/TCP  10.64.2.7:8080                    -              -                                       -              nginx-public, billing/worker  -
  https    8443/TCP  10.64.2.7:8443 (no silo allowed)  -              203.0.113.20:443, [2001:db8:10::5]:443  -              -                             -
  metrics  9090/TCP  10.64.2.7:9090 (no silo allowed)  10.0.0.5:9090  -                                       -              -                             10.0.0.0/24
  debug    9229/TCP  10.64.2.7:9229 (no silo allowed)  10.0.0.5:9229  -                                       -              -                             -
```

`Silo IPv6` is the silo's IPv6 address on its host, or `none: host NAME has no external IPv6
(IPv4 only)` when its host has no external IPv6 address. A `HostPort` service on `worker: external` answers on the worker's IPv6
address too, except on a port with `sources`. The Services and Ports tables show it beside the
IPv4 address.

| Column | Meaning |
|---|---|
| `SILO IP (MESH)` | The silo IP and port. `(no silo allowed)`: no `allowFrom` names a silo |
| `INTERNAL IP`, `EXTERNAL IP` | The address and the number on it, where a `HostPort` service opens the port (the worker's, or an IP's). `-`: not opened there. `(when placed)`: the silo isn't on a host yet |
| `LOAD BALANCER` | The balancer's address, where a `LoadBalancer` service opens the port |
| `ALLOW FROM`, `SOURCES` | The silos and the ranges allowed |

A declared port that no service opens says `not opened: reachable nowhere`. A silo with no
service says so, and has no name. A silo with ports that open outside its silo IP also gets an
**Outside ports** table that says whether each is always open or [leased]({{ '/use/networking/leases/' | relative_url }}).

---

## Limits today

- A cloud whose external IP is a 1:1 translation (the address is on no interface of the machine) is
  not handled: a `HostPort` service on `worker: external` matches nothing there. Use a
  `LoadBalancer` service, or `worker: internal` behind the translation.
- A silo's own resolver still searches `NAMESPACE.kevaso` and `kevaso`. With another
  [suffix](#the-names-last-label), short names work, after a few forwarded lookups first.
