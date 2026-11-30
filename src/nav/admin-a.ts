import type { NavSection } from '../lessons/types.ts'
import { singleNode } from '../lessons/admin/single-node.ts'
import { install } from '../lessons/admin/install.ts'
import { prepare } from '../lessons/admin/prepare.ts'
import { local } from '../lessons/admin/local.ts'
import { workers } from '../lessons/admin/workers.ts'
import { mac } from '../lessons/admin/mac.ts'
import { hostLoss } from '../lessons/admin/host-loss.ts'
import { reset } from '../lessons/admin/reset.ts'
import { clusterFolder } from '../lessons/admin/cluster-folder.ts'

/** Part: admin. An item without `lesson` shows as planned. */
export const admin_a: NavSection[] = [
  {
    title: 'Set up',
    items: [
      { title: 'Install kvoadm', lesson: install, blurb: 'kvoadm and kvo on your computer, kevasod in a bin folder for the machines.' },
      { title: 'Prepare a machine', lesson: prepare, blurb: 'A supported system, an SSH key for Kevaso, and the host key fingerprint.' },
      { title: 'The cluster folder', lesson: clusterFolder, blurb: 'kvoadm init: cluster.yaml for the team, local.yaml for you, and how to rebuild a lost folder.' },
      { title: 'Install on one machine', lesson: singleNode, blurb: 'kvoadm system install: it looks first, then installs. One host, or three.' },
      { title: 'Try it on your own computer', lesson: local, blurb: 'A whole cluster in a Linux VM on your Mac, or only the API with kevasod dev.' },
    ],
  },
  {
    title: 'Machines',
    items: [
      { title: 'Add a worker', lesson: workers, blurb: 'kvoadm worker install: it proposes runtimes and storage, asks, and prints the full command.' },
      { title: 'A Mac as a worker', lesson: mac, blurb: 'An Apple Silicon Mac runs macOS silos with tart, two at a time.' },
      { title: 'When a host is lost', lesson: hostLoss, blurb: 'Unknown after 40 seconds, then drain or remove, and what happens to its silos.' },
      { title: 'Reset a machine', lesson: reset, blurb: 'kvoadm reset: what it removes, what it keeps, and the checklist.' },
    ],
  },
]
