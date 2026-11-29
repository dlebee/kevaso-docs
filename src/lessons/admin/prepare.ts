import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, type Beat } from '../../ui/lab.ts'

const FP = 'SHA256:kVvp5Yv9fNU4r4yX2P7+O99SU45jwdxC60ylimGFta4'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="You make a key pair on your computer, put the public half on the machine, and write down the machine's host key fingerprint to give to kvoadm.">
  <g class="box" id="pc"><rect x="14" y="30" width="250" height="200" rx="14"/></g>
  <text x="30" y="56" class="sub">your computer</text>
  <g class="box ghost" id="priv"><rect x="34" y="70" width="210" height="44" rx="9"/></g>
  <text x="139" y="89" text-anchor="middle" class="sub hide" id="priv-t">private key</text>
  <text x="139" y="105" text-anchor="middle" class="tiny hide" id="priv-s">never leaves this computer</text>
  <g class="box ghost" id="pub"><rect x="34" y="124" width="210" height="36" rx="9"/></g>
  <text x="139" y="147" text-anchor="middle" class="sub hide" id="pub-t">public key (.pub)</text>
  <g class="box ghost" id="fp"><rect x="34" y="172" width="210" height="46" rx="9"/></g>
  <text x="139" y="192" text-anchor="middle" class="sub hide" id="fp-t">fingerprint, written down</text>
  <text x="139" y="208" text-anchor="middle" class="tiny hide" id="fp-s">--host-key SHA256:…</text>
  <path class="wire" id="copy" d="M264 142 L430 142"/>
  <text x="347" y="132" text-anchor="middle" class="tiny hide" id="copy-t">public half only</text>
  <path class="wire" id="read" d="M430 195 L264 195"/>
  <g class="box" id="m"><rect x="430" y="30" width="276" height="200" rx="14"/></g>
  <text x="446" y="56" class="sub">machine hv1</text>
  <g class="box ghost" id="auth"><rect x="450" y="118" width="236" height="46" rx="9"/></g>
  <text x="568" y="138" text-anchor="middle" class="sub hide" id="auth-t">authorized_keys</text>
  <text x="568" y="154" text-anchor="middle" class="tiny hide" id="auth-s">lets your key in</text>
  <g class="box" id="hk"><rect x="450" y="174" width="236" height="44" rx="9"/></g>
  <text x="568" y="193" text-anchor="middle" class="sub">SSH host key</text>
  <text x="568" y="209" text-anchor="middle" class="tiny">the machine's identity</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'Make a key only for Kevaso. It asks for a passphrase: set one.',
    cmd: 'ssh-keygen -t ed25519 -f ~/.ssh/kevaso_ed25519 -C "kevaso admin"',
    draw: (s) => {
      show(s, '#priv', '#priv-t', '#priv-s')
      show(s, '#pub', '#pub-t')
    },
  },
  {
    say: 'Put the public half on the machine. This is the one time you type the machine password.',
    cmd: 'ssh-copy-id -i ~/.ssh/kevaso_ed25519.pub root@203.0.113.10',
    draw: (s) => {
      on(s, '#copy', '#m')
      cls(s, '#copy-t', '', 'hide')
      show(s, '#auth', '#auth-t', '#auth-s')
    },
  },
  {
    say: 'Check the key works alone. You get a shell without the machine password. Type exit to leave.',
    cmd: 'ssh -i ~/.ssh/kevaso_ed25519 root@203.0.113.10',
    draw: (s) => off(s, '#copy'),
  },
  {
    say: 'On the machine itself, at its console, read its fingerprint. Compare it with what ssh showed you.',
    cmd: 'ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub',
    out: [`256 ${FP} root@hv1 (ED25519)`],
    draw: (s) => {
      on(s, '#hk', '#read')
      show(s, '#fp', '#fp-t', '#fp-s')
    },
    hold: 2400,
  },
  {
    say: 'From now on kvoadm checks the machine for you. Add --dry-run to only look at it.',
    cmd: `bin/kvoadm init root@203.0.113.10 --ssh-key ~/.ssh/kevaso_ed25519 --host-key ${FP} --kevasod bin/kevasod-linux-amd64 --dry-run`,
    admin: true,
    out: ["What's on this machine:", 'ok:  ✓ operating system    Ubuntu 24.04.1 LTS', 'ok:  ✓ CPU                 x86_64            build kevasod with GOARCH=amd64'],
    draw: (s) => off(s, '#read'),
    hold: 2800,
  },
]

