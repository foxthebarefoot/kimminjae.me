// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';

// https://astro.build/config
export default defineConfig({
  integrations: [mdx()],
  // 코드 블록은 종이색 그대로(구문 강조 없음). 색 입힌 span이 빠져 페이지도 가벼워진다
  markdown: { syntaxHighlight: false },
});