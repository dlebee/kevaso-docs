import type { NavSection } from '../lessons/types.ts'
import { secrets } from '../lessons/use/secrets.ts'
import { secretHeaders } from '../lessons/use/secret-headers.ts'
import { secretsApprovals } from '../lessons/use/secrets-approvals.ts'
import { namespaces } from '../lessons/use/namespaces.ts'
import { reference } from '../lessons/use/reference.ts'
import { kvoPlugins } from '../lessons/use/kvo-plugins.ts'
import { panesApp } from '../lessons/use/panes-app.ts'
import { serviceAccounts } from '../lessons/use/service-accounts.ts'

/** Part: use. An item without `lesson` shows as planned. */
export const use_d: NavSection[] = [
  {
    title: 'Secrets and access',
    items: [
      { title: 'Secrets', lesson: secrets, blurb: 'Store a value, name it in a silo, watch the silo read it.' },
      { title: 'Keys the silo never holds', lesson: secretHeaders, blurb: 'proxy and intercept: the host adds the API key on the way out.' },
      { title: 'Service accounts and pull secrets', lesson: serviceAccounts, blurb: 'Pull from a private registry with a secret on the silo or on its service account.' },
      { title: 'Approvals', lesson: secretsApprovals, blurb: 'A secret that waits for a person to say yes.' },
      { title: 'Namespaces', lesson: namespaces, blurb: 'Set your default, empty one, delete one.' },
    ],
  },
  {
    title: 'Reference',
    items: [
      { title: 'Every kvo command', lesson: reference, blurb: 'All of kvo in tables, by subject.' },
    ],
  },
  {
    title: 'kvo plugins',
    items: [
      { title: 'How kvo plugins work', lesson: kvoPlugins, blurb: 'Install a program next to kvo and run it as kvo NAME.' },
      { title: 'The panes app (official)', lesson: panesApp, blurb: "Kevaso's own plugin: your silos' panes, floating on your Mac." },
    ],
  },
]
