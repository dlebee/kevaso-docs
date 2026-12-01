import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 250" role="img" aria-label="Archives come from the release to your computer: kvoadm and kvo are checked and put on your PATH, and the kevasod for the machines goes into a bin folder.">
  <g class="box" id="rel"><rect x="14" y="30" width="250" height="200" rx="14"/></g>
  <text x="30" y="56" class="sub">release v0.1.0-rc.17</text>
  <g class="box" id="arch"><rect x="34" y="72" width="210" height="52" rx="9"/></g>
  <text x="139" y="94" text-anchor="middle" class="label">kvoadm and kvo</text>
  <text x="139" y="112" text-anchor="middle" class="tiny">with SHA256SUMS</text>
  <g class="box" id="kd"><rect x="34" y="170" width="210" height="46" rx="9"/></g>
  <text x="139" y="190" text-anchor="middle" class="label">kevasod</text>
  <text x="139" y="206" text-anchor="middle" class="tiny">for the machines</text>
  <path class="wire" id="dl" d="M264 98 L430 98"/>
  <text x="347" y="88" text-anchor="middle" class="tiny">gh release download</text>
  <path class="wire" id="dl2" d="M264 193 L430 193"/>
  <g class="box" id="pc"><rect x="430" y="30" width="276" height="200" rx="14"/></g>
  <text x="446" y="56" class="sub">your computer</text>
  <g class="box ghost" id="ck"><rect x="450" y="72" width="236" height="34" rx="9"/></g>
  <text x="568" y="94" text-anchor="middle" class="sub hide" id="ck-t">every file: OK</text>
  <g class="box ghost" id="path"><rect x="450" y="116" width="236" height="38" rx="9"/></g>
  <text x="568" y="140" text-anchor="middle" class="sub hide" id="path-t">/usr/local/bin: kvoadm, kvo</text>
  <g class="box ghost" id="bin"><rect x="450" y="166" width="236" height="50" rx="9"/></g>
  <text x="568" y="187" text-anchor="middle" class="label hide" id="bin-t">bin/kevasod-linux-amd64</text>
  <text x="568" y="204" text-anchor="middle" class="tiny hide" id="bin-s">named for what it runs on</text>
