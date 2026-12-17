# Contribuindo

## Modelo de branches

- `main` — produção / estável.
- `develop` — integração contínua.
- branches de trabalho (a partir da `main`, conforme o fluxo do time):
  - `feature/<ticket>-<descricao>`
  - `bugfix/<ticket>-<descricao>`
  - `chore/<ticket>-<descricao>`
  - `hotfix/<ticket>-<descricao>` (quando aplicável)

## Fluxo de uma atividade

1. Clone da `main` e crie a branch:
   ```bash
   git checkout main && git pull
   git checkout -b feature/WOWSM-123-editor-de-itens
   ```
2. Execute a task:
   - a. Analise a task.
   - b. Verifique o que já existe e o que deve ser adicionado, alterado ou removido.
   - c. Teste o que já existe.
   - d. Verifique o que pode ser melhorado.
   - e. Teste o que foi alterado **e o fluxo completo** (sem regressões).
   - f. Escreva/atualize testes unitários.
   - g. Escreva/atualize testes de integração.
   - h. Rode todos os testes.
   - i. Verifique o relatório de cobertura localmente.
3. Abra um **pull request para `develop`**.
4. Aguarde a esteira completa (build, testes, cobertura, SonarQube Cloud + quality gate).
5. Verifique os comentários/erros apontados e corrija tudo.
6. Após aprovação e quality gate verde, faça **merge para `develop`**.
7. Pegue a próxima atividade.

## Regras de qualidade (obrigatórias)

- **Cobertura de testes: 95%+** (linhas). O build falha abaixo do gate.
- **ZERO TOLERÂNCIA** a erros, code smells e vulnerabilidades no SonarQube Cloud.
- Nenhum PR é aprovado com pipeline vermelho ou quality gate reprovado.
- Nenhum merge com conflitos ou sem revisão.

## Checklist do PR

- [ ] Branch criada a partir da `main` com nome padronizado
- [ ] Testes unitários adicionados/atualizados
- [ ] Testes de integração quando há mudança de fluxo/DB/API
- [ ] `npm run lint && npm run typecheck && npm run test:coverage` verde
- [ ] SonarQube Cloud sem novos issues
- [ ] Documentação atualizada (README/docs/API)
- [ ] Sem segredos/credenciais no diff

## Configuração recomendada no GitHub (branch protection)

Para `main` e `develop`:
- Require a pull request before merging (1+ approval)
- Require status checks: `CI / Build, testes e cobertura`, `CI / SonarQube Cloud`
- Require branches to be up to date
- Do not allow force pushes

## Commits

Padrão: `tipo(escopo): descrição` (ex.: `feat(config): add raw editor`, `fix(accounts): handle duplicate username`).
