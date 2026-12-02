import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, cls, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 240" role="img" aria-label="Host baremetal-1 has a main internal and a main external address that HostPort services open on; two named extra addresses are added, one IPv4 and one IPv6, and an IP of type Host reserves one of them by name.">
  <g class="box" id="host"><rect x="14" y="24" width="400" height="200" rx="14"/></g>
  <text x="30" y="48" class="sub">host baremetal-1</text>
  <g class="box" id="int"><rect x="30" y="60" width="180" height="64" rx="10"/></g>
  <text x="120" y="84" text-anchor="middle" class="sub">internal</text>
  <text x="120" y="108" text-anchor="middle" class="label">10.0.0.5</text>
  <g class="box" id="ext"><rect x="224" y="60" width="174" height="64" rx="10"/></g>
  <text x="311" y="84" text-anchor="middle" class="sub">external</text>
  <text x="311" y="108" text-anchor="middle" class="label">203.0.113.10</text>
  <g class="box ghost" id="mail6"><rect x="30" y="136" width="180" height="72" rx="10"/></g>
  <text x="120" y="162" text-anchor="middle" class="sub hide" id="mail6-t">mail6 · external</text>
  <text x="120" y="188" text-anchor="middle" class="label hide" id="mail6-a">2001:db8:20::21</text>
  <g class="box ghost" id="mail"><rect x="224" y="136" width="174" height="72" rx="10"/></g>
  <text x="311" y="162" text-anchor="middle" class="sub hide" id="mail-t">mail · external</text>
  <text x="311" y="188" text-anchor="middle" class="label hide" id="mail-a">203.0.113.21</text>
  <path class="wire" id="opens" d="M520 92 L398 92"/>
  <text x="459" y="82" text-anchor="middle" class="tiny">opens on it</text>
  <g class="box" id="svc"><rect x="520" y="60" width="186" height="64" rx="12"/></g>
  <text x="613" y="84" text-anchor="middle" class="label">HostPort service</text>
  <text x="613" y="106" text-anchor="middle" class="tiny">worker: external</text>
  <path class="wire hide" id="reserves" d="M520 172 L398 172"/>
  <text x="459" y="162" text-anchor="middle" class="tiny hide" id="reserves-t">reserves it</text>
  <g class="box ghost" id="ip"><rect x="520" y="136" width="186" height="72" rx="12"/></g>
  <text x="613" y="160" text-anchor="middle" class="label hide" id="ip-t">IP mail</text>
  <text x="613" y="180" text-anchor="middle" class="tiny hide" id="ip-s">type: Host</text>
  <text x="613" y="196" text-anchor="middle" class="tiny hide" id="ip-h">hostAddress: mail</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'A host starts with two main addresses. A HostPort service opens on them, wherever the silo lands.',
    cmd: 'bin/kvoadm host addresses baremetal-1 list',
    admin: true,
    out: [
      'NAME     KIND       ADDRESS        RESERVED BY',
      "(main)   external   203.0.113.10   the worker's (hostPort: { worker: external })",
      "(main)   internal   10.0.0.5       the worker's (hostPort: { worker: internal })",
      '(no extra addresses: kvoadm host addresses baremetal-1 add NAME ADDRESS --external)',
    ],
    draw: (s) => on(s, '#host', '#int', '#ext', '#svc', '#opens'),
    hold: 2400,
  },
  {
    say: 'Add an extra address, routed to this machine, and give it a name.',
    cmd: 'bin/kvoadm host addresses baremetal-1 add mail 203.0.113.21 --external',
    admin: true,
    out: ["ok:→ baremetal-1's extra addresses: mail 203.0.113.21"],
    draw: (s) => show(s, '#mail', '#mail-t', '#mail-a'),
  },
  {
    say: 'An IPv6 address is added the same way. One address each, never a range.',
    cmd: 'bin/kvoadm host addresses baremetal-1 add mail6 2001:db8:20::21 --external',
    admin: true,
    out: ["ok:→ baremetal-1's extra addresses: mail 203.0.113.21, mail6 2001:db8:20::21"],
    draw: (s) => show(s, '#mail6', '#mail6-t', '#mail6-a'),
  },
  {
    say: 'A team reserves one with an IP of type Host. Names are unique in the cluster, so the IP names no host.',
    draw: (s) => {
      show(s, '#ip', '#ip-t', '#ip-s', '#ip-h')
      cls(s, '#reserves', 'on', 'hide')
      cls(s, '#reserves-t', '', 'hide')
    },
    hold: 2200,
  },
  {
    say: 'The list shows which IP reserves each address. A dash means it is free.',
    cmd: 'bin/kvoadm host addresses baremetal-1 list',
    admin: true,
    out: [
      'NAME     KIND       ADDRESS           RESERVED BY',
      "(main)   external   203.0.113.10      the worker's (hostPort: { worker: external })",
      "(main)   internal   10.0.0.5          the worker's (hostPort: { worker: internal })",
      'mail     external   203.0.113.21      ip mail/mail',
      'mail6    external   2001:db8:20::21   -',
    ],
    hold: 3000,
  },
]

