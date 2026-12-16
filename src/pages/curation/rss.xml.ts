import type { APIContext } from 'astro';
import { feed } from '../rss.xml';
export const GET = ({ site }: APIContext) => feed(site!, 'curation');
