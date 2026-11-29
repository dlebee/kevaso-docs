---
title: Prepare a machine
permalink: /admin/setup/prepare/
redirect_from: /setup/prepare/
---

# Prepare a machine

Before Kevaso changes anything on a machine, check the machine runs a [supported operating system](#supported-operating-systems). Then you set up the way in, yourself, in four small steps:
get the tools, make an SSH key for Kevaso, put it on the machine, and write down the machine's
identity. You do this once for every machine: the system
node and each worker.

| Step | You do | Why |
|---|---|---|
| [1](#step-1--get-the-tools) | Get `kvoadm`, `kvo` and `kevasod` | [Install kvoadm]({{ '/admin/install/' | relative_url }}) |
| [2](#step-2--make-an-ssh-key-for-kevaso) | Make an SSH key for Kevaso | So `kvoadm` never needs a password |
| [3](#step-3--put-the-key-on-the-machine) | Put its public half on the machine | So the machine lets that key in |
| [4](#step-4--write-down-the-machines-fingerprint) | Write down the machine's host-key fingerprint | So you know you're talking to *your* machine |

Then: [install the control plane]({{ '/admin/setup/single-node/' | relative_url }}) on it, or
[add it as a worker]({{ '/admin/workers/' | relative_url }}).

---

## Supported operating systems

`kevasod` states which operating systems it supports. Today it lists:

| System | `ID` and `VERSION_ID` in `/etc/os-release` |
|---|---|
| Ubuntu 24.04 | `ubuntu` `24.04` |
| Ubuntu 26.04 | `ubuntu` `26.04` |
| Debian 12 | `debian` `12` |
| macOS 26 (a [Mac worker]({{ '/admin/workers/mac/' | relative_url }})) | `sw_vers -productVersion` 26 |

On the machine, `kevasod platforms` prints the list (`ubuntu 24.04, ubuntu 26.04, debian 12, macos 26`).

> **Debian 12 caveats.**
> - `cloud-hypervisor`: Debian 12 has no `virtiofsd` package, so on x86_64 Kevaso fetches a pinned
>   upstream virtiofsd 1.13.3 (checked against a pinned SHA-256) into
>   `/opt/kevaso/cloud-hypervisor/virtiofsd`. On ARM (aarch64) there is no upstream build: the
>   runtime is refused until you install virtiofsd 1.10 or later as `/usr/libexec/virtiofsd`.
>   QEMU's old C virtiofsd is never used.
> - `openshell-container`: refused on a stock Debian 12. It needs Docker Engine 28 or later
>   (Debian's `docker.io` is 20.10: install Docker's own `docker-ce`) and Linux 6.2 or later with
>   Landlock ABI v3 (Debian 12's kernel is 6.1: boot `linux-image-amd64` or
>   `linux-image-cloud-amd64` from bookworm-backports). Or use the `openshell` runtime, whose
>   microVMs don't use the host's kernel.
>
> A refused runtime shows as Failed with the reason, and Kevaso tries again every minute.

`kvoadm` reads the list out of the `kevasod` binary you give it with `--kevasod`, so the list it
judges by is the list of the binary it is about to install. If that binary has no list, `kvoadm`
uses the one built into itself.

Before it changes anything, `kvoadm init` and `kvoadm host add` read `/etc/os-release` on the
machine and compare the `ID` and `VERSION_ID` with the list, exactly:

- **On the list:** the line is `✓ operating system`.
- **Not on the list** (Ubuntu 22.04, Ubuntu 24.10, Debian 13, any other Linux): the line is a `!`
  warning, `this kevasod supports: ubuntu 24.04, ubuntu 26.04, debian 12, macos 26; others may work`. It is a warning, not a
  stop: `kvoadm` goes on.

The check stops (`✗`) for other reasons: a CPU that is not x86_64 or aarch64, no systemd, no
`openssl`, or something else already listening on port 6443. A machine without `apt-get` only gets a
warning, and then you install the runtimes' packages yourself.

---

## Step 1 · Get the tools

On your computer: `kvoadm` and `kvo` for your own system, and `kevasod` for the machine's, in a
`bin` folder. [Install kvoadm]({{ '/admin/install/' | relative_url }}) does it, with steps for
macOS, Linux and Windows: from a release, checked against its checksums, or built from source. Its
[kevasod section]({{ '/admin/install/#kevasod-for-the-machines' | relative_url }}) says which build a
machine takes.

---

## Step 2 · Make an SSH key for Kevaso

`kvoadm` logs in to your machines over SSH to install `kevasod`. Give it a key of its own, separate
from your everyday key:

<div class="os-tabs" markdown="1">
<div class="os-tab" data-os="macos linux" data-label="macOS, Linux" markdown="1">

```bash
ssh-keygen -t ed25519 -f ~/.ssh/kevaso_ed25519 -C "kevaso admin"
```

</div>
<div class="os-tab" data-os="windows" data-label="Windows" markdown="1">

In PowerShell, with the OpenSSH client that comes with Windows:

```powershell
ssh-keygen -t ed25519 -f $HOME\.ssh\kevaso_ed25519 -C "kevaso admin"
```

On Windows the files below are in `$HOME\.ssh\` (`C:\Users\YOU\.ssh\`).

</div>
</div>

It asks for a **passphrase**: set one. You get two files:

| File | What it is | Who sees it |
|---|---|---|
| `~/.ssh/kevaso_ed25519` | The **private** key | Only you. Never copy it anywhere. |
| `~/.ssh/kevaso_ed25519.pub` | The **public** key | Every machine Kevaso manages |

> **Why a key, not a password?** A password can be guessed or phished, and it travels to the server
> each time. A key never leaves your computer: the machine only checks a signature made with it.
> **Why ed25519?** Short, fast, and what every current OpenSSH accepts.
> **Why its own key?** You can revoke it (remove one line on each machine) without touching your
> personal access, and you can tell Kevaso's logins apart in the machine's logs.
> **Why a passphrase?** If your laptop is stolen, the key file alone is useless. `kvoadm` takes the
> key from your `ssh-agent` if it's loaded there (`ssh-add ~/.ssh/kevaso_ed25519`), or asks for the
> passphrase once.

---

## Step 3 · Put the key on the machine

The machine has to accept the public key for the account `kvoadm` will use (`root`, or a user with
`sudo`, like `ubuntu` on most cloud images). Pick the way that matches how you got the machine:

**A · A cloud provider or VPS** — most let you paste a public key when you create the machine. Paste
the contents of:

<div class="os-tabs" markdown="1">
<div class="os-tab" data-os="macos linux" data-label="macOS, Linux" markdown="1">

```bash
cat ~/.ssh/kevaso_ed25519.pub
```

</div>
<div class="os-tab" data-os="windows" data-label="Windows" markdown="1">

```powershell
Get-Content $HOME\.ssh\kevaso_ed25519.pub
```

</div>
</div>

**B · A machine you can already log in to with a password** — copy the key over with OpenSSH:

<div class="os-tabs" markdown="1">
<div class="os-tab" data-os="macos linux" data-label="macOS, Linux" markdown="1">

```bash
ssh-copy-id -i ~/.ssh/kevaso_ed25519.pub root@203.0.113.10
```

</div>
<div class="os-tab" data-os="windows" data-label="Windows" markdown="1">

Windows has no `ssh-copy-id`, so send the key over `ssh` and add it on the machine:

```powershell
Get-Content $HOME\.ssh\kevaso_ed25519.pub | ssh root@203.0.113.10 "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
```

</div>
</div>

This is the one time you type the password. Keep reading before you answer `yes` to the question it
asks: that's step 4.

Then check that the key works on its own:

<div class="os-tabs" markdown="1">
<div class="os-tab" data-os="macos linux" data-label="macOS, Linux" markdown="1">

```bash
ssh -i ~/.ssh/kevaso_ed25519 root@203.0.113.10
```

</div>
<div class="os-tab" data-os="windows" data-label="Windows" markdown="1">

```powershell
ssh -i $HOME\.ssh\kevaso_ed25519 root@203.0.113.10
```

</div>
</div>

You should get a shell without being asked for the machine's password (only for your key's
passphrase, if `ssh-agent` doesn't have it yet). Type `exit` to leave.

> **Prefer not to do this by hand?** `kvoadm init --password` logs in with the password once and
> adds a key of its own for next time (`ssh/id_ed25519` in the cluster's folder, `~/.kevaso/clusters/CLUSTER/`). It changes nothing else about how
> the machine is logged in to.

---

## Step 4 · Write down the machine's fingerprint

The first time you connect to a machine, SSH shows its **host key fingerprint**, something like
`SHA256:kVvp5Yv9fNU4r4yX2P7+O99SU45jwdxC60ylimGFta4`. This is the machine's identity. If someone
sits between you and the machine, the fingerprint won't match, and that's the only moment you can
notice.

So get the real fingerprint **from somewhere other than this network connection**:

| Where the machine is | Where to read the fingerprint |
|---|---|
| A cloud provider | Its web console (a serial console…), running the command below |
| A box you can sit at | Its own keyboard and screen |
| Some providers | The boot log they show you, which prints the SSH host keys |

The command, on the machine itself:

```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

Compare it with what `ssh` showed you in step 3. Same? Keep it: you'll give it to `kvoadm` as
`--host-key`, so it checks the machine for you every time.

> **Why bother?** Everything after this (the cluster's CA, your admin certificate, secrets) is
> trusted because this first connection was to the right machine.

---

## IPv6

IPv6 is optional. A Linux host with IPv6 lets its silos answer and send on IPv6
([IPv6 at the edge]({{ '/use/networking/ipv6/' | relative_url }})); a host without it is IPv4 only,
and that is not an error. The mesh between hosts stays IPv4.

A host needs **one global IPv6 address on its uplink**, with a default IPv6 route. That is all: a
routed range is not needed, because silos get private IPv6 addresses that the host translates, as
for IPv4. On the machine, both of these should print something:

```bash
ip -6 addr show scope global
```

```bash
ip -6 route show default
```

- Kevaso finds the address by itself when the worker starts, and shows it as `External IPv6` in
  `kvo describe host`. An address starting with `fd` or `fe80` isn't global: such a host is IPv4
  only.
- A host that runs no worker (a control plane only) doesn't look: `kvo describe host` says
  `not detected: this host runs no worker, which is what finds it`. Set `spec.externalIPv6` on
  such a host if it has one.
- Kevaso turns IPv6 forwarding on for the host. If the uplink takes its route from router
  advertisements, Kevaso keeps accepting them while forwarding, so the route stays.
  `kvoadm reset` puts IPv6 forwarding back as it was before the install. On a machine installed
  by an older `kevasod`, whose install record doesn't say, it is left on.
- More IPv6 addresses for kept IPs are routed to the host like extra IPv4 ones, and added by name
  ([Host addresses and providers]({{ '/admin/addresses/#ipv6-on-a-host' | relative_url }})).
- A silo already running when the host gains IPv6 stays IPv4 until it is made again: reset a
  microVM, or delete a container silo and apply it again.
- A Mac worker is IPv4 only.

---

## If something goes wrong

| Message | What to do |
|---|---|
| `host key not trusted: got SHA256:…, expected SHA256:…` | The machine isn't the one you wrote down, or it was reinstalled. Check the fingerprint again (step 4). |
| `how should kvoadm log in?` | Give `--ssh-key PATH`, or `--password` to type it once. |
| `… has a passphrase: load it with ssh-add first` | Run `ssh-add ~/.ssh/kevaso_ed25519`, or run `kvoadm` in a terminal so it can ask. |
| `the host is aarch64 but --kevasod is built for x86_64` | Take the `kevasod` for the other CPU from the release, or rebuild with the other `GOARCH` (step 1). |
| `host hv1 not Ready in …` | On the machine: `journalctl -u kevasod -n 50`. |
| `fix the ✗ lines first: nothing was changed` | The check of the machine found something that stops the install. Fix what its `✗` lines say (see above). |
