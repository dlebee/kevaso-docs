import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="kvoadm asks the control plane for an invite, the control plane binds bob to the editor role in namespace payments and returns a login line and a one-time code, you send both to bob, and bob's kvo signs in.">
  <text x="14" y="48" class="sub">your computer</text>
  <g class="box" id="adm"><rect x="14" y="60" width="190" height="70" rx="12"/></g>
  <text x="109" y="90" text-anchor="middle" class="label">kvoadm</text>
  <text x="109" y="112" text-anchor="middle" class="tiny">admin certificate</text>
  <g class="box ghost" id="code"><rect x="14" y="150" width="190" height="56" rx="12"/></g>
  <text x="109" y="174" text-anchor="middle" class="sub hide" id="code-t">login line + code</text>
  <text x="109" y="192" text-anchor="middle" class="tiny hide" id="code-s">once, within 15 minutes</text>
  <path class="wire" id="ask" d="M204 95 L264 95"/>
  <g class="box" id="cp"><rect x="264" y="30" width="200" height="170" rx="14"/></g>
  <text x="280" y="54" class="sub">control plane</text>
  <g class="box" id="pay"><rect x="280" y="66" width="168" height="56" rx="10"/></g>
  <text x="364" y="90" text-anchor="middle" class="label">payments</text>
  <text x="364" y="110" text-anchor="middle" class="sub hide" id="pay-t">bob: editor</text>
  <g class="box" id="shop"><rect x="280" y="132" width="168" height="56" rx="10"/></g>
  <text x="364" y="156" text-anchor="middle" class="label">shop</text>
  <text x="364" y="176" text-anchor="middle" class="tiny hide" id="shop-t">bob has no role here</text>
  <path class="wire hide" id="send" d="M109 206 L109 236 L615 236 L615 130"/>
  <text x="360" y="228" text-anchor="middle" class="tiny hide" id="send-t">you send both lines: chat, email</text>
  <text x="524" y="48" class="sub">bob's computer</text>
  <g class="box" id="bob"><rect x="524" y="60" width="182" height="70" rx="12"/></g>
  <text x="615" y="90" text-anchor="middle" class="label">bob's kvo</text>
  <text x="615" y="112" text-anchor="middle" class="phase hide" id="bob-t">signed in</text>
  <path class="wire" id="login" d="M524 95 L464 95"/>
