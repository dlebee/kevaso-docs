import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="You store the secret db in the control plane and apply a grant. The host of the silo worker then answers the silo's request for the password at a local address.">
  <g class="box" id="you"><rect x="14" y="85" width="110" height="70" rx="12"/></g>
  <text x="69" y="117" text-anchor="middle" class="label">you</text>
  <text x="69" y="137" text-anchor="middle" class="sub">kvo</text>
  <path class="wire" id="w1" d="M124 120 L170 120"/>
  <g class="box" id="cp"><rect x="170" y="20" width="230" height="200" rx="14"/></g>
  <text x="186" y="46" class="sub">control plane</text>
  <g class="box ghost" id="secret"><rect x="190" y="62" width="190" height="62" rx="12"/></g>
  <text x="285" y="89" text-anchor="middle" class="label hide" id="secret-name">secret db</text>
  <text x="285" y="108" text-anchor="middle" class="sub hide" id="secret-keys">username · password</text>
  <g class="box ghost" id="grant"><rect x="190" y="140" width="190" height="62" rx="12"/></g>
  <text x="285" y="167" text-anchor="middle" class="label hide" id="grant-name">grant db-access</text>
  <text x="285" y="186" text-anchor="middle" class="sub hide" id="grant-what">db / password</text>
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
    say: 'The file holds a grant for the password, and a silo that names the grant.',
    cmd: 'kvo apply -f worker.yaml',
    out: ['ok:grant/db-access created', 'ok:silo/worker created'],
    draw: (s) => {
      cls(s, '#grant', 'on', 'ghost')
      cls(s, '#grant-name, #grant-what', '', 'hide')
      cls(s, '#silo', 'warn', 'ghost')
      cls(s, '#silo-name', '', 'hide')
      text(s, '#silo-phase', 'grants: [db-access]')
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
  title: 'Secrets and grants',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Secrets and access</span>
      <h1>Secrets and <span class="grad">grants</span></h1>
      <p class="lead">A silo can use a password or an API key while holding as little of it as possible. You store the value
      in a <strong>Secret</strong>, and a <strong>Grant</strong> says which silo may have it, and how.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="store"><span class="step">1</span>Store a secret</h2>
      <p>A secret holds one or more values. Each value has a name you choose, its <strong>key</strong>, and you always
      name it. The value comes from a file, or from your terminal with <code>KEY=-</code>: paste it, press Enter, then
      Ctrl-D.</p>
      <pre>kvo create secret api-key -n shop <span class="hl">--from-file token=-</span> --allow inject --write-only</pre>
      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--from-file KEY=F</code> (repeatable)</td><td>The key <code>KEY</code>, from a file. <code>KEY=-</code> reads it from stdin, once</td></tr>
        <tr><td><code>--generate KEY</code></td><td>Kevaso makes the value: 32 random bytes, written as hex</td></tr>
        <tr><td><code>--type ed25519</code> / <code>ecdsa-p256</code></td><td>A signing key. Its one key is <code>private-key</code>. It only signs and is never readable</td></tr>
        <tr><td><code>--allow inject,broker</code></td><td>The only ways a grant may deliver it</td></tr>
        <tr><td><code>--write-only</code></td><td>Nobody can read it back, admins included</td></tr>
        <tr><td><code>-l sensitivity=critical</code></td><td>A label. Roles can give access by label</td></tr>
      </table></div>
      <p><code>--from-literal KEY=VALUE</code> puts the value on the command line, so it is refused unless you add
      <code>--i-know</code>. <code>kvo describe secret</code> lists the keys' names, never their values.</p>
      <p>A private registry's password is a secret of its own type, <code>--type registry</code>. A silo pulls with it
      through <code>container.pull.secrets</code> or its service account: see
      <a href="#/use/service-accounts">Service accounts and pull secrets</a>.</p>

      <h2 id="grant"><span class="step">2</span>Give it to a silo: a Grant</h2>
      <p>Each entry of a grant names a secret, a key, and a way to <strong>deliver</strong> it. The silo lists the grant
      under <code>grants</code>. Save this as <code>worker.yaml</code>:</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Grant
<span class="k">metadata</span>: { name: db-access, namespace: shop }
<span class="k">spec</span>:
  <span class="hl">secrets:
    - name: db
      key: password</span>                <span class="cm"># deliver: broker is the default</span>
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: worker, namespace: shop }
<span class="k">spec</span>:
  runtime: cloud-hypervisor
  vm: { image: ubuntu-24.04 }
  <span class="hl">grants: [db-access]</span></pre>
      <p>These are the ways to deliver a secret, best first:</p>
      <div class="table"><table>
        <tr><th><code>deliver</code></th><th>The silo gets</th><th>Use it for</th></tr>
        <tr><td><code>inject</code></td><td>Nothing. The key is added to its requests to one host (<code>to.host</code>), outside the silo</td><td>Calls to an HTTP API with a key</td></tr>
        <tr><td><code>broker</code> (default)</td><td>The value, when it asks, from a local address only it can reach</td><td>Passwords, anything that can't be injected</td></tr>
        <tr><td><code>file</code></td><td>A file in memory under <code>/run</code> (default <code>/run/secrets/NAME/KEY</code>), rewritten on rotation</td><td>Apps that read a key file</td></tr>
        <tr><td><code>env</code></td><td>A variable such as <code>DB_PASSWORD</code>. It leaks into child processes and logs</td><td>Last resort</td></tr>
      </table></div>
      <p><code>key: "*"</code> means every key of the secret. It works for <code>broker</code>, <code>file</code> and
      <code>env</code>, and is refused for <code>inject</code>, which adds one value. A grant can also let a silo
      <strong>sign</strong> with a signing key (<code>operations.sign</code>): the silo gets signatures, and the key stays
      in Kevaso.</p>

      <h2 id="read"><span class="step">3</span>Watch the silo read it</h2>
      ${labHTML('lab-secrets', 'From a stored secret to a silo that reads it', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The value never went into the silo's spec or its image. The silo asked its own host at
      <code>http://169.254.42.1/v1/secrets/NAME/KEY</code>, with the header <code>Kevaso-Local: 1</code>. The host knows
      which silo asks from where the request arrived, so a silo can't pose as another.
      <code>/v1/secrets/NAME/*</code> answers every key the grant gives, as JSON with each value in base64.</p></div>

      <div class="callout warn"><strong class="t">When it is refused</strong>
      <p>A grant that names a key the secret doesn't have is refused when you apply it:
      <code>secret db has no key "passwd" (its keys: password, username)</code>. In the silo, a secret it has no grant
      for answers <code>404</code>, the same as a name that doesn't exist. <code>/v1/secrets/NAME</code> with no key
      answers <code>400</code>. A write-only secret is never revealed.</p></div>

      <h2 id="rotate"><span class="step">4</span>Change a value</h2>
      <p><code>kvo secret set</code> changes the keys you name and keeps the others. Every silo that uses the secret
      follows: the next request gets the new value, and a file is rewritten within seconds.</p>
      <pre>kvo secret set db -n shop --from-file password=db-password.txt</pre>

      <h2 id="who"><span class="step">5</span>Who can do what</h2>
      <p>Secrets have their own verbs in a role. Each is a separate power:</p>
      <div class="table"><table>
        <tr><th>Verb</th><th>Allows</th></tr>
        <tr><td><code>list</code></td><td>See that a secret exists (name, labels, version), never its value</td></tr>
        <tr><td><code>use</code></td><td>Name it in a Grant, which lets a silo receive it</td></tr>
        <tr><td><code>read-value</code></td><td>Read the value as a person (<code>--reveal</code>)</td></tr>
        <tr><td><code>write</code></td><td>Create, change, rotate, delete</td></tr>
        <tr><td><code>approve</code></td><td>Answer a silo's request to use it</td></tr>
      </table></div>
      <p>Writing a grant needs <code>use</code> on every secret it names, and so does giving a silo that grant. Being able
      to create silos doesn't give you the namespace's secrets.</p>

      <p>Some keys are too powerful to use without a person saying yes. That is the next lesson:
      <a href="#/use/secrets-approvals">Approvals</a>.</p>`
    return runLab(root, 'lab-secrets', beats)
  },
}
