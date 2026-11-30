import type { NavSection } from '../lessons/types.ts'
import { placement } from '../lessons/use/placement.ts'
import { volumes } from '../lessons/use/volumes.ts'
import { sets } from '../lessons/use/sets.ts'
import { moves } from '../lessons/use/moves.ts'
import { terminals } from '../lessons/use/terminals.ts'
import { usage } from '../lessons/use/usage.ts'
import { resources } from '../lessons/use/resources.ts'

/** Part: use. An item without `lesson` shows as planned. */
export const use_b: NavSection[] = [
  {
    title: 'Silos',
    items: [
      { title: 'Sizing a silo', lesson: resources, blurb: 'Requests and limits: what is reserved, what is capped.' },
      { title: 'Volumes', lesson: volumes, blurb: 'Storage that outlives a reset, and what lets it travel.' },
      { title: 'Sets of silos', lesson: sets, blurb: 'One template, many silos: create, grow, shrink, roll out.' },
      { title: 'Where a silo runs', lesson: placement, blurb: 'Pick workers by label, region or zone.' },
      { title: 'Moves', lesson: moves, blurb: 'What can move, what the silo wants, and moving one by hand.' },
      { title: 'Terminals and panes', lesson: terminals, blurb: 'Five ways into a silo, and one way for it to report out.' },
      { title: 'What silos use (kvo top)', lesson: usage, blurb: 'CPU and memory right now, read from the hosts.' },
    ],
  },
]
