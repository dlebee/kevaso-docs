import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A cluster secret, a role that names it and the plugin's service account are made in the API; kvoadm installs the signed plugin on the control-plane host, where kevasod fetches the secret as that account and hands it to the sandboxed plugin.">
  <text x="14" y="20" class="sub">in the API</text>
  <g class="box ghost" id="sec"><rect x="14" y="30" width="200" height="56" rx="12"/></g>
  <text x="114" y="54" text-anchor="middle" class="label hide" id="sec-t">ClusterSecret cloud</text>
  <text x="114" y="72" text-anchor="middle" class="tiny hide" id="sec-s">key: token</text>
  <path class="wire hide" id="reads" d="M114 100 L114 86"/>
  <g class="box ghost" id="role"><rect x="14" y="100" width="200" height="56" rx="12"/></g>
  <text x="114" y="124" text-anchor="middle" class="label hide" id="role-t">role cloud-secrets</text>
  <text x="114" y="142" text-anchor="middle" class="tiny hide" id="role-s">get clustersecrets/value</text>
  <path class="wire hide" id="bound" d="M114 170 L114 156"/>
  <g class="box ghost" id="sa"><rect x="14" y="170" width="200" height="56" rx="12"/></g>
  <text x="114" y="194" text-anchor="middle" class="label hide" id="sa-t">plugin-cloud</text>
  <text x="114" y="212" text-anchor="middle" class="tiny hide" id="sa-s">service account</text>
  <path class="wire hide" id="fetch" d="M214 58 L316 96"/>
  <g class="box" id="host"><rect x="300" y="30" width="406" height="196" rx="14"/></g>
  <text x="316" y="54" class="sub">control-plane host</text>
  <g class="box" id="kd"><rect x="316" y="70" width="170" height="70" rx="10"/></g>
  <text x="401" y="100" text-anchor="middle" class="label">kevasod</text>
  <text x="401" y="122" text-anchor="middle" class="tiny hide" id="kd-t">reads as plugin-cloud</text>
  <path class="wire hide" id="hands" d="M486 105 L520 105"/>
  <g class="box ghost" id="plug"><rect x="520" y="70" width="170" height="140" rx="10"/></g>
  <text x="605" y="100" text-anchor="middle" class="label hide" id="plug-t">plugin cloud</text>
  <text x="605" y="122" text-anchor="middle" class="tiny hide" id="plug-v">signature verified</text>
  <text x="605" y="146" text-anchor="middle" class="tiny hide" id="plug-c">gets cloud_token</text>
  <text x="605" y="170" text-anchor="middle" class="tiny hide" id="plug-u">throwaway user</text>
  <text x="605" y="188" text-anchor="middle" class="tiny hide" id="plug-r">read-only system</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: "Store the provider's token as a cluster secret. The file stays on your computer.",
    cmd: 'bin/kvoadm kvo create clustersecret cloud --from-file token=cloud-token.txt',
    admin: true,
    out: ['ok:clustersecret/cloud created (version 1, key token)'],
    draw: (s) => show(s, '#sec', '#sec-t', '#sec-s'),
  },
  {
    say: "Allow the plugin's service account to read that one name, and no other.",
    cmd: 'bin/kvoadm kvo apply -f cloud-secrets.yaml',
    admin: true,
    out: ['ok:clusterrole/cloud-secrets created', 'ok:clusterrolebinding/cloud-secrets created'],
    draw: (s) => {
      show(s, '#role', '#role-t', '#role-s')
      cls(s, '#reads', 'on', 'hide')
    },
  },
  {
    say: 'Install. kvoadm signs the program, and the host checks the signature before it installs it.',
    cmd: 'bin/kvoadm plugin install root@203.0.113.10 --name cloud --binary ./kevaso-provider-cloud-linux-amd64 --cluster-secret cloud',
    admin: true,
    out: [
      '→ bind a ClusterRole to service account plugin-cloud in namespace kevaso-system',
      'ok:→ kevaso-plugin-cloud installed (signature verified on the host)',
      '→ cluster secrets cloud recorded (kevasod writes each value, root only; the plugin reads it through systemd)',
      '→ plugin cloud recorded; kevasod writes its cluster secrets and starts kevaso-plugin-cloud.service',
    ],
    draw: (s) => {
      show(s, '#sa', '#sa-t', '#sa-s')
      cls(s, '#bound', 'on', 'hide')
      on(s, '#host')
      cls(s, '#plug', 'warn', 'ghost')
      cls(s, '#plug-t, #plug-v', '', 'hide')
    },
    hold: 2600,
  },
  {
    say: 'It records the name and does not copy the file. kevasod on the host fetches the keys, as plugin-cloud.',
    draw: (s) => {
      off(s, '#reads', '#bound')
      cls(s, '#fetch', 'on', 'hide')
      on(s, '#kd')
      cls(s, '#kd-t', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'systemd gives the plugin each key as a credential named NAME_KEY: here cloud_token.',
    draw: (s) => {
      off(s, '#fetch')
      cls(s, '#hands', 'on', 'hide')
      cls(s, '#plug', 'on', 'warn')
      cls(s, '#plug-c', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'Without a manifest the plugin runs as a throwaway user: no privileges, no devices, a read-only system.',
    draw: (s) => cls(s, '#plug-u, #plug-r', '', 'hide'),
    hold: 2800,
  },
]

export const plugins: Lesson = {
  id: 'admin/plugins',
  title: 'Plugins',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Extend</span>
      <h1><span class="grad">Plugins</span></h1>
      <p class="lead">A plugin adds to Kevaso from outside. <code>kvoadm plugin</code> installs it, and a plugin never
      gets more than it shows you first.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="table"><table>
        <tr><th>Sort</th><th>Adds</th></tr>
        <tr><td><strong>Provider plugin</strong></td><td>A cloud or a storage system: load balancers, addresses, block volumes, a shared file system, DNS</td></tr>
        <tr><td><strong>Plugin operator</strong></td><td>New kinds, their policies, and a controller that acts on them</td></tr>
      </table></div>

      <h2 id="provider"><span class="step">1</span>Install a provider plugin</h2>
      <p>The example is a provider named <code>cloud</code>. It needs one API token. Save this as
      <code>cloud-secrets.yaml</code>: <code>resourceNames</code> lists exactly this plugin's secrets.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: ClusterRole
<span class="k">metadata</span>: { name: cloud-secrets }
<span class="k">rules</span>:
  - <span class="k">verbs</span>: [get]
    <span class="k">resources</span>: [clustersecrets/value]
    <span class="hl">resourceNames</span>: [cloud]
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: ClusterRoleBinding
<span class="k">metadata</span>: { name: cloud-secrets }
<span class="k">roleRef</span>: { kind: ClusterRole, name: cloud-secrets }
<span class="k">subjects</span>:
  - { kind: ServiceAccount, name: <span class="hl">plugin-cloud</span>, namespace: kevaso-system }</pre>
      ${labHTML('lab-plugin', 'A provider plugin and the one secret it may read', svg, beats)}

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--name NAME</code></td><td>What to call it (lower case, digits and <code>-</code>)</td></tr>
        <tr><td><code>--binary FILE</code></td><td>The plugin's program, built for the host</td></tr>
        <tr><td><code>--cluster-secret NAME</code></td><td>A cluster secret this side loads, every key of it. Repeat for each name</td></tr>
        <tr><td><code>--config FILE</code></td><td>Its settings (not secret)</td></tr>
        <tr><td><code>--side controller|node</code></td><td><code>controller</code> on a control plane (default), <code>node</code> on a worker</td></tr>
        <tr><td><code>--manifest FILE</code></td><td>What the plugin needs from the host</td></tr>
        <tr><td><code>--yes</code></td><td>Grant the privileges the manifest asks for</td></tr>
      </table></div>
      <p>Each side has its own service account: <code>plugin-NAME</code> for the controller side and
      <code>plugin-NAME-node</code> for the node side. Bind a secret to the side that uses it. A worker only ever
      fetches for the node side.</p>

      <h2 id="manifest"><span class="step">2</span>When a plugin asks for more</h2>
      <p>A plugin that mounts file systems can't live in the small default. Its package carries a
      <strong>manifest</strong>, <code>kevaso-plugin.json</code>, that says what each side needs:
      <code>root</code>, <code>capabilities</code>, <code>devices</code>, <code>hostMounts</code>,
      <code>writePaths</code>. <code>kvoadm</code> shows what you'd grant and stops until you add
      <code>--yes</code>. A manifest that names something <code>kvoadm</code> doesn't know is refused.</p>

      <h2 id="operator"><span class="step">3</span>Plugin operators</h2>
      <p>An operator brings kinds of its own and a controller for them. You install it from a
      <strong>package</strong>: a folder with <code>plugin.yaml</code>, the kinds, policies and roles, and the
      controller program.</p>
      <pre>bin/kvoadm plugin install root@203.0.113.10 --package ./sessions</pre>
      <p>It prints every rule the controller will have, and installs only when you type <code>yes</code>.
      <code>kvoadm</code> checks the package before it writes anything:</p>
      <div class="cards">
        <div class="card"><h4>Policies stay home</h4><p>They reach only the package's own kinds. Never a built-in kind, never <code>*</code>.</p></div>
        <div class="card"><h4>Roles are small</h4><p>Never <code>*</code>, never RBAC, never reading secret values. The controller is never <code>cluster-admin</code>.</p></div>
        <div class="card"><h4>Names say whose</h4><p>Policies and roles are named <code>PLUGIN-…</code>.</p></div>
      </div>
      <p><code>bin/kvoadm plugin list</code> shows each operator, its kinds and whether its controller runs.
      <code>bin/kvoadm plugin uninstall NAME</code> removes one.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The token went into the API once. Only the account <code>plugin-cloud</code> may read it, and the plugin got
      it through systemd, in a sandbox with nothing else.</p></div>

      <div class="callout warn"><strong class="t">What goes wrong</strong>
      <p>A role rule with no <code>resourceNames</code> grants no secret. Uninstalling an operator is refused while
      objects of its kinds exist, unless you add <code>--force</code>. A plugin built for another release is refused
      when <code>kevasod</code> connects to it: rebuild it against this release's SDK.</p></div>

      <p>Real providers, with their secrets and manifests, are in the Providers part. Next, a kind of your own:
      <a href="#/admin/kinds">Your own kinds</a>.</p>`
    return runLab(root, 'lab-plugin', beats)
  },
}
