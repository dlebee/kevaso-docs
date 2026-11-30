import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="Kevaso's built-in drivers serve its interfaces. Two Providers, linode and juicefs, each bring drivers for some of the five interfaces a provider can serve.">
  <g class="box" id="core"><rect x="14" y="14" width="330" height="222" rx="14"/></g>
  <text x="30" y="40" class="sub">Kevaso</text>
  <text x="30" y="76" class="label">Built-in drivers only</text>
  <text x="30" y="98" class="tiny">KRI · KNI · KMI · KII · KCI · KMS</text>
  <text x="30" y="160" class="label">Built-in, or from a provider</text>
  <text x="30" y="182" class="tiny">KSI · KLBI · KAI · KDI · KHI</text>
  <text x="30" y="204" class="tiny" id="from"></text>
  <path class="wire" id="w1" d="M400 64 C 370 64 370 170 344 170"/>
  <path class="wire" id="w2" d="M400 186 C 372 186 372 180 344 180"/>
  <g class="box ghost" id="lin"><rect x="400" y="24" width="306" height="90" rx="12"/></g>
  <text x="416" y="50" class="sub">Provider</text>
  <text x="416" y="74" class="label">linode</text>
  <text x="416" y="98" class="tiny">khi · klbi · kai · ksi · kdi</text>
  <g class="box ghost" id="jfs"><rect x="400" y="140" width="306" height="90" rx="12"/></g>
  <text x="416" y="166" class="sub">Provider</text>
  <text x="416" y="190" class="label">juicefs</text>
  <text x="416" y="214" class="tiny">ksi</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Kevaso runs silos with its built-in drivers alone. It knows no cloud.',
    draw: (s) => on(s, '#core'),
    hold: 2200,
  },
  {
    say: 'A cluster admin applies the Linode Provider. It brings hosts, load balancers, addresses, volumes and DNS.',
    cmd: 'kvo apply -f kevaso-provider-linode/bin/provider.yaml',
    out: ['ok:provider/linode created'],
    draw: (s) => {
      cls(s, '#lin', 'on', 'ghost')
      on(s, '#w1')
      text(s, '#from', 'from linode')
    },
  },
  {
    say: 'A second Provider sits beside it. JuiceFS brings one thing: volumes that any host can mount. Its file holds a storage class too.',
    cmd: 'kvo apply -f kevaso-provider-juicefs/bin/provider.yaml',
    out: ['ok:provider/juicefs created', 'ok:storageclass/juicefs created'],
    draw: (s) => {
      cls(s, '#jfs', 'on', 'ghost')
      on(s, '#w2')
      text(s, '#from', 'from linode and juicefs')
    },
  },
  {
    say: 'Both are objects in the cluster, listed like any other.',
    cmd: 'kvo get providers',
    out: [
      'NAME      VERSION   NODES   CONTROLLERS   ACTIVE   AGE',
      'juicefs   0.2.0     2/2     1/1           hv1      1m',
      'linode    0.1.0     2/2     1/1           hv2      2m',
    ],
    hold: 2800,
  },
]

export const providersWhat: Lesson = {
  id: 'providers/what',
  title: 'What a provider is',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · How providers fit</span>
      <h1>What a <span class="grad">provider</span> is</h1>
      <p class="lead">A <strong>provider</strong> adds what one cloud or one storage system offers: volumes, load
      balancers, addresses, DNS, and knowing its own machines. Kevaso stays the same, and you add only the providers
      you use.</p>
      <p><span class="who">added by <b>a cluster admin</b> · <code>kvo</code></span></p>

      ${labHTML('lab-what', 'Kevaso, and two providers beside it', svg, beats)}

      <h2 id="adds"><span class="step">1</span>What a provider adds</h2>
      <div class="table"><table>
        <tr><th>It adds</th><th>A person asks for it with</th><th>Example</th></tr>
        <tr><td>Volumes</td><td>A <a href="#/providers/storage-classes">storage class</a>, through a VolumeClaim: <code>kind: VolumeClaim, spec: { class: … }</code></td><td><code>linode-block</code>, a JuiceFS class</td></tr>
        <tr><td>Load balancers</td><td><code>type: LoadBalancer</code> with <code>loadBalancer: { provider: … }</code></td><td>A Linode NodeBalancer</td></tr>
        <tr><td>Addresses</td><td>An IP of <code>type: Provider</code></td><td>A reserved IPv4 on Linode</td></tr>
        <tr><td>DNS</td><td><code>dns: { provider: … }</code> on an IngressClass</td><td>Records in Linode DNS</td></tr>
        <tr><td>Its own machines</td><td>Nothing: a host that is one shows it</td><td>A Linode's ID, region and private address</td></tr>
      </table></div>
      <p>A provider serves some of these, not always all. JuiceFS only adds volumes.</p>

      <h2 id="neutral"><span class="step">2</span>Use and Administer name no provider</h2>
      <p>The lessons under Use and Administer say <code>provider: cloud</code> and <code>region: region-1</code>. The real
      names, regions and limits are here, one section per provider. The name is the Provider's
      <code>metadata.name</code>: a second Linode account applied as <code>linode-work</code> is
      <code>provider: linode-work</code>, and its annotations start with <code>linode-work.kevaso.com/</code>.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Each <code>kvo apply</code> wrote one Provider object. Every worker read it, fetched the provider's program
      and started it. From then on a VolumeClaim on <code>class: linode-block</code>, or a silo naming <code>provider: linode</code>,
      is served by it, and nobody types a cloud command.</p></div>

      <p>How a Provider is built and run: <a href="#/providers/interfaces">interfaces, drivers and providers</a>.</p>`
    return runLab(root, 'lab-what', beats)
  },
}
