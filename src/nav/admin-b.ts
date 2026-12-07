import type { NavSection } from '../lessons/types.ts'
import { access } from '../lessons/admin/access.ts'
import { addresses } from '../lessons/admin/addresses.ts'
import { hostFirewall } from '../lessons/admin/host-firewall.ts'
import { ingressControllers } from '../lessons/admin/ingress.ts'
import { certificates } from '../lessons/admin/certificates.ts'
import { plugins } from '../lessons/admin/plugins.ts'
import { kinds } from '../lessons/admin/kinds.ts'
import { policies } from '../lessons/admin/policies.ts'
import { operators } from '../lessons/admin/operators.ts'

/** Part: admin. An item without `lesson` shows as planned. */
export const admin_b: NavSection[] = [
  {
    title: 'People',
    items: [
      { title: 'Invites, roles and sign-in', lesson: access, blurb: 'A role and a one-time code: no passwords.' },
    ],
  },
  {
    title: 'Traffic',
    items: [
      { title: 'Host addresses', lesson: addresses, blurb: 'Internal, external and named extra addresses, and IPv6.' },
      { title: 'The host firewall', lesson: hostFirewall, blurb: 'On by default: nftables drops what Kevaso didn\'t open. Let in more with spec.firewall.allow and trust.' },
      { title: 'Ingress controllers', lesson: ingressControllers, blurb: 'A stock proxy in a silo, and which namespace may publish which name.' },
      { title: 'Certificates', lesson: certificates, blurb: "Issuers: Let's Encrypt, the internal CA, and which names are allowed." },
    ],
  },
  {
    title: 'Extend',
    items: [
      { title: 'Extend a cluster', lesson: plugins, blurb: 'Drivers, providers, operators and plugins: what each is and who adds it.' },
      { title: 'Your own kinds', lesson: kinds, blurb: 'Define a kind at runtime with a KindDefinition.' },
      { title: 'Policies', lesson: policies, blurb: 'CEL rules that set fields or refuse a write.' },
      { title: 'Operators', lesson: operators, blurb: 'Your own kinds with a controller, running in a silo as a service account.' },
    ],
  },
]
