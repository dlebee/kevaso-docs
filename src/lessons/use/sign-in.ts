import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="kvo checks the cluster's fingerprint, your browser takes the invite code, the control plane answers with tokens kept on your computer, and you pick a default namespace.">
  <g class="box" id="you"><rect x="14" y="80" width="130" height="70" rx="12"/></g>
  <text x="79" y="112" text-anchor="middle" class="label">you</text>
  <text x="79" y="132" text-anchor="middle" class="sub">kvo</text>
  <text x="79" y="176" text-anchor="middle" class="phase" id="ns"></text>
  <path class="wire" id="w1" d="M144 115 L498 115"/>
  <text x="321" y="107" text-anchor="middle" class="tiny hide" id="pin">checks the CA fingerprint</text>
  <path class="wire" id="wb1" d="M79 80 L79 45 L236 45"/>
  <g class="box ghost" id="browser"><rect x="236" y="14" width="170" height="62" rx="12"/></g>
  <text x="321" y="40" text-anchor="middle" class="label hide" id="br-name">browser</text>
  <text x="321" y="60" text-anchor="middle" class="sub hide" id="br-kind">paste the code</text>
  <path class="wire" id="wb2" d="M406 45 L602 45 L602 70"/>
  <g class="box" id="cp"><rect x="498" y="70" width="208" height="90" rx="12"/></g>
  <text x="602" y="108" text-anchor="middle" class="label">control plane</text>
  <text x="602" y="128" text-anchor="middle" class="sub">signs you in</text>
  <path class="wire" id="wt" d="M602 160 L602 195 L406 195"/>
  <g class="box ghost" id="tok"><rect x="236" y="164" width="170" height="62" rx="12"/></g>
  <text x="321" y="190" text-anchor="middle" class="label hide" id="tok-name">your tokens</text>
  <text x="321" y="210" text-anchor="middle" class="sub hide" id="tok-kind">refresh themselves</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Run the line your admin sent. kvo asks the server for the cluster’s CA and refuses any that doesn’t match the fingerprint.',
    cmd: 'kvo login https://203.0.113.10:6443 --ca sha256:4b1d…',
    out: ["Opening your browser to sign in. If it doesn't open, visit:"],
    draw: (s) => {
      on(s, '#you', '#w1', '#cp')
      cls(s, '#pin', '', 'hide')
    },
  },
  {
    say: 'Your browser opens a "Sign in to Kevaso" page. Paste the one-time invite code there.',
    draw: (s) => {
      off(s, '#w1', '#cp')
      on(s, '#wb1')
      cls(s, '#browser', 'warn', 'ghost')
      cls(s, '#br-name, #br-kind', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'The control plane takes the code and answers with tokens. kvo keeps them on your computer and renews them by itself.',
    out: ['ok:signed in to https://203.0.113.10:6443 as bob (context "203-0-113-10")'],
    draw: (s) => {
      off(s, '#wb1')
      cls(s, '#browser', 'on', 'warn')
      on(s, '#wb2', '#cp', '#wt')
      cls(s, '#tok', 'on', 'ghost')
      cls(s, '#tok-name, #tok-kind', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'Ask the cluster who you are to it.',
    cmd: 'kvo auth whoami',
    out: ['user bob'],
    draw: (s) => {
      off(s, '#wb2', '#wt')
      cls(s, '#pin', 'hide')
      on(s, '#w1')
    },
  },
  {
    say: 'Set your default namespace, so you can leave -n off.',
    cmd: 'kvo ns payments',
    out: ['default namespace for 203-0-113-10 is now payments'],
    draw: (s) => {
      off(s, '#w1')
      text(s, '#ns', 'ns: payments')
    },
  },
  {
    say: 'Ask what you may do. It answers yes or no with the reason, and exits 0 for yes and 1 for no.',
    cmd: 'kvo auth can-i create silos/exec -n payments',
    draw: (s) => on(s, '#w1'),
    hold: 2600,
  },
]

export const signIn: Lesson = {
  id: 'use/sign-in',
  title: 'Sign in and contexts',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Start</span>
      <h1>Sign in and <span class="grad">contexts</span></h1>
      <p class="lead">There is no username or password. An admin invites you to a namespace and sends you two things: a
      <code>kvo login …</code> line and a one-time <strong>invite code</strong>. You sign in once, in your browser.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="sign-in"><span class="step">1</span>Sign in</h2>
      ${labHTML('lab-signin', 'From an invite to a session', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The <code>--ca</code> fingerprint told your <code>kvo</code> which cluster is the right one, so there was no
      certificate warning to click through. The code was used once. From now on your session renews itself while you
      use <code>kvo</code>, and it ends after 30 days without use.</p></div>

      <div class="table"><table>
        <tr><th></th><th>Lives</th><th>Where</th></tr>
        <tr><td>Invite code</td><td>15 minutes, used once</td><td>Sent to you by the admin</td></tr>
        <tr><td>Access token</td><td>15 minutes</td><td>Memory, sent with each request</td></tr>
        <tr><td>Refresh token</td><td>Replaced on every use. Idle limit 30 days</td><td>macOS Keychain. On Linux and Windows, a 0600 file under <code>~/.kevaso/tokens</code></td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">When it ends</strong>
      <p>An invite code that ran out is not renewed, and neither is a session that ended: ask the admin for a new
      invite. <code>kvo login</code> accepts only <code>https://</code> servers. If a command answers
      <code>refresh raced with another; try again</code>, two commands renewed at the same moment: run it again.
      <code>refresh token was already used; session revoked</code> means the session is over: sign in again.</p></div>

      <h2 id="may"><span class="step">2</span>What you may do</h2>
      <p>What you may do is your <strong>role</strong> in each namespace: the one your invite gave you, or one an admin
      bound later. You see no other namespace. With no role you can sign in and do nothing yet.</p>
      <div class="table"><table>
        <tr><th>Role</th><th>Can</th></tr>
        <tr><td><code>viewer</code></td><td>Read silos, sets, services, images, ingresses, certificates, DNS records and egress policies. See that secrets exist</td></tr>
        <tr><td><code>editor</code></td><td>All of that, plus create and change them (egress policies excepted), <code>exec</code>, terminals and files, plain moves, opening leased ports. Create and change secrets, never read a value back</td></tr>
        <tr><td><code>admin</code></td><td>All of that, plus roles and bindings, service-account tokens, opening ports to the outside, publishing DNS records, keeping IPs, reading secret values, answering approvals. Egress policies stay a cluster admin's</td></tr>
      </table></div>
      <p>A refusal names what is missing, such as <code>no role lets bob get namespaces/demo</code>. Ask an admin for
      that permission, or to do that step for you.</p>

      <h2 id="contexts"><span class="step">3</span>Contexts</h2>
      <p>A <strong>context</strong> is a saved cluster, identity and default namespace, like a kubeconfig context. You
      have one per cluster you use. List them, then switch by name:</p>
      <pre>kvo ctx
kvo ctx home</pre>
      <p>The list has the columns <code>CURRENT</code>, <code>NAME</code>, <code>SERVER</code>, <code>NAMESPACE</code> and
      <code>AUTH</code> (<code>login</code> or <code>certificate</code>). Switching answers <code>switched to home</code>.
      The file is <code>~/.kevaso/config.yaml</code>, or <code>$KVO_CONFIG</code>. It holds addresses, CA fingerprints
      and certificate paths, never tokens.</p>

      <h2 id="ci"><span class="step">4</span>In CI</h2>
      <p>A script signs in as a <strong>service account</strong> with a token: set <code>KVO_TOKEN</code> to the token and
      <code>KVO_CA_FILE</code> to the cluster CA. A namespace admin makes the account and mints the token with
      <code>kvo create token NAME -n NS</code>. A silo can run as a service account too:
      <a href="#/use/service-accounts">Service accounts and pull secrets</a>.</p>

      <p>You are signed in. Before your first silo, take five minutes for <a href="#/use/concepts">the words Kevaso
      uses</a>.</p>`
    return runLab(root, 'lab-signin', beats)
  },
}