</svg>`

const show = (s: SVGElement, box: string, ...texts: string[]) => {
  cls(s, box, 'on', 'ghost')
  cls(s, texts.join(', '), '', 'hide')
}

const beats: Beat[] = [
  {
    say: 'Download both tools for your own system, and the checksums. The pattern kvo* takes kvo and kvoadm.',
    cmd: "gh release download v0.1.0-rc.17 --repo dlebee/kevaso --pattern 'kvo*-linux-amd64.tar.gz' --pattern SHA256SUMS",
    draw: (s) => on(s, '#rel', '#arch', '#dl', '#pc'),
  },
  {
    say: 'Compare the files with the checksums. A file that does not match: delete it and download again.',
    cmd: 'sha256sum --check --ignore-missing SHA256SUMS',
    out: ['ok:kvo-v0.1.0-rc.17-linux-amd64.tar.gz: OK', 'ok:kvoadm-v0.1.0-rc.17-linux-amd64.tar.gz: OK'],
    draw: (s) => show(s, '#ck', '#ck-t'),
  },
  {
    say: 'Each archive unpacks into a folder of its own name. Unpack the kvo archive the same way.',
    cmd: 'tar -xzf kvoadm-v0.1.0-rc.17-linux-amd64.tar.gz',
    draw: (s) => off(s, '#dl'),
  },
  {
    say: 'Put the program on your PATH. Do the same for kvo.',
    cmd: 'sudo install -m 0755 kvoadm-v0.1.0-rc.17-linux-amd64/kvoadm /usr/local/bin/kvoadm',
    draw: (s) => show(s, '#path', '#path-t'),
  },
  {
    say: 'Now kevasod. Take the build for the machine, which is often another system than your computer.',
    cmd: "gh release download v0.1.0-rc.17 --repo dlebee/kevaso --pattern 'kevasod-*-linux-amd64.tar.gz' --pattern SHA256SUMS --clobber",
    draw: (s) => on(s, '#kd', '#dl2'),
  },
  {
    say: 'Check it and unpack it as before. Then keep it in a bin folder, named for what it runs on.',
    cmd: 'mv kevasod-v0.1.0-rc.17-linux-amd64/kevasod bin/kevasod-linux-amd64',
    draw: (s) => {
      off(s, '#dl2')
      show(s, '#bin', '#bin-t', '#bin-s')
    },
  },
  {
    say: 'With no command, kvoadm prints every command it has.',
    cmd: 'kvoadm',
    admin: true,
    out: ['usage:', '  kvoadm init [--ssh-key PATH] [--cluster NAME] [--cluster-dir PATH]   the cluster folder, with your SSH key in it; touches no machine'],
    hold: 2600,
  },
]

export const install: Lesson = {
  id: 'admin/install',
  title: 'Install kvoadm',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Administer · Set up</span>
      <h1>Install <span class="grad">kvoadm</span></h1>
      <p class="lead">An administrator needs two things on their own computer: <code>kvoadm</code>, and the
      <code>kevasod</code> that <code>kvoadm</code> installs on the machines. Both come from a release.</p>
      <p><span class="who">runs as <b>the administrator</b> · <code>kvoadm</code></span></p>

      <div class="cards">
        <div class="card"><h4>kvoadm</h4><p>Runs on your computer: macOS, Linux or Windows.</p></div>
        <div class="card"><h4>kvo</h4><p><code>kvoadm kvo …</code> runs <code>kvo</code> as the cluster admin, so install it too.</p></div>
        <div class="card"><h4>kevasod</h4><p>Runs on the machines only: Linux (x86_64 and ARM) and Apple Silicon Macs. Never Windows.</p></div>
      </div>

      <h2 id="download"><span class="step">1</span>Download, check, unpack</h2>
      <p>The lab shows Linux on x86_64. The download line for each system, with the
      <a href="https://cli.github.com">GitHub CLI</a>, in a folder of its own:</p>
      ${labHTML('lab-install', 'From the release to your computer', svg, beats)}

      <div class="table"><table>
        <tr><th>Your computer</th><th>Download</th></tr>
        <tr><td>macOS</td><td><code>gh release download v0.1.0-rc.17 --repo dlebee/kevaso --pattern 'kvo*-darwin-arm64.zip' --pattern SHA256SUMS</code></td></tr>
        <tr><td>Linux</td><td><code>gh release download v0.1.0-rc.17 --repo dlebee/kevaso --pattern 'kvo*-linux-amd64.tar.gz' --pattern SHA256SUMS</code></td></tr>
        <tr><td>Windows</td><td><code>gh release download v0.1.0-rc.17 --repo dlebee/kevaso --pattern 'kvo*-windows-amd64.zip' --pattern SHA256SUMS</code></td></tr>
      </table></div>
      <p>On an Intel Mac take <code>darwin-amd64</code>. On ARM Linux (<code>uname -m</code> says <code>aarch64</code>) take
      <code>linux-arm64</code>. Windows builds are for x86_64 only. The macOS files are signed and notarized, the Windows ones signed.</p>

      <div class="table"><table>
        <tr><th>Your computer</th><th>Check</th><th>Unpack</th><th>Put on your PATH</th></tr>
        <tr><td>macOS</td><td><code>shasum -a 256 --check --ignore-missing SHA256SUMS</code></td><td><code>unzip kvoadm-v0.1.0-rc.17-darwin-arm64.zip</code></td>
          <td><code>sudo install -m 0755 kvoadm-v0.1.0-rc.17-darwin-arm64/kvoadm /usr/local/bin/kvoadm</code></td></tr>
        <tr><td>Linux</td><td><code>sha256sum --check --ignore-missing SHA256SUMS</code></td><td><code>tar -xzf kvoadm-v0.1.0-rc.17-linux-amd64.tar.gz</code></td>
          <td><code>sudo install -m 0755 kvoadm-v0.1.0-rc.17-linux-amd64/kvoadm /usr/local/bin/kvoadm</code></td></tr>
        <tr><td>Windows</td><td><code>Get-FileHash kvoadm-v0.1.0-rc.17-windows-amd64.zip</code>, then compare with <code>Select-String windows-amd64 SHA256SUMS</code></td>
          <td><code>tar -xf kvoadm-v0.1.0-rc.17-windows-amd64.zip</code></td>
          <td>Move <code>kvoadm.exe</code> and <code>kvo.exe</code> to <code>$env:LOCALAPPDATA\\Programs\\Kevaso</code> and add that folder to your own PATH</td></tr>
      </table></div>
      <p>Each line is for <code>kvoadm</code>. Run it again with <code>kvo</code> in place of <code>kvoadm</code>.</p>

      <h2 id="kevasod"><span class="step">2</span>kevasod, for the machines</h2>
      <p><code>kvoadm system install</code> and <code>kvoadm worker install</code> copy <code>kevasod</code> from your computer
      onto a machine (<code>--kevasod PATH</code>). Take the build for the machine. On the machine, <code>uname -m</code> tells you which.</p>
      <div class="table"><table>
        <tr><th>The machine</th><th>Archive</th><th>Keep it as</th></tr>
        <tr><td>Linux, <code>x86_64</code></td><td><code>kevasod-v0.1.0-rc.17-linux-amd64.tar.gz</code></td><td><code>bin/kevasod-linux-amd64</code></td></tr>
        <tr><td>Linux, <code>aarch64</code></td><td><code>kevasod-v0.1.0-rc.17-linux-arm64.tar.gz</code></td><td><code>bin/kevasod-linux-arm64</code></td></tr>
        <tr><td>A Mac worker</td><td><code>kevasod-v0.1.0-rc.17-darwin-arm64.zip</code></td><td><code>bin/kevasod-darwin-arm64</code></td></tr>
      </table></div>

      <h2 id="bin"><span class="step">3</span>The bin folder</h2>
      <p>These lessons write <code>bin/kvoadm</code> and <code>bin/kvo</code>, for programs kept in a <code>bin</code> folder
      next to where you work. With them on your PATH, type <code>kvoadm</code> and <code>kvo</code>. <code>kevasod</code> always
      stays in <code>bin</code>, since you never run it on your own computer:</p>
      <pre>bin/kvoadm system install --host hv1=root@203.0.113.10 <span class="hl">--kevasod bin/kevasod-linux-amd64</span></pre>

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>Your computer has <code>kvoadm</code> and <code>kvo</code>, checked against the release's checksums, and a
      <code>kevasod</code> for each kind of machine you will set up.</p></div>

      <div class="callout warn"><strong class="t">When it goes wrong</strong>
      <p><code>command not found</code>, or on Windows <code>kvoadm</code> is not recognized: the shell does not have the
      folder on its PATH yet. Open a new window. Later, <code>the host is aarch64 but --kevasod is built for x86_64</code>
      means you took the <code>kevasod</code> for the other CPU.</p></div>

      <p>Next: <a href="#/admin/prepare">prepare a machine</a>, so <code>kvoadm</code> has a way in.</p>`
    return runLab(root, 'lab-install', beats)
  },
}
