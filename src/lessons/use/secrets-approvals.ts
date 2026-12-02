import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="The silo deployer asks its host for a secret and gets 428. An approval waits as Pending until you approve it, and then the silo's next request is answered.">
  <g class="box" id="silo"><rect x="14" y="70" width="170" height="90" rx="12"/></g>
  <text x="99" y="110" text-anchor="middle" class="label">silo deployer</text>
  <text x="99" y="130" text-anchor="middle" class="sub">asks for the token</text>
  <path class="wire" id="a1" d="M184 115 L244 115"/>
  <g class="box" id="local"><rect x="244" y="70" width="180" height="90" rx="12"/></g>
  <text x="334" y="102" text-anchor="middle" class="label">local address</text>
  <text x="334" y="122" text-anchor="middle" class="sub">169.254.42.1</text>
  <text x="334" y="146" text-anchor="middle" class="phase" id="code"></text>
  <path class="wire" id="a2" d="M424 100 L484 76"/>
  <g class="box ghost" id="approval"><rect x="484" y="24" width="222" height="86" rx="12"/></g>
  <text x="595" y="52" text-anchor="middle" class="label hide" id="ap-name">approval</text>
  <text x="595" y="72" text-anchor="middle" class="sub hide" id="ap-id">deployer-7c21d4e9</text>
  <text x="595" y="96" text-anchor="middle" class="phase" id="ap-phase"></text>
  <path class="wire" id="a3" d="M595 140 L595 110"/>
  <g class="box" id="you"><rect x="484" y="140" width="222" height="70" rx="12"/></g>
  <text x="595" y="172" text-anchor="middle" class="label">you</text>
  <text x="595" y="192" text-anchor="middle" class="sub">kvo approve</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'A program in the silo asks for the token. Here you ask in its place. The answer is 428: a person must say yes first.',
    cmd: "kvo exec silo deployer -n ops -- curl -fsS -H 'Kevaso-Local: 1' 'http://169.254.42.1/v1/secrets/admin-token/token?for=30m&wait=10m'",
    out: ['warn:curl: (22) The requested URL returned error: 428'],
    draw: (s) => {
      on(s, '#silo', '#a1', '#a2')
      cls(s, '#local', 'warn')
      text(s, '#code', '428 · waiting')
      cls(s, '#approval', 'warn', 'ghost')
      cls(s, '#ap-name, #ap-id', '', 'hide')
      text(s, '#ap-phase', 'Pending')
    },
    hold: 2200,
  },
  {
    say: 'You see the queue. The REQUEST column names exactly what this request asks for.',
    cmd: 'kvo get approvals -n ops',
    out: [
      'NAME                SILO       SECRET        USE          FOR     PHASE     WHEN               ANSWERED-BY   REQUEST',
      'deployer-7c21d4e9   deployer   admin-token   get-secret   30m0s   Pending   expires in 9m41s   -             3f9a1c2e4b7d6a0c8e1f2a3b4c5d6e7f',
    ],
    draw: (s) => {
      off(s, '#a1', '#a2')
      on(s, '#you', '#a3')
    },
    hold: 2400,
  },
  {
    say: 'Your yes is for the request you read. It opens a time window, here 30 minutes.',
    cmd: 'kvo approve deployer-7c21d4e9 -n ops --request 3f9a1c2e4b7d6a0c8e1f2a3b4c5d6e7f',
    out: ['ok:approval/deployer-7c21d4e9: silo deployer, read key token of admin-token: approved until 2:32PM'],
    draw: (s) => {
      cls(s, '#approval', 'on', 'warn')
      text(s, '#ap-phase', 'Approved · 30m')
    },
    hold: 2200,
  },
  {
    say: 'The silo asks again, naming the approval. This time the answer is the token.',
    cmd: "kvo exec silo deployer -n ops -- curl -fsS -H 'Kevaso-Local: 1' 'http://169.254.42.1/v1/secrets/admin-token/token?for=30m&approval=deployer-7c21d4e9'",
    draw: (s) => {
      off(s, '#you', '#a3')
      on(s, '#a1', '#a2')
      cls(s, '#local', 'on', 'warn')
      text(s, '#code', '200')
    },
    hold: 2600,
  },
]

