// 1비트 썸네일을 빌드 때 파일로 굽는다: /thumbs/<큐레이션 id>-<m|d|l>.png
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { thumbPng, THUMB_SIZES, type ThumbSize } from '../../lib/dither';

export const getStaticPaths: GetStaticPaths = async () => {
  const curations = await getCollection('curation', ({ data }) => !data.draft);
  const paths = [];
  for (const e of curations) {
    for (const size of Object.keys(THUMB_SIZES) as ThumbSize[]) {
      const png = await thumbPng(e.data.url, size);
      if (png) paths.push({ params: { name: `${e.id}-${size}` }, props: { png } });
    }
  }
  return paths;
};

export const GET: APIRoute = ({ props }) =>
  new Response(new Uint8Array(props.png as Buffer), { headers: { 'Content-Type': 'image/png' } });
