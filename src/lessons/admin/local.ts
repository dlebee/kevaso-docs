import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const FP = 'SHA256:kVvp5Yv9fNU4r4yX2P7+O99SU45jwdxC60ylimGFta4'

const svg = `<svg class="viz" viewBox="0 0 720 260" role="img" aria-label="On your Mac, kvoadm reaches a Lima VM over a forwarded SSH port, installs a control plane and a worker in it, and a microVM silo starts inside the VM.">
  <g class="box" id="mac"><rect x="14" y="20" width="692" height="226" rx="14"/></g>
  <text x="30" y="46" class="sub">your Mac</text>
  <g class="box" id="tools"><rect x="34" y="70" width="160" height="50" rx="9"/></g>
  <text x="114" y="100" text-anchor="middle" class="label">kvoadm · kvo</text>
  <text x="114" y="142" text-anchor="middle" class="tiny hide" id="port">SSH at 127.0.0.1:60022</text>
  <path class="wire" id="ssh" d="M194 95 L270 95"/>
  <g class="box ghost" id="vm"><rect x="270" y="56" width="416" height="174" rx="12"/></g>
  <text x="286" y="80" class="sub hide" id="vm-t">Lima VM · kevaso-local</text>
  <text x="670" y="80" text-anchor="end" class="phase hide" id="vm-s">Running</text>
  <g class="box ghost" id="cp"><rect x="290" y="94" width="180" height="50" rx="9"/></g>
  <text x="380" y="124" text-anchor="middle" class="label hide" id="cp-t">control plane</text>
  <g class="box ghost" id="wk"><rect x="290" y="158" width="180" height="56" rx="9"/></g>
  <text x="380" y="181" text-anchor="middle" class="label hide" id="wk-t">worker</text>
  <text x="380" y="200" text-anchor="middle" class="tiny hide" id="wk-s">cloud-hypervisor</text>
  <g class="box ghost" id="silo"><rect x="492" y="116" width="174" height="76" rx="9"/></g>
  <text x="579" y="148" text-anchor="middle" class="label hide" id="silo-t">hello</text>
  <text x="579" y="170" text-anchor="middle" class="sub hide" id="silo-s">microVM silo</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'Lima makes a Linux VM on your Mac. With --nested-virt the VM has KVM, so it can run microVMs itself.',
    cmd: 'limactl create --name=kevaso-local --vm-type=vz --nested-virt --cpus=4 --memory=6 --disk=60 --mount-none template:ubuntu-24.04',
    draw: (s) => {
      cls(s, '#vm', 'warn', 'ghost')
      cls(s, '#vm-t', '', 'hide')
    },
  },
  {
    say: 'Start it.',
    cmd: 'limactl start kevaso-local',
    draw: (s) => {
      cls(s, '#vm', 'on', 'warn')
      cls(s, '#vm-s', '', 'hide')
    },
  },
  {
    say: "Lima forwards the VM's SSH to a port on your Mac. Note the port: yours will differ.",
    cmd: 'limactl list kevaso-local',
    out: [
      'NAME           STATUS     SSH                VMTYPE    ARCH       CPUS    MEMORY    DISK',
      'kevaso-local   Running    127.0.0.1:60022    vz        aarch64    4       6GiB      60GiB',
    ],
    draw: (s) => cls(s, '#port', '', 'hide'),
    hold: 2400,
  },
  {
    say: "Read the VM's fingerprint through Lima, which does not go over the network.",
    cmd: 'limactl shell kevaso-local ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub',
    out: [`256 ${FP} root@lima-kevaso-local (ED25519)`],
    hold: 2400,
  },
  {
    say: "Make the cluster's folder, with the key Lima made. This touches no machine.",
    cmd: 'bin/kvoadm init --ssh-key ~/.lima/_config/user --cluster local',
    admin: true,
    out: ["ok:→ cluster folder /Users/you/.kevaso/clusters/local made for cluster local: cluster.yaml is the team's (never a secret), local.yaml is this machine's"],
    draw: (s) => on(s, '#tools'),
  },
  {
    say: 'Install the control plane. It asks two hardening questions: answer No to both here.',
    cmd: `bin/kvoadm system install --host local=you@127.0.0.1:60022,host-key=${FP} --kevasod bin/kevasod-linux-arm64 --api-server https://127.0.0.1:6443`,
    admin: true,
    out: ['ok:→ cluster local created on this host (its record in /var/lib/kevaso)'],
    draw: (s) => {
      on(s, '#tools', '#ssh')
      show(s, '#cp', '#cp-t')
    },
    hold: 2400,
  },
  {
    say: 'Let the same VM run silos. A 40 GB sparse file stands in for a real disk.',
    cmd: 'bin/kvoadm host enable-worker local --runtime cloud-hypervisor --loop-storage 40G',
    admin: true,
    out: [
      '→ kevasod restarted with the worker (cloud-hypervisor), and its fence (kevaso-fence.service). Its runtimes install now: kvoadm kvo watch hosts',
      '→ the same, with no question: kvoadm host enable-worker local --runtime cloud-hypervisor --loop-storage 40G',
    ],
    draw: (s) => {
      cls(s, '#wk', 'warn', 'ghost')
      cls(s, '#wk-t, #wk-s', '', 'hide')
    },
    hold: 2400,
  },
  {
    say: 'The worker installs Cloud Hypervisor and an Ubuntu image. When you see cloud-hypervisor=Ready, press Ctrl-C.',
    cmd: 'bin/kvoadm kvo watch hosts',
    admin: true,
    draw: (s) => {
      cls(s, '#wk', 'on', 'warn')
      text(s, '#wk-s', 'cloud-hypervisor=Ready')
    },
  },
  {
    say: 'Making a namespace is the admin’s. Then your own kvo makes the silo.',
    cmd: 'bin/kvoadm kvo apply -f demo.yaml',
    admin: true,
  },
  {
    say: 'The silo is yours, as a user.',
    cmd: 'bin/kvo apply -f hello.yaml',
    out: ['ok:silo/hello created'],
    draw: (s) => {
      cls(s, '#silo', 'warn', 'ghost')
      cls(s, '#silo-t, #silo-s', '', 'hide')
    },
  },
  {
    say: 'When kvo watch silos -n demo says phase=Running, look inside. A microVM, inside a VM, on your Mac.',
    cmd: 'bin/kvo exec silo hello -n demo -- cat /root/hello',
    out: ['hello from hello'],
    draw: (s) => cls(s, '#silo', 'on', 'warn'),
    hold: 3000,
  },
]

