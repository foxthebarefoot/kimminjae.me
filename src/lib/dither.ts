import sharp from 'sharp';

// 1비트 디더링 썸네일.
// 빌드할 때 원본 이미지를 받아 작게 줄이고, 잉크/종이 두 색으로 Floyd–Steinberg 디더링한 뒤
// data URI로 HTML에 바로 넣는다. 추가 요청 0, 한 장에 1~2KB.
// 원본을 못 받으면 null을 돌려주고, 조각은 글자만으로 걸린다. 빌드는 절대 실패시키지 않는다.

const INK = [17, 17, 17];
const PAPER = [244, 243, 239];

const cache = new Map<string, Promise<string | null>>();

async function fetchBuffer(url: string, timeoutMs = 8000): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function ditherBuffer(input: Buffer, w: number, h: number): Promise<string> {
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

  const png = await sharp(out, { raw: { width: w, height: h, channels: 3 } })
    .png({ palette: true, colours: 2, compressionLevel: 9, effort: 10 })
    .toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

function youtubeId(url: string): string | null {
  const m =
    url.match(/youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/) ??
    url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

async function sourceImageUrl(url: string): Promise<string | null> {
  const yt = youtubeId(url);
  if (yt) return `https://i.ytimg.com/vi/${yt}/mqdefault.jpg`;
  if (/open\.spotify\.com\//.test(url)) {
    try {
      const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { thumbnail_url?: string };
      return json.thumbnail_url ?? null;
    } catch {
      return null;
    }
  }
  return null;
}

/** 링크(유튜브·스포티파이)에서 썸네일을 찾아 1비트로 만든다. 실패하면 null. */
export function ditherThumb(url: string | undefined, w = 112, h = 112): Promise<string | null> {
  if (!url) return Promise.resolve(null);
  const key = `${url}|${w}x${h}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      (async () => {
        try {
          const src = await sourceImageUrl(url);
          if (!src) return null;
          const buf = await fetchBuffer(src);
          if (!buf) return null;
          return await ditherBuffer(buf, w, h);
        } catch {
          return null;
        }
      })(),
    );
  }
  return cache.get(key)!;
}
