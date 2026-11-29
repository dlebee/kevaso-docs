import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="The debug port of silo node-1 is closed at its worker. You ask the control plane to open it for an hour, a client gets through, and the port closes again.">
  <g class="box" id="you"><rect x="14" y="20" width="120" height="60" rx="12"/></g>
  <text x="74" y="46" text-anchor="middle" class="label">you</text>
  <text x="74" y="65" text-anchor="middle" class="sub">kvo</text>
  <path class="wire" id="w-you" d="M134 50 L190 50"/>
  <g class="box" id="cp"><rect x="190" y="20" width="170" height="60" rx="12"/></g>
  <text x="275" y="46" text-anchor="middle" class="label">control plane</text>
  <text x="275" y="65" text-anchor="middle" class="sub" id="lease">lease: none</text>
  <path class="wire" id="w-cp" d="M360 50 L481 50 L481 120"/>
  <g class="box" id="client"><rect x="14" y="150" width="120" height="60" rx="12"/></g>
  <text x="74" y="176" text-anchor="middle" class="label">a client</text>
  <text x="74" y="195" text-anchor="middle" class="sub">203.0.113.7</text>
  <path class="wire" id="w-client" d="M134 180 L300 180 L300 155 L416 155"/>
  <g class="box" id="host"><rect x="400" y="14" width="306" height="212" rx="14"/></g>
  <text x="560" y="38" class="sub">host hv1</text>
  <g class="box" id="gate"><rect x="416" y="120" width="130" height="70" rx="12"/></g>
  <text x="481" y="148" text-anchor="middle" class="label">port debug</text>
  <text x="481" y="172" text-anchor="middle" class="phase" id="gate-phase">closed</text>
  <path class="wire" id="w-silo" d="M546 155 L574 155"/>
  <g class="box" id="silo"><rect x="574" y="110" width="118" height="90" rx="12"/></g>
  <text x="633" y="148" text-anchor="middle" class="label">silo node-1</text>
  <text x="633" y="168" text-anchor="middle" class="sub">debug 6060</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'The debug port has a lease, so it starts closed. The web port has none, and is always open.',
    cmd: 'kvo describe silo node-1 -n demo',
    out: [
      'Outside ports:',
      '  PORT   LEASE                                     STATE',
      '  web    -                                         always open',
      '  debug  default 15m, max 2h, from 203.0.113.0/24  closed',
    ],
    draw: (s) => on(s, '#silo'),
    hold: 2400,
  },
  {
    say: 'You ask for one hour. The control plane checks the port\'s terms and records the lease.',
    cmd: 'kvo open silo node-1 -n demo --port debug --for 1h',
    out: ['ok:silo/node-1 port debug: open until 4:12PM'],
    draw: (s) => {
      on(s, '#you', '#w-you', '#cp')
      text(s, '#lease', 'lease: Open')
    },
  },
  {
    say: 'The worker adds the port\'s rules. A client inside the port\'s sources now gets through.',
    cmd: 'kvo describe silo node-1 -n demo',
    out: ['  debug  default 15m, max 2h, from 203.0.113.0/24  open until 4:12PM'],
    draw: (s) => {
      off(s, '#you', '#w-you')
      on(s, '#w-cp', '#gate', '#client', '#w-client', '#w-silo')
      text(s, '#gate-phase', 'until 4:12PM')
    },
    hold: 2600,
  },
  {
    say: 'Close it early, or let the time run out. New connections are refused and open ones are reset.',
    cmd: 'kvo close silo node-1 -n demo --port debug',
    out: ['silo/node-1 port debug: closed'],
    draw: (s) => {
      off(s, '#w-cp', '#gate', '#client', '#w-client', '#w-silo', '#cp')
      text(s, '#gate-phase', 'closed')
      text(s, '#lease', 'lease: Closed')
    },
    hold: 2600,
  },
]

