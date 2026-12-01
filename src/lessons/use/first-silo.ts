import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="You run kvo. The control plane picks host hv1. The host creates the silo hello, which becomes Running.">
  <g class="box" id="you"><rect x="14" y="80" width="130" height="70" rx="12"/></g>
  <text x="79" y="112" text-anchor="middle" class="label">you</text>
  <text x="79" y="132" text-anchor="middle" class="sub">kvo</text>
  <path class="wire" id="w1" d="M144 115 L236 115"/>
  <g class="box" id="cp"><rect x="236" y="70" width="170" height="90" rx="12"/></g>
  <text x="321" y="108" text-anchor="middle" class="label">control plane</text>
  <text x="321" y="128" text-anchor="middle" class="sub">stores your spec</text>
  <path class="wire" id="w2" d="M406 115 L478 115"/>
  <g class="box" id="host"><rect x="478" y="20" width="228" height="190" rx="14"/></g>
  <text x="494" y="46" class="sub">host hv1 (a worker)</text>
  <g class="box ghost" id="silo"><rect x="506" y="68" width="172" height="112" rx="12"/></g>
  <text x="592" y="104" text-anchor="middle" class="label hide" id="silo-name">silo hello</text>
  <text x="592" y="126" text-anchor="middle" class="sub hide" id="silo-kind">microVM · 1 CPU · 1 GiB</text>
  <text x="592" y="158" text-anchor="middle" class="phase" id="phase"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'You describe the silo in a file and hand it to the control plane.',
    cmd: 'kvo apply -f hello.yaml',
    out: ['ok:silo/hello created'],
    draw: (s) => on(s, '#you', '#w1', '#cp'),
  },
  {
    say: 'The control plane picks a host where 1 CPU and 1 GiB fit.',
    cmd: 'kvo watch silos -n demo',
    out: ['14:02:11 NOW      silo/demo/hello  phase=Pending  host=-', '14:02:11 MODIFIED silo/demo/hello  phase=Scheduled  host=hv1'],
    draw: (s) => {
      off(s, '#you', '#w1')
      on(s, '#w2', '#host')
      text(s, '#phase', 'Scheduled')
    },
  },
  {
    say: 'The host creates the microVM: its own kernel, its own disk, its own address.',
    out: ['14:02:13 MODIFIED silo/demo/hello  phase=Starting  host=hv1  Ready: creating on hv1'],
    draw: (s) => {
      cls(s, '#silo', 'warn', 'ghost')
      cls(s, '#silo-name, #silo-kind', '', 'hide')
      text(s, '#phase', 'Starting')
    },
  },
  {
    say: 'Its init steps run inside, in order. The silo is Ready after the last one.',
    out: [
      '14:03:40 MODIFIED silo/demo/hello  phase=Starting  host=hv1  init=0/2  Ready: init step hello',
      'ok:14:03:52 MODIFIED silo/demo/hello  phase=Running  host=hv1  init=2/2  address=10.64.1.2',
    ],
    draw: (s) => {
      off(s, '#w2')
      cls(s, '#silo', 'on', 'warn')
      text(s, '#phase', 'Running · 10.64.1.2')
    },
    hold: 2200,
  },
  {
    say: 'Step inside: one command, run in the silo.',
    cmd: 'kvo exec silo hello -n demo -- cat /root/hello',
    out: ['hello from hello'],
    draw: (s) => on(s, '#you', '#w1', '#w2'),
    hold: 2600,
  },
]

export const firstSilo: Lesson = {
  id: 'use/first-silo',
  title: 'Your first silo',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Silos</span>
      <h1>Your first <span class="grad">silo</span></h1>
      <p class="lead">A <strong>silo</strong> is one isolated machine: a microVM or a container, with its own disk and its own
      address. You describe it in a file, and Kevaso creates it and keeps it started.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="smallest"><span class="step">1</span>The smallest silo</h2>
      <p>This is a whole manifest. A microVM needs a size, so <code>resources.requests</code> is required:
      here 1 CPU and 1 GiB. With no <code>disk</code>, it gets a 20 GiB disk. Whatever you put on its disk stays there across stops and restarts.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: plain, namespace: demo }
<span class="k">spec</span>:
  <span class="hl">runtime: cloud-hypervisor</span>      <span class="cm"># a microVM with its own kernel</span>
  <span class="hl">vm: { image: ubuntu-24.04 }</span>    <span class="cm"># what it boots</span>
  <span class="hl">resources: { requests: { cpu: 1, memory: 1Gi } }</span>   <span class="cm"># a VM is made this size</span></pre>

      <h2 id="describe"><span class="step">2</span>Describe one that sets itself up</h2>
      <p><strong>Init steps</strong> are scripts that run as root inside the silo, in order, before it is Ready.
      Save this as <code>hello.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: hello, namespace: demo }
<span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  resources: { requests: { cpu: 1, memory: 1Gi } }
  disk: { size: 10Gi }             <span class="cm"># its own disk, kept for its whole life</span>
  <span class="hl">init:
    steps:
      - name: hello
        run: echo "hello from $(hostname)" > /root/hello
      - name: python
        shell: python3
        run: |
          import platform; print("kernel", platform.release())</span></pre>

      <h2 id="create"><span class="step">3</span>Create it, and watch it come up</h2>
      ${labHTML('lab-first', 'From a file to a running microVM', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>You never chose a machine. The control plane placed the silo where its CPU and memory fit, and the host did the
      work. The first silo on a host takes a few minutes, because the image is copied onto its disk. Later ones are
      faster. Ctrl-C stops watching, not the silo.</p></div>

      <div class="callout warn"><strong class="t">A typo is never silently dropped</strong>
      <p><code>apply</code> refuses a field the kind doesn't have, and names it:
      <code>decode Silo: json: unknown field "runtim"</code>.</p></div>

      <h2 id="look"><span class="step">4</span>Look at it</h2>
      <div class="table"><table>
        <tr><th>Command</th><th>Shows</th></tr>
        <tr><td><code>kvo get silos -n demo</code></td><td>Each silo's runtime, phase, whether it is Ready, its host and its age</td></tr>
        <tr><td><code>kvo describe silo hello -n demo</code></td><td>Everything about one: where it runs, its silo IP, each init step with its exit code, and its conditions (the why, when something isn't Ready)</td></tr>
      </table></div>

      <p>The silo has an address, but nothing can connect to it yet. Opening a port is the next lesson.</p>`
    return runLab(root, 'lab-first', beats)
  },
}
