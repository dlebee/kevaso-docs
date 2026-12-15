import type { NavSection } from '../lessons/types.ts'
import { providersWhat } from '../lessons/providers/what.ts'
import { linodeInstall } from '../lessons/providers/linode-install.ts'
import { linodeVolumes } from '../lessons/providers/linode-volumes.ts'
import { linodeNodebalancers } from '../lessons/providers/linode-nodebalancers.ts'
import { linodeIp } from '../lessons/providers/linode-ip.ts'
import { linodeDns } from '../lessons/providers/linode-dns.ts'
import { cloudflareDns } from '../lessons/providers/cloudflare-dns.ts'
import { juicefsInstall } from '../lessons/providers/juicefs-install.ts'
import { juicefsVolumes } from '../lessons/providers/juicefs-volumes.ts'
import { juicefsReplicated } from '../lessons/providers/juicefs-replicated.ts'
import { providersInterfaces } from '../lessons/providers/interfaces.ts'
import { storageClasses } from '../lessons/providers/storage-classes.ts'

/** Part: providers. An item without `lesson` shows as planned. */
export const providers: NavSection[] = [
  {
    title: 'How providers fit',
    items: [
      { title: 'What a provider is', lesson: providersWhat, blurb: 'What a provider adds, and the names Use and Administer leave out.' },
      { title: 'Interfaces, drivers and providers', lesson: providersInterfaces, blurb: 'What Kevaso calls, what a driver does, and the Provider object kevasod runs.' },
      { title: 'Storage classes', lesson: storageClasses, blurb: "A named kind of volume: a provider's storage driver and its settings." },
    ],
  },
  {
    title: 'Linode',
    items: [
      { title: 'Install the provider', lesson: linodeInstall, blurb: 'A token in a Secret, then one kvo apply of the Provider.' },
      { title: 'Volumes', lesson: linodeVolumes, blurb: 'Block Storage that follows a silo within its region.' },
      { title: 'NodeBalancers', lesson: linodeNodebalancers, blurb: 'A load balancer with its own IPv4 and IPv6 address.' },
      { title: 'An IP that follows the silo', lesson: linodeIp, blurb: 'A reserved IPv4 that moves with the silo.' },
      { title: 'DNS', lesson: linodeDns, blurb: 'Records in Linode DNS for your Ingresses.' },
    ],
  },
  {
    title: 'Cloudflare',
    items: [
      { title: 'DNS', lesson: cloudflareDns, blurb: 'A token, then DNS-only records in your Cloudflare zones.' },
    ],
  },
  {
    title: 'JuiceFS',
    items: [
      { title: 'Install the provider', lesson: juicefsInstall, blurb: 'A bucket, a metadata database, and a StorageClass per file system.' },
      { title: 'Volumes that follow a silo', lesson: juicefsVolumes, blurb: 'A folder any worker can mount, so the silo moves anywhere.' },
      { title: 'Volumes with no metadata server', lesson: juicefsReplicated, blurb: 'Only a bucket: metadata copied out every second, one writer at a time.' },
    ],
  },
]