export const leasedPorts: Lesson = {
  id: 'use/leases',
  title: 'Leased ports',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Networking</span>
      <h1>Leased <span class="grad">ports</span></h1>
      <p class="lead">A <strong>lease</strong> keeps a port closed until someone opens it for a while. When the time is
      up, the port closes by itself. Use it for a debug port or an admin page.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="declare"><span class="step">1</span>Declare the leased port</h2>
      <p><code>lease</code> goes on a port of a <code>HostPort</code> service. A port with a <code>lease</code>, even
      <code>lease: {}</code>, is closed until leased. A port without one is always open.</p>
      <pre><span class="k">spec</span>:
  ports:
    - { name: web,   port: 8080 }
    - { name: debug, port: 6060 }
  services:
    - name: web
      type: HostPort
      ports: [{ port: web }]                 <span class="cm"># always open</span>
    - name: debug
      type: HostPort
      ports:
        - port: debug
          sources: ["203.0.113.0/24"]
          <span class="hl">lease:
            default: 15m
            max: 2h</span></pre>
      <div class="table"><table>
        <tr><th>Field</th><th>Meaning</th></tr>
        <tr><td><code>default</code></td><td>The length when the ask names none. Default: 30 minutes, or the max if that is shorter</td></tr>
        <tr><td><code>max</code></td><td>The longest this port may ever get. Empty: the cluster's default limit</td></tr>
        <tr><td><code>approval.required</code></td><td>Each lease of this port needs a person's yes first</td></tr>
      </table></div>
      <p>Who may connect while a lease is open is still the port's own <code>sources</code>. A lease decides when, and
      never makes the port wider.</p>

      <h2 id="watch"><span class="step">2</span>Open it, then close it</h2>
      ${labHTML('lab-lease', 'A port that opens for an hour', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The port opened on your ask and closed on your word. Had you waited, it would have closed at 4:12PM without
      you. Each worker ends a lease by itself at its time, even if the control plane is down or out of reach.</p></div>

      <div class="table"><table>
        <tr><th>Flag</th><th>Meaning</th></tr>
        <tr><td><code>--port NAME</code></td><td>The leased port, by its declared name. Required. Repeat it for several ports</td></tr>
        <tr><td><code>--for DURATION</code></td><td>How long, such as <code>90s</code>, <code>30m</code> or <code>2h</code>. Empty: the port's <code>lease.default</code>. More than the port's max: you get the max, and <code>kvo</code> says so</td></tr>
        <tr><td><code>--no-wait</code></td><td>With <code>kvo open</code>: if a lease needs a yes, print what to approve and return</td></tr>
      </table></div>

      <h2 id="approval"><span class="step">3</span>A person's yes</h2>
      <p>With <code>approval: { required: true }</code> in the lease, an ask doesn't open the port. It becomes an
      approval, and the port stays closed until someone else answers:</p>
      <pre>silo/node-1 port debug: waiting for a yes: kvo approve node-1-debug-3f9a1c -n demo (expires 4:12PM)</pre>
      <p>Only people answer, with <code>kvo approve</code> or <code>kvo deny</code>. A waiting ask always expires. The
      lease counts from the moment of the yes. Someone who may approve, and asks, needs nobody's yes.</p>

      <h2 id="see"><span class="step">4</span>See them</h2>
      <p><code>kvo get leases -n demo</code> lists one lease per leased port, with its phase:</p>
      <div class="table"><table>
        <tr><th>Phase</th><th>Means</th></tr>
        <tr><td><span class="chip ok">Open</span></td><td>Open until the time shown. An extension may be waiting</td></tr>
        <tr><td><span class="chip warn">Pending</span></td><td>An ask waits for a yes. The port is closed</td></tr>
        <tr><td><span class="chip">Closed</span></td><td>Time was up, or someone closed it</td></tr>
        <tr><td><span class="chip bad">Denied</span></td><td>The last ask was denied</td></tr>
        <tr><td><span class="chip bad">Expired</span></td><td>The last ask's approval wasn't answered in time</td></tr>
      </table></div>

      <div class="callout warn"><strong class="t">What can't be leased</strong>
      <p><code>lease</code> on a port of an <code>Internal</code> or <code>LoadBalancer</code> service is refused: put
      the port in a <code>HostPort</code> service to lease it. Opening needs the verb <code>open</code> on
      <code>silos/exposure</code>, which <code>editor</code>s and <code>admin</code>s have. Answering an approval needs
      <code>approve</code> there, which only <code>admin</code>s have. A silo deleted and made again with the same
      name starts with its ports closed.</p></div>

      <p>Every address so far was IPv4. The next lesson shows what answers on IPv6.</p>`
    return runLab(root, 'lab-lease', beats)
  },
}
