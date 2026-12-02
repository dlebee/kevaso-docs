import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 230" role="img" aria-label="Before any EgressPolicy, the silo agent reaches any host outside the cluster. Once an EgressPolicy selects it by its label, it reaches only what the policy lists: api.example.com, and not example.org.">
  <g class="box" id="silo"><rect x="14" y="60" width="200" height="110" rx="12"/></g>
  <text x="114" y="94" text-anchor="middle" class="label">silo agent</text>
  <text x="114" y="116" text-anchor="middle" class="sub">app: agent</text>
  <text x="114" y="148" text-anchor="middle" class="phase" id="mode">reaches anything</text>
  <g class="box ghost" id="pol"><rect x="258" y="60" width="200" height="110" rx="12"/></g>
  <text x="358" y="94" text-anchor="middle" class="label hide" id="pol-t">EgressPolicy agent</text>
  <text x="358" y="116" text-anchor="middle" class="sub hide" id="pol-s">siloSelector: app: agent</text>
  <text x="358" y="140" text-anchor="middle" class="tiny hide" id="pol-r">to: api.example.com</text>
  <path class="wire" id="w-a" d="M214 90 C 380 20 420 50 502 62"/>
  <path class="wire" id="w-b" d="M214 140 C 380 210 420 180 502 168"/>
  <g class="box" id="a"><rect x="502" y="30" width="204" height="70" rx="12"/></g>
  <text x="604" y="62" text-anchor="middle" class="label">api.example.com</text>
  <text x="604" y="84" text-anchor="middle" class="phase" id="a-p"></text>
  <g class="box" id="b"><rect x="502" y="130" width="204" height="70" rx="12"/></g>
  <text x="604" y="162" text-anchor="middle" class="label">example.org</text>
  <text x="604" y="184" text-anchor="middle" class="phase" id="b-p"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'No EgressPolicy selects the silo yet, so it reaches anything outside the cluster.',
    cmd: "kvo exec silo agent -n shop -- curl -s -o /dev/null -w '%{http_code}\\n' https://example.org",
    out: ['200'],
    draw: (s) => {
      on(s, '#silo', '#w-a', '#w-b', '#a', '#b')
      text(s, '#a-p', 'reached')
      text(s, '#b-p', 'reached')
    },
    hold: 2200,
  },
  {
    say: 'A cluster admin applies a policy that selects silos labelled app: agent, and lists one host.',
    cmd: 'kvo apply -f agent-egress.yaml',
    out: ['ok:egresspolicy/agent created'],
    draw: (s) => {
      off(s, '#w-a', '#w-b')
      text(s, '#a-p', '')
      text(s, '#b-p', '')
      cls(s, '#pol', 'on', 'ghost')
      cls(s, '#pol-t, #pol-s, #pol-r', '', 'hide')
      text(s, '#mode', 'only what it lists')
    },
  },
  {
    say: 'The listed host still answers.',
    cmd: "kvo exec silo agent -n shop -- curl -s -o /dev/null -w '%{http_code}\\n' https://api.example.com",
    out: ['200'],
    draw: (s) => {
      on(s, '#w-a')
      text(s, '#a-p', 'reached')
    },
    hold: 2200,
  },
  {
    say: 'Any other host is now out of reach.',
    cmd: 'kvo exec silo agent -n shop -- curl -s --max-time 5 https://example.org',
    draw: (s) => {
      cls(s, '#b', 'bad', 'on')
      text(s, '#b-p', 'not reached')
    },
    hold: 2800,
  },
]

