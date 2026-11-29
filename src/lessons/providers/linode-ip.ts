import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="Two Linode workers in one region share the reserved address edge. The worker that runs the silo announces it. When the silo moves, the other worker announces it.">
  <g class="box" id="net"><rect x="14" y="14" width="150" height="70" rx="12"/></g>
  <text x="89" y="46" text-anchor="middle" class="label">internet</text>
  <text x="89" y="66" text-anchor="middle" class="sub" id="ip">edge: not reserved</text>
  <path class="wire" id="to1" d="M164 49 C 230 49 230 120 280 120"/>
  <path class="wire" id="to2" d="M164 49 C 400 20 520 60 560 96"/>
  <g class="box" id="region"><rect x="200" y="96" width="506" height="144" rx="16"/></g>
  <text x="216" y="232" class="tiny">region ca-central: the address is shared with every Linode worker here</text>
  <g class="box" id="w1"><rect x="222" y="110" width="220" height="100" rx="12"/></g>
  <text x="236" y="132" class="sub">Linode worker w1</text>
  <text x="332" y="204" text-anchor="middle" class="tiny" id="a1"></text>
  <g class="box" id="w2"><rect x="464" y="110" width="220" height="100" rx="12"/></g>
  <text x="478" y="132" class="sub">Linode worker w2</text>
  <text x="574" y="204" text-anchor="middle" class="tiny" id="a2"></text>
  <g class="box ghost" id="s1"><rect x="262" y="142" width="140" height="42" rx="9"/></g>
  <text x="332" y="168" text-anchor="middle" class="label hide" id="s1t">silo web</text>
  <g class="box ghost" id="s2"><rect x="504" y="142" width="140" height="42" rx="9"/></g>
  <text x="574" y="168" text-anchor="middle" class="label hide" id="s2t">silo web</text>
</svg>`

const beats: Beat[] = [
  {
    say: 'An admin asks Linode for a reserved IPv4 in the region. Kevaso shares it with the workers there.',
    cmd: 'bin/kvoadm kvo create ip edge -n shop --type Provider --provider linode --region ca-central',
    admin: true,
    out: ['ok:ip/edge created: its address shows in kvo get ips once reserved; a silo uses it with hostPort: { ip: edge }'],
    draw: (s) => {
      on(s, '#region')
      text(s, '#ip', 'edge: 198.51.100.20')
    },
  },
  {
    say: 'A silo names the IP in a HostPort service. The worker that runs it announces the address over BGP.',
    cmd: 'kvo apply -f web.yaml',
    out: ['ok:silo/web created'],
    draw: (s) => {
      cls(s, '#s1', 'on', 'ghost')
      cls(s, '#s1t', '', 'hide')
      on(s, '#w1', '#to1', '#net')
      text(s, '#a1', 'announces 198.51.100.20')
    },
    hold: 2400,
  },
  {
    say: 'Move the silo to the other worker in the region.',
    cmd: 'kvo move silo web -n shop --to w2 --recreate',
    out: ['silo/web: moving to w2 as a fresh copy from its image; w1 stops it first'],
    draw: (s) => {
      off(s, '#w1', '#to1')
      cls(s, '#s1', 'ghost', 'on')
      cls(s, '#s1t', 'hide')
      text(s, '#a1', '')
      cls(s, '#s2', 'warn', 'ghost')
      cls(s, '#s2t', '', 'hide')
    },
  },
  {
    say: 'The new worker announces the same address. People keep using 198.51.100.20; it answers again in about a minute.',
    draw: (s) => {
      cls(s, '#s2', 'on', 'warn')
      on(s, '#w2', '#to2')
      text(s, '#a2', 'announces 198.51.100.20')
    },
    hold: 3200,
  },
]

export const linodeIp: Lesson = {
  id: 'providers/linode-ip',
  title: 'An IP that follows the silo',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Providers · Linode</span>
      <h1>An IP that <span class="grad">follows</span> the silo</h1>
      <p class="lead">On Linode, an <strong>IP of type Provider</strong> is an IPv4 address Linode reserves for you. Whichever
      worker runs the silo announces it, so when the silo moves within the region, the address moves with it.</p>
      <p><span class="who">created by <b>an admin of the namespace</b> · <code>kvoadm kvo</code></span>
      <span class="who">used by <b>you</b> · <code>kvo</code></span></p>

      ${labHTML('lab-ip', 'One address, two workers', svg, beats)}

      <h2 id="silo"><span class="step">1</span>The silo that uses it</h2>
      <pre><span class="k">spec</span>:
  availability: { onHostLoss: Recreate }
  ports:
    - { name: web, port: 8080 }
  services:
    - type: HostPort
      <span class="hl">hostPort: { ip: edge }</span>
      ports: [{ port: web }]
  network:
    <span class="hl">egress: { source: { ip: edge } }</span>     <span class="cm"># and out from the same address</span></pre>
      <ul>
        <li>One silo holds the address at a time, and the address stays when the silo goes.</li>
        <li>The silo runs on your Linodes in that region only. A move elsewhere is refused, and the refusal names the IP.</li>
        <li>It is IPv4 only. Linode can't float an IPv6 address, because a /64 moves as one unit.</li>
      </ul>

      <h2 id="limit"><span class="step">2</span>Check your IPv4 limit first</h2>
      <p>Each Provider IP is shared with <strong>every</strong> Linode in its region, so that a move takes seconds. Linode
      counts a shared address against each Linode's IPv4 limit.</p>
      <div class="table"><table>
        <tr><th>Provider IPs in the region</th><th>IPv4 limit each Linode needs</th></tr>
        <tr><td>1</td><td>2 (its own address, plus 1)</td></tr>
        <tr><td>2, for example an IP set of two</td><td>3</td></tr>
      </table></div>
      <div class="callout warn"><strong class="t">Over the limit</strong>
      <p>The IP is reserved but waits: its <code>Shared</code> condition says to ask Linode support to allow more IPv4
      addresses per Linode, and Kevaso tries again every minute. Open a ticket in Cloud Manager and say how many you need
      per Linode. Once the limit is raised, the address answers by itself.</p></div>

      <p>The general idea, for any provider, is in <a href="#/use/first-silo">Use</a> under networking. This page is only what Linode adds.</p>`
    return runLab(root, 'lab-ip', beats)
  },
}
