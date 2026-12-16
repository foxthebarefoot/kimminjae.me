# kimminjae.me

[kimminjae.me](https://kimminjae.me)의 소스예요. [Astro](https://astro.build)로 만들고 Cloudflare Workers로 배포해요.

```sh
npm install
npm run dev     # localhost:4321
npm run build   # ./dist
```

## 글 쓰기

글은 전부 `src/content/pieces/<연도>/`에 둔다. 형식은 frontmatter의 `form`으로 정한다.
새 글은 [`templates/`](templates/)를 복사하거나, VS Code에서 `fm-여백`, `fm-큐레이션` 같은 스니펫을 쓴다.
`npx astro sync`로 몇 초 만에 빠진 칸을 확인할 수 있다.

## 라이선스 · License

| 대상 · Scope | 라이선스 · License |
| :-- | :-- |
| 코드와 디자인 (Astro 컴포넌트, CSS, 설정 등 `src/content/` 밖의 모든 것) | [PolyForm Noncommercial 1.0.0](LICENSE.md) |
| 소설 (`src/content/`에서 `form: novel`인 글) | All rights reserved |
| 그 밖의 글 (`src/content/`의 나머지) | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |

개인적·비상업적 목적이라면 코드와 디자인을 참고하고 고쳐 써도 돼요. 상업적 이용은 허용하지 않아요. 글에 대한 자세한 내용은 [LICENSE-CONTENT.md](LICENSE-CONTENT.md)를 보세요.

Code and design are free to use and modify for personal, noncommercial purposes; commercial use is not permitted. See [LICENSE-CONTENT.md](LICENSE-CONTENT.md) for the written content.
