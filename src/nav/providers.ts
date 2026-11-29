import type { NavSection } from '../lessons/types.ts'
import { providersWhat } from '../lessons/providers/what.ts'
import { linodeInstall } from '../lessons/providers/linode-install.ts'
import { linodeVolumes } from '../lessons/providers/linode-volumes.ts'
import { linodeNodebalancers } from '../lessons/providers/linode-nodebalancers.ts'
import { linodeIp } from '../lessons/providers/linode-ip.ts'
import { linodeDns } from '../lessons/providers/linode-dns.ts'
import { juicefsInstall } from '../lessons/providers/juicefs-install.ts'
import { juicefsVolumes } from '../lessons/providers/juicefs-volumes.ts'

/** Part: providers. An item without `lesson` shows as planned. */
export const providers: NavSection[] = [
  {
    title: 'How providers fit',
    items: [
      { title: 'What a provider is', lesson: providersWhat, blurb: 'A plugin that adds one cloud or storage system to core.' },
    ],
  },
  {
    title: 'Linode',
    items: [
      { title: 'Install the provider', lesson: linodeInstall, blurb: 'A token as a cluster secret, then one install command.' },
      { title: 'Volumes', lesson: linodeVolumes, blurb: 'Block Storage that follows a silo within its region.' },
      { title: 'NodeBalancers', lesson: linodeNodebalancers, blurb: 'A load balancer with its own IPv4 and IPv6 address.' },
      { title: 'An IP that follows the silo', lesson: linodeIp, blurb: 'A reserved IPv4 that moves with the silo.' },
      { title: 'DNS', lesson: linodeDns, blurb: 'Records in Linode DNS for your Ingresses.' },
    ],
  },
  {
    title: 'JuiceFS',
    items: [
      { title: 'Install the provider', lesson: juicefsInstall, blurb: 'A bucket, a metadata database and one cluster secret.' },
      { title: 'Volumes that follow a silo', lesson: juicefsVolumes, blurb: 'A folder any worker can mount, so the silo moves anywhere.' },
    ],
  },
]
