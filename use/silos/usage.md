---
title: What silos use (kvo top)
permalink: /use/silos/usage/
---

# What silos use (`kvo top`)

`kvo top` shows what your silos and hosts use **right now**: CPU and memory, read from their
hosts. It is part of Kevaso; nothing to install.

> **Needs the release after `v0.1.0-rc.14`.** rc.14 and older don't have `kvo top` or the `Usage`
> block. Your `kvo`, the control plane and each host need the new release: it is each host that
> reads its silos.

```bash
kvo top silos
```

```bash
kvo top silos web
```

```bash
kvo top hosts
```

`kvo describe silo NAME` and `kvo describe host NAME` end with the same numbers, in a `Usage` block.

> **Now, not history.** Kevaso keeps no history, graphs or alerts. Each host reads its silos every
> 15 seconds and keeps only its latest reading. For history, scrape the same numbers into your own
> monitoring ([For a scraper](#for-a-scraper)).

---

## Silos

```text
NAME   HOST  CPU       MEMORY                   OOM
web    w2    0.41 / 4  5.1Gi / 8Gi    64%       -
api    w2    0.02 / 1  210Mi / 256Mi  82% near  3
probe  w1    -         -                        -    (host w1 isn't connected)
```

| Column | What it is |
|---|---|
| `CPU` | Cores used over the last 15 seconds (`0.41` is 41% of one core), then the cores in its `resources.cpu` |
| `MEMORY` | Memory it holds on its host, then its limit, and how full that is. Above 80% it says `near`: past its limit, a container's process is killed |
| `OOM` | How many times a process inside it was killed for going past its memory, since it started (containers) |

- `-n NS` shows another namespace's silos, and `-A` every namespace's (that needs a cluster-wide role).
- `-o json` or `-o yaml` prints every number, with when it was read.
- `--watch` (`-w`) asks again every 5 seconds until you press Ctrl-C.

A silo started less than 15 seconds ago shows its memory and `-` for CPU, until its host has
read it twice. A stopped silo shows `(not running)`.

### What memory means on each runtime

Memory is what the silo costs its host, counted the same way for every runtime: its memory less
file cache the host can drop at once.

| Runtime | Memory is |
|---|---|
| `docker`, `podman`, `openshell-container` | The container's memory |
| `cloud-hypervisor` | The VM's. The guest gives memory it frees back to the host within about a minute, so the number follows the guest, plus a few hundred MiB for the VM itself |
| `openshell` | The sandbox VM's. It follows the guest the same way |
| `tart` | The VM's whole size, nearly always: a macOS guest fills its memory. The row says so. It is what the VM costs the Mac, not what the guest uses, so it never says `near` |

## Hosts

`kvo top hosts` is for cluster admins.

```text
HOST  CPU        MEMORY        SILOS  REQUESTED (CPU, MEM)  SILOS USE (CPU, MEM)  ALLOCATABLE
w1    1.90 / 32  22Gi / 125Gi  5      9 / 40Gi              1.20 / 18Gi           30 / 118Gi
w2    0.60 / 16  9Gi / 62Gi    2      5 / 8.3Gi             0.43 / 5.3Gi          14 / 58Gi
```

| Column | What it is |
|---|---|
| `CPU`, `MEMORY` | The whole machine: what is in use, of what it has |
| `REQUESTED` | The sum of the `resources` of the silos placed there |
| `SILOS USE` | What those silos use now |
| `ALLOCATABLE` | What the host offers silos |

Whether another silo fits is `REQUESTED` against `ALLOCATABLE`: scheduling counts what silos ask
for, not what they use. `SILOS USE` against `REQUESTED` says whether they ask for much more than
they need.

## Who can see it

| You can | With |
|---|---|
| See a namespace's silos | `get` and `list` on `silos/usage`: the built-in `viewer`, `editor` and `admin` roles have it |
| See hosts | `get` and `list` on `hosts/usage`: `cluster-admin` |

Reading usage changes nothing: Kevaso never stops, restarts or moves a silo because of it.

## For a scraper

The same numbers are on the API, and `?format=prometheus` gives the Prometheus text format. A
service account with `list` on `silos/usage` (and `hosts/usage` for hosts) is all a scraper needs.

| Path | Answers |
|---|---|
| `/apis/kevaso/v1/namespaces/NS/silos/NAME/usage` | One silo |
| `/apis/kevaso/v1/namespaces/NS/silos/-/usage` | Every silo of a namespace |
| `/apis/kevaso/v1/silos/-/usage` | Every silo of the cluster |
| `/apis/kevaso/v1/hosts/NAME/usage` | One host |
| `/apis/kevaso/v1/hosts/-/usage` | Every host |

The metrics are `kevaso_silo_cpu_cores`, `kevaso_silo_memory_bytes`, `kevaso_silo_memory_limit_bytes`,
`kevaso_silo_oom_kills_total`, `kevaso_host_cpu_cores`, `kevaso_host_cpu_capacity_cores`,
`kevaso_host_memory_bytes` and `kevaso_host_memory_capacity_bytes`.

## When there are no numbers

The row says why, in brackets:

| It says | Because |
|---|---|
| `not running` | The silo is stopped |
| `not on a host yet` | It hasn't been placed |
| `host NAME isn't connected`, `didn't answer` | Its host can't be reached right now; the other rows still show |
| `this host runs cgroup v1; usage needs cgroup v2` | The host was booted with the old cgroup layout. Every OS Kevaso supports uses cgroup v2 unless it is forced back |
