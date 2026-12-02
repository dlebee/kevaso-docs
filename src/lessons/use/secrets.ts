import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="You store the secret db in the control plane and apply a silo that names it in its spec. The host of the silo worker then answers the silo's request for the password at a local address.">
  <g class="box" id="you"><rect x="14" y="85" width="110" height="70" rx="12"/></g>
  <text x="69" y="117" text-anchor="middle" class="label">you</text>
  <text x="69" y="137" text-anchor="middle" class="sub">kvo</text>
  <path class="wire" id="w1" d="M124 120 L170 120"/>
  <g class="box" id="cp"><rect x="170" y="20" width="230" height="200" rx="14"/></g>
  <text x="186" y="46" class="sub">control plane</text>
  <g class="box ghost" id="secret"><rect x="190" y="62" width="190" height="62" rx="12"/></g>
  <text x="285" y="89" text-anchor="middle" class="label hide" id="secret-name">secret db</text>
  <text x="285" y="108" text-anchor="middle" class="sub hide" id="secret-keys">username · password</text>
  <g class="box ghost" id="spec"><rect x="190" y="140" width="190" height="62" rx="12"/></g>
  <text x="285" y="167" text-anchor="middle" class="label hide" id="spec-name">silo worker's spec</text>
  <text x="285" y="186" text-anchor="middle" class="sub hide" id="spec-what">secrets: db / password</text>
  <path class="wire" id="w2" d="M400 120 L450 120"/>
  <g class="box" id="host"><rect x="450" y="20" width="256" height="200" rx="14"/></g>
  <text x="466" y="46" class="sub">host hv1</text>
  <g class="box" id="local"><rect x="470" y="60" width="216" height="58" rx="12"/></g>
  <text x="578" y="85" text-anchor="middle" class="label">local address</text>
  <text x="578" y="104" text-anchor="middle" class="sub">http://169.254.42.1</text>
  <path class="wire" id="w3" d="M578 142 L578 118"/>
  <g class="box ghost" id="silo"><rect x="470" y="142" width="216" height="62" rx="12"/></g>
  <text x="578" y="168" text-anchor="middle" class="label hide" id="silo-name">silo worker</text>
  <text x="578" y="188" text-anchor="middle" class="phase" id="silo-phase"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'You store two values under one secret. Each has a name: its key.',
    cmd: 'kvo create secret db -n shop --from-file username=db-user.txt --from-file password=db-password.txt',
    out: ['ok:secret/db created (version 1, keys password, username)'],
    draw: (s) => {
      on(s, '#you', '#w1', '#cp')
      cls(s, '#secret', 'on', 'ghost')
      cls(s, '#secret-name, #secret-keys', '', 'hide')
    },
  },
  {
    say: 'The silo names the secret in its own spec. Nothing else is needed: a silo may name any secret of its namespace.',
    cmd: 'kvo apply -f worker.yaml',
    out: ['ok:silo/worker created'],
    draw: (s) => {
      cls(s, '#spec', 'on', 'ghost')
      cls(s, '#spec-name, #spec-what', '', 'hide')
      cls(s, '#silo', 'warn', 'ghost')
      cls(s, '#silo-name', '', 'hide')
      text(s, '#silo-phase', 'Running')
    },
  },
  {
    say: 'A host gets secrets only for the silos placed on it. Nothing is installed in the silo.',
    draw: (s) => {
      off(s, '#you', '#w1')
      on(s, '#w2', '#host')
      cls(s, '#silo', 'on', 'warn')
    },
    hold: 2200,
  },
  {
    say: 'Inside the silo, the program asks its host for one key over plain HTTP.',
    cmd: "kvo exec silo worker -n shop -- curl -fsS -H 'Kevaso-Local: 1' http://169.254.42.1/v1/secrets/db/password",
    out: ['s3cr3t'],
    draw: (s) => {
      off(s, '#w2')
      on(s, '#w3', '#local')
      text(s, '#silo-phase', 'has the password')
    },
    hold: 2400,
  },
  {
    say: 'You can read it back yourself, but only by naming the key.',
    cmd: 'kvo get secret db -n shop --reveal',
    out: ['err:kvo: --reveal needs --key: kvo get secret db --reveal --key KEY for one key, or --key "*" for every key'],
    draw: (s) => {
      off(s, '#w3', '#local')
      on(s, '#you', '#w1')
    },
  },
  {
    say: 'With the key named, and the right to read values, you get that one value.',
    cmd: 'kvo get secret db -n shop --reveal --key password',
    out: ['s3cr3t'],
    hold: 2600,
  },
]

