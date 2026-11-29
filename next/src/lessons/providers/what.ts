import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="The control plane has two plugins plugged into it, linode and juicefs. The linode plugin talks to the Linode API. The juicefs plugin, and its node side on a worker, talk to a bucket and a metadata database.">
  <g class="box" id="cp"><rect x="14" y="14" width="330" height="150" rx="12"/></g>
  <text x="28" y="48" class="label">control plane</text>
  <text x="28" y="68" class="sub">kevasod</text>
  <text x="28" y="118" class="tiny">one socket</text>
  <text x="28" y="134" class="tiny">per plugin</text>
  <g class="box ghost" id="p1"><rect x="170" y="26" width="160" height="56" rx="10"/></g>
  <text x="250" y="50" text-anchor="middle" class="label">linode</text>
  <text x="250" y="68" text-anchor="middle" class="tiny">controller side</text>
  <g class="box ghost" id="p2"><rect x="170" y="94" width="160" height="56" rx="10"/></g>
  <text x="250" y="118" text-anchor="middle" class="label">juicefs</text>
  <text x="250" y="136" text-anchor="middle" class="tiny">controller side</text>
  <g class="box" id="w"><rect x="14" y="176" width="330" height="62" rx="12"/></g>
  <text x="28" y="200" class="sub">worker hv2</text>
  <text x="28" y="224" class="tiny" id="wt"></text>
  <g class="box ghost" id="n2"><rect x="170" y="184" width="160" height="46" rx="10"/></g>
  <text x="250" y="204" text-anchor="middle" class="label">juicefs</text>
  <text x="250" y="220" text-anchor="middle" class="tiny">node side</text>
  <path class="wire" id="wa" d="M330 54 C 400 54 400 65 470 65"/>
  <path class="wire" id="wb" d="M330 122 C 400 122 400 170 470 170"/>
  <path class="wire" id="wc" d="M330 207 C 400 207 400 195 470 195"/>
  <g class="box" id="api"><rect x="470" y="30" width="236" height="70" rx="12"/></g>
  <text x="588" y="60" text-anchor="middle" class="label">Linode API</text>
  <text x="588" y="80" text-anchor="middle" class="tiny">NodeBalancers, volumes, IPs, DNS</text>
  <g class="box" id="fs"><rect x="470" y="140" width="236" height="80" rx="12"/></g>
  <text x="588" y="174" text-anchor="middle" class="label">JuiceFS</text>
  <text x="588" y="194" text-anchor="middle" class="tiny">a bucket and a metadata database</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Core runs silos by itself and knows no cloud. Each provider is a separate program that plugs into it.',
    draw: (s) => on(s, '#cp', '#w'),
    hold: 2200,
  },
  {
    say: 'Install the Linode provider on the control plane. It holds the API token and calls Linode for kevasod.',
    cmd: 'bin/kvoadm plugin install root@203.0.113.10 --name linode --binary kevaso-provider-linode/bin/kevaso-provider-linode-linux-amd64 --manifest kevaso-provider-linode/kevaso-plugin.json --cluster-secret linode',
    admin: true,
    out: [
      '→ kevaso-plugin-linode installed (signature verified on the host)',
      '→ plugin linode recorded; kevasod writes its cluster secrets and starts kevaso-plugin-linode.service',
    ],
    draw: (s) => {
      cls(s, '#p1', 'on', 'ghost')
      on(s, '#wa', '#api')
    },
  },
  {
    say: 'A second provider sits beside the first. The controller side of JuiceFS creates and deletes volumes.',
    cmd: 'bin/kvoadm plugin install root@203.0.113.10 --name juicefs --binary kevaso-provider-juicefs/bin/kevaso-provider-juicefs-linux-amd64 --manifest kevaso-provider-juicefs/kevaso-plugin.json --yes --config juicefs.json --cluster-secret juicefs',
    admin: true,
    out: [
      '→ kevaso-plugin-juicefs installed (signature verified on the host)',
      '→ plugin juicefs recorded; kevasod writes its cluster secrets and starts kevaso-plugin-juicefs.service',
    ],
    draw: (s) => {
      cls(s, '#p2', 'on', 'ghost')
      on(s, '#wb', '#fs')
    },
  },
  {
    say: 'Some providers also work on the workers. The node side of JuiceFS mounts a volume where the silo runs.',
    cmd: 'bin/kvoadm plugin install root@203.0.113.20 --name juicefs --side node --binary kevaso-provider-juicefs/bin/kevaso-provider-juicefs-linux-amd64 --manifest kevaso-provider-juicefs/kevaso-plugin.json --yes --config juicefs.json --cluster-secret juicefs',
    admin: true,
    out: [
      '→ kevaso-plugin-juicefs installed (signature verified on the host)',
      '→ plugin juicefs recorded; kevasod writes its cluster secrets and starts kevaso-plugin-juicefs-node.service',
    ],
    draw: (s) => {
      cls(s, '#n2', 'on', 'ghost')
      on(s, '#wc')
    },
  },
  {
    say: 'People keep using plain kvo. A silo names a storage class or a provider, and core asks the plugin that serves it.',
    cmd: 'kvo apply -f db-1.yaml',
    out: ['ok:silo/db-1 created'],
    draw: (s) => text(s, '#wt', 'silo db-1'),
    hold: 3000,
  },
]

