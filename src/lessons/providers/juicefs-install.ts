import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="One cluster secret holds three keys. The controller side of juicefs on the control plane and the node side on a worker both read it, and both reach the bucket and the metadata database.">
  <g class="box ghost" id="sec"><rect x="14" y="14" width="190" height="96" rx="12"/></g>
  <text x="28" y="38" class="sub">clustersecret juicefs</text>
  <text x="28" y="60" class="tiny">access-key</text>
  <text x="28" y="78" class="tiny">secret-key</text>
  <text x="28" y="96" class="tiny">metadata-password</text>
  <path class="wire" id="s1" d="M204 62 C 235 62 235 71 264 71"/>
  <path class="wire" id="s2" d="M110 110 C 110 197 200 197 264 197"/>
  <g class="box" id="cp"><rect x="250" y="14" width="220" height="96" rx="12"/></g>
  <text x="264" y="35" class="sub">control plane</text>
  <g class="box ghost" id="ctl"><rect x="264" y="44" width="192" height="54" rx="10"/></g>
  <text x="360" y="67" text-anchor="middle" class="label">juicefs</text>
  <text x="360" y="86" text-anchor="middle" class="tiny">controller side</text>
  <g class="box" id="w"><rect x="250" y="140" width="220" height="96" rx="12"/></g>
  <text x="264" y="161" class="sub">worker hv2</text>
  <g class="box ghost" id="nod"><rect x="264" y="170" width="192" height="54" rx="10"/></g>
  <text x="360" y="193" text-anchor="middle" class="label">juicefs</text>
  <text x="360" y="212" text-anchor="middle" class="tiny" id="nt">node side</text>
  <path class="wire" id="c1" d="M456 62 L530 62"/>
  <path class="wire" id="c2" d="M456 82 C 500 82 490 172 530 172"/>
  <path class="wire" id="n1" d="M456 188 C 500 188 490 84 530 84"/>
  <path class="wire" id="n2" d="M456 206 L530 206"/>
  <g class="box" id="bkt"><rect x="530" y="14" width="176" height="96" rx="12"/></g>
  <text x="618" y="58" text-anchor="middle" class="label">bucket</text>
  <text x="618" y="78" text-anchor="middle" class="tiny">the volumes' data</text>
  <g class="box" id="db"><rect x="530" y="140" width="176" height="96" rx="12"/></g>
  <text x="618" y="184" text-anchor="middle" class="label">metadata database</text>
  <text x="618" y="204" text-anchor="middle" class="tiny">Postgres, Redis, others</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Create one cluster secret that holds the three credentials as keys. The config names them; it holds no secret itself.',
    cmd: 'bin/kvoadm kvo create clustersecret juicefs --from-file access-key=bucket-access-key.txt --from-file secret-key=bucket-secret-key.txt --from-file metadata-password=metadata-password.txt',
    admin: true,
    draw: (s) => cls(s, '#sec', 'warn', 'ghost'),
  },
  {
    say: 'Allow both sides to read it. The binding names two accounts: plugin-juicefs and plugin-juicefs-node.',
    cmd: 'bin/kvoadm kvo apply -f juicefs-secrets.yaml',
    admin: true,
    out: ['ok:clusterrole/juicefs-secrets created', 'ok:clusterrolebinding/juicefs-secrets created'],
    draw: (s) => cls(s, '#sec', 'on', 'warn'),
  },
  {
    say: 'The controller side goes on the control plane. It formats the file system once, and creates and deletes volumes\' folders.',
    cmd: 'bin/kvoadm plugin install root@203.0.113.10 --name juicefs --binary kevaso-provider-juicefs/bin/kevaso-provider-juicefs-linux-amd64 --manifest kevaso-provider-juicefs/kevaso-plugin.json --yes --config juicefs.json --cluster-secret juicefs',
    admin: true,
    out: [
      '→ plugin juicefs, controller side:',
      '    runs as root (uid 0)',
      '    capabilities: CAP_SYS_ADMIN (all others dropped)',
      '    devices: /dev/fuse (no others)',
      '    writes /var/lib/kevaso-provider-juicefs (made for it if missing)',
      '    the rest is read-only',
      '→ bind a ClusterRole to service account plugin-juicefs in namespace kevaso-system',
      '→ plugin juicefs recorded; kevasod writes its cluster secrets and starts kevaso-plugin-juicefs.service',
    ],
    draw: (s) => {
      cls(s, '#ctl', 'on', 'ghost')
      on(s, '#cp', '#s1', '#c1', '#c2', '#bkt', '#db')
    },
    hold: 2600,
  },
  {
    say: 'The node side goes on each worker. It mounts a volume where a silo is placed, so it gets the host\'s own mount namespace.',
    cmd: 'bin/kvoadm plugin install root@203.0.113.20 --name juicefs --side node --binary kevaso-provider-juicefs/bin/kevaso-provider-juicefs-linux-amd64 --manifest kevaso-provider-juicefs/kevaso-plugin.json --yes --config juicefs.json --cluster-secret juicefs',
    admin: true,
    out: [
      '→ plugin juicefs, node side:',
      '    runs as root (uid 0)',
      '    capabilities: CAP_SYS_ADMIN (all others dropped)',
      '    devices: /dev/fuse (no others)',
      '    the host\'s mount namespace: its mounts are the host\'s, and the host\'s files aren\'t read-only to it',
      '→ bind a ClusterRole to service account plugin-juicefs-node in namespace kevaso-system',
      '→ plugin juicefs recorded; kevasod writes its cluster secrets and starts kevaso-plugin-juicefs-node.service',
    ],
    draw: (s) => {
      cls(s, '#nod', 'on', 'ghost')
      on(s, '#w', '#s2', '#n1', '#n2')
    },
    hold: 2600,
  },
  {
    say: 'A worker reports the classes it can mount. Look for mountClasses: [juicefs] under status. Silos with these volumes only go to such workers.',
    cmd: 'bin/kvoadm kvo get host hv2 -o yaml',
    admin: true,
    draw: (s) => text(s, '#nt', 'mountClasses: [juicefs]'),
    hold: 3200,
  },
]

