import './style.css'
import { parts, lessons, homePage, partOf } from './lessons/index.ts'
import type { Lesson, Part } from './lessons/types.ts'

const mark = `${import.meta.env.BASE_URL}mark.svg`
const app = document.querySelector<HTMLDivElement>('#app')!
const firstOf = (p: Part) => p.sections.flatMap((s) => s.items).find((i) => i.lesson)?.lesson

app.innerHTML = `
  <header class="topbar">
    <button class="hamburger" aria-label="Open navigation" aria-expanded="false">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
    </button>
    <a class="brand" href="#/"><img src="${mark}" alt="" />Kevaso <small>docs</small></a>
    <nav class="parts" aria-label="Parts"></nav>
  </header>
  <div class="shell">
    <aside class="sidebar" aria-label="Lessons"><nav class="nav"></nav></aside>
    <main class="content"><article class="lesson"></article></main>
  </div>`

const shell = app.querySelector<HTMLElement>('.shell')!
const navEl = app.querySelector<HTMLElement>('.nav')!
const partsEl = app.querySelector<HTMLElement>('.parts')!
const article = app.querySelector<HTMLElement>('.lesson')!
const hamburger = app.querySelector<HTMLButtonElement>('.hamburger')!
const setNav = (open: boolean) => {
  shell.classList.toggle('nav-open', open)
  hamburger.setAttribute('aria-expanded', String(open))
}
hamburger.addEventListener('click', () => setNav(!shell.classList.contains('nav-open')))
document.addEventListener('keydown', (e) => e.key === 'Escape' && setNav(false))
app.querySelector('.content')!.addEventListener('click', () => setNav(false))

function renderChrome(lesson: Lesson, part: Part) {
  partsEl.innerHTML = parts
    .map((p) => `<a href="#/${firstOf(p)?.id ?? ''}" class="${p === part && lesson !== homePage ? 'active' : ''}">${p.title} <code>${p.tool}</code></a>`)
    .join('')
  navEl.innerHTML =
    `<div class="part-title">${part.title} · ${part.tool}</div><p class="part-blurb">${part.blurb}</p>` +
    part.sections
      .map(
        (s) =>
          `<div class="nav-section">${s.title}</div><ul>${s.items
            .map((i) => `<li>${i.lesson ? `<a href="#/${i.lesson.id}" class="${i.lesson === lesson ? 'active' : ''}">${i.title}</a>` : `<span class="planned">${i.title}</span>`}</li>`)
            .join('')}</ul>`,
      )
      .join('')
}

function pager(lesson: Lesson, part: Part): string {
  const inPart = lessons.filter((l) => partOf(l) === part)
  const i = inPart.indexOf(lesson)
  if (i < 0) return ''
  const prev = inPart[i - 1]
  const next = inPart[i + 1]
  if (!prev && !next) return ''
  return `<nav class="pager">${prev ? `<a href="#/${prev.id}"><small>← Previous</small>${prev.title}</a>` : '<span></span>'}${
    next ? `<a class="next" href="#/${next.id}"><small>Next →</small>${next.title}</a>` : ''
  }</nav>`
}

let cleanup: void | (() => void)
function route() {
  const id = location.hash.replace(/^#\/?/, '')
  const lesson = lessons.find((l) => l.id === id) ?? homePage
  const part = partOf(lesson) ?? parts[0]
  if (typeof cleanup === 'function') cleanup()
  article.innerHTML = ''
  cleanup = lesson.render(article)
  article.insertAdjacentHTML('beforeend', pager(lesson, part))
  renderChrome(lesson, part)
  document.title = lesson === homePage ? 'Kevaso Docs' : `${lesson.title} · Kevaso Docs`
  setNav(false)
  window.scrollTo({ top: 0 })
}
window.addEventListener('hashchange', route)
route()