export const providersWhat: Lesson = {
  id: 'providers/what',
  title: 'What a provider is',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · How providers fit</span>
      <h1>What a <span class="grad">provider</span> is</h1>
      <p class="lead">A <strong>provider</strong> is a plugin that adds what one cloud or one storage system offers:
      volumes, load balancers, addresses and DNS. Core stays the same, and you install only the providers you use.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      ${labHTML('lab-what', 'Core, and two providers plugged in', svg, beats)}

      <h2 id="adds"><span class="step">1</span>What a provider adds</h2>
      <div class="table"><table>
        <tr><th>It adds</th><th>A person asks for it with</th><th>Example</th></tr>
        <tr><td>Volumes</td><td>A storage class: <code>volumes: [{ class: … }]</code></td><td><code>linode-block</code>, <code>juicefs</code></td></tr>
        <tr><td>Load balancers</td><td><code>type: LoadBalancer</code> with <code>loadBalancer: { provider: … }</code></td><td>A Linode NodeBalancer</td></tr>
        <tr><td>Addresses</td><td>An IP of <code>type: Provider</code></td><td>A reserved IPv4 on Linode</td></tr>
        <tr><td>DNS</td><td><code>dns: { provider: … }</code> on an IngressClass</td><td>Records in Linode DNS</td></tr>
      </table></div>
      <p>A provider serves some of these, not always all four. JuiceFS only adds a storage class.</p>

      <h2 id="sides"><span class="step">2</span>One program, two sides</h2>
      <p>The same command installs both sides. <code>--side</code> picks one.</p>
      <div class="table"><table>
        <tr><th>Side</th><th>Runs on</th><th>Its service account in <code>kevaso-system</code></th><th>Example</th></tr>
        <tr><td><code>controller</code> (the default)</td><td>The control plane</td><td><code>plugin-NAME</code></td><td>Calls the cloud's API</td></tr>
        <tr><td><code>node</code></td><td>Workers</td><td><code>plugin-NAME-node</code></td><td>Mounts a volume, announces an address</td></tr>
      </table></div>
      <p>A provider's secrets are a <strong>cluster secret</strong>. A host fetches it for a side only when that side's
      account may read it. So an API token bound to <code>plugin-NAME</code> alone never reaches a worker.</p>

      <h2 id="small"><span class="step">3</span>A plugin gets only what it shows you</h2>
      <p>By default a plugin runs as its own throwaway user, with no privileges, no devices and a read-only system.
      A plugin that needs more says so in a <strong>manifest</strong>, a file named <code>kevaso-plugin.json</code> in
      its package. <code>kvoadm</code> prints what the manifest asks for and stops unless you pass <code>--yes</code>.</p>
      <div class="table"><table>
        <tr><th>A call to a plugin</th><th>Deadline</th></tr>
        <tr><td>A question: what the plugin is, or which hosts it recognises</td><td>10 seconds</td></tr>
        <tr><td>A change: a volume, an address, a load balancer, a DNS record or a mount</td><td>1 minute</td></tr>
      </table></div>

      <h2 id="neutral"><span class="step">4</span>Use and Administer name no provider</h2>
      <p>The lessons under Use and Administer say <code>provider: cloud</code> and <code>region: region-1</code>. The real
      names, regions and limits are here, one section per provider. The name is the one you gave at install: a second
      Linode account installed as <code>linode-work</code> is <code>provider: linode-work</code>, and its annotations
      start with <code>linode-work.kevaso.com/</code>.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Two programs were signed, copied to the hosts and started as services. kevasod talks to each over its own
      socket. From then on, a silo that names <code>class: juicefs</code> or <code>provider: linode</code> is served by
      that plugin, and nobody types a cloud command.</p></div>

      <div class="callout warn"><strong class="t">Removing a provider deletes nothing in the cloud</strong>
      <p>Delete the silos, services and IPs that use a provider before you remove it. Their balancers, addresses and
      volumes are deleted with them, and nothing deletes them once the plugin is gone.</p></div>

      <p>Next: <a href="#/providers/linode-install">install the Linode provider</a>, or
      <a href="#/providers/juicefs-install">install JuiceFS</a>.</p>`
    return runLab(root, 'lab-what', beats)
  },
}
