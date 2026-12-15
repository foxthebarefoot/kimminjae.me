import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

function slugify(entry: string) {
  return entry
    .replace(/\.[^.]+$/, '')       // strip file extension
    .replace(/\.en$/, '-en')       // .en → -en (preserve lang marker)
    .replace(/\s+/g, '-')
    .toLowerCase();
}

function loader(base: string) {
  return glob({
    pattern: '**/*.{md,mdx}',
    base,
    generateId: ({ entry }) => slugify(entry),
  });
}

const novel = defineCollection({
  loader: loader('src/content/novel'),
  schema: z.object({
    title: z.string(),
    lang: z.enum(['ko', 'en']).default('ko'),
    series: z.string().optional(),
    chapter: z.number().optional(),
    excerpt: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    // 같은 대상끼리 묶는 연결 (겹)
    about: z.string().optional(),
  }),
});

const writing = defineCollection({
  loader: loader('src/content/writing'),
  schema: z.object({
    title: z.string(),
    lang: z.enum(['ko', 'en']).default('ko'),
    type: z.enum(['essay', 'review']),
    excerpt: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    // 같은 대상끼리 묶는 연결 (겹)
    about: z.string().optional(),
    // review fields
    bookTitle: z.string().optional(),
    bookAuthor: z.string().optional(),
    quote: z.string().optional(),
  }),
});

const devlog = defineCollection({
  loader: loader('src/content/devlog'),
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
    // 같은 대상끼리 묶는 연결 (겹)
    about: z.string().optional(),
  }),
});

const curation = defineCollection({
  loader: loader('src/content/curation'),
  schema: z.object({
    title: z.string(),
    type: z.enum(['film', 'item', 'music']),
    lang: z.enum(['ko', 'en']).default('ko'),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    // 같은 대상끼리 묶는 연결 (겹)
    about: z.string().optional(),
    note: z.string(),
    // 크게 걸릴 때 붙는 한 줄 (감상에서 고른 것). 없으면 첫 문장
    line: z.string().optional(),
    // film
    director: z.string().optional(),
    year: z.number().optional(),
    // music
    artist: z.string().optional(),
    album: z.string().optional(),
    url: z.string().optional(),
    // item
    icon: z.string().optional(),
  }),
});

const note = defineCollection({
  loader: loader('src/content/note'),
  schema: z.object({
    title: z.string().optional(),
    // 벽에 거는 한 문장 (본문에서 고른 것). 없으면 첫 문장을 쓴다
    line: z.string().optional(),
    lang: z.enum(['ko', 'en']).default('ko'),
    tags: z.array(z.string()).default([]),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    // 같은 대상끼리 묶는 연결 (겹)
    about: z.string().optional(),
  }),
});

export const collections = { novel, writing, devlog, curation, note };
