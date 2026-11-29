import type { NavSection } from '../lessons/types.ts'
import { firstSilo } from '../lessons/use/first-silo.ts'
import { install } from '../lessons/use/install.ts'
import { signIn } from '../lessons/use/sign-in.ts'
import { concepts } from '../lessons/use/concepts.ts'
import { runtimes } from '../lessons/use/runtimes.ts'
import { probes } from '../lessons/use/probes.ts'
import { daemons } from '../lessons/use/daemons.ts'

/** Part: use. An item without `lesson` shows as planned. */
export const use_a: NavSection[] = [
  {
    title: 'Start',
    items: [
      { title: 'Install kvo', lesson: install, blurb: 'Download, check, unpack, and put kvo on your PATH.' },
      { title: 'Sign in and contexts', lesson: signIn, blurb: 'An invite code, one browser page, and a session that renews itself.' },
      { title: 'Concepts in five minutes', lesson: concepts, blurb: 'Cluster, host, silo, namespace: the words every lesson uses.' },
    ],
  },
  {
    title: 'Silos',
    items: [
      { title: 'Your first silo', lesson: firstSilo, blurb: 'A file, one command, a running microVM.' },
      { title: 'Runtimes', lesson: runtimes, blurb: 'MicroVM, container or sandbox: one field decides how a silo is made.' },
      { title: 'Probes', lesson: probes, blurb: 'Checks that say a silo came up, can take work, and is still healthy.' },
      { title: 'Daemons and upkeep', lesson: daemons, blurb: 'Processes kept running, and checks that fix what they find.' },
    ],
  },
]
