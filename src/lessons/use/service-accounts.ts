import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="You store a registry secret and a service account that lists it. A silo runs as the account, and its host pulls the image with that secret. With the secret deleted, a new pull fails until it is back.">
  <g class="box" id="you"><rect x="14" y="85" width="110" height="70" rx="12"/></g>
  <text x="69" y="117" text-anchor="middle" class="label">you</text>
  <text x="69" y="137" text-anchor="middle" class="sub">kvo</text>
  <path class="wire" id="w1" d="M124 120 L170 120"/>
  <g class="box" id="cp"><rect x="170" y="20" width="240" height="200" rx="14"/></g>
  <text x="186" y="46" class="sub">namespace shop</text>
  <g class="box ghost" id="secret"><rect x="190" y="62" width="200" height="62" rx="12"/></g>
  <text x="290" y="89" text-anchor="middle" class="label hide" id="secret-name">secret regcred</text>
  <text x="290" y="108" text-anchor="middle" class="sub hide" id="secret-type">type registry</text>
  <g class="box ghost" id="sa"><rect x="190" y="140" width="200" height="62" rx="12"/></g>
  <text x="290" y="167" text-anchor="middle" class="label hide" id="sa-name">service account</text>
  <text x="290" y="186" text-anchor="middle" class="sub hide" id="sa-what">puller</text>
  <path class="wire" id="w2" d="M410 120 L450 120"/>
  <g class="box" id="host"><rect x="450" y="20" width="256" height="200" rx="14"/></g>
  <text x="466" y="46" class="sub">host hv1</text>
  <g class="box ghost" id="silo"><rect x="470" y="62" width="216" height="140" rx="12"/></g>
  <text x="578" y="110" text-anchor="middle" class="label hide" id="silo-name">silo api</text>
  <text x="578" y="132" text-anchor="middle" class="sub hide" id="silo-sa">serviceAccount: puller</text>
  <text x="578" y="160" text-anchor="middle" class="phase" id="silo-phase"></text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'A registry secret holds one registry\'s user and password. The password comes from your terminal.',
    cmd: 'kvo create secret regcred -n shop --type registry --server registry.example.com --username ci --from-file password=-',
    out: ['ok:secret/regcred created (version 1, key password)'],
    draw: (s) => {
      on(s, '#you', '#w1', '#cp')
      show(s, '#secret', '#secret-name', '#secret-type')
    },
  },
  {
    say: 'The service account lists it under imagePullSecrets.',
    cmd: 'kvo apply -f puller.yaml',
    out: ['ok:serviceaccount/puller created'],
    draw: (s) => show(s, '#sa', '#sa-name', '#sa-what'),
  },
  {
    say: 'The silo names the account. Its image is on that registry.',
    cmd: 'kvo apply -f api.yaml',
    out: ['ok:silo/api created'],
    draw: (s) => {
      off(s, '#you', '#w1')
      on(s, '#w2', '#host')
      cls(s, '#silo', 'warn', 'ghost')
      cls(s, '#silo-name, #silo-sa', '', 'hide')
      text(s, '#silo-phase', 'pulling')
    },
  },
  {
    say: 'Its host pulled with the account\'s secret. describe says which one, and where it came from.',
    cmd: 'kvo describe silo api -n shop',
    out: [
      'Service account:        puller',
      "Pull secret:            regcred for registry.example.com (from service account puller's imagePullSecrets)",
      'Phase:                  Running',
    ],
    draw: (s) => {
      cls(s, '#silo', 'on', 'warn')
      text(s, '#silo-phase', 'Running')
    },
    hold: 2600,
  },
  {
    say: 'Delete the secret. A silo of this account that starts now has nothing to pull with: ImagePullFailed, naming the secret.',
    cmd: 'kvo delete secret regcred -n shop',
    out: ['secret/regcred deleted'],
    draw: (s) => {
      off(s, '#w2')
      on(s, '#you', '#w1')
      cls(s, '#secret', 'bad', 'on')
    },
    hold: 2400,
  },
  {
    say: 'Create it again, and the next try pulls. Nothing else changes.',
    cmd: 'kvo create secret regcred -n shop --type registry --server registry.example.com --username ci --from-file password=-',
    out: ['ok:secret/regcred created (version 1, key password)'],
    draw: (s) => {
      cls(s, '#secret', 'on', 'bad')
      on(s, '#w2')
    },
    hold: 2600,
  },
]