export const local: Lesson = {
  id: 'admin/local',
  title: 'Try it on your own computer',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Set up</span>
      <h1>Try it on your <span class="grad">own computer</span></h1>
      <p class="lead">A whole cluster on your Mac in about 15 minutes: a Linux VM that is both the control plane and a
      worker, with a microVM silo inside it.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="table"><table>
        <tr><th></th><th>A Linux VM with everything</th><th><code>kevasod dev</code></th></tr>
        <tr><td>What runs</td><td>A real control plane and worker, in a Lima VM</td><td>Only the API, on your computer</td></tr>
        <tr><td>Silos</td><td>Yes: real microVMs, or containers</td><td>No: objects are stored, nothing runs</td></tr>
        <tr><td>Setup</td><td>About 15 minutes</td><td>Seconds</td></tr>
        <tr><td>Good for</td><td>Learning Kevaso end to end</td><td>Trying <code>kvo</code>, writing YAML</td></tr>
      </table></div>
      <p>Neither is for anything you would mind losing.</p>

      <h2 id="need"><span class="step">1</span>What you need</h2>
      <p>An Apple Silicon Mac, M3 or later, with macOS 15 or later: that is what <strong>nested virtualization</strong>
      needs, a VM that can run VMs of its own. Then <a href="https://lima-vm.io">Lima</a>
      (<code>brew install lima</code>), and the tools in a <code>bin</code> folder: <code>kvoadm</code> and <code>kvo</code>
      for <code>darwin-arm64</code>, <code>kevasod</code> for <code>linux-arm64</code>
      (<a href="#/admin/install">Install kvoadm</a>).</p>
      <div class="table"><table>
        <tr><th>Your computer</th><th>Do this</th></tr>
        <tr><td>macOS</td><td>The steps below</td></tr>
        <tr><td>Linux, Windows</td><td>Use any Ubuntu 24.04, Ubuntu 26.04 or Debian 12 machine or VM you reach over SSH:
          <a href="#/admin/prepare">prepare it</a>, then <a href="#/admin/single-node">install on one machine</a></td></tr>
      </table></div>

      <h2 id="cluster"><span class="step">2</span>A cluster in a VM</h2>
      <p>Save these two files first. In the commands, replace <code>you</code> with your Mac login name, <code>60022</code>
      with your port and the fingerprint with yours. The key is the one Lima made, <code>~/.lima/_config/user</code>, and
      <code>kvoadm init</code> records it in the <a href="#/admin/cluster-folder">cluster folder</a>. After that, the
      folder knows the VM as <code>local</code>.</p>
      <pre><span class="cm"># demo.yaml</span>
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Namespace
<span class="k">metadata</span>: { name: demo }</pre>
      <pre><span class="cm"># hello.yaml</span>
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: hello, namespace: demo }
<span class="k">spec</span>:
  <span class="k">runtime</span>: cloud-hypervisor
  <span class="k">vm</span>: { image: ubuntu-24.04 }
  <span class="k">resources</span>: { cpu: 1, memory: 1Gi }
  <span class="k">disk</span>: { size: 10Gi }
  <span class="k">init</span>:
    <span class="k">steps</span>:
      - <span class="k">name</span>: hello
        <span class="k">run</span>: echo "hello from $(hostname)" &gt; /root/hello</pre>
      ${labHTML('lab-local', 'A VM, a cluster in it, a silo in that', svg, beats)}

      <div class="table"><table>
        <tr><th>Option</th><th>Why</th></tr>
        <tr><td><code>--vm-type=vz</code></td><td>Apple's own hypervisor</td></tr>
        <tr><td><code>--nested-virt</code></td><td>KVM inside the VM, for microVM silos</td></tr>
        <tr><td><code>--mount-none</code></td><td>Don't share your home folder with the VM: Kevaso treats it as its own machine</td></tr>
        <tr><td><code>127.0.0.1:60022</code></td><td>The VM's SSH, as Lima forwards it to your Mac</td></tr>
        <tr><td><code>--api-server https://127.0.0.1:6443</code></td><td>Lima forwards the VM's API port to your Mac, so that is where <code>kvo</code> reaches it</td></tr>
        <tr><td><code>--loop-storage 40G</code></td><td>Silo disks live in a volume group named <code>kevaso</code>. In a VM, a sparse file stands in for it</td></tr>
      </table></div>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>These are the same commands as for any machine, with Lima's port and key. The VM is the control plane and a
      worker at once, and the silo is a microVM inside it.</p></div>

      <div class="callout warn"><strong class="t">Save the recovery key</strong>
      <p>The last thing <code>system install</code> prints is a line starting <code>KVR1-</code>. It is shown only once. Put it in
      your password manager even for this practice VM, so it is a habit.</p></div>

      <h2 id="clean"><span class="step">3</span>Clean up</h2>
      <pre>limactl delete --force kevaso-local</pre>
      <pre>rm -rf ~/.kevaso/clusters/local</pre>
      <p>Only this cluster's folder: other clusters' folders live in <code>~/.kevaso</code> too.</p>

      <h2 id="dev"><span class="step">4</span>Or only the API</h2>
      <p><code>kevasod dev</code> runs the API alone, on your loopback, with no sign-in. Objects are stored in
      <code>~/.kevaso/dev.db</code> and checked like on a real cluster, so it is the fastest way to learn the YAML. From a
      checkout of the source, on macOS or Linux, start it and leave it running:</p>
      <pre>go run ./cmd/kevasod dev</pre>
      <p>In another terminal, point <code>kvo</code> at it:</p>
      <pre>export KVO_SERVER=http://127.0.0.1:8080</pre>
      <pre>bin/kvo apply -f demo.yaml</pre>

      <p>Next: a real cluster starts with <a href="#/admin/prepare">a prepared machine</a>.</p>`
    return runLab(root, 'lab-local', beats)
  },
}
