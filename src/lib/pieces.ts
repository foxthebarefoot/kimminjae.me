import { getLocalizedCollection, type Lang } from './i18n';
import { projects } from '../data/projects';
import { thumbSet, type ThumbSet } from './dither';

// 벽에 거는 조각. 컬렉션(형식)과 상관없이 한 가지 모양으로 모은다.
export type Kind = 'writing' | 'novel' | 'devlog' | 'sketch' | 'note' | 'curation' | 'project';
export type Size = 'L' | 'M' | 'N' | 'P' | 'T' | 'CL' | 'C' | 'Q' | 'S';

export interface Piece {
  kind: Kind;
  key: string;
  title: string;
  href: string;
  external?: boolean;
  date?: Date;
  /** 벽에서 묶이는 about (abouts의 첫 번째) */
  about?: string;
  /** 이 조각이 속한 모든 about. 여럿이면 줄이 합쳐지는 자리 */
  abouts?: string[];
  excerpt?: string;
  sub?: string;
  /** 벽에 거는 한 문장 */
  line?: string;
  logs?: { text: string; type: string }[];
  thumb?: ThumbSet | null;
  /** 원본 링크 (큐레이션의 유튜브·스포티파이 등) */
  source?: string;
  /** 컬렉션 항목. 시트에서 본문을 렌더링할 때 쓴다 */
  entry?: any;
  /** 시트로 띄울 때의 id. 없으면 페이지로 넘어간다 (글·소설·프로젝트) */
  sheetId?: string;
  /** 글처럼 읽는 조각: 이름만 남기고 덮는 창으로 */
  cover?: boolean;
  /** 연재 이름과 회차. 겹(about)과 따로 논다 */
  series?: string;
  part?: number;
}

export interface Tile {
  top: Piece;
  /** 실제 겹 수 (벽에는 최대 3장만 그린다) */
  count: number;
  /** 뒤에 깔 종이 장수: 0~2 */
  under: number;
  /** 맨 뒤 종이 모서리에 보일 썸네일 */
  underThumb?: ThumbSet | null;
  size: Size;
  label: string;
  /** 같은 실의 조각들, 오래된 순 */
  members: Piece[];
}

const FORM: Record<Lang, Record<Kind, string>> = {
  ko: { writing: '글', novel: '소설', devlog: '개발', sketch: '초고', note: '여백', curation: '큐레이션', project: '프로젝트' },
  en: { writing: 'Writing', novel: 'Novel', devlog: 'Dev', sketch: 'Draft', note: 'Margin', curation: 'Curation', project: 'Project' },
};
const KO_COUNT = ['', '한 겹', '두 겹', '세 겹', '네 겹', '다섯 겹', '여섯 겹', '일곱 겹', '여덟 겹', '아홉 겹'];
const RANK: Record<Kind, number> = { writing: 0, novel: 1, devlog: 2, sketch: 3, note: 4, curation: 5, project: 6 };

export function formLabel(kind: Kind, lang: Lang) {
  return FORM[lang][kind];
}

function countLabel(n: number, lang: Lang) {
  if (lang === 'en') return n === 1 ? '1 layer' : `${n} layers`;
  return KO_COUNT[n] ?? `${n}겹`;
}

const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();

/** 연재 회차 라벨: '연재 2회' / 'Part 2'. 연재가 아니면 undefined */
export function partLabel(p: Piece, lang: Lang) {
  if (!p.series || !p.part) return undefined;
  return lang === 'en' ? `Part ${p.part}` : `연재 ${p.part}회`;
}

/** 같은 연재의 회차들 (회차 → 날짜 순) */
export function seriesOf(p: Piece, pieces: Piece[]) {
  if (!p.series) return [];
  const k = norm(p.series);
  const t = (x: Piece) => x.date?.getTime() ?? 0;
  return pieces
    .filter((x) => x.series && norm(x.series) === k)
    .sort((a, b) => (a.part ?? Infinity) - (b.part ?? Infinity) || t(a) - t(b));
}

