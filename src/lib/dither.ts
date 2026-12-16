import sharp from 'sharp';

// 1비트 디더링 썸네일.
// 빌드할 때 원본 이미지를 받아 작게 줄이고, 잉크/종이 두 색으로 Floyd–Steinberg 디더링한다.
// 결과는 /thumbs/<이름>-<m|d|l|m15|d15|l15|x>.png 파일로 구워진다 (src/pages/thumbs/[name].png.ts).
// 모바일과 데스크탑은 점 굵기가 달라 보이도록 크기를 따로 굽는다.
// 원본을 못 받으면 null. 조각은 글자만으로 걸리고, 빌드는 절대 실패시키지 않는다.

const INK = [17, 17, 17];
const PAPER = [244, 243, 239];

/** 굽는 크기(정사각형 한 변, px) */
export const THUMB_SIZES = {
  m: 112, // 모바일: 작은 카드는 1배, 큰 카드·시트는 2배
  d: 224, // 데스크탑: 카드·시트는 1배
  l: 448, // 데스크탑 큰 카드: 1배 (다른 데스크탑 카드와 점 굵기가 같다)
  // 화면 배율별 판: 점 하나 = 화면 픽셀 하나. 배율 1.5(4K 150% 등)에 1배 판을 늘리면
  // 점이 1칸·2칸으로 들쭉날쭉해져 노이즈처럼 보인다.
  // 2배 판도 다른 자리의 1배 판과 파일을 나눈다(m2≠d). 크롬은 캐시에 더 큰 후보가 있으면
  // 그걸 골라 줄여 그리는데, 1비트를 줄이면 점이 빠져서 줄무늬가 생긴다.
  m15: 168,
  d15: 336,
  l15: 672,
  m2: 224,
  d2: 448,
  x: 896, // l의 2배
} as const;
export type ThumbSize = keyof typeof THUMB_SIZES;

const sourceCache = new Map<string, Promise<Buffer | null>>();
const pngCache = new Map<string, Promise<Buffer | null>>();

async function fetchBuffer(url: string, timeoutMs = 8000): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function ditherPng(input: Buffer, w: number, h: number): Promise<Buffer> {
  const { data } = await sharp(input)
    .resize(w, h, { fit: 'cover', position: 'centre' })
    .grayscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const px = new Float32Array(w * h);
  for (let i = 0; i < px.length; i++) px[i] = data[i];

  const out = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const old = px[i];
      const on = old >= 128;
      const err = old - (on ? 255 : 0);
      const c = on ? PAPER : INK;
      out[i * 3] = c[0];
      out[i * 3 + 1] = c[1];
      out[i * 3 + 2] = c[2];
      if (x + 1 < w) px[i + 1] += (err * 7) / 16;
      if (y + 1 < h) {
        if (x > 0) px[i + w - 1] += (err * 3) / 16;
        px[i + w] += (err * 5) / 16;
        if (x + 1 < w) px[i + w + 1] += err / 16;
      }
    }
  }

  return sharp(out, { raw: { width: w, height: h, channels: 3 } })
    .png({ palette: true, colours: 2, compressionLevel: 9, effort: 10 })
    .toBuffer();
}

