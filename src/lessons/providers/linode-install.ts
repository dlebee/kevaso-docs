import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="The administrator stores the Linode token as a cluster secret on the control plane, installs the linode plugin there, and the plugin then recognises the Linode worker through the Linode API.">
  <g class="box" id="you"><rect x="14" y="20" width="150" height="64" rx="12"/></g>
  <text x="89" y="48" text-anchor="middle" class="label">your computer</text>
  <text x="89" y="68" text-anchor="middle" class="sub">kvoadm</text>
  <path class="wire" id="w1" d="M164 52 C 195 52 190 84 220 84"/>
  <g class="box" id="cp"><rect x="220" y="14" width="300" height="140" rx="12"/></g>
  <text x="236" y="38" class="sub">control plane</text>
  <g class="box ghost" id="sec"><rect x="234" y="52" width="128" height="88" rx="10"/></g>
  <text x="298" y="78" text-anchor="middle" class="sub">clustersecret</text>
  <text x="298" y="100" text-anchor="middle" class="label">linode</text>
  <text x="298" y="120" text-anchor="middle" class="tiny" id="sect">key: token</text>
  <path class="wire" id="w2" d="M362 96 L378 96"/>
  <g class="box ghost" id="plug"><rect x="378" y="52" width="128" height="88" rx="10"/></g>
  <text x="442" y="78" text-anchor="middle" class="sub">plugin</text>
  <text x="442" y="100" text-anchor="middle" class="label">linode</text>
  <text x="442" y="120" text-anchor="middle" class="tiny">controller side</text>
  <path class="wire" id="w3" d="M506 96 C 540 96 540 75 570 75"/>
  <g class="box" id="api"><rect x="570" y="40" width="136" height="70" rx="12"/></g>
  <text x="638" y="80" text-anchor="middle" class="label">Linode API</text>
  <path class="wire" id="w4" d="M370 154 L370 172"/>
  <g class="box" id="host"><rect x="220" y="172" width="486" height="56" rx="12"/></g>
  <text x="236" y="194" class="sub">worker hv2</text>
  <text x="236" y="214" class="tiny" id="hp">Provider: not recognised yet</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Store the token as a cluster secret. The plugin reads the key token of the cluster secret linode.',
    cmd: 'bin/kvoadm kvo create clustersecret linode --from-file token=linode-token.txt',
    admin: true,
    draw: (s) => {
      on(s, '#you', '#w1', '#cp')
      cls(s, '#sec', 'warn', 'ghost')
    },
  },
  {
    say: 'Allow one account to read it: plugin-linode, the controller side. The node side is not bound, so no worker gets the token.',
    cmd: 'bin/kvoadm kvo apply -f linode-secrets.yaml',
    admin: true,
    out: ['ok:clusterrole/linode-secrets created', 'ok:clusterrolebinding/linode-secrets created'],
    draw: (s) => cls(s, '#sec', 'on', 'warn'),
  },
  {
    say: 'Install the plugin on the control plane. kvoadm signs the program and records the secret by name. It does not copy the token.',
    cmd: 'bin/kvoadm plugin install root@203.0.113.10 --name linode --binary kevaso-provider-linode/bin/kevaso-provider-linode-linux-amd64 --manifest kevaso-provider-linode/kevaso-plugin.json --cluster-secret linode',
    admin: true,
    out: [
      '→ plugin linode, controller side:',
      '    runs as its own dynamic user',
      '    no capabilities',
      '    volume devices: only under /dev/disk/by-id/scsi-0Linode_Volume_ (kevasod refuses any other device it answers)',
      '→ bind a ClusterRole to service account plugin-linode in namespace kevaso-system',
      '→ kevaso-plugin-linode installed (signature verified on the host)',
      '→ cluster secrets linode recorded (kevasod writes each value, root only; the plugin reads it through systemd)',
      '→ plugin linode recorded; kevasod writes its cluster secrets and starts kevaso-plugin-linode.service',
    ],
    draw: (s) => {
      cls(s, '#plug', 'on', 'ghost')
      on(s, '#w2', '#w3', '#api')
    },
    hold: 2600,
  },
  {
    say: 'Within a few seconds the plugin recognises each worker that is a Linode, by its IP. The host shows the Linode and its region.',
    cmd: 'bin/kvoadm kvo describe host hv2',
    admin: true,
    out: [
      'Internal IP:  192.168.130.10 (the provider\'s private address)',
      'External IP:  198.51.100.20',
      'Region:       ca-central',
      'Provider:     linode (#12345678 in ca-central, private 192.168.130.10)',
    ],
    draw: (s) => {
      on(s, '#w4', '#host')
      text(s, '#hp', 'Provider: linode (#12345678 in ca-central, private 192.168.130.10)')
    },
    hold: 3200,
  },
]

