import type { Lesson } from '../types.ts'
import { labHTML, runLab, on, off, cls, text, type Beat } from '../../ui/lab.ts'

const svg = `<svg class="viz" viewBox="0 0 720 200" role="img" aria-label="An archive comes down from the release, is checked against the checksums, is unpacked into a folder, and kvo is copied onto your PATH.">
  <g class="box" id="rel"><rect x="14" y="60" width="130" height="80" rx="12"/></g>
  <text x="79" y="96" text-anchor="middle" class="label">release</text>
  <text x="79" y="116" text-anchor="middle" class="sub">v0.1.0-rc.15</text>
  <path class="wire" id="w1" d="M144 100 L180 100"/>
  <g class="box ghost" id="zip"><rect x="180" y="60" width="190" height="80" rx="12"/></g>
  <text x="275" y="96" text-anchor="middle" class="label hide" id="zip-name">archive</text>
  <text x="275" y="116" text-anchor="middle" class="sub hide" id="zip-kind">darwin-arm64.zip</text>
  <text x="275" y="164" text-anchor="middle" class="phase" id="check"></text>
  <path class="wire" id="w2" d="M370 100 L406 100"/>
  <g class="box ghost" id="dir"><rect x="406" y="60" width="130" height="80" rx="12"/></g>
  <text x="471" y="96" text-anchor="middle" class="label hide" id="dir-name">folder</text>
  <text x="471" y="116" text-anchor="middle" class="sub hide" id="dir-kind">kvo + licences</text>
  <path class="wire" id="w3" d="M536 100 L570 100"/>
  <g class="box ghost" id="bin"><rect x="570" y="60" width="136" height="80" rx="12"/></g>
  <text x="638" y="96" text-anchor="middle" class="label hide" id="bin-name">on your PATH</text>
  <text x="638" y="116" text-anchor="middle" class="sub hide" id="bin-kind">/usr/local/bin</text>
  <text x="638" y="164" text-anchor="middle" class="phase" id="runs"></text>
</svg>`

const beats: Beat[] = [
  {
    say: 'Download the archive for your system, and the list of checksums. These lines are for a Mac with Apple Silicon.',
    cmd: "gh release download v0.1.0-rc.15 --repo dlebee/kevaso --pattern 'kvo-*-darwin-arm64.zip' --pattern SHA256SUMS",
    draw: (s) => {
      on(s, '#rel', '#w1')
      cls(s, '#zip', 'warn', 'ghost')
      cls(s, '#zip-name, #zip-kind', '', 'hide')
    },
  },
  {
    say: 'Compare the file with the release’s checksums. If it doesn’t match, delete it and download again.',
    cmd: 'shasum -a 256 --check --ignore-missing SHA256SUMS',
    out: ['ok:kvo-v0.1.0-rc.15-darwin-arm64.zip: OK'],
    draw: (s) => {
      off(s, '#rel', '#w1')
      cls(s, '#zip', 'on', 'warn')
      text(s, '#check', 'checksum OK')
    },
  },
  {
    say: 'Unpack it. You get a folder of the same name, with kvo and its licence files.',
    cmd: 'unzip kvo-v0.1.0-rc.15-darwin-arm64.zip',
    draw: (s) => {
      on(s, '#w2')
      cls(s, '#dir', 'on', 'ghost')
      cls(s, '#dir-name, #dir-kind', '', 'hide')
    },
  },
  {
    say: 'Make sure /usr/local/bin exists. This asks for your password.',
    cmd: 'sudo mkdir -p /usr/local/bin',
    draw: (s) => {
      off(s, '#w2')
      cls(s, '#bin', 'warn', 'ghost')
      cls(s, '#bin-name, #bin-kind', '', 'hide')
    },
  },
  {
    say: 'Copy kvo there. Every macOS shell has that folder on its PATH.',
    cmd: 'sudo install -m 0755 kvo-v0.1.0-rc.15-darwin-arm64/kvo /usr/local/bin/kvo',
    draw: (s) => {
      on(s, '#w3')
      cls(s, '#bin', 'on', 'warn')
    },
  },
  {
    say: 'Run it with nothing after it. It prints its usage line: kvo is installed.',
    cmd: 'kvo',
    out: ['usage: kvo apply|get|describe|top|delete|watch|exec|ssh|cp|ui|scale|reset|protect|move|restore|pane|create|secret|set|ip|approve|deny|open|close|invite|login|logout|ctx|ns|auth …'],
    draw: (s) => {
      off(s, '#w3')
      text(s, '#runs', 'kvo runs')
    },
    hold: 2600,
  },
]

