---
form: devlog
title: "꼬리(kkori) 작업 일지 261207"        # 필수
project: "kkori"      # 필수. 예: EmerCiv
date: 2026-12-07 # 필수
about:           # 비우면 project 이름으로 겹이 묶임
tags: [꼬리, kkori, 릴레이 소설, AI 소설]
logs:            # 로그 상자 줄. type: comment | keyword | plain
  - text: "클로드가 만들어줘 혼자 쓰던 릴레이 소설 웹앱을 참고로 하되 아예 처음부터 리빌드를 하기로 했다."
    type: comment
  - text: "릴레이 소설, LLM, 채팅"
    type: keyword
---

LLM에게 간단한 지시를 하면 긴 산문을 이어서 써주는 꼬리(kkori)라는 앱을 만드려고 한다. 오픈라우터에서 채팅으로 산문 만들기를 계속하면 '기억'을 이어나가는 일이 얼마나 어려운가 절감하게 된다. 클로드에게 부탁해 혼자 쓰는 간단한 웹앱을 만들어 브라우저에서 릴레이 소설을 지시하고 읽기는 했었다. 하지만 나 혼자 쓰지 않고 공개를 해보겠다는 생각이 든 뒤로, 처음부터 원리를 이해하고 하나하나 손으로 코딩을 해봐야겠다는 결심을 하게 되었다. 그래서 혼자 쓰던 웹앱을 참고로 하되 아예 처음부터 리빌드를 하기로 했다.

---

- 먼저 아주 단순하게 오픈라우터의 지정된 모델과 대화하는 부분을 만들어보기로 했다. 실무라면 `npm create cloudflare`로 한 번에 할 일이다. 하지만 바닥부터 배우기 위해 하나하나 손으로 작성해보았다.
- `npm init -y`
    - npm은 노드 패키지 매니저의 약자이다. 노드 설치할 때 같이 깔리는 프로그램이고, 남이 만든 패키지 내려받고 관리하는데 쓴다.
	- node.js는 javascript를 브라우저 밖에서도 실행해주는 프로그램이다. 이게 있어서 서버도 만들고 파일도 읽고 하는 프로그램을 만들 수 있다. 
- [package.json]이 만들어졌다. 여기에 프로젝트 이름부터 여러 설정이 들어간다.
- `npm install -D typescript @types/node` 
    - `-D`는 개발용 도구라는 뜻이다. 
- `npx tsc --init` 
    - npx는 npm으로 설치한 도구를 실행하는 명령어이다.
    - tsc는 typescript 컴파일러이다.
- [tsconfig.json]이 만들어졌다.
- [.env] 에는 Cloudflae API 키를 넣었다. 모델 이름도 여기 넣었다.
- [src] 폴더는 source의 약자로 내가 쓴 코드를 모아두는 곳을 관례적으로 부르는 이름이다.

---

- 폴더 하에 [chat.ts] 파일을 만들었다.
  - `const`는 이름표 붙은 상자를 만든다는 뜻이다. (constant)
  - `process.env`는 Node가 미리 정해둔 이름이다.

```
const apiKey = process.env.OPENROUTER_API_KEY;
const model = process.env.OPENROUTER_MODEL;

if (!apiKey || !model) {
    throw new Error("OPENROUTER_API_KEY 또는 OPENROUTER_MODEL 이 .env에 없어요");
}

const res = await fetch(`https://openrouter.ai/api/v1/chat/completions`, {
    method: "POST",
    headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
    },
    body: JSON.stringify({
        model: model,
        messages: [{ role: "user", content: "너는 무슨 모델이니?" }]
    }),
});

const data = await res.json();
// console.log(JSON.stringify(data, null, 2));
// 이 로그는 전체 데이터를 보여준다. 일단 주석 처리

const reply = data.choices[0].message.content;
console.log(reply);
```

- 터미널에 `node --env-file=.env src/chat.ts`로 입력하면  답이 출력된다.

---

- 이제 터미널에서 바로바로 채팅을 이어가고 
- 기존 내용도 기억하도록 자동으로 넣어주도록 했다. 

```
import { createInterface } from "node:readline/promises";

const apiKey = process.env.OPENROUTER_API_KEY;
const model = process.env.OPENROUTER_MODEL;

if (!apiKey || !model) {
    throw new Error("OPENROUTER_API_KEY 또는 OPENROUTER_MODEL 이 .env에 없어요");
}

const message: { role: string; content: string }[] = [];

const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
});
// rl은 readline 의 줄임말로 관용적으로 쓴다. 

while (true) {
    const userText = await rl.question("나: ");
    if (userText === "/exit") break;

    message.push({ role: "user", content: userText });

    const res = await fetch(`https://openrouter.ai/api/v1/chat/completions`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: model,
            messages: message,
        }),
    });

    const data = await res.json();
    // console.log(JSON.stringify(data, null, 2));
    // 이 로그는 전체 데이터를 보여준다. 일단 주석 처리

    const reply = data.choices[0].message.content;
    console.log(reply);
    message.push({ role: "assistant", content: reply });
}

rl.close();
```

---

여기까지가 꼬리(kkori)의 가장 기본적인 부분이다. 