export const juicefsInstall: Lesson = {
  id: 'providers/juicefs-install',
  title: 'Install the provider',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · JuiceFS</span>
      <h1>Install the <span class="grad">JuiceFS</span> provider</h1>
      <p class="lead">JuiceFS keeps a volume's data in a bucket and its metadata in a database. Any host that reaches
      both can mount the volume, so you give the provider those two things and one cluster secret.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <h2 id="before"><span class="step">1</span>Bring three things</h2>
      <div class="table"><table>
        <tr><th>Thing</th><th>What it must be</th></tr>
        <tr><td>A <strong>bucket</strong></td><td>Any S3-compatible object store, with its access key and secret key</td></tr>
        <tr><td>A <strong>metadata database</strong></td><td>Postgres, Redis or another JuiceFS engine, that every host can reach. Kevaso doesn't run it for you</td></tr>
        <tr><td>The <code>juicefs</code> program</td><td>Version 1.4 or later, on the control plane and on every worker that takes these volumes</td></tr>
      </table></div>
      <p>Workers use <code>--runtime docker</code>, <code>podman</code> or <code>cloud-hypervisor</code>.</p>

      <h2 id="config"><span class="step">2</span>Write the config</h2>
      <p>Save this as <code>juicefs.json</code>. Each credential is a cluster secret's <code>name</code> and one of its
      keys.</p>
      <pre>{
  "classes": [{
    <span class="k">"name"</span>: "juicefs",
    <span class="k">"metadata"</span>: "postgres://juicefs@10.63.0.1:5432/juicefs",
    <span class="k">"storage"</span>: "s3",
    <span class="k">"bucket"</span>: "https://objects.example.com/kevaso-volumes",
    <span class="k">"credentials"</span>: {
      <span class="hl">"accessKey": { "name": "juicefs", "key": "access-key" }</span>,
      <span class="hl">"secretKey": { "name": "juicefs", "key": "secret-key" }</span>,
      <span class="hl">"metaPassword": { "name": "juicefs", "key": "metadata-password" }</span>
    }
  }]
}</pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Meaning</th><th>Default</th></tr>
        <tr><td><code>name</code></td><td>The storage class. Silos use it as <code>volumes[].class</code></td><td>required</td></tr>
        <tr><td><code>metadata</code></td><td>The database's URL, without a password. A URL with one is refused</td><td>required</td></tr>
        <tr><td><code>bucket</code></td><td>The bucket's URL</td><td>required</td></tr>
        <tr><td><code>storage</code></td><td>The object store's type</td><td><code>s3</code></td></tr>
        <tr><td><code>fileSystem</code></td><td>The JuiceFS file system's name</td><td><code>kevaso</code></td></tr>
        <tr><td><code>cacheDir</code></td><td>The local cache on each host</td><td><code>/var/cache/kevaso-juicefs/CLASS</code></td></tr>
        <tr><td><code>cacheSizeMiB</code></td><td>That cache's size, in MiB</td><td>JuiceFS's own size</td></tr>
        <tr><td><code>credentials</code></td><td>Where the keys and the password are. Each reference is optional, and needs both <code>name</code> and <code>key</code></td><td>none</td></tr>
      </table></div>

      <h2 id="secret"><span class="step">3</span>Allow both sides to read the secret</h2>
      <p>Save this as <code>juicefs-secrets.yaml</code>. One name allows all three keys.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: ClusterRole
<span class="k">metadata</span>: { name: juicefs-secrets }
<span class="k">rules</span>:
  - verbs: [get]
    resources: [clustersecrets/value]
    resourceNames: [juicefs]
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: ClusterRoleBinding
<span class="k">metadata</span>: { name: juicefs-secrets }
<span class="k">roleRef</span>: { kind: ClusterRole, name: juicefs-secrets }
<span class="k">subjects</span>:
  - { kind: ServiceAccount, <span class="hl">name: plugin-juicefs</span>, namespace: kevaso-system }
  - { kind: ServiceAccount, <span class="hl">name: plugin-juicefs-node</span>, namespace: kevaso-system }</pre>

      <h2 id="install"><span class="step">4</span>Install both sides</h2>
      <p>Build the provider first, and keep each secret in a file only you can read.</p>
      <pre>git clone https://github.com/dlebee/kevaso-provider-juicefs
make -C kevaso-provider-juicefs build
chmod 600 bucket-access-key.txt bucket-secret-key.txt metadata-password.txt</pre>

      ${labHTML('lab-juicefs-install', 'One secret, two sides, a bucket and a database', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Each host fetched the three keys and keeps them in a folder only root can read. The plugin reads each from its
      credential directory, as <code>juicefs_access-key</code> and so on. They reach the <code>juicefs</code> command
      through its environment, never its command line, and never reach a silo.
      <code>--manifest</code> showed what each side asks of the host, and <code>--yes</code> granted it.</p></div>

      <p>To replace one key and keep the others:</p>
      <pre>bin/kvoadm kvo set clustersecret juicefs --from-file secret-key=bucket-secret-key.txt</pre>

      <div class="callout warn"><strong class="t">Look after the metadata database</strong>
      <p>Every host using the class talks to it all the time. While it is down, reads and writes on the volumes wait.
      Once JuiceFS gives up on its own retries, they fail with an I/O error until it is back. The silo isn't marked
      failed: its <code>VolumesResponding</code> condition says <code>NotAnswering</code> while calls wait and
      <code>Failing</code> once they fail. Run the database somewhere that stays up, and back it up.</p></div>

      <div class="callout warn"><strong class="t">A class is one trust domain</strong>
      <p>Any namespace can create volumes in any class. Root on a worker that runs the node side holds the class's
      credentials, so it can read every volume of the class. Read the manifest before you say yes: root with
      <code>CAP_SYS_ADMIN</code> and the host's mount namespace is a lot to give a program.</p></div>

      <p>Next: <a href="#/providers/juicefs-volumes">volumes that follow a silo</a>.</p>`
    return runLab(root, 'lab-juicefs-install', beats)
  },
}
