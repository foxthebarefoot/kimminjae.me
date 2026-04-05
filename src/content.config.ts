import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const novel = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: 'src/content/novel' }),
  schema: z.object({
    title: z.string(),
    lang: z.enum(['ko', 'en']).default('ko'),
    series: z.string().optional(),
    chapter: z.number().optional(),
    excerpt: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

const writing = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: 'src/content/writing' }),
  schema: z.object({
    title: z.string(),
    lang: z.enum(['ko', 'en']).default('ko'),
    type: z.enum(['essay', 'review']),
    excerpt: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    // review fields
    bookTitle: z.string().optional(),
    bookAuthor: z.string().optional(),
    quote: z.string().optional(),
  }),
});

const devlog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: 'src/content/devlog' }),
  schema: z.object({
    title: z.string(),
    lang: z.enum(['ko', 'en']).default('ko'),
    project: z.string(),
    tags: z.array(z.string()).default([]),
    logs: z.array(z.object({
      text: z.string(),
      type: z.enum(['comment', 'keyword', 'plain']).default('plain'),
    })).default([]),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

const curation = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: 'src/content/curation' }),
  schema: z.object({
    title: z.string(),
    type: z.enum(['film', 'item', 'music']),
    lang: z.enum(['ko', 'en']).default('ko'),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    note: z.string(),
    // film
    director: z.string().optional(),
    year: z.number().optional(),
    // music
    artist: z.string().optional(),
    album: z.string().optional(),
    spotify: z.string().optional(),
    // item
    icon: z.string().optional(),
  }),
});

const note = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: 'src/content/note' }),
  schema: z.object({
    title: z.string().optional(),
    lang: z.enum(['ko', 'en']).default('ko'),
    tags: z.array(z.string()).default([]),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { novel, writing, devlog, curation, note };
