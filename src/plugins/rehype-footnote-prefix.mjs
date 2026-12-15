// 각주 id에 문서 이름을 붙인다.
// 대문에는 여러 글이 시트로 한 페이지에 같이 들어가서, 기본 id(user-content-fn-1)가 겹친다.
// 문서마다 고유한 id가 있어야 시트 안에서 각주로 이동해도 그 시트가 유지된다.
import path from 'node:path';

function slug(file) {
  const p = file?.path || file?.history?.[0] || '';
  const base = path.basename(p).replace(/\.[^.]+$/, '');
  return base.replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'doc';
}

export default function rehypeFootnotePrefix() {
  return (tree, file) => {
    const s = slug(file);
    const fix = (v) =>
      typeof v === 'string'
        ? v.replace(/user-content-(fnref|fn)-/g, `${s}-$1-`).replace(/^#?footnote-label$/, (m) => m.replace('footnote-label', `${s}-footnote-label`))
        : v;
    const walk = (node) => {
      if (node.properties) {
        if (node.properties.id) node.properties.id = fix(node.properties.id);
        if (node.properties.href) node.properties.href = fix(node.properties.href);
        if (Array.isArray(node.properties.ariaDescribedBy)) {
          node.properties.ariaDescribedBy = node.properties.ariaDescribedBy.map(fix);
        }
      }
      (node.children || []).forEach(walk);
    };
    walk(tree);
  };
}
