// 실험: 망점 SVG /halftone/<id>-<크기>-<간격>.svg
import type { APIRoute, GetStaticPaths } from 'astro';
import { getForm } from '../../lib/content';
import { halftoneOf, stippleOf } from '../../lib/dither';

export const LAB_SIZES = [224, 448];
export const LAB_PITCHES = [3, 4, 5];

export const getStaticPaths: GetStaticPaths = async () => {
  const curations = await getForm('curation', ({ data }) => !data.draft && data.lang !== 'en');
  const paths = [];
  for (const e of curations) for (const s of LAB_SIZES) for (const p of LAB_PITCHES) {
    const svg = await halftoneOf(e.data.url, s, p);
    if (svg) paths.push({ params: { name: `${e.id}-${s}-${p}` }, props: { svg } });
    const st = await stippleOf(e.data.url, s, p);
    if (st) paths.push({ params: { name: `${e.id}-${s}-${p}-fm` }, props: { svg: st } });
  }
  return paths;
};

export const GET: APIRoute = ({ props }) =>
  new Response(props.svg as string, { headers: { 'Content-Type': 'image/svg+xml' } });
