import { $, esc } from './dom.ts'

/** One beat of a lab: a caption, an optional command with its output, and what the picture does. */
export interface Beat {
  say: string
  /** The command a person types. `admin: true` marks a kvoadm (administrator) command. */
  cmd?: string
  admin?: boolean
  /** Output lines; a leading "ok:", "err:" or "warn:" colors the line. */
  out?: string[]
  /** Change the picture: called with the lab's <svg>. */
  draw?: (svg: SVGElement) => void
  /** How long to hold after the output, in ms (default 1600). */
  hold?: number
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Markup for a lab: a picture, a caption, a terminal and the commands to copy. */
export function labHTML(id: string, title: string, svg: string, beats: Beat[]): string {
  const cmds = beats.filter((b) => b.cmd)
  return `<section class="lab" id="${id}">
    <div class="lab-head"><span class="badge">WATCH</span><strong>${title}</strong><span class="spacer"></span>
      <button class="btn" data-k="replay" type="button">Replay</button></div>
    <div class="lab-body">
      ${svg}
      <p class="caption" data-k="caption" aria-live="polite"></p>
      <div class="term" data-k="term" tabindex="0" aria-label="Terminal"></div>
      <div class="cmds">${cmds
        .map((b) => `<div class="cmdline"><span>${esc(b.cmd!)}</span><button class="btn" type="button" data-copy="${esc(b.cmd!)}">Copy</button></div>`)
        .join('')}</div>
    </div></section>`
}

/** on(svg,'#a','#b') adds class "on"; off() removes it; set() swaps any class. */
export const on = (svg: SVGElement, ...sel: string[]) => sel.forEach((s) => svg.querySelectorAll(s).forEach((e) => e.classList.add('on')))
export const off = (svg: SVGElement, ...sel: string[]) => sel.forEach((s) => svg.querySelectorAll(s).forEach((e) => e.classList.remove('on')))
export const cls = (svg: SVGElement, sel: string, add: string, remove = '') =>
  svg.querySelectorAll(sel).forEach((e) => {
    if (remove) e.classList.remove(...remove.split(' '))
    if (add) e.classList.add(...add.split(' '))
  })
export const text = (svg: SVGElement, sel: string, t: string) => svg.querySelectorAll(sel).forEach((e) => (e.textContent = t))

/** Plays the beats in a loop while the lab is on screen. Returns a stop function. */
export function runLab(root: HTMLElement, id: string, beats: Beat[]): () => void {
  const lab = $(root, `#${id}`)
  const svg = $<SVGElement>(lab, 'svg')
  const term = $(lab, '[data-k=term]')
  const cap = $(lab, '[data-k=caption]')
  const initial = svg.innerHTML
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let run = 0
  let visible = false
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.25 })
  io.observe(lab)

  const line = (cls: string, t: string) => {
    const d = document.createElement('div')
    d.className = cls
    d.textContent = t
    term.append(d)
    term.scrollTop = term.scrollHeight
    return d
  }

  async function play(me: number) {
    const alive = () => me === run
    const wait = async (ms: number) => {
      await sleep(ms)
      while (alive() && !visible) await sleep(250)
      return alive()
    }
    while (alive() && !visible) await sleep(250)
    while (alive()) {
      svg.innerHTML = initial
      term.textContent = ''
      for (const b of beats) {
        cap.classList.remove('fade-in')
        void cap.offsetWidth
        cap.textContent = b.say
        cap.classList.add('fade-in')
        if (b.cmd) {
          const d = line('cmd' + (b.admin ? ' admin' : ''), '')
          if (reduced) d.textContent = b.cmd
          else
            for (const ch of b.cmd) {
              d.textContent += ch
              if (!(await wait(14))) return
            }
          if (!(await wait(350))) return
        }
        b.draw?.(svg)
        for (const o of b.out ?? []) {
          const m = /^(ok|err|warn):(.*)$/s.exec(o)
          line(m ? m[1] : 'out', m ? m[2] : o)
          if (!(await wait(140))) return
        }
        if (!(await wait(b.hold ?? 1600))) return
      }
      if (!(await wait(3500))) return
    }
  }

  const replay = () => void play(++run)
  $(lab, '[data-k=replay]').addEventListener('click', replay)
  lab.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]')
    if (!b) return
    navigator.clipboard?.writeText(b.dataset.copy!).then(
      () => { b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1200) },
      () => { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling!); getSelection()?.removeAllRanges(); getSelection()?.addRange(r) },
    )
  })
  replay()
  return () => { run++; io.disconnect() }
}
