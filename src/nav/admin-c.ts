import type { NavSection } from '../lessons/types.ts'
import { upgrade } from '../lessons/admin/upgrade.ts'
import { backup } from '../lessons/admin/backup.ts'
import { restore } from '../lessons/admin/restore.ts'
import { ha } from '../lessons/admin/ha.ts'
import { controlPlaneLoss } from '../lessons/admin/control-plane-loss.ts'
import { reference } from '../lessons/admin/reference.ts'

/** Part: admin. An item without `lesson` shows as planned. */
export const admin_c: NavSection[] = [
  {
    title: 'Keep it running',
    items: [
      { title: 'Upgrade', lesson: upgrade, blurb: 'kvoadm upgrade: one build per system, and silos keep running.' },
      { title: 'Back up', lesson: backup, blurb: 'kvoadm backup: one sealed file, every day, and the recovery key.' },
      { title: 'Restore', lesson: restore, blurb: 'kvoadm system install --restore: the same cluster on a fresh machine.' },
      { title: 'More control planes', lesson: ha, blurb: 'kvoadm system add: three votes in the store, so losing one stops nothing.' },
      { title: 'When the control plane is lost', lesson: controlPlaneLoss, blurb: 'What silos do, the fence, and a worker that holds.' },
    ],
  },
  {
    title: 'Reference',
    items: [
      { title: 'Every kvoadm command', lesson: reference, blurb: 'kvoadm and kevasod: every command and flag, in tables.' },
    ],
  },
]
