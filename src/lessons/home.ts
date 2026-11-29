import type { Lesson } from './types.ts'

export const home: Lesson = {
  id: '',
  title: 'Kevaso Docs',
  render(root) {
    root.innerHTML = `
      <div class="hero">
        <span class="eyebrow" style="color:var(--mint)">Kevaso docs</span>
        <h1>Stateful <span class="grad">silos</span> on the machines you bring</h1>
        <p class="lead">A silo is a microVM or a container that keeps its disk. Every page here is short: a picture
        that moves, and under it the real commands with what they print.</p>
      </div>

      <h2>Pick your door</h2>
      <div class="door">
        <a href="#/use/first-silo"><code>kvo</code><h3>Use</h3><p>Someone set up a cluster for you. Run silos, open ports, keep secrets.</p></a>
        <a href="#/admin/single-node"><code>kvoadm</code><h3>Administer</h3><p>Install a cluster from your computer, add machines, back it up, repair it.</p></a>
        <a href="#/providers/linode-ip"><code>plugins</code><h3>Providers</h3><p>What a provider adds on top: volumes, balancers, addresses that move.</p></a>
      </div>

      <h2>Why three parts</h2>
      <div class="cards">
        <div class="card"><span class="tag">Use</span><h4>One tool: kvo</h4><p>Nothing here needs admin rights. If a page says <code>kvo</code>, a signed-in user can run it.</p></div>
        <div class="card"><span class="tag">Administer</span><h4>One tool: kvoadm</h4><p>Runs from your computer over SSH. Cluster-wide changes go through <code>kvoadm kvo</code>.</p></div>
        <div class="card"><span class="tag">Providers</span><h4>Named only there</h4><p>Use and Administer never depend on a provider. What a provider adds lives in its own section.</p></div>
      </div>

      <div class="callout"><strong class="t">How to read a lesson</strong>
      <p>Each lesson has a <strong>WATCH</strong> panel. The picture and the terminal move together, and every command has
      a Copy button. A small label says who runs it: you, or the administrator.</p></div>`
  },
}