export const serviceAccounts: Lesson = {
  id: 'use/service-accounts',
  title: 'Service accounts and pull secrets',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Secrets and access</span>
      <h1>Service accounts and <span class="grad">pull secrets</span></h1>
      <p class="lead">An image in a private registry needs a password to pull. You store it in a registry secret, and a
      silo names it, itself or through the service account it runs as.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="secret"><span class="step">1</span>A registry secret</h2>
      <p>A <strong>registry secret</strong> is a secret of type <code>registry</code>: one registry's host, a user, and
      the password under the key <code>password</code>. It is write-only. Give the password on stdin with
      <code>password=-</code>, or from a file.</p>
      <pre>kvo create secret regcred -n shop <span class="hl">--type registry --server registry.example.com --username ci</span> --from-file password=-</pre>

      <h2 id="name"><span class="step">2</span>Name it on the silo, or on its account</h2>
      <p>A silo lists its own pull secrets under <code>container.pull.secrets</code>: 1 to 16 names. A
      <strong>service account</strong> is an identity in one namespace. A silo runs as one only when it names it in
      <code>spec.serviceAccount</code>: there is no default, and Kevaso creates none. The account's
      <code>imagePullSecrets</code> then apply to the silo too.</p>
      <pre><span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: ServiceAccount
<span class="k">metadata</span>: { name: puller, namespace: shop }
<span class="hl">imagePullSecrets: [regcred]</span>
---
<span class="k">apiVersion</span>: kevaso/v1
<span class="k">kind</span>: Silo
<span class="k">metadata</span>: { name: api, namespace: shop }
<span class="k">spec</span>:
  runtime: docker
  <span class="hl">serviceAccount: puller</span>
  container:
    image: registry.example.com/shop/api:1
    <span class="cm"># pull: { secrets: [regcred] }   the silo's own, tried first</span></pre>
      <p>The secrets are tried in this order: the silo's own <code>container.pull.secrets</code>, then its account's
      <code>imagePullSecrets</code>, each as written. The first one for the image's registry is used. If none is for it,
      the image is pulled without credentials. Only <code>docker</code> and <code>podman</code> silos pull with a secret.</p>
      <p>Naming a pull secret needs <code>use</code> on it, as in a grant. Naming a service account needs nothing more.</p>

      <h2 id="watch"><span class="step">3</span>Watch a pull</h2>
      ${labHTML('lab-pull', 'From a registry secret to a pulled image', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The password reached only the host of a silo that pulls with it. The <code>Pull secret:</code> line says which
      secret, and whether it came from the silo's own list or the account's. With none for the registry it says
      <code>none for docker.io: pulled without credentials</code>.</p></div>

      <div class="callout warn"><strong class="t">When it is refused</strong>
      <p>A name that doesn't exist is refused when you apply, and nothing falls back to another secret:</p>
      <pre>Silo api: serviceAccount: no service account "pulller" in namespace shop (kvo apply one: kind: ServiceAccount)
Silo api: container.pull.secrets: no secret "nope" in namespace shop (kvo create secret nope --type registry --server HOST --username U --from-file password=-)</pre>
      <p>So is a missing name in an account's <code>imagePullSecrets</code>, or a secret of another type. A secret
      deleted later stops pulls: <code>ImagePullFailed</code>, naming it:
      <code>registry secret regcred (in service account puller's imagePullSecrets) is gone from namespace shop: nothing
      is pulled until it's back</code>.</p></div>

      <h2 id="identity"><span class="step">4</span>An identity for the API</h2>
      <p>A silo that names a service account also gets that account's identity for the cluster API. Its host writes
      <code>token</code>, <code>ca.crt</code>, <code>namespace</code> and <code>server</code> in
      <code>/run/kevaso/serviceaccount</code>. The token is bound to the silo and lasts an hour. The host renews it in
      place every 30 minutes. The silo may do what the roles bound to the account allow, and no more. A controller that
      runs this way is in <a href="#/admin/operators">Operators</a>.</p>

      <p>Next, secrets a person must say yes to: <a href="#/use/secrets-approvals">Approvals</a>.</p>`
    return runLab(root, 'lab-pull', beats)
  },
}
