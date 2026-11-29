import type { Lesson, NavSection, Part } from './types.ts'
import { home } from './home.ts'
import { use_a } from '../nav/use-a.ts'
import { use_b } from '../nav/use-b.ts'
import { use_c } from '../nav/use-c.ts'
import { use_d } from '../nav/use-d.ts'
import { admin_a } from '../nav/admin-a.ts'
import { admin_b } from '../nav/admin-b.ts'
import { admin_c } from '../nav/admin-c.ts'
import { providers } from '../nav/providers.ts'

/** Sections with the same title, from different nav files, become one. */
function merge(...lists: NavSection[][]): NavSection[] {
  const out: NavSection[] = []
  for (const s of lists.flat()) {
    const have = out.find((o) => o.title === s.title)
    if (have) have.items.push(...s.items)
    else out.push({ title: s.title, items: [...s.items] })
  }
  return out
}
const order = (secs: NavSection[], titles: string[]) => [...secs].sort((a, b) => titles.indexOf(a.title) - titles.indexOf(b.title))

/** Three parts, kept apart: what you run with kvo, what an administrator runs with kvoadm,
 * and what each provider adds. A provider's name appears only in its own part. */
export const parts: Part[] = [
  { id: 'use', title: 'Use', tool: 'kvo', blurb: 'Run silos on a cluster someone set up. Everything here is the kvo command.',
    sections: order(merge(use_a, use_b, use_c, use_d), ['Start', 'Silos', 'Networking', 'Secrets and access', 'kvo plugins', 'Reference']) },
  { id: 'admin', title: 'Administer', tool: 'kvoadm', blurb: 'Install, grow and repair a cluster from your computer. Everything here is the kvoadm command.',
    sections: order(merge(admin_a, admin_b, admin_c), ['Set up', 'Machines', 'People', 'Traffic', 'Keep it running', 'Extend', 'Reference']) },
  { id: 'providers', title: 'Providers', tool: 'plugins', blurb: 'What each provider adds: its volumes, balancers and addresses. One section per provider.',
    sections: providers },
]

export const homePage: Lesson = home
export const lessons: Lesson[] = parts.flatMap((p) => p.sections.flatMap((s) => s.items.flatMap((i) => (i.lesson ? [i.lesson] : []))))
export const partOf = (l: Lesson): Part | undefined => parts.find((p) => p.sections.some((s) => s.items.some((i) => i.lesson === l)))