function shortDate(d: Date | undefined, lang: Lang) {
  if (!d) return '';
  // 올해 것은 연도를 뺀다. 작은 조각에서 라벨이 두 줄로 넘어가지 않게.
  const sameYear = d.getFullYear() === new Date().getFullYear();
  if (lang === 'en') {
    return d.toLocaleDateString('en-US', sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return sameYear ? `${d.getMonth() + 1}. ${d.getDate()}` : `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`;
}

function stripMarkdown(s: string) {
  return s
    .replace(/^---[\s\S]*?---\s*/m, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^import .*$/gm, '')
    .replace(/[#*_~`>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstSentence(s: string) {
  const m = s.match(/^.+?[.?!。](?=\s|$)/);
  return truncate(m ? m[0] : s, 80);
}

function truncate(s: string, len: number) {
  if (s.length <= len) return s;
  return s.slice(0, len).replace(/\s+\S*$/, '') + '…';
}

const ab = (list: string[]) => ({ about: list[0], abouts: list });

export async function getPieces(lang: Lang): Promise<Piece[]> {
  const [writings, novels, devlogs, curations, notes, sketches] = await Promise.all([
    getLocalizedCollection('writing', lang),
    getLocalizedCollection('novel', lang),
    getLocalizedCollection('devlog', lang),
    getLocalizedCollection('curation', lang),
    getLocalizedCollection('note', lang),
    getLocalizedCollection('sketch', lang),
  ]);

  const pieces: Piece[] = [];

  for (const e of writings) {
    pieces.push({
      kind: 'writing', key: `writing/${e.id}`, line: e.data.line, title: e.data.title, href: `/writing/${e.id}/`,
      date: e.data.date, ...ab(e.data.about), excerpt: e.data.excerpt, entry: e,
      series: e.data.series, part: e.data.part,
      sheetId: `p-writing-${e.id}`, cover: true,
    });
  }
  for (const e of novels) {
    pieces.push({
      kind: 'novel', key: `novel/${e.id}`, line: e.data.line, title: e.data.title, href: `/novel/${e.id}/`,
      date: e.data.date, ...ab(e.data.about), excerpt: e.data.excerpt, entry: e,
      series: e.data.series, part: e.data.part ?? e.data.chapter,
      sheetId: `p-novel-${e.id}`, cover: true,
    });
  }
  for (const e of devlogs) {
    pieces.push({
      kind: 'devlog', key: `devlog/${e.id}`, line: e.data.line, title: e.data.title, href: `/devlog/${e.id}/`,
      date: e.data.date, ...ab(e.data.about.length ? e.data.about : [e.data.project]), logs: e.data.logs, entry: e,
      series: e.data.series, part: e.data.part,
      sheetId: `p-devlog-${e.id}`, cover: true,
    });
  }
  for (const e of sketches) {
    pieces.push({
      kind: 'sketch', key: `sketch/${e.id}`, title: e.data.title, href: `/sketch/${e.id}/`,
      date: e.data.date, ...ab(e.data.about), excerpt: truncate(stripMarkdown(e.body ?? ''), 220), entry: e,
      line: e.data.line ?? firstSentence(stripMarkdown(e.body ?? '')),
      series: e.data.series, part: e.data.part,
      sheetId: `p-sketch-${e.id}`,
    });
  }
  for (const e of notes) {
    pieces.push({
      kind: 'note', key: `note/${e.id}`, title: e.data.title ?? shortDate(e.data.date, lang), href: `/note/${e.id}/`,
      date: e.data.date, ...ab(e.data.about), excerpt: truncate(stripMarkdown(e.body ?? ''), 220), entry: e,
      line: e.data.line ?? firstSentence(stripMarkdown(e.body ?? '')),
      series: e.data.series, part: e.data.part,
      sheetId: `p-note-${e.id}`,
    });
  }
  const thumbs = await Promise.all(curations.map((e) => thumbSet(e.id, e.data.url)));
  curations.forEach((e, i) => {
    const sub = [e.data.by, e.data.year].filter(Boolean).join(' · ') || undefined;
    pieces.push({
      kind: 'curation', key: `curation/${e.id}`, title: e.data.title.replace(/<[^>]*>/g, ''), href: `/curation/${e.id}/`,
      date: e.data.date, ...ab(e.data.about), excerpt: truncate(e.data.note.replace(/\s+/g, ' ').trim(), 90),
      sub, thumb: thumbs[i], source: e.data.url, entry: e,
      line: e.data.line ?? firstSentence(e.data.note.replace(/\s+/g, ' ').trim()),
      sheetId: `p-curation-${e.id}`,
    });
  });
  for (const p of projects) {
    pieces.push({
      kind: 'project', key: `project/${p.name}`, title: p.name, href: p.url, external: true,
      excerpt: lang === 'en' ? p.descEn : p.desc,
    });
  }
  return pieces;
}

// about 점검: 빌드 때 한 번만 알린다.
// 너무 많이 쌓인 about은 넓은 주제일 가능성이 크다 → 결(tags)로 내리기.
const ABOUT_MAX = 6;
let warned = false;
function warnAbouts(pieces: Piece[]) {
  if (warned) return;
  warned = true;
  const count = new Map<string, { name: string; n: number }>();
  for (const p of pieces) for (const a of p.abouts ?? []) {
    const k = norm(a);
    const c = count.get(k) ?? { name: a, n: 0 };
    c.n++;
    count.set(k, c);
  }
  for (const { name, n } of count.values()) {
    if (n > ABOUT_MAX) console.warn(`[about] '${name}'에 조각이 ${n}개 쌓였어. 넓은 주제면 about 대신 tags(결)로 내릴까?`);
  }
}

/** 이 조각이 지나는 줄들: about마다 그 about을 가진 조각들, 오래된 순 */
export async function threadsOf(key: string, lang: Lang) {
  const pieces = await getPieces(lang);
  const me = pieces.find((p) => p.key === key);
  if (!me?.abouts?.length) return [];
  const time = (p: Piece) => p.date?.getTime() ?? 0;
  return me.abouts
    .map((a) => ({
      about: a,
      members: pieces.filter((p) => p.abouts?.some((x) => norm(x) === norm(a))).sort((x, y) => time(x) - time(y)),
    }))
    .filter((t) => t.members.length > 1);
}

/** 같은 about끼리 한 조각으로 쌓고, 크기를 정하고, 최근 순으로 줄 세운다. */
export function hang(pieces: Piece[], lang: Lang): Tile[] {
  const groups = new Map<string, Piece[]>();
  const singles: Piece[][] = [];
  for (const p of pieces) {
    if (p.about) {
      const k = norm(p.about);
      groups.set(k, [...(groups.get(k) ?? []), p]);
    } else {
      singles.push([p]);
    }
  }

  warnAbouts(pieces);
  const time = (p: Piece) => p.date?.getTime() ?? 0;
  const tiles: (Tile & { sortKey: number })[] = [];

  for (const g of [...groups.values(), ...singles]) {
    const byDate = [...g].sort((a, b) => time(a) - time(b));
    const top = [...g].sort((a, b) => RANK[a.kind] - RANK[b.kind] || time(b) - time(a))[0];
    const rest = byDate.filter((p) => p !== top);
    const under = Math.min(rest.length, 2);
    // 맨 뒤 종이는 출발점(가장 오래된 것). 그게 썸네일을 가졌으면 모서리로 보인다.
    const origin = rest[0];
    let size: Size;
    if (g.length > 1) size = top.kind === 'devlog' ? 'M' : top.kind === 'curation' ? 'T' : 'L';
    else if (top.kind === 'writing' || top.kind === 'novel') size = 'M';
    else if (top.kind === 'note') size = 'P';
    else if (top.kind === 'sketch') size = 'P'; // 여백과 같은 조각 크기. 큰 조각만 이어지면 빈칸이 커져서
    else if (top.kind === 'devlog') size = 'M';
    else if (top.kind === 'curation') size = top.thumb ? 'C' : 'Q';
    else size = 'Q';
    const label = g.length > 1
      ? `${formLabel(top.kind, lang)} · ${countLabel(g.length, lang)}`
      : top.kind === 'project'
        ? formLabel(top.kind, lang)
        : `${formLabel(top.kind, lang)} · ${partLabel(top, lang) ?? shortDate(top.date, lang)}`;
    tiles.push({
      top, count: g.length, under, underThumb: origin?.thumb ?? null, size, label, members: byDate,
      sortKey: Math.max(...g.map(time)),
    });
  }

  tiles.sort((a, b) => b.sortKey - a.sortKey);

  // 가장 최근 음악(그림 있는 큐레이션) 한 장만 크게 건다. 모양은 같고 크기만 다르다.
  const newestPic = tiles.find((t) => t.size === 'C');
  if (newestPic) newestPic.size = 'CL';

  // 리듬: 글자 조각 하나, 그림 조각 둘을 번갈아 건다 (각 줄 안에서는 최근 순 유지).
  // 데스크탑에서 문장 조각(6칸) 하나 = 그림 조각(3칸) 둘이라 한 줄이 딱 맞는다.
  const pics = tiles.filter((t) => t.size === 'C' || t.size === 'CL');
  const words = tiles.filter((t) => t.size !== 'C' && t.size !== 'CL' && t.top.kind !== 'project');
  const tail = tiles.filter((t) => t.top.kind === 'project');
  const hung: typeof tiles = [];
  while (words.length || pics.length) {
    if (words.length) hung.push(words.shift()!);
    hung.push(...pics.splice(0, 2));
  }
  return [...hung, ...tail];
}

export function shortDateOf(d: Date | undefined, lang: Lang) {
  return shortDate(d, lang);
}
export { countLabel };

/** 조각을 누르면 갈 곳: 시트가 있으면 벽 위 시트, 없으면 페이지 */
export function hrefOf(p: Piece, lang: Lang = 'ko') {
  return p.sheetId ? `${lang === 'en' ? '/en/' : '/'}#${p.sheetId}` : p.href;
}

/** 이 조각이 속한 겹(같은 about). 혼자면 null */
export async function layersOf(key: string, lang: Lang) {
  const tiles = hang(await getPieces(lang), lang);
  const t = tiles.find((x) => x.members.some((m) => m.key === key));
  return t && t.count > 1 ? t : null;
}

// ── 빌드 때 배치 ──
// 브라우저(CSS dense)에 맡기면 빈칸이 어디 생길지 모른다.
// 그래서 모바일(6칸)·데스크탑(12칸) 각각 미리 자리를 정하고, 남는 빈칸에는 작은 장식을 넣는다.
// 조각 크기는 일부러 섞는다(좁은 카드·넓은 카드). 리듬이 크기 통일보다 중요하다.

export interface Box { c: number; r: number; w: number; h: number }
export interface Placed { m: Box; d: Box }
export interface Filler { bp: 'm' | 'd'; box: Box; mark: 'reg' | 'plus' }

const SPANS: Record<'m' | 'd', Record<Size, [number, number]>> = {
  // [가로 칸, 세로 줄]
  // 모바일은 눈에 보이는 세 칸 기준: 글(개발 일지 포함) 세 칸, 여백 두 칸, 큐레이션 한 칸 (가장 최근 음악만 두 칸)
  m: { L: [6, 4], M: [6, 3], N: [6, 3], P: [4, 3], T: [2, 4], CL: [4, 7], C: [2, 4], Q: [2, 3], S: [2, 2] },
  d: { L: [6, 5], M: [6, 3], N: [6, 2], P: [3, 3], T: [3, 4], CL: [6, 9], C: [3, 5], Q: [3, 2], S: [3, 2] },
};
const COLS = { m: 6, d: 12 };

function pack(sizes: Size[], bp: 'm' | 'd', tail: boolean[] = []) {
  const cols = COLS[bp];
  const grid: boolean[][] = [];
  const blocked: boolean[][] = []; // 일부러 비워 둔 칸 (장식 자리)
  const free = (r: number, c: number) => !(grid[r]?.[c]) && !(blocked[r]?.[c]);
  const take = (b: Box) => {
    for (let r = b.r; r < b.r + b.h; r++) {
      grid[r] ??= [];
      for (let c = b.c; c < b.c + b.w; c++) grid[r][c] = true;
    }
  };
  const block = (b: Box) => {
    for (let r = b.r; r < b.r + b.h; r++) {
      blocked[r] ??= [];
      for (let c = b.c; c < b.c + b.w; c++) blocked[r][c] = true;
    }
  };
  const placed: { b: Box; s: Size }[] = [];
  // 같은 크기 조각이 가로(같은 줄)나 세로(같은 칸)로 바로 붙어 셋째가 되는지
  const makesTriple = (b: Box, s: Size) => {
    const left1 = placed.find((p) => p.s === s && p.b.r === b.r && p.b.c + p.b.w === b.c);
    if (left1 && placed.some((p) => p.s === s && p.b.r === b.r && p.b.c + p.b.w === left1.b.c)) return true;
    const up1 = placed.find((p) => p.s === s && p.b.c === b.c && p.b.r + p.b.h === b.r);
    if (up1 && placed.some((p) => p.s === s && p.b.c === b.c && p.b.r + p.b.h === up1.b.r)) return true;
    return false;
  };
  // 넓은 조각(한 줄의 절반보다 넓은 것)은 왼쪽·오른쪽을 번갈아 붙인다. 늘 왼쪽에만 붙으면 단조로워서.
  let wideCount = 0;
  let lastRow = 0;
  const boxes: Box[] = sizes.map((s, i) => {
    const [w, h] = SPANS[bp][s];
    const fromRight = w > cols / 2 && wideCount++ % 2 === 1;
    const starts = [...Array(cols - w + 1).keys()];
    if (fromRight) starts.reverse();
    // 맨 끝에 거는 것(프로젝트)은 앞쪽 빈칸으로 끌어올리지 않는다
    for (let r = tail[i] ? lastRow : 0; ; r++) {
      for (const c of starts) {
        let ok = true;
        for (let rr = r; rr < r + h && ok; rr++) for (let cc = c; cc < c + w && ok; cc++) if (!free(rr, cc)) ok = false;
        if (!ok) continue;
        const b = { c, r, w, h };
        // 같은 크기 셋째 자리는 비우고 장식을 건다
        if (makesTriple(b, s)) { block(b); continue; }
        take(b);
        placed.push({ b, s });
        lastRow = Math.max(lastRow, b.r);
        return b;
      }
    }
  });
  // 비워 둔 칸도 빈칸으로 돌려 장식 자리 계산에 넣는다
  for (let r = 0; r < blocked.length; r++) for (let c = 0; c < cols; c++) if (blocked[r]?.[c]) blocked[r][c] = false;
  // 남은 빈칸을 큰 직사각형부터 묶어서 장식 자리로
  const rows = Math.max(0, ...boxes.map((b) => b.r + b.h));
  const fillers: Filler[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!free(r, c)) continue;
      let w = 1;
      while (c + w < cols && free(r, c + w)) w++;
      let h = 1;
      while (r + h < rows && [...Array(w)].every((_, i) => free(r + h, c + i))) h++;
      const box = { c, r, w, h };
      take(box);
      fillers.push({ bp, box, mark: w >= 2 && h >= 2 ? 'reg' : 'plus' });
    }
  }
  return { boxes, fillers };
}

// ── 면적 예산 ──
// 벽은 창고가 아니라 지금 펼쳐 둔 단면. 데스크탑 칸 수(가로 칸 × 세로 줄)로 예산을 잡고,
// 거는 순서대로 채우다가 다음 조각이 예산을 넘기면 거기서 멈춘다. 나머지는 벽에서 빠진다(목록·페이지엔 그대로).
// 프로젝트는 고정점이라 예산 밖에서 늘 맨 끝에 건다.
// 값 186 = 2026-12-16 벽(개발 2, 큐레이션 5, 초고 4, 겹 1)의 면적. 보기·기획전도 같은 함수에 자기 예산을 넘기면 된다.
export const WALL_BUDGET = 186;

export function areaOf(size: Size) {
  const [w, h] = SPANS.d[size];
  return w * h;
}

/** 벽에 거는 프로젝트 수: projects.ts 위에서부터(최신) */
export const WALL_PROJECTS = 2;

export function budget(tiles: Tile[], cells = WALL_BUDGET): Tile[] {
  const fixed = tiles.filter((t) => t.top.kind === 'project').slice(0, WALL_PROJECTS);
  const kept: Tile[] = [];
  let used = 0;
  for (const t of tiles) {
    if (t.top.kind === 'project') continue;
    const a = areaOf(t.size);
    if (kept.length && used + a > cells) break;
    kept.push(t);
    used += a;
  }
  return [...kept, ...fixed];
}

export function layout(tiles: Tile[]) {
  const sizes = tiles.map((t) => t.size);
  const tail = tiles.map((t) => t.top.kind === 'project');
  const m = pack(sizes, 'm', tail);
  const d = pack(sizes, 'd', tail);
  const placed: Placed[] = tiles.map((_, i) => ({ m: m.boxes[i], d: d.boxes[i] }));
  return { placed, fillers: [...m.fillers, ...d.fillers] };
}

export function gridVars(p: Placed) {
  const v = (b: Box) => [`${b.c + 1} / span ${b.w}`, `${b.r + 1} / span ${b.h}`];
  const [mc, mr] = v(p.m);
  const [dc, dr] = v(p.d);
  return `--mc:${mc};--mr:${mr};--dc:${dc};--dr:${dr}`;
}
export function boxVars(b: Box) {
  return `--fc:${b.c + 1} / span ${b.w};--fr:${b.r + 1} / span ${b.h}`;
}
