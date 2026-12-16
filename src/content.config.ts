import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// 모든 글은 src/content/pieces/ 한 곳에 둔다. 하위 폴더(연도 등)는 정리용일 뿐이고
// 주소에는 파일 이름만 쓰인다: pieces/2026/animal.md → /sketch/animal/
// 형식(여백·큐레이션…)은 폴더가 아니라 frontmatter의 `form`으로 정한다.
// 새로 쓸 때는 templates/ 의 파일을 복사하거나 VS Code에서 fm- 스니펫을 쓴다.

function slugify(entry: string) {
  return entry
    .replace(/^.*\//, '')          // 폴더는 주소에 넣지 않는다
    .replace(/\.[^.]+$/, '')       // strip file extension
    .replace(/\.en$/, '-en')       // .en → -en (preserve lang marker)
    .replace(/\s+/g, '-')
    .toLowerCase();
}

// 템플릿에서 비워 둔 칸(`about:` 이나 `line: ""`)은 안 쓴 것으로 친다.
const blank = (v: unknown) => (v === null || v === '' ? undefined : v);
const opt = <T extends z.ZodTypeAny>(t: T) => z.preprocess(blank, t.optional());
// 필수 글자 칸이 비어 있으면 빌드(와 astro sync)가 알려준다.
const req = () => z.string({ required_error: '필수 칸이 없어' }).min(1, '필수 칸이 비어 있어');

// ── 모든 형식에 공통 ───────────────────────────────────
const common = {
  title: req(),
  date: z.coerce.date({ required_error: '날짜(date)가 없어' }),
  /** 고쳐 쓴 날 */
  updated: opt(z.coerce.date()),
  /** 구체적 대상(글 한 편으로 끝날 수 있는 것). 같은 about끼리 겹으로 묶인다.
   *  여러 줄이 합쳐진 조각은 [A, B]처럼 여럿. 벽에서는 첫 번째 about의 더미에 걸린다.
   *  끝나지 않는 넓은 주제는 about이 아니라 tags(결)로. */
  about: z.preprocess(
    (v) => (blank(v) === undefined ? [] : typeof v === 'string' ? [v] : (v as unknown[]).filter((x) => blank(x) !== undefined)),
    z.array(z.string()).default([]),
  ),
  /** 결: 넓은 주제 (필터용) */
  tags: z.preprocess(blank, z.array(z.string()).default([])),
  /** 벽에 거는 한 문장 (본문에서 고른 것). 없으면 첫 문장 */
  line: opt(z.string()),
  lang: z.enum(['ko', 'en']).default('ko'),
  draft: z.boolean().default(false),
  /** 원본이 다른 곳(온들 등)에 있으면 그 주소 */
  canonical: opt(z.string()),
  /** 연재: 서로 다른 회차를 순서대로 잇는다 (겹과 다름. 겹은 같은 것을 다시 쓴 버전) */
  series: opt(z.string()),
  part: opt(z.number().int().positive()),
};

// 큐레이션 대상 종류. 늘릴 때는 여기와 src/lib/labels.ts 의 curationTypes 두 곳.
export const CURATION_TYPES = [
  'music', 'film', 'series', 'book', 'video', 'podcast',
  'game', 'item', 'tool', 'paper', 'place', 'show',
] as const;

const note = z.object({
  form: z.literal('note'),
  ...common,
  title: opt(z.string()),
});

/** 초고: 글이 되기 전 단계. 완성된 글(writing)은 온들에서 온다 */
const sketch = z.object({
  form: z.literal('sketch'),
  ...common,
});

const curation = z.object({
  form: z.literal('curation'),
  ...common,
  type: z.enum(CURATION_TYPES),
  /** 감상 전문 */
  note: req(),
  /** 만든 이: 아티스트, 감독, 저자, 제조사, 채널 … */
  by: opt(z.string()),
  year: opt(z.number()),
  /** 매체·플랫폼·출판사 */
  via: opt(z.string()),
  /** 장소 */
  where: opt(z.string()),
  season: opt(z.number()),
  /** 전시·공연이 끝나는 날 */
  until: opt(z.coerce.date()),
  /** Spotify·YouTube·상품 페이지. 있으면 점묘 이미지 */
  url: opt(z.string()),
});

const devlog = z.object({
  form: z.literal('devlog'),
  ...common,
  project: req(),
  logs: z.array(z.object({
    text: z.string(),
    type: z.enum(['comment', 'keyword', 'plain']).default('plain'),
  })).default([]),
});

const writing = z.object({
  form: z.literal('writing'),
  ...common,
  type: z.enum(['essay', 'review', 'travel']),
  excerpt: req(),
  // review
  bookTitle: opt(z.string()),
  bookAuthor: opt(z.string()),
  quote: opt(z.string()),
  // travel
  where: opt(z.string()),
  period: opt(z.string()),
});

const novel = z.object({
  form: z.literal('novel'),
  ...common,
  /** 소설은 회차를 chapter로도 쓸 수 있다 (part와 같은 뜻) */
  chapter: opt(z.number()),
  excerpt: req(),
});

const pieces = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: 'src/content/pieces',
    generateId: ({ entry }) => slugify(entry),
  }),
  schema: z.discriminatedUnion('form', [note, sketch, curation, devlog, writing, novel]),
});

export const collections = { pieces };
