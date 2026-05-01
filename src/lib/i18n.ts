import { getCollection, type CollectionKey, type CollectionEntry } from 'astro:content';

export type Lang = 'ko' | 'en';

function entryLang(e: { id: string; data: { lang?: Lang } }): Lang {
  if (e.id.endsWith('-en')) return 'en';
  return e.data.lang ?? 'ko';
}

function baseIdOf(id: string, lang: Lang): string {
  return lang === 'en' ? id.replace(/-en$/, '') : id;
}

export async function getLocalizedCollection<C extends CollectionKey>(
  name: C,
  lang: Lang,
): Promise<CollectionEntry<C>[]> {
  const all = await getCollection(name, ({ data }: any) => !data.draft);

  if (lang === 'ko') {
    return all.filter((e: any) => entryLang(e) === 'ko');
  }

  const byBase = new Map<string, { ko?: CollectionEntry<C>; en?: CollectionEntry<C> }>();
  for (const e of all) {
    const el = entryLang(e as any);
    const key = baseIdOf(e.id, el);
    const slot = byBase.get(key) ?? {};
    if (el === 'en') slot.en = e;
    else slot.ko = e;
    byBase.set(key, slot);
  }
  return Array.from(byBase.values()).map(({ en, ko }) => (en ?? ko)!).filter(Boolean);
}
