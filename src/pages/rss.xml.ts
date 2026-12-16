// 구독 통로: 전체 피드 /rss.xml. 섹션 피드는 /note/rss.xml 등 (같은 함수)
// 의존성을 늘리지 않으려고 @astrojs/rss 대신 직접 굽는다.
import type { APIContext } from 'astro';
import { getPieces, type Kind } from '../lib/pieces';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TITLE: Partial<Record<Kind, string>> = { sketch: '초고', note: '여백', curation: '큐레이션', devlog: '개발', writing: '글', novel: '소설' };

export async function feed(site: URL, kind?: Kind) {
  const items = (await getPieces('ko'))
    .filter((p) => p.kind !== 'project' && p.date && (!kind || p.kind === kind))
    .sort((a, b) => +b.date! - +a.date!);
  const self = new URL(kind ? `/${kind}/rss.xml` : '/rss.xml', site).href;
  const body = items.map((p) => {
    const link = new URL(p.href, site).href;
    const desc = p.line ?? p.excerpt;
    return `<item><title>${esc(p.title.replace(/<[^>]*>/g, ''))}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><pubDate>${p.date!.toUTCString()}</pubDate>${TITLE[p.kind] ? `<category>${TITLE[p.kind]}</category>` : ''}${desc ? `<description>${esc(desc)}</description>` : ''}</item>`;
  }).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>kimminjae${kind ? ` · ${TITLE[kind]}` : ''}</title><link>${site.href}</link><description>kimminjae.me</description><language>ko</language><atom:link href="${self}" rel="self" type="application/rss+xml"/>${body}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}

export const GET = ({ site }: APIContext) => feed(site!);