function youtubeId(url: string): string | null {
  const m =
    url.match(/youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/) ??
    url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

async function sourceImageUrls(url: string): Promise<string[]> {
  // 유튜브: 큰 판(maxres)이 없으면 중간 판(mq). hq/sd는 위아래 검은 띠가 있어 쓰지 않는다
  const yt = youtubeId(url);
  if (yt) return [`https://i.ytimg.com/vi/${yt}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${yt}/mqdefault.jpg`];
  if (/open\.spotify\.com\//.test(url)) {
    try {
      const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return [];
      const json = (await res.json()) as { thumbnail_url?: string };
      return json.thumbnail_url ? [json.thumbnail_url] : [];
    } catch {
      return [];
    }
  }
  return [];
}

/** 링크의 원본 이미지 (한 번만 받는다) */
function sourceOf(url: string): Promise<Buffer | null> {
  if (!sourceCache.has(url)) {
    sourceCache.set(
      url,
      (async () => {
        for (const src of await sourceImageUrls(url)) {
          const buf = await fetchBuffer(src);
          if (buf) return buf;
        }
        return null;
      })(),
    );
  }
  return sourceCache.get(url)!;
}

/** 링크(유튜브·스포티파이)에서 썸네일을 찾아 1비트 PNG로. 실패하면 null. */
export function thumbPng(url: string | undefined, size: ThumbSize): Promise<Buffer | null> {
  if (!url) return Promise.resolve(null);
  const key = `${url}|${size}`;
  if (!pngCache.has(key)) {
    pngCache.set(
      key,
      (async () => {
        try {
          const buf = await sourceOf(url);
          if (!buf) return null;
          const n = THUMB_SIZES[size];
          return await ditherPng(buf, n, n);
        } catch {
          return null;
        }
      })(),
    );
  }
  return pngCache.get(key)!;
}

export interface ThumbSet {
  m: string; d: string; l: string;
  /** img/source의 srcset: 1x · 1.5x · 2x */
  ms: string; ds: string; ls: string;
}

/** 구운 썸네일 주소 세 벌. 원본을 못 받았으면 null */
export async function thumbSet(id: string, url: string | undefined): Promise<ThumbSet | null> {
  const ok = await thumbPng(url, 'm');
  if (!ok) return null;
  const u = (k: ThumbSize) => `/thumbs/${id}-${k}.png`;
  const set = (a: ThumbSize, b: ThumbSize, c: ThumbSize) => `${u(a)} 1x, ${u(b)} 1.5x, ${u(c)} 2x`;
  return {
    m: u('m'), d: u('d'), l: u('l'),
    ms: set('m', 'm15', 'm2'), ds: set('d', 'd15', 'd2'), ls: set('l', 'l15', 'x'),
  };
}

// ── 망점(하프톤) ──
// 픽셀이 아니라 도형이라 화면 배율·확대와 상관없이 매끈하다.
// 격자는 45° 돌린 망(줄마다 반 칸 어긋남). 점 간격(pitch)은 CSS 픽셀 기준이라 어디서나 같다.
// 점은 반지름 단계별로 한 path에 모으고 둥근 선 끝(h0)으로 찍어 파일을 작게 한다.
export async function halftoneSvg(input: Buffer, size: number, pitch: number): Promise<string> {
  const step = pitch / 2; // 45° 망: 줄 간격 = pitch/2, 줄 안 간격 = pitch
  const cols = Math.ceil(size / step) + 1;
  const rows = Math.ceil(size / step) + 1;
  const { data } = await sharp(input)
    // sharp는 한 파이프라인에서 resize를 마지막 것만 쓴다. 그래서 자르기(cover)와 줄이기를 한 번에.
    .resize(cols, rows, { fit: 'cover', position: 'centre' })
    .grayscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // 진하기를 넓이로 고르게 나눈 단계. 반지름으로 나누면 밝은 쪽에서 층이 져 보인다.
  const LEVELS = 32;
  const cell = (pitch * pitch) / 2; // 점 하나가 맡는 넓이
  const rMax = pitch * 0.75; // 가장 어두운 곳은 점끼리 겹쳐 메워진다
  const rOf = (lv: number) => Math.min(rMax, Math.sqrt(((lv / (LEVELS - 1)) * cell * 1.15) / Math.PI));
  // 좌표는 반 픽셀 단위 정수(viewBox 두 배)로, 같은 단계 안에서는 앞 점에서 상대 이동으로 적어 파일을 줄인다.
  const groups: { d: string; x: number; y: number }[] = Array.from({ length: LEVELS }, () => ({ d: '', x: 0, y: 0 }));
  const hs = Math.round(step * 2);
  for (let j = 0; j < rows; j++) {
    for (let i = j % 2; i < cols; i += 2) {
      const dark = 1 - data[j * cols + i] / 255;
      const lv = Math.round(dark * (LEVELS - 1));
      if (lv <= 0) continue;
      const g = groups[lv];
      const x = i * hs, y = j * hs;
      g.d += g.d ? `m${x - g.x} ${y - g.y}h0` : `M${x} ${y}h0`;
      g.x = x; g.y = y;
    }
  }
  const paths = groups
    .map((g, lv) => (g.d ? `<path stroke-width="${+(4 * rOf(lv)).toFixed(2)}" d="${g.d}"/>` : ''))
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size * 2} ${size * 2}"><rect width="100%" height="100%" fill="rgb(${PAPER})"/><g fill="none" stroke="rgb(${INK})" stroke-linecap="round">${paths}</g></svg>`;
}

// ── 흩뿌린 점 (FM 스크린) ──
// 망점은 격자가 규칙적이라 화면 픽셀 격자와 어긋나는 배율에서 간섭 무늬가 생긴다.
// 칸마다 점 하나를 두되 자리를 칸 안에서 흔들어(고정 시드) 격자를 없앤다. 도형이라 배율에도 매끈하다.
export async function stippleSvg(input: Buffer, size: number, pitch: number): Promise<string> {
  const n = Math.ceil(size / pitch);
  const { data } = await sharp(input)
    .resize(n, n, { fit: 'cover', position: 'centre' })
    .grayscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const LEVELS = 32;
  const cell = pitch * pitch;
  const rMax = pitch * 0.72;
  const rOf = (lv: number) => Math.min(rMax, Math.sqrt(((lv / (LEVELS - 1)) * cell * 1.1) / Math.PI));
  const groups: { d: string; x: number; y: number }[] = Array.from({ length: LEVELS }, () => ({ d: '', x: 0, y: 0 }));
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const jx = rnd(), jy = rnd();
      const lv = Math.round((1 - data[j * n + i] / 255) * (LEVELS - 1));
      if (lv <= 0) continue;
      const g = groups[lv];
      // 좌표는 0.5px 단위 정수 (viewBox 두 배)
      const x = Math.round((i + 0.2 + jx * 0.6) * pitch * 2);
      const y = Math.round((j + 0.2 + jy * 0.6) * pitch * 2);
      g.d += g.d ? `m${x - g.x} ${y - g.y}h0` : `M${x} ${y}h0`;
      g.x = x; g.y = y;
    }
  }
  const paths = groups
    .map((g, lv) => (g.d ? `<path stroke-width="${+(4 * rOf(lv)).toFixed(2)}" d="${g.d}"/>` : ''))
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size * 2} ${size * 2}"><rect width="100%" height="100%" fill="rgb(${PAPER})"/><g fill="none" stroke="rgb(${INK})" stroke-linecap="round">${paths}</g></svg>`;
}

export async function stippleOf(url: string | undefined, size: number, pitch: number): Promise<string | null> {
  if (!url) return null;
  try {
    const buf = await sourceOf(url);
    return buf ? await stippleSvg(buf, size, pitch) : null;
  } catch {
    return null;
  }
}

/** 링크 → 망점 SVG. 실패하면 null */
export async function halftoneOf(url: string | undefined, size: number, pitch: number): Promise<string | null> {
  if (!url) return null;
  try {
    const buf = await sourceOf(url);
    return buf ? await halftoneSvg(buf, size, pitch) : null;
  } catch {
    return null;
  }
}