</svg>`

const beats: Beat[] = [
  {
    say: 'The invite names its role: the built-in editor, in payments only. The binding is made first.',
    cmd: 'bin/kvoadm users invite bob -n payments --role clusterrole/editor',
    admin: true,
    out: ['ok:→ bob has the ClusterRole editor in namespace payments'],
    draw: (s) => {
      on(s, '#adm', '#ask', '#cp', '#pay')
      cls(s, '#pay-t', '', 'hide')
    },
  },
  {
    say: 'Then it prints two lines for bob: a kvo login line and a one-time code.',
    out: [
      '→ invite for bob, valid until 14:32 UTC. Send them both lines:',
      '',
      '    kvo login https://203.0.113.10:6443 --ca sha256:4b1d…',
      '    invite code: …',
      '',
      'The code works once; the browser asks for it.',
    ],
    draw: (s) => {
      off(s, '#ask')
      cls(s, '#code', 'on', 'ghost')
      cls(s, '#code-t, #code-s', '', 'hide')
    },
    hold: 2400,
  },
  {
    say: 'You send both lines to bob. There is no password to share.',
    draw: (s) => {
      off(s, '#adm')
      cls(s, '#send', 'on', 'hide')
      cls(s, '#send-t', '', 'hide')
    },
  },
  {
    say: "Bob runs the login line. His kvo checks the CA fingerprint, and the browser asks for the code.",
    draw: (s) => {
      off(s, '#send')
      on(s, '#bob', '#login')
      cls(s, '#bob-t', '', 'hide')
    },
  },
  {
    say: 'Bob works in payments. He sees no other namespace.',
    draw: (s) => cls(s, '#shop-t', '', 'hide'),
    hold: 2200,
  },
  {
    say: 'To remove someone, disable them. Every request checks that the person is still enabled.',
    cmd: 'bin/kvoadm users disable bob',
    admin: true,
    out: ['ok:→ bob is disabled; their sessions ended'],
    draw: (s) => {
      off(s, '#login', '#pay')
      cls(s, '#bob', 'bad', 'on')
      cls(s, '#bob-t', 'tiny', 'phase')
      text(s, '#bob-t', 'disabled')
    },
    hold: 2600,
  },
]

export const access: Lesson = {
  id: 'admin/access',
  title: 'Invites, roles and sign-in',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · People</span>
      <h1>Invites, roles and <span class="grad">sign-in</span></h1>
      <p class="lead">Kevaso has no usernames and no passwords. You give a person a role and a one-time
      <strong>invite code</strong>, and they sign in once with it.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="invite"><span class="step">1</span>Invite a person</h2>
      ${labHTML('lab-invite', 'An invite, from your command to bob signing in', svg, beats)}
      <p>The session renews itself while bob uses the cluster. It ends after 30 days without use, and then he needs a
      new invite. <code>--ttl</code> keeps the code valid longer than the default <code>15m</code>, at most
      <code>168h</code>.</p>

      <h2 id="roles"><span class="step">2</span>Pick the role</h2>
      <p>An invite has no default role. You say which role, and where it applies.</p>
      <div class="table"><table>
        <tr><th>You give</th><th>The person gets</th></tr>
        <tr><td><code>-n NS --role clusterrole/NAME</code></td><td>The ClusterRole <code>NAME</code>, in namespace <code>NS</code> only</td></tr>
        <tr><td><code>-n NS --role role/NAME</code></td><td>The Role <code>NAME</code> that lives in namespace <code>NS</code></td></tr>
        <tr><td><code>--cluster-role NAME</code></td><td>The ClusterRole <code>NAME</code> in every namespace</td></tr>
        <tr><td>No role flag</td><td>No role. They can sign in, and do nothing until someone binds one</td></tr>
      </table></div>
      <p>The built-in roles are ClusterRoles:</p>
      <div class="table"><table>
        <tr><th>Role</th><th>Can</th></tr>
        <tr><td><code>viewer</code></td><td>Read silos, silo sets, services, ingresses, certificates and DNS records. See that secrets exist, never their values</td></tr>
        <tr><td><code>editor</code></td><td>Everything <code>viewer</code> can, plus create and change those objects, <code>exec</code>, terminals, files and plain moves. Create and use secrets, never read a value back</td></tr>
        <tr><td><code>admin</code></td><td>Everything <code>editor</code> can, plus roles and bindings in the namespace, service-account tokens, <code>HostPort</code> and <code>LoadBalancer</code> services, publishing on a public ingress class, publishing DNS records, reading secret values and answering approvals</td></tr>
        <tr><td><code>cluster-admin</code></td><td>Everything, everywhere. It is what <code>kvoadm system install</code> gives you</td></tr>
      </table></div>

      <h2 id="kvo"><span class="step">3</span>Invites from kvo</h2>
      <p>The first person comes from <code>kvoadm</code>, with the admin certificate. After that, anyone bound to
      <code>cluster-admin</code> runs the same commands with their own <code>kvo</code>, no SSH needed:</p>
      <pre>kvo users invite carol -n shop --role clusterrole/viewer
kvo users list
kvo users disable carol</pre>
      <p>The API allows them by role: create invites, list users, update users.</p>

      <h2 id="two-tools"><span class="step">4</span>Your own kvo, and the admin certificate</h2>
      <p><code>kvoadm system install</code> wrote your <code>kvo</code> context as a plain user: <code>editor</code> in
      every namespace, nothing cluster-wide. The <strong>admin certificate</strong> stays in the
      <a href="#/admin/cluster-folder">cluster folder</a>, never in <code>kvo</code>'s file. To run <code>kvo</code> as
      the admin, go through <code>kvoadm</code>:</p>
      <pre>bin/kvoadm kvo create namespace shop</pre>
      <p>Your own <code>kvo</code> certificate lasts 30 days and <code>kvo</code> renews it by itself. If it has expired,
      <code>kvo</code> stops and names the command that signs a new one over SSH:</p>
      <pre>bin/kvoadm users resign root@HOST --name USER --kvo</pre>
      <p>Without <code>--kvo</code>, the same command re-signs the admin certificate.</p>

      <h2 id="revoke"><span class="step">5</span>Revoke a lost certificate</h2>
      <p>A laptop with your certificates on it is lost. Sign new ones with <code>--revoke-older</code>: every older
      certificate of that name, admin or <code>kvo</code>'s, is refused from then on.</p>
      <pre>bin/kvoadm users resign hv1 --name alice <span class="hl">--revoke-older</span>
certificate for alice written to cluster home (/Users/you/.kevaso/clusters/home)
every older certificate of alice, admin or kvo's, is refused from now on (kvo's new one: kvoadm users resign hv1 --name alice --kvo)</pre>
      <p>An old certificate then gets <code>401 UserCertReplaced</code>. If the whole cluster folder is lost,
      <code>kvoadm init --from</code> rebuilds it and revokes the same way.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>One command bound bob to a role and made a code that works once. Bob signed in with his own
      <code>kvo</code>. Your admin certificate never left the cluster folder.</p></div>

      <div class="callout warn"><strong class="t">When an invite is refused</strong>
      <p>Nothing is made, no code and no binding, when <code>--role</code> doesn't say its kind
      (<code>--role editor</code>), when <code>--role</code> has no <code>-n</code>, when the role doesn't exist, or
      when you couldn't give that role yourself. Nobody can hand out a permission they don't hold.</p></div>

      <p>People can sign in. Next, the addresses their silos are reached on:
      <a href="#/admin/addresses">Host addresses</a>.</p>`
    return runLab(root, 'lab-invite', beats)
  },
}
