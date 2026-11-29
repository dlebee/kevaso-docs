import type { Lesson, Part } from './types.ts'
import { home } from './home.ts'
import { firstSilo } from './use/first-silo.ts'
import { singleNode } from './admin/single-node.ts'
import { linodeIp } from './providers/linode-ip.ts'

/** Three parts, kept apart: what you run with kvo, what an administrator runs with kvoadm,
 * and what each provider adds. A provider's name appears only in its own part. */
export const parts: Part[] = [
  {
    id: 'use',
    title: 'Use',
    tool: 'kvo',
    blurb: 'Run silos on a cluster someone set up. Everything here is the kvo command.',
    sections: [
      { title: 'Start', items: [{ title: 'Install kvo' }, { title: 'Sign in and contexts' }, { title: 'Concepts in five minutes' }] },
      {
        title: 'Silos',
        items: [
          { title: 'Your first silo', lesson: firstSilo, blurb: 'A file, one command, a running microVM.' },
          { title: 'Runtimes' },
          { title: 'Probes' },
          { title: 'Daemons and upkeep' },
          { title: 'Volumes' },
          { title: 'Sets of silos' },
          { title: 'Moves' },
          { title: 'Terminals and panes' },
          { title: 'What silos use (kvo top)' },
        ],
      },
      {
        title: 'Networking',
        items: [{ title: 'Three ways in' }, { title: 'Addresses, ports and names' }, { title: 'IPs that stay' }, { title: 'Leased ports' }, { title: 'IPv6' }, { title: 'Ingress' }],
      },
      { title: 'Secrets and access', items: [{ title: 'Secrets and grants' }, { title: 'Namespaces' }] },
      { title: 'Reference', items: [{ title: 'Every kvo command' }] },
    ],
  },
  {
    id: 'admin',
    title: 'Administer',
    tool: 'kvoadm',
    blurb: 'Install, grow and repair a cluster from your computer. Everything here is the kvoadm command.',
    sections: [
      {
        title: 'Set up',
        items: [
          { title: 'Install kvoadm' },
          { title: 'Prepare a machine' },
          { title: 'Install on one machine', lesson: singleNode, blurb: 'kvoadm init: it looks first, then installs.' },
          { title: 'Try it on your own computer' },
        ],
      },
      { title: 'Machines', items: [{ title: 'Add a worker' }, { title: 'A Mac as a worker' }, { title: 'When a host is lost' }, { title: 'Reset a machine' }] },
      { title: 'People', items: [{ title: 'Invites, roles and sign-in' }] },
      { title: 'Traffic', items: [{ title: 'Host addresses' }, { title: 'Ingress controllers' }, { title: 'Certificates' }] },
      { title: 'Keep it running', items: [{ title: 'Upgrade' }, { title: 'Backup and restore' }, { title: 'More control planes' }, { title: 'When the control plane is lost' }] },
      { title: 'Extend', items: [{ title: 'Plugins' }, { title: 'Your own kinds' }, { title: 'Policies' }] },
      { title: 'Reference', items: [{ title: 'Every kvoadm command' }] },
    ],
  },
  {
    id: 'providers',
    title: 'Providers',
    tool: 'plugins',
    blurb: 'What each provider adds: its volumes, balancers and addresses. One section per provider.',
    sections: [
      { title: 'How providers fit', items: [{ title: 'What a provider is' }] },
      {
        title: 'Linode',
        items: [
          { title: 'Install the provider' },
          { title: 'Volumes' },
          { title: 'NodeBalancers' },
          { title: 'An IP that follows the silo', lesson: linodeIp, blurb: 'A reserved IPv4 that moves with the silo.' },
          { title: 'DNS' },
        ],
      },
      { title: 'JuiceFS', items: [{ title: 'Install the provider' }, { title: 'Volumes that follow a silo' }] },
    ],
  },
]

export const homePage: Lesson = home
export const lessons: Lesson[] = parts.flatMap((p) => p.sections.flatMap((s) => s.items.flatMap((i) => (i.lesson ? [i.lesson] : []))))
export const partOf = (l: Lesson): Part | undefined => parts.find((p) => p.sections.some((s) => s.items.some((i) => i.lesson === l)))