export const linodeInstall: Lesson = {
  id: 'providers/linode-install',
  title: 'Install the provider',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · Linode</span>
      <h1>Install the <span class="grad">Linode</span> provider</h1>
      <p class="lead">The Linode provider lets silos on your Linode workers use NodeBalancers, Block Storage volumes,
      reserved IPs and Linode DNS. You give it one API token, and the token stays on the control plane.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="before"><span class="step">1</span>Before you start</h2>
      <ul>
        <li>Linode workers added with <code>--runtime docker</code>. Linode machines have no KVM, so their silos are containers.</li>
        <li>Each Linode worker has a <strong>private IPv4</strong>. Add it in Cloud Manager, then reboot the Linode.
        NodeBalancers reach the workers over it.</li>
        <li>Add each worker with its public address as <code>--external-ip</code>. The provider then uses the Linode's
        private address as the host's internal IP.</li>
        <li>An <strong>API token</strong> from Cloud Manager, saved in a file only you can read.</li>
      </ul>
      <div class="table"><table>
        <tr><th>Token scope (read/write)</th><th>Needed for</th></tr>
        <tr><td>Linodes, IPs, Volumes</td><td>Always</td></tr>
        <tr><td>NodeBalancers</td><td>Services of <code>type: LoadBalancer</code></td></tr>
        <tr><td>Domains</td><td>DNS records</td></tr>
      </table></div>
      <p>Without a scope, what needs it fails with Linode's <code>401</code>, shown on the silo or the Ingress.</p>

      <h2 id="build"><span class="step">2</span>Build it and allow the secret</h2>
      <pre>git clone https://github.com/dlebee/kevaso-provider-linode
make -C kevaso-provider-linode build
chmod 600 linode-token.txt</pre>
      <p>Save this as <code>linode-secrets.yaml</code>. <code>resourceNames</code> lists exactly this secret.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: ClusterRole
<span class="k">metadata</span>: { name: linode-secrets }
<span class="k">rules</span>:
  - verbs: [get]
    resources: [clustersecrets/value]
    <span class="hl">resourceNames: [linode]</span>
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: ClusterRoleBinding
<span class="k">metadata</span>: { name: linode-secrets }
<span class="k">roleRef</span>: { kind: ClusterRole, name: linode-secrets }
<span class="k">subjects</span>:
  - { kind: ServiceAccount, <span class="hl">name: plugin-linode</span>, namespace: kevaso-system }</pre>

      <h2 id="install"><span class="step">3</span>Install it and look at a host</h2>
      ${labHTML('lab-linode-install', 'A token, a plugin, a recognised worker', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Install created the service account <code>plugin-linode</code> and recorded the secret's name. The control
      plane fetched the token and keeps a copy only root can read. The plugin reads it as <code>linode_token</code>
      from its credential directory, so the value is never on a command line. Workers were not given the name.</p></div>

      <h2 id="after"><span class="step">4</span>Later</h2>
      <div class="table"><table>
        <tr><th>To</th><th>Run</th></tr>
        <tr><td>Replace the token</td><td><code>bin/kvoadm kvo set clustersecret linode --from-file token=linode-token.txt</code></td></tr>
        <tr><td>Remove the plugin from the control plane</td><td><code>bin/kvoadm plugin remove root@203.0.113.10 --name linode</code></td></tr>
        <tr><td>Delete the token</td><td><code>bin/kvoadm kvo delete clustersecret linode</code></td></tr>
      </table></div>
      <p>After a new token, the control plane writes the new copy and restarts the plugin. The same bytes again leave
      it running. To read another cluster secret or key, name it in the plugin's config as
      <code>tokenSecret: { "name": …, "key": … }</code>.</p>

      <div class="callout warn"><strong class="t">Pass the manifest</strong>
      <p>The provider's <code>kevaso-plugin.json</code> says where its volumes' devices appear:
      <code>/dev/disk/by-id/scsi-0Linode_Volume_</code>. kevasod refuses any other device the plugin answers. Installed
      without <code>--manifest</code>, the plugin can attach no volume, and the refusal says to install it again with
      one.</p></div>

      <p>The plugin also has a node side, without a token or privileges. Only
      <a href="#/providers/linode-ip">an IP that follows the silo</a> needs it. Next:
      <a href="#/providers/linode-volumes">volumes</a>.</p>`
    return runLab(root, 'lab-linode-install', beats)
  },
}
