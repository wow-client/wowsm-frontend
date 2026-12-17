# WOWSM Frontend

Interface web do **World of Warcraft Server Manager** (WOWSM) para administrar servidores AzerothCore (WoW WotLK 3.3.5a).

- Next.js (App Router) + React + TypeScript
- SCSS (módulos + design tokens)
- Consome a API do `wowsm-backend`

## Telas

- `/login` — autenticação + aceite das regras do servidor
- `/` — dashboard (realm, portas, rates, serviços)
- `/config/world` e `/config/auth` — editor por categoria, presets, arquivo bruto
- `/accounts` — contas (criar, senha, GM level, ban/unban)
- `/npcs` — edição de NPCs (`creature_template`)
- `/rules` — regras/termos do servidor
- `/services` — status dos containers

## Rodando localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`. O backend deve estar em `http://localhost:8080` (ou configure `NEXT_PUBLIC_API_URL`).

## Variáveis de ambiente

| Variável | Default | Descrição |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080/api` | URL base da API |

## Scripts

| Script | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm start` | Servidor de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| `npm test` | Testes unitários/integração (Vitest) |
| `npm run test:coverage` | Testes com cobertura e gates |

## Testes e cobertura

Stack: **Vitest + Testing Library + jsdom + V8 coverage**.

```bash
npm run test:coverage
```

Gates: **95% linhas/statements/funções** e **90% branches**.

## Docker

```bash
docker build -t wowsm-frontend .
docker run --rm -p 3000:3000 -e NEXT_PUBLIC_API_URL=http://localhost:8080/api wowsm-frontend
```

## Qualidade (SonarQube Cloud)

Configuração em `sonar-project.properties`. A esteira roda o scan e o quality gate em cada PR.

## Contribuição

Veja [CONTRIBUTING.md](CONTRIBUTING.md). Fluxo: `main` → branch de feature → PR para `develop` → esteira completa + Sonar → merge.

## Backend

Este repositório cobre apenas o frontend. O backend vive em `wowsm-backend`.
