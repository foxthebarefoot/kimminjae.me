import type { Lang } from './i18n';

type Dict = {
  nav: { all: string; writing: string; novel: string; dev: string; projects: string; curation: string; notes: string; sketches: string; about: string };
  navHref: { all: string; writing: string; novel: string; dev: string; projects: string; curation: string; notes: string; sketches: string; about: string };
  sections: { devlog: string; curation: string; music: string; film: string; item: string; margins: string; projects: string; essay: string; review: string; novel: string };
  actions: { read: string; more: string; allMargins: string; noCurations: string };
  listHeader: { curationTitle: string; curationDesc: string; curationCount: (n: number) => string };
};

export const labels: Record<Lang, Dict> = {
  ko: {
    nav: {
      all: '전체', writing: '글', novel: '소설', dev: '개발',
      projects: '프로젝트', curation: '큐레이션', notes: '여백', sketches: '초고', about: '소개',
    },
    navHref: {
      all: '/', writing: '/writing/', novel: '/novel/', dev: '/devlog/',
      projects: '/project/', curation: '/curation/', notes: '/note/', sketches: '/sketch/', about: '/about/',
    },
    sections: {
      devlog: '개발일지', curation: '큐레이션', music: '음악', film: '영화', item: '아이템',
      margins: '여백', projects: '프로젝트', essay: '에세이', review: '서평', novel: '소설',
    },
    actions: {
      read: '읽기', more: '더보기',
      allMargins: '모든 여백 →',
      noCurations: '아직 큐레이션이 없습니다.',
    },
    listHeader: {
      curationTitle: '큐레이션',
      curationDesc: '영화, 음악, 아이템 — 일상의 취향들',
      curationCount: (n) => `${n} ${n === 1 ? "item" : "items"}`,
    },
  },
  en: {
    nav: {
      all: 'All', writing: 'Writing', novel: 'Novel', dev: 'Dev',
      projects: 'Projects', curation: 'Curation', notes: 'Margins', sketches: 'Drafts', about: 'About',
    },
    navHref: {
      all: '/en/', writing: '/writing/', novel: '/novel/', dev: '/devlog/',
      projects: '/project/', curation: '/en/curation/', notes: '/note/', sketches: '/sketch/', about: '/about/',
    },
    sections: {
      devlog: 'Devlog', curation: 'Curation', music: 'Music', film: 'Film', item: 'Item',
      margins: 'Margins', projects: 'Projects', essay: 'Essay', review: 'Review', novel: 'Novel',
    },
    actions: {
      read: 'Read', more: 'More',
      allMargins: 'All margins →',
      noCurations: 'No curations yet.',
    },
    listHeader: {
      curationTitle: 'Curation',
      curationDesc: 'Films, music, items — daily tastes',
      curationCount: (n) => `${n} ${n === 1 ? "item" : "items"}`,
    },
  },
};

export function formatDate(d: Date, lang: Lang): string {
  if (lang === 'en') {
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`;
}

export function novelKicker(series: string | undefined, lang: Lang): string {
  if (lang === 'en') return series ? `Novel · ${series} series` : 'Novel';
  return series ? `소설 · ${series} 연재` : '소설';
}

// 큐레이션 대상 종류 이름. 종류를 늘리면 src/content.config.ts 의 CURATION_TYPES 와 함께.
export const curationTypes: Record<Lang, Record<string, string>> = {
  ko: {
    music: '음악', film: '영화', series: '시리즈', book: '책', video: '영상', podcast: '팟캐스트',
    game: '게임', item: '물건', tool: '도구', paper: '논문·기사', place: '장소', show: '전시·공연',
  },
  en: {
    music: 'Music', film: 'Film', series: 'Series', book: 'Book', video: 'Video', podcast: 'Podcast',
    game: 'Game', item: 'Item', tool: 'Tool', paper: 'Paper', place: 'Place', show: 'Show',
  },
};

export function curationTypeLabel(type: string, lang: Lang): string {
  return curationTypes[lang][type] ?? type;
}
