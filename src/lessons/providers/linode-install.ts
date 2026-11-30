import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="A cluster admin stores the Linode token as a secret in kevaso-system and applies the linode Provider. A worker runs its controller side, which alone gets the token and calls the Linode API, and every worker runs its node side. The controller side then recognises the worker as a Linode.">
  <g class="box" id="you"><rect x="14" y="30" width="150" height="64" rx="12"/></g>
  <text x="89" y="58" text-anchor="middle" class="label">your computer</text>
  <text x="89" y="78" text-anchor="middle" class="sub">kvo</text>
  <path class="wire" id="w-you" d="M164 62 L200 62"/>
  <g class="box" id="cp"><rect x="200" y="14" width="300" height="122" rx="12"/></g>
  <text x="214" y="36" class="sub">control plane</text>
  <g class="box ghost" id="sec"><rect x="214" y="46" width="130" height="78" rx="10"/></g>
  <text x="279" y="68" text-anchor="middle" class="sub">Secret</text>
  <text x="279" y="90" text-anchor="middle" class="label">linode</text>
  <text x="279" y="110" text-anchor="middle" class="tiny">key: token</text>
  <g class="box ghost" id="prov"><rect x="356" y="46" width="130" height="78" rx="10"/></g>
  <text x="421" y="68" text-anchor="middle" class="sub">Provider</text>
  <text x="421" y="90" text-anchor="middle" class="label">linode</text>
  <text x="421" y="110" text-anchor="middle" class="tiny" id="pt"></text>
  <path class="wire" id="w-down" d="M421 124 L421 156"/>
  <g class="box" id="api"><rect x="540" y="14" width="166" height="122" rx="12"/></g>
  <text x="623" y="80" text-anchor="middle" class="label">Linode API</text>
  <path class="wire" id="w-api" d="M623 156 L623 136"/>
  <g class="box" id="host"><rect x="14" y="156" width="692" height="80" rx="12"/></g>
  <text x="28" y="180" class="sub">worker hv2</text>
  <text x="28" y="204" class="tiny" id="hs"></text>
  <text x="28" y="224" class="tiny" id="hp">Provider: not recognised yet</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Store the token as a Secret in kevaso-system, under the key token.',
    cmd: 'kvo create secret linode -n kevaso-system --from-file token=linode-token.txt',
    out: ['ok:secret/linode created (version 1, key token)'],
    draw: (s) => {
      on(s, '#you', '#w-you', '#cp')
      cls(s, '#sec', 'on', 'ghost')
    },
  },
  {
    say: 'Apply the Provider. Its secretRef names the token\'s Secret, and only its controller side will get it.',
    cmd: 'kvo apply -f kevaso-provider-linode/bin/provider.yaml',
    out: ['ok:provider/linode created'],
    draw: (s) => {
      cls(s, '#prov', 'on', 'ghost')
      text(s, '#pt', 'secretRef: linode')
    },
  },
  {
    say: 'kevasod on each worker fetches the binary and checks its sha256. One worker runs the controller side, every worker the node side.',
    draw: (s) => {
      on(s, '#w-down', '#host')
      text(s, '#hs', 'controller side (has the token) · node side (has nothing)')
    },
  },
  {
    say: 'Add the class for Block Storage. It names no secret: the token is the Provider\'s.',
    cmd: 'kvo apply -f kevaso-provider-linode/examples/storageclass.yaml',
    out: ['ok:storageclass/linode-block created'],
  },
  {
    say: 'The controller side calls Linode and recognises each worker that is a Linode, by its IP.',
    cmd: 'kvo describe host hv2',
    out: [
      'Internal IP:        192.168.130.10 (the provider\'s private address)',
      'External IP:        198.51.100.20',
      'Provider:           linode (#12345678 in ca-central, private 192.168.130.10)',
    ],
    draw: (s) => {
      on(s, '#w-api', '#api')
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
      reserved IPs and Linode DNS. You give it one API token, and only its controller side gets it.</p>
      <p><span class="who">runs as <b>a cluster admin</b> · <code>kvo</code></span></p>

      <h2 id="before"><span class="step">1</span>Before you start</h2>
      <ul>
        <li>Linode workers with <code>--runtime docker</code>. Linode machines have no KVM, so their silos are containers.</li>
        <li>Each Linode worker has a <strong>private IPv4</strong>. Add it in Cloud Manager, then reboot the Linode.
        NodeBalancers reach the workers over it.</li>
        <li>Each worker installed with its public address as <code>--external-ip</code>, and no
        <code>--internal-ip</code>: <code>bin/kvoadm worker install --host hv2=root@198.51.100.20 --kevasod bin/kevasod-linux-amd64 --runtime docker --external-ip 198.51.100.20</code>.
        The Linode's private address then becomes the host's internal IP.</li>
        <li>An <strong>API token</strong> from Cloud Manager, saved in a file only you can read.</li>
      </ul>
      <div class="table"><table>
        <tr><th>Token scope (read/write)</th><th>Needed for</th></tr>
        <tr><td>Linodes, IPs, Volumes</td><td>Always</td></tr>
        <tr><td>NodeBalancers</td><td>Services of <code>type: LoadBalancer</code></td></tr>
        <tr><td>Domains</td><td>DNS records</td></tr>
      </table></div>

      <h2 id="build"><span class="step">2</span>Build it and serve it</h2>
      <p>The hosts fetch the binaries from a URL. Build them, serve <code>bin/</code> where every worker can reach it,
      and write the Provider with that URL and the binaries' sha256s:</p>
      <pre>git clone https://github.com/dlebee/kevaso-provider-linode
cd kevaso-provider-linode
make provider BASE_URL=https://downloads.example.com/linode</pre>
      <p>That writes <code>bin/provider.yaml</code>. Set <code>config.region</code> in it to your workers' Linode
      region first:</p>
      <pre><span class="k">spec</span>:
  drivers: [khi, klbi, kai, ksi, kdi]
  <span class="hl">secretRef: { name: linode }</span>          <span class="cm"># the token: controller side only</span>
  devicePrefixes: [/dev/disk/by-id/scsi-0Linode_Volume_]
  config:
    <span class="hl">region: ca-central</span>                 <span class="cm"># picks the BGP route servers</span>
  nodeSide: { <span class="hl">runtime: process</span>, sources: [ … ] }
  controllerSide: { placement: { on: workers }, <span class="hl">runtime: process</span>, sources: [ … ] }</pre>

      <h2 id="install"><span class="step">3</span>Apply it and look at a host</h2>
      ${labHTML('lab-linode-install', 'A token, a Provider, a recognised worker', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Neither side asks for anything beyond the default unit. The controller side reads the token as the
      systemd credential <code>token</code>, so it is never on a command line, and it talks only HTTPS to the Linode
      API. The node side announces shared IPs over BGP and holds nothing.</p></div>

      <h2 id="config"><span class="step">4</span>Its config</h2>
      <div class="table"><table>
        <tr><th>Key</th><th>Side</th><th>Means</th></tr>
        <tr><td><code>tags</code></td><td>controller</td><td>Comma-separated tags for everything it creates, besides <code>kevaso</code></td></tr>
        <tr><td><code>labelPrefix</code></td><td>controller</td><td>Replaces <code>kvo-</code> at the start of its volumes' and NodeBalancers' labels</td></tr>
        <tr><td><code>region</code></td><td>node</td><td>The workers' Linode region, which picks the BGP route servers</td></tr>
        <tr><td><code>dcid</code></td><td>node</td><td>The route servers' BGP data-center ID, instead of <code>region</code></td></tr>
      </table></div>
      <p>An unknown key is refused. To replace the token, set the Secret again; the controller side restarts with it:</p>
      <pre>kvo secret set linode -n kevaso-system --from-file token=linode-token.txt</pre>

      <div class="callout warn"><strong class="t">Keep devicePrefixes</strong>
      <p><code>spec.devicePrefixes</code> says where its volumes' devices appear. kevasod refuses any device the
      driver names outside them. Leave it as <code>provider.yaml</code> has it.</p></div>

      <div class="callout warn"><strong class="t">Don't delete the Provider while it's in use</strong>
      <p><code>kvo delete provider linode</code> is refused only while a StorageClass names it. Deleting it while
      NodeBalancers, reserved IPs or DNS records are in use deletes nothing at Linode, and the objects using them get stuck:</p>
      <ul>
        <li>A load balancer says <code>no provider named linode makes balancers</code>, and deleting its silo or Service
        waits with <code>removing balancer … needs the provider named linode</code>.</li>
        <li>Deleting an <code>IP</code> waits with <code>releasing ADDR needs the provider named linode</code>.</li>
        <li>An Ingress's DNS says <code>no provider serves DNS provider linode</code>, and its records stay.</li>
      </ul>
      <p>Applying the Provider again, with the same name, unsticks all of it: the waiting deletes then go through.</p></div>

      <p>Next: <a href="#/providers/linode-volumes">volumes</a>.</p>`
    return runLab(root, 'lab-linode-install', beats)
  },
}
