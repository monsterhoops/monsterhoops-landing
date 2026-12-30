export type Post = {
  slug: string; kind: 'magazine'; href: string
  title: string; kicker: string; summary: string; image: string; color: string
  class: string; order: number; cover?: boolean; draft?: boolean; date?: string; body: string
}
export type Field = { name: string; options?: string[]; optional?: boolean }
export type Klass = {
  slug: string; kind: 'classes'; href: string
  title: string; short: string; kicker: string; summary: string; line: string
  image: string; icon: string; color: string; order: number; group: string
  feature?: { kicker: string; text: string; image: string }
  form?: { title: string; minor?: boolean; fields: Field[] }
  tables: { title: string; rows: string[][] }[]
  faq?: { q: string; a: string }[]
  body: string
}
export type Content = { posts: Post[]; classes: Klass[] }