export const egress: Lesson = {
  id: 'use/egress',
  title: 'Where a silo can go out',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Networking</span>
      <h1>Where a silo can <span class="grad">go out</span></h1>
      <p class="lead">A silo reaches anything outside the cluster until an <strong>EgressPolicy</strong> selects it. From
      then on it reaches only what the policies that select it list, as a Kubernetes NetworkPolicy's egress does.</p>
      <p><span class="who">runs as <b>a cluster admin</b>, or someone given a role on <code>egresspolicies</code> · <code>kvo</code></span></p>

      <h2 id="default"><span class="step">1</span>Open by default, never inward</h2>
      <p>With no policy, a silo's traffic out goes anywhere except these, which no policy ever opens:</p>
      <div class="table"><table>
        <tr><th>Never reached</th><th>Ranges</th></tr>
        <tr><td>The cluster's own networks: the mesh, the silos, the services</td><td><code>10.62.0.0/16</code>, <code>10.63.0.0/16</code>, <code>10.64.0.0/16</code>, <code>10.65.0.0/16</code></td></tr>
        <tr><td>Its host's own addresses</td><td></td></tr>
        <tr><td>Loopback and link-local</td><td><code>127.0.0.0/8</code>, <code>::1</code>, <code>169.254.0.0/16</code>, <code>fe80::/10</code></td></tr>
        <tr><td>This network, multicast, reserved</td><td><code>0.0.0.0/8</code>, <code>224.0.0.0/4</code>, <code>240.0.0.0/4</code>, <code>ff00::/8</code></td></tr>
      </table></div>
      <p>One link-local address is the exception: <code>169.254.42.1</code>, the silo's own host, for its secrets,
      signatures and panes. Silos reach each other only through a port's <code>allowFrom</code>
      (<a href="#/use/networking">Three ways in</a>).</p>

      <h2 id="policy"><span class="step">2</span>Write a policy</h2>
      <p>Save this as <code>agent-egress.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: EgressPolicy
<span class="k">metadata</span>: { name: agent, namespace: shop }
<span class="k">spec</span>:
  <span class="hl">siloSelector: { app: agent }</span>                   <span class="cm"># {}: every silo of the namespace</span>
  egress:
    - { to: api.example.com }                      <span class="cm"># a name: TLS on 443</span>
    - { to: "203.0.113.0/24", ports: ["5432"] }    <span class="cm"># an address range, one port</span></pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Means</th><th>Default</th></tr>
        <tr><td><code>siloSelector</code></td><td>The silos of this namespace carrying every one of these labels. <code>{}</code> or left out: every silo of the namespace</td><td>Every silo</td></tr>
        <tr><td><code>egress[].to</code></td><td>A host name (<code>api.example.com</code>, <code>*.example.com</code>), an address, or a range in CIDR form, IPv4 or IPv6</td><td></td></tr>
        <tr><td><code>egress[].ports</code></td><td><code>"443"</code>, <code>"30000-30100"</code></td><td>Every port for an address, <code>443</code> for a name</td></tr>
        <tr><td><code>egress[].protocols</code></td><td><code>tcp</code>, <code>udp</code>. A name takes TCP only</td><td><code>tcp</code></td></tr>
        <tr><td><code>egress</code> left empty</td><td>The selected silos reach nothing outside the cluster</td><td></td></tr>
      </table></div>
      <p>A name opens TLS only: the host's egress gate checks the name the client asks for, so a name never opens more
      than itself. An address or range opens raw TCP or UDP, through the host's firewall. Several policies that select
      the same silo add up. A policy selects silos of its own namespace only.</p>

      <h2 id="watch"><span class="step">3</span>Watch it close</h2>
      ${labHTML('lab-egress', 'Open, then only what the policy lists', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The policy selected the silo by its label, so the silo went from reaching anything to reaching only
      <code>api.example.com</code>. The silo's spec didn't change. Its own <code>proxy</code> and <code>intercept</code>
      hosts stay reachable whatever the policies say. A silo that policies select and that they open nothing for gets
      no names from outside the cluster either; names in the cluster still answer.</p></div>

      <h2 id="who"><span class="step">4</span>Who may write one</h2>
      <p>Every built-in role reads EgressPolicies. Only <code>cluster-admin</code> writes them, or someone given a role
      on <code>egresspolicies</code> explicitly: the namespace's <code>admin</code> and <code>editor</code> don't. So
      whoever runs silos in a namespace can't widen where they go.</p>

      <div class="callout warn"><strong class="t">OpenShell is closed by default</strong>
      <p>An OpenShell sandbox reaches only what its policy lists. One no EgressPolicy selects reaches nothing outside but
      its <code>openshellPolicies</code>' endpoints. Its rules must name single addresses or names, with ports, at most
      16 per rule, and no UDP; anything else is refused when you apply it, saying which rule. An
      <a href="#/use/runtimes">OpenShellPolicy</a> adds what an EgressPolicy can't say: a path, read-only access, which
      programs.</p></div>

      <p>You used an internal IP, an external IP and a silo IP in the last lesson. The next one says exactly what each
      is, and what a <code>.kevaso</code> name answers: <a href="#/use/model">Addresses, ports and names</a>.</p>`
    return runLab(root, 'lab-egress', beats)
  },
}
