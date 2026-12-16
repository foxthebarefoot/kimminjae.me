import { getCollection, type CollectionEntry } from 'astro:content';

// 한 컬렉션(pieces)에서 형식별로 꺼낸다.
export type Form = CollectionEntry<'pieces'>['data']['form'];
export type FormEntry<F extends Form> = Omit<CollectionEntry<'pieces'>, 'data'> & {
  data: Extract<CollectionEntry<'pieces'>['data'], { form: F }>;
};

export async function getForm<F extends Form>(
  form: F,
  filter?: (e: FormEntry<F>) => boolean,
): Promise<FormEntry<F>[]> {
  const all = (await getCollection('pieces', (e) => e.data.form === form)) as FormEntry<F>[];
  return filter ? all.filter(filter) : all;
}

// 메뉴에서 빈 형식을 숨기는 데 쓴다.
export async function hasForm(form: Form): Promise<boolean> {
  return (await getForm(form, (e) => !e.data.draft)).length > 0;
}