export const secrets: Lesson = {
  id: 'use/secrets',
  title: 'Secrets',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Secrets and access</span>
      <h1><span class="grad">Secrets</span></h1>
      <p class="lead">A silo can use a password or an API key while holding as little of it as possible. You store the value
      in a <strong>Secret</strong>, and the silo's own spec says which secrets it uses, and how each reaches it.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="store"><span class="step">1</span>Store a secret</h2>
      <p>A secret holds one or more values. Each value has a name you choose, its <strong>key</strong>, and you always
      name it. The value comes from a file, or from your terminal with <code>KEY=-</code>: paste it, press Enter, then
      Ctrl-D.</p>
      <pre>kvo create secret api-key -n shop <span class="hl">--from-file token=-</span> --write-only</pre>
      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--from-file KEY=F</code> (repeatable)</td><td>The key <code>KEY</code>, from a file. <code>KEY=-</code> reads it from stdin, once</td></tr>
        <tr><td><code>--generate KEY</code></td><td>Kevaso makes the value: 32 random bytes, written as hex</td></tr>
        <tr><td><code>--type ed25519</code> / <code>ecdsa-p256</code></td><td>A signing key. Its one key is <code>private-key</code>. It only signs and is never readable</td></tr>
        <tr><td><code>--allow proxy,broker</code></td><td>The only ways a silo may use it. Without it, every way the type supports</td></tr>
        <tr><td><code>--write-only</code></td><td>Nobody can read it back, admins included. A silo can still use it</td></tr>
        <tr><td><code>-l sensitivity=critical</code></td><td>A label. Roles can give access by label</td></tr>
      </table></div>
      <p><code>--from-literal KEY=VALUE</code> puts the value on the command line, so it is refused unless you add
      <code>--i-know</code>. <code>kvo describe secret</code> lists the keys' names, never their values.</p>
      <p>A private registry's password is a secret of its own type, <code>--type registry</code>. Only a host gets it,
      for a pull, never a silo: see <a href="#/use/service-accounts">Service accounts and pull secrets</a>.</p>

      <h2 id="give"><span class="step">2</span>Give it to a silo</h2>
      <p>The silo's spec names its secrets, as Kubernetes does. Save this as <code>worker.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: worker, namespace: shop }
<span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  resources: { requests: { cpu: 1, memory: 1Gi } }
  <span class="hl">secrets:
    - { name: db, key: password }</span>        <span class="cm"># deliver: broker is the default</span></pre>
      <p>Three fields take secrets:</p>
      <div class="table"><table>
        <tr><th>Field</th><th>Gives</th><th>Example</th></tr>
        <tr><td><code>env</code></td><td>One variable from one key</td><td><code>- { name: DB_PASSWORD, valueFrom: { secretKeyRef: { name: db, key: password } } }</code></td></tr>
        <tr><td><code>envFrom</code></td><td>One variable per key: the prefix, then the key upper-cased, with <code>-</code> and <code>.</code> as <code>_</code></td><td><code>- { secretRef: { name: db }, prefix: DB_ }</code> gives <code>DB_PASSWORD</code> and <code>DB_USERNAME</code></td></tr>
        <tr><td><code>secrets</code></td><td>Any other way, in <code>deliver</code>. With <code>key</code>, that key; without, every key</td><td><code>- { name: db, deliver: file }</code></td></tr>
      </table></div>
      <p>These are the ways a <code>secrets</code> entry delivers, best first:</p>
      <div class="table"><table>
        <tr><th><code>deliver</code></th><th>The silo gets</th><th>Use it for</th></tr>
        <tr><td><code>proxy</code>, <code>intercept</code></td><td>Nothing. The key is added as a header to its requests to one host, outside the silo: <a href="#/use/secret-headers">Keys the silo never holds</a></td><td>Calls to an HTTP API with a key</td></tr>
        <tr><td><code>sign</code></td><td>Signatures from a signing key, which stays in Kevaso</td><td>Signing keys. Leave <code>key</code> out</td></tr>
        <tr><td><code>broker</code> (default)</td><td>The value, when it asks, from a local address only it can reach</td><td>Passwords, anything a header can't carry</td></tr>
        <tr><td><code>once</code></td><td>A file in memory that gives its value to its first reader, then is gone</td><td>A value read once at start</td></tr>
        <tr><td><code>file</code></td><td>A file in memory (default <code>/run/secrets/NAME/KEY</code>; without a key, a folder with a file per key), rewritten on rotation</td><td>Apps that read a key file</td></tr>
        <tr><td><code>env</code> (through <code>env</code> and <code>envFrom</code>)</td><td>A variable. It leaks into child processes and logs</td><td>Last resort</td></tr>
      </table></div>
      <p>A file's <code>path</code> must be under <code>/run/</code>, and on a container in a folder under it
      (<code>/run/secrets/db</code>, not <code>/run</code> itself). The host writes it, in memory only; nothing of Kevaso's
      is installed in the silo.</p>

      <h2 id="runtimes"><span class="step">3</span>What each runtime takes</h2>
      <div class="table"><table>
        <tr><th>Runtime</th><th>Takes</th><th>Differs</th></tr>
        <tr><td><code>cloud-hypervisor</code></td><td>Every way</td><td>Variables are read by login shells (<code>sh -l</code>), not by processes already running</td></tr>
        <tr><td><code>docker</code>, <code>podman</code></td><td>Every way</td><td>Variables are the command's own environment, not a <code>kvo exec</code>'s; a changed one takes effect at the next start. A new file folder waits for the next start. Where the engine can't keep variables out of its own config (podman, rootless Docker, Docker before 24), apply warns that <code>inspect</code> shows them</td></tr>
        <tr><td><code>openshell</code>, <code>openshell-container</code></td><td>All but <code>intercept</code></td><td>Files are under <code>/dev/shm/</code>. Variables are set when the sandbox is made: a change waits for <code>kvo reset silo</code>, which wipes the sandbox. <code>broker</code>, <code>sign</code> and <code>proxy</code> are at <code>https://10.66.0.1:15443</code>, with the header <code>Kevaso-Token: $KEVASO_TOKEN</code> as well</td></tr>
        <tr><td><code>tart</code> (macOS)</td><td>Every way</td><td>Files are on a RAM disk at <code>/Volumes/kevaso/</code>. Variables are read by login shells</td></tr>
      </table></div>

      <h2 id="read"><span class="step">3</span>Watch the silo read it</h2>
      ${labHTML('lab-secrets', 'From a stored secret to a silo that reads it', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The value never went into the silo's spec or its image. The silo asked its own host at
      <code>http://169.254.42.1/v1/secrets/NAME/KEY</code>, with the header <code>Kevaso-Local: 1</code>. The host knows
      which silo asks from where the request arrived, so a silo can't pose as another.
      <code>/v1/secrets/NAME/*</code> answers every key the silo's entry gives, as JSON with each value in base64.</p></div>

      <div class="callout warn"><strong class="t">When it is refused</strong>
      <p>A silo that names a key the secret doesn't have is refused when you apply it:
      <code>silo worker: secret db has no key "passwd" (its keys: password, username)</code>. So is a way the secret
      doesn't allow: <code>silo worker: secret db doesn't allow delivery env (it allows [broker])</code>. In the silo, a
      secret that isn't one of its <code>broker</code> entries answers <code>404</code>, the same as a name that doesn't
      exist. <code>/v1/secrets/NAME</code> with no key
      answers <code>400</code>. A write-only secret is never revealed.</p></div>

      <h2 id="rotate"><span class="step">4</span>Change a value</h2>
      <p><code>kvo secret set</code> changes the keys you name and keeps the others. Every silo that uses the secret
      follows: the next request gets the new value, and a file is rewritten within seconds.</p>
      <pre>kvo secret set db -n shop --from-file password=db-password.txt</pre>

      <h2 id="who"><span class="step">5</span>Who can do what</h2>
      <p>A silo names any secret of its namespace: whoever may write the silo may give it a secret, as in Kubernetes.
      The namespace is the boundary. The verbs on secrets are for the people who maintain them, each a separate
      power:</p>
      <div class="table"><table>
        <tr><th>Verb</th><th>Allows</th></tr>
        <tr><td><code>list</code></td><td>See that a secret exists (name, labels, version), never its value</td></tr>
        <tr><td><code>read-value</code></td><td>Read the value as a person (<code>--reveal</code>)</td></tr>
        <tr><td><code>write</code></td><td>Create, change, rotate, delete</td></tr>
        <tr><td><code>approve</code></td><td>Answer a silo's request to use it</td></tr>
      </table></div>
      <p>Keep a secret no silo of a namespace should have in another namespace. With <code>--allow</code>, a secret
      limits the ways any silo may use it, whatever the silo asks.</p>

      <p>The best key is one the silo never holds. Next: <a href="#/use/secret-headers">Keys the silo never holds</a>.</p>`
    return runLab(root, 'lab-secrets', beats)
  },
}