export const addresses: Lesson = {
  id: 'admin/addresses',
  title: 'Host addresses',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Traffic</span>
      <h1>Host <span class="grad">addresses</span></h1>
      <p class="lead">Every host has a main internal and a main external address. You can add named extra addresses,
      and teams reserve those by name.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="cards">
        <div class="card"><h4>Internal</h4><p><code>internalIP</code>: the host's address on its own network. IPv4.</p></div>
        <div class="card"><h4>External</h4><p><code>externalIP</code>: the address reachable from outside. IPv4. A global IPv6 address goes in <code>externalIPv6</code>.</p></div>
        <div class="card"><h4>Extra</h4><p>More addresses routed to the same machine, each with a name. IPv4 or IPv6.</p></div>
      </div>

      <h2 id="extra"><span class="step">1</span>Add an extra address</h2>
      ${labHTML('lab-addresses', 'Main and extra addresses on one host', svg, beats)}
      <p>Extra addresses are stored on the <code>Host</code>:</p>
      <pre><span class="k">kind</span>: Host
<span class="k">metadata</span>: { name: baremetal-1 }
<span class="k">spec</span>:
  <span class="k">internalIP</span>: 10.0.0.5
  <span class="k">externalIP</span>: 203.0.113.10
  <span class="hl">addresses</span>:
    - <span class="k">name</span>: mail
      <span class="k">kind</span>: external          <span class="cm"># or internal</span>
      <span class="k">address</span>: 203.0.113.21</pre>
      <p>Remove one with <code>bin/kvoadm host addresses baremetal-1 remove NAME</code>.</p>

      <h2 id="rules"><span class="step">2</span>The rules</h2>
      <ul>
        <li>An address can't be on two hosts, and can't be the host's own internal or external IP.</li>
        <li>An IP of type <code>Host</code> that names an IPv6 address says <code>family: IPv6</code>.</li>
        <li>A silo that uses an extra address runs on that host only. If the host is down, the silo waits for it.</li>
        <li>Kevaso opens ports on the address and sends from it. Routing it to the machine is yours to do.</li>
      </ul>

      <h2 id="ipv6"><span class="step">3</span>IPv6 on a host</h2>
      <p>A host's <code>externalIPv6</code> is its global IPv6 address. The host's worker finds it by itself: it is the
      address the machine uses to reach the IPv6 internet. <code>spec.externalIPv6</code>, when set, wins.
      <code>bin/kvoadm kvo describe host baremetal-1</code> says what it found:</p>
      <pre>External IPv6:      2001:db8:10::5
Silo subnets:       10.64.2.0/24, fd12:3456:789a:2::/64</pre>
      <p>A host without one is IPv4 only, and says so:</p>
      <pre>External IPv6:      none: IPv4 only (no global IPv6 address; set spec.externalIPv6 if it has one)
Silo subnets:       10.64.3.0/24 (no IPv6)</pre>
      <p>Only a host with an external IPv6 address gives its silos IPv6 addresses. Their subnet is private to the host,
      so one global address is enough. With it, <code>worker: external</code> opens on the IPv6 address too.</p>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>The host kept its two main addresses and gained two named ones. A team's IP reserved <code>mail</code> by name,
      without knowing which host holds it.</p></div>

      <div class="callout warn"><strong class="t">What goes wrong</strong>
      <p>Removing an address that an IP reserves is refused: delete that IP first. <code>externalIPv6</code> takes one
      global address only. A unique local (<code>fd00::/8</code>), link-local or loopback address is refused. An
      external IP that is on none of the host's interfaces, such as a 1:1 NAT address, matches nothing yet.</p></div>

      <p>Addresses that a provider reserves and bills are in the Providers part. Next:
      <a href="#/admin/host-firewall">The host firewall</a>, which decides what reaches these addresses.</p>`
    return runLab(root, 'lab-addresses', beats)
  },
}
