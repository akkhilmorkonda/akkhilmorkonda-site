// Loads src/data/portfolio.yaml (the single source of truth), validates it, and exposes
// the shapes pages use. Edit the YAML, not this file.
import yaml from 'js-yaml';
import { z } from 'astro/zod';
import raw from './portfolio.yaml?raw';

const str = z.string().min(1);
const stat = z.object({ value: z.union([str, z.number()]).transform(String), label: str });
const page = z.object({
  title: str, crumb: str, description: str,
  headline: str, roleLine: str, lead: str,
  stats: z.array(stat).optional(),
  chain: z.array(z.object({ label: str, sub: str, on: z.boolean().optional() })).optional(),
  // every deep dive answers What, Why, How, Results (CLAUDE.md): once for the page,
  // or, on a showcase page, once per core project
  brief: z.object({ what: str, why: str, how: z.array(str).min(1), results: z.array(str).min(1) }).optional(),
  showcase: z.boolean().optional(),
  image: z.object({ src: str, alt: str, credit: str.optional() }).optional(),
  core: z.array(z.object({
    key: str, title: str, summary: str,
    what: str, why: str, how: z.array(str).min(1).optional(), stack: z.array(str).optional(), results: z.array(str).min(1),
    // in place of `how`: the breakdown split into overviews, e.g. hardware then software (Overview.astro)
    overview: z.array(z.object({ key: str, title: str, lead: str, how: z.array(str).min(1), stack: z.array(str).optional() })).optional(),
  }).refine(c => c.how || c.overview?.length, c => ({ message: `core project "${c.title}" needs how or overview` }))).optional(),
  // `result` is kept for the record (resume use) but not shown on the page (Akkhil, Sept 27, 2026)
  more: z.array(z.object({ title: str, summary: str, stack: z.array(str).optional(), result: str.optional() })).optional(),
}).refine(p => p.brief || (p.showcase && p.core?.length), p => ({ message: `page "${p.title}" needs a brief, or showcase: true with core projects` }));
const notes = { facts: z.array(str).optional(), sources: z.array(str).optional(), open: z.array(str).optional() };

const schema = z.object({
  site: z.object({ name: str, description: str, email: str, linkedin: str, github: z.string().nullable(), resume: z.string().nullable(), portrait: z.string().nullable() }),
  hero: z.object({ headline: str, sub: str }),
  about: str,
  education: z.object({ school: str, degree: str, minor: str, dates: str, gpa: str, ta: z.object({ course: str, dates: str, text: str }) }),
  logos: z.array(z.object({ name: str, src: str, ratio: str, h: z.number() })),
  // an incoming role has no slug, page or summary yet: its row shows without a link
  experience: z.array(z.object({ slug: str.optional(), company: str, role: str, dates: str, summary: str.optional(), stat: z.union([str, z.number()]).transform(String).optional(), statLabel: str.optional(), page: page.optional(), ...notes })
    .refine(e => !e.slug || e.page, e => ({ message: `experience "${e.company}" has a slug but no page:` }))),
  projects: z.array(z.object({ name: str, slug: str.optional(), status: z.enum(['live', 'in-progress', 'hidden']), feature: z.boolean().optional(), tag: z.string(), text: str, link: z.string().url().optional(), page: page.optional(), ...notes })
    .refine(p => !p.slug || p.page, p => ({ message: `project "${p.name}" has a slug but no page:` }))),
  research: z.array(z.object({ slug: str.optional(), lab: str, role: str, dates: str, text: str, link: z.string().url().optional(), page: page.optional(), ...notes })
    .refine(r => !r.slug || r.page, r => ({ message: `research "${r.lab}" has a slug but no page:` }))),
  open: z.array(str).optional(),
});

const parsed = schema.safeParse(yaml.load(raw));
if (!parsed.success) {
  const msg = parsed.error.issues.map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`src/data/portfolio.yaml is invalid:\n${msg}`);
}
const data = parsed.data;

export const { site, hero, about, education, logos, experience, research } = data;
export const projects = data.projects.filter(p => p.status === 'live');
export const inProgress = data.projects.filter(p => p.status === 'in-progress');

/** Every live deep dive in homepage order: { href, title, sub, img }. Drives the Next link, the 404 list and link previews. */
export const sequence = [
  ...experience.filter(e => e.slug).map(e => ({ href: `/experience/${e.slug}`, title: e.company, sub: e.role })),
  ...projects.filter(p => p.slug).map(p => ({ href: `/projects/${p.slug}`, title: p.name, sub: p.tag })),
  ...research.filter(r => r.slug).map(r => ({ href: `/research/${r.slug}`, title: r.lab, sub: r.role })),
];

/** Core project by key within a deep dive: core(e, 'optical'). */
export const core = (e, key) => { const c = e.page.core?.find(x => x.key === key); if (!c) throw new Error('No core project ' + key + ' in ' + e.page.title); return c; };

/** Deep-dive data for a page: entry('experience' | 'projects' | 'research', slug). */
export function entry(kind, slug) {
  const e = data[kind].find(x => x.slug === slug);
  if (!e?.page) throw new Error(`No page for ${kind}/${slug} in portfolio.yaml`);
  return e;
}
