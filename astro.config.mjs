// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';
import rehypeFootnotePrefix from './src/plugins/rehype-footnote-prefix.mjs';

// https://astro.build/config
export default defineConfig({
  // canonical·og:url·RSS의 절대 주소
  site: 'https://kimminjae.me',
  integrations: [mdx()],
  // 코드 블록은 종이색 그대로(구문 강조 없음). 색 입힌 span이 빠져 페이지도 가벼워진다
  markdown: {
    syntaxHighlight: false,
    rehypePlugins: [rehypeFootnotePrefix],
    remarkRehype: { footnoteLabel: '각주', footnoteBackLabel: '본문으로' },
  },
});