export interface Lesson {
  /** URL slug, used as `#/<id>` */
  id: string
  title: string
  render: (root: HTMLElement) => void | (() => void)
}
export interface NavItem { title: string; lesson?: Lesson; blurb?: string }
export interface NavSection { title: string; items: NavItem[] }
/** A part is one audience and one tool: Use (kvo), Administer (kvoadm), Providers. */
export interface Part { id: 'use' | 'admin' | 'providers'; title: string; tool: string; blurb: string; sections: NavSection[] }