export const prepare: Lesson = {
  id: 'admin/prepare',
  title: 'Prepare a machine',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Set up</span>
      <h1>Prepare a <span class="grad">machine</span></h1>
      <p class="lead">Before Kevaso changes anything on a machine, you set up the way in yourself: an SSH key for Kevaso,
      and the machine's identity written down. You do this once for every machine.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="os"><span class="step">1</span>Check the operating system</h2>
      <div class="table"><table>
        <tr><th>System</th><th><code>ID</code> and <code>VERSION_ID</code> in <code>/etc/os-release</code></th></tr>
        <tr><td>Ubuntu 24.04</td><td><code>ubuntu</code> <code>24.04</code></td></tr>
        <tr><td>Ubuntu 26.04</td><td><code>ubuntu</code> <code>26.04</code></td></tr>
        <tr><td>Debian 12</td><td><code>debian</code> <code>12</code></td></tr>
        <tr><td>macOS 26, for a <a href="#/admin/mac">Mac worker</a></td><td><code>sw_vers -productVersion</code> says 26</td></tr>
      </table></div>
      <p><code>kvoadm</code> reads this list out of the <code>kevasod</code> you give it. A system on the list gets
      <code>✓ operating system</code>. Any other Linux gets a <code>!</code> warning and <code>kvoadm</code> goes on:</p>
      <pre>this kevasod supports: ubuntu 24.04, ubuntu 26.04, debian 12, macos 26; others may work</pre>
      <p>The check stops with a <code>✗</code> for a CPU that is not x86_64 or aarch64, no systemd, no <code>openssl</code>, or
      something already listening on port 6443.</p>

      <div class="callout warn"><strong class="t">Debian 12 caveats</strong>
      <p><code>cloud-hypervisor</code>: Debian 12 has no <code>virtiofsd</code> package. On x86_64 Kevaso fetches a pinned
      upstream virtiofsd 1.13.3 into <code>/opt/kevaso/cloud-hypervisor/virtiofsd</code>. On ARM the runtime is refused until
      you install virtiofsd 1.10 or later as <code>/usr/libexec/virtiofsd</code>.</p>
      <p><code>openshell-container</code>: refused on a stock Debian 12. It needs Docker Engine 28 or later (install Docker's
      own <code>docker-ce</code>) and Linux 6.2 or later (a kernel from bookworm-backports). The <code>openshell</code> runtime
      has neither need, since its microVMs don't use the host's kernel.</p>
      <p>A refused runtime shows as Failed with the reason, and Kevaso tries again every minute.</p></div>

      <h2 id="key"><span class="step">2</span>The key and the fingerprint</h2>
      <p><code>kvoadm</code> logs in over SSH with a <strong>key</strong>: two files, of which only the public one goes to
      the machine. The machine has a key of its own too. Its <strong>host key fingerprint</strong> is the machine's identity.</p>
      ${labHTML('lab-prepare', 'A key goes in, a fingerprint comes back', svg, beats)}

      <div class="table"><table>
        <tr><th>File</th><th>What it is</th><th>Who sees it</th></tr>
        <tr><td><code>~/.ssh/kevaso_ed25519</code></td><td>The private key</td><td>Only you. Never copy it anywhere</td></tr>
        <tr><td><code>~/.ssh/kevaso_ed25519.pub</code></td><td>The public key</td><td>Every machine Kevaso manages</td></tr>
      </table></div>
      <p>The account is <code>root</code>, or a user with <code>sudo</code>. When you create a machine at a hosting company,
      paste the public key there. On Windows there is no <code>ssh-copy-id</code>, and the files are in <code>$HOME\\.ssh\\</code>.</p>

      <h2 id="fingerprint"><span class="step">3</span>Read the fingerprint from somewhere else</h2>
      <p>If someone sits between you and the machine, the fingerprint is the only thing that gives them away. So read it
      over another path than the network connection you are checking:</p>
      <div class="table"><table>
        <tr><th>Where the machine is</th><th>Where to read the fingerprint</th></tr>
        <tr><td>At a hosting company</td><td>Its web console, running the command from the lab</td></tr>
        <tr><td>A box you can sit at</td><td>Its own keyboard and screen</td></tr>
        <tr><td>Some hosting companies</td><td>The boot log they show you, which prints the SSH host keys</td></tr>
      </table></div>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The machine lets your Kevaso key in, and you hold its fingerprint. Everything after this (the cluster's CA, your
      admin certificate, secrets) is trusted because this first connection was to the right machine.</p></div>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p><code>host key not trusted: got SHA256:…, expected SHA256:…</code>: this is another machine than the one you wrote
      down, or it was reinstalled. Read the fingerprint again.</p>
      <p><code>… has a passphrase: load it with ssh-add first</code>: run <code>ssh-add ~/.ssh/kevaso_ed25519</code>.</p>
      <p><code>fix the ✗ lines first: nothing was changed</code>: the check found something that stops the install.</p></div>

      <p>Next: <a href="#/admin/single-node">install the control plane</a> on the machine, or <a href="#/admin/workers">add it as a worker</a>.</p>`
    return runLab(root, 'lab-prepare', beats)
  },
}