export const install: Lesson = {
  id: 'use/install',
  title: 'Install kvo',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Use · Start</span>
      <h1>Install <span class="grad">kvo</span></h1>
      <p class="lead"><code>kvo</code> is the one program you need to use a cluster. It runs on macOS, Linux and Windows,
      and you take it from a release.</p>
      <p><span class="who">runs as <b>you</b> · <code>kvo</code></span></p>

      <h2 id="watch"><span class="step">1</span>The five steps, on a Mac</h2>
      <p>Download, check, unpack, put it on your PATH, run it. The steps are the same on every system. Only the lines
      differ, and they are in the tables below.</p>
      ${labHTML('lab-install', 'From a release to a kvo you can run', svg, beats)}

      <div class="callout ok"><strong class="t">What just happened</strong>
      <p>You took a signed archive from the release, proved it is the file the release published, and put the one
      program inside it where your shell looks for commands. Nothing else was installed.</p></div>

      <h2 id="download"><span class="step">2</span>Download it</h2>
      <p>With the <a href="https://cli.github.com">GitHub CLI</a>, in a folder of its own. You can also take the same two
      files from the <a href="https://github.com/dlebee/kevaso/releases">release page</a> in your browser.</p>
      <div class="table"><table>
        <tr><th>System</th><th>Download</th></tr>
        <tr><td>macOS</td><td><code>gh release download v0.1.0-rc.15 --repo dlebee/kevaso --pattern 'kvo-*-darwin-arm64.zip' --pattern SHA256SUMS</code></td></tr>
        <tr><td>Linux</td><td><code>gh release download v0.1.0-rc.15 --repo dlebee/kevaso --pattern 'kvo-*-linux-amd64.tar.gz' --pattern SHA256SUMS</code></td></tr>
        <tr><td>Windows (PowerShell)</td><td><code>gh release download v0.1.0-rc.15 --repo dlebee/kevaso --pattern 'kvo-*-windows-amd64.zip' --pattern SHA256SUMS</code></td></tr>
      </table></div>
      <p>On an Intel Mac, write <code>darwin-amd64</code>. On ARM Linux (<code>uname -m</code> says <code>aarch64</code>),
      write <code>linux-arm64</code>. Use the same name in the steps that follow. Windows builds are for x86_64 only.</p>

      <h2 id="check"><span class="step">3</span>Check it, then unpack it</h2>
      <div class="table"><table>
        <tr><th>System</th><th>Check</th><th>Unpack</th></tr>
        <tr><td>macOS</td><td><code>shasum -a 256 --check --ignore-missing SHA256SUMS</code></td><td><code>unzip kvo-v0.1.0-rc.15-darwin-arm64.zip</code></td></tr>
        <tr><td>Linux</td><td><code>sha256sum --check --ignore-missing SHA256SUMS</code></td><td><code>tar -xzf kvo-v0.1.0-rc.15-linux-amd64.tar.gz</code></td></tr>
        <tr><td>Windows</td><td><code>Get-FileHash kvo-v0.1.0-rc.15-windows-amd64.zip</code><br><code>Select-String windows-amd64 SHA256SUMS</code></td><td><code>tar -xf kvo-v0.1.0-rc.15-windows-amd64.zip</code></td></tr>
      </table></div>
      <p>macOS and Linux print the file's name and <code>OK</code>. On Windows, the hash from the first line must be the
      one on the <code>kvo-…</code> line of the second: the same letters and digits, in another case.</p>

      <h2 id="path"><span class="step">4</span>Put it on your PATH</h2>
      <div class="table"><table>
        <tr><th>System</th><th>Lines</th></tr>
        <tr><td>macOS</td><td><code>sudo mkdir -p /usr/local/bin</code><br><code>sudo install -m 0755 kvo-v0.1.0-rc.15-darwin-arm64/kvo /usr/local/bin/kvo</code></td></tr>
        <tr><td>Linux</td><td><code>sudo install -m 0755 kvo-v0.1.0-rc.15-linux-amd64/kvo /usr/local/bin/kvo</code></td></tr>
        <tr><td>Windows</td><td><code>New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\\Programs\\Kevaso"</code><br>
          <code>Move-Item kvo-v0.1.0-rc.15-windows-amd64\\kvo.exe "$env:LOCALAPPDATA\\Programs\\Kevaso"</code><br>
          <code>[Environment]::SetEnvironmentVariable("Path", [Environment]::GetEnvironmentVariable("Path", "User") + ";$env:LOCALAPPDATA\\Programs\\Kevaso", "User")</code></td></tr>
      </table></div>
      <p>On Windows the folder is in your own profile and goes on your own PATH, so you need no administrator rights.
      Close PowerShell and open a new window, which reads the new PATH.</p>

      <h2 id="run"><span class="step">5</span>Check it runs</h2>
      <pre>kvo</pre>
      <p>It prints its usage line, starting <code>usage: kvo apply|get|describe|…</code>.</p>

      <div class="callout warn"><strong class="t">The shell can't find kvo</strong>
      <p>A shell that says <code>command not found</code> (on Windows, that <code>kvo</code> is not recognized) doesn't
      have the folder on its PATH yet. Open a new window.</p></div>

      <p>For a new release, download, check and unpack it the same way and put it in the same place. It replaces the old
      one.</p>
      <p>You have <code>kvo</code>. Next, <a href="#/use/sign-in">sign in</a> with what your admin sent you.</p>`
    return runLab(root, 'lab-install', beats)
  },
}
