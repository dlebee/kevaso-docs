import type { NavSection } from '../lessons/types.ts'
import { threeWaysIn } from '../lessons/use/networking.ts'
import { egress } from '../lessons/use/egress.ts'
import { addressModel } from '../lessons/use/model.ts'
import { keptIps } from '../lessons/use/ips.ts'
import { leasedPorts } from '../lessons/use/leases.ts'
import { ipv6Edge } from '../lessons/use/ipv6.ts'
import { ingressSites } from '../lessons/use/ingress.ts'
import { dnsRecords } from '../lessons/use/dns-records.ts'

/** Part: use. An item without `lesson` shows as planned. */
export const use_c: NavSection[] = [
  {
    title: 'Networking',
    items: [
      { title: 'Three ways in', lesson: threeWaysIn, blurb: 'Open one port to another silo, at the worker, and behind a balancer.' },
      { title: 'Where a silo can go out', lesson: egress, blurb: 'Open by default; an EgressPolicy narrows it to what it lists.' },
      { title: 'Addresses, ports and names', lesson: addressModel, blurb: 'What each address means, and what a .kevaso name answers.' },
      { title: 'IPs that stay', lesson: keptIps, blurb: 'An address that outlives the silo using it, and one per instance.' },
      { title: 'Leased ports', lesson: leasedPorts, blurb: 'A port that opens for an hour, then closes by itself.' },
      { title: 'IPv6', lesson: ipv6Edge, blurb: 'The same port on IPv4 and IPv6, where the worker has both.' },
      { title: 'Ingress', lesson: ingressSites, blurb: 'A host name, a certificate and a private silo behind them.' },
      { title: 'DNS records', lesson: dnsRecords, blurb: 'A record by hand, or one per host name of an Ingress.' },
    ],
  },
]