export const secretsApprovals: Lesson = {
  id: 'use/secrets-approvals',
  title: 'Approvals',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Secrets and access</span>
      <h1>Ask a person first: <span class="grad">approvals</span></h1>
      <p class="lead">Some keys are too powerful to use without a person saying yes: an admin token, a deploy key, a
      signing key. An <strong>approval</strong> makes every use of that secret wait for your answer.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="require"><span class="step">1</span>Require it in the silo's spec</h2>
      <p>Approval is optional, and you set it per entry of the silo's <code>secrets</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: deployer, namespace: ops }
<span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  resources: { requests: { cpu: 1, memory: 1Gi } }
  secrets:
    - name: admin-token
      key: token
      <span class="hl">approval: { required: true }</span>
    - name: deploy-key
      deliver: sign
      <span class="hl">approval: { required: true }</span></pre>
      <p>It works for <code>broker</code>, <code>sign</code>, <code>proxy</code> and <code>intercept</code>: each use
      waits for a yes. For <code>proxy</code> and <code>intercept</code> the request says where the call goes. It is
      refused for <code>file</code> and <code>once</code>, which the host writes without asking, and isn't possible for
      <code>env</code>: once the value sits in the silo, nothing can ask again.</p>

      <h2 id="answer"><span class="step">2</span>The silo asks, you answer</h2>
      ${labHTML('lab-approvals', 'A request that waits for your yes', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The silo's first call answered <code>428</code>, with the approval's name in the <code>Kevaso-Approval</code>
      header. Your yes opened a window: until <code>for</code> ends, later calls go through without asking again.
      <code>for</code> defaults to 15 minutes and is at most 12 hours. The window is for that secret, not for one
      request.</p></div>

      <div class="table"><table>
        <tr><th>In the silo's request</th><th>Means</th></tr>
        <tr><td><code>for=30m</code></td><td>How long access lasts once approved</td></tr>
        <tr><td><code>wait=10m</code></td><td>How long the request may wait for an answer</td></tr>
        <tr><td><code>approval=NAME</code></td><td>Ask again about the pending approval, every couple of seconds, until it answers <code>200</code>, or <code>403</code> if denied or expired. Asking without it replaces the pending request</td></tr>
      </table></div>

      <h2 id="commands"><span class="step">3</span>The commands</h2>
      <div class="table"><table>
        <tr><th>Command</th><th>Does</th></tr>
        <tr><td><code>kvo get approvals -n ops</code></td><td>The queue. <code>kvo watch approvals</code> follows it</td></tr>
        <tr><td><code>kvo approve NAME -n ops</code></td><td>On a terminal, shows the request and asks <code>approve this request (ID)? [y/N]</code>. Anything but <code>y</code> or <code>yes</code> prints <code>not approved</code></td></tr>
        <tr><td><code>kvo approve NAME -n ops --request ID</code></td><td>For a script. <code>ID</code> is the <code>REQUEST</code> column, a longer prefix, or the full 64 hex digits</td></tr>
        <tr><td><code>kvo deny NAME -n ops --reason "not during the freeze"</code></td><td>Says no. The silo's call answers <code>403</code></td></tr>
      </table></div>
      <p>Only people answer, and only with the verb <code>approve</code> on that secret. The built-in <code>admin</code>
      role has it. The silo can't answer, and neither can a service account's token.</p>

      <div class="callout warn"><strong class="t">When a yes is refused</strong>
      <p>A silo that asks again with anything different gets a new request ID, and a yes for the old one is refused:
      <code>the request changed since it was read</code>. Read the queue again and answer that one. A
      <code>--request</code> shorter than 32 hex digits is refused as too short. Off a terminal, <code>kvo approve</code>
      without <code>--request</code> is refused. Every request expires: if nobody answers, the silo's call fails.</p></div>

      <p>Secrets, silos and everything else you make live in a namespace. That is the next lesson:
      <a href="#/use/namespaces">Namespaces</a>.</p>`
    return runLab(root, 'lab-approvals', beats)
  },
}
