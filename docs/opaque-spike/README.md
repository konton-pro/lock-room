# Spike OPAQUE (issue #16, fase 1)

Data: 2026-12-20. Objetivo: escolher a biblioteca OPAQUE, validar a interoperabilidade entre navegador e Bun e medir o custo antes de implementar as rotas `/v2`.

## Decisão

**`@serenity-kit/opaque` 1.1.0**, fixada sem `^`. A biblioteca é um binding WASM de [`opaque-ke`](https://github.com/facebook/opaque-ke) 4.x, que segue a [RFC 9807](https://www.rfc-editor.org/rfc/rfc9807.html). O `Cargo.toml` da tag 1.1.0 declara `opaque-ke = "4.0.0"` (ou seja, `^4.0.0`) e o repositório não tem `Cargo.lock`. Quando o pacote foi publicado (fev/2026), a última versão 4.x estável era a 4.0.1 (out/2025), que difere da 4.0.0 só por uma correção de documentação. Funciona sem alteração no Bun e no navegador: o WASM vem embutido no próprio pacote, sem `import` externo.

| Candidata | Situação | Motivo |
| --- | --- | --- |
| `@serenity-kit/opaque` 1.1.0 (fev/2026) | **Escolhida** | Baseada em opaque-ke 4.x (RFC 9807). Mantida e publicada com proveniência npm. |
| `@cloudflare/opaque-ts` 0.7.5 | Descartada | Último release em fev/2022, ainda na fase de rascunho. Não acompanha a RFC final. |
| `@serenity-kit/opaque-p256` | Descartada | Mesmo código com P-256. A RFC recomenda ristretto255 e não precisamos de P-256. |

### Revisões de segurança: nenhuma cobre as versões que vamos usar

| Revisão | Quando | O que cobriu | Cobre o que usamos? |
| --- | --- | --- | --- |
| [NCC Group](https://research.nccgroup.com/2021/12/13/public-report-whatsapp-opaque-ke-cryptographic-implementation-review/) (opaque-ke) | jun/2021 | Implementação criptográfica do opaque-ke **v0.5.0**, rascunho antigo do protocolo | **Não** |
| [7ASecurity](https://7asecurity.com/reports/pentest-report-opaque.pdf) (serenity-kit, financiada pela OTF) | out–nov/2023 | Pentest whitebox de 59 dias: binding JS, fuzzing de `lib.rs` e dos fluxos, conformidade com o **draft-12**, cadeia de suprimentos, modelo de ameaças, privacidade | **Não** |

O relatório da 7ASecurity não fixa versão nem commit. Pelas datas, a versão revisada é a **serenity-kit 0.8.0** (ago/2023), que usava **opaque-ke 3.0.0-pre.4**: é o que o `Cargo.toml` do repositório declarava em nov/2023. Para o opaque-ke em si, os revisores dizem ter analisado a auditoria anterior da NCC, sem uma nova auditoria criptográfica completa.

Resultado da 7ASecurity: **nenhuma vulnerabilidade explorável na biblioteca**. Houve 5 recomendações de hardening: uma sobre dependências de desenvolvimento do repositório (o pacote npm não tem dependências de runtime) e quatro sobre os **exemplos** de servidor. Essas quatro valem como requisitos para a nossa fase 2:

- **OPA-01-003 e OPA-01-004** (corrida no cadastro e sequestro de identificador): `/register/finish` aceitava sobrescrever o registro de um usuário existente. Em `/v2/auth/register/finish`, o registro deve ser criado uma única vez, numa transação, ligado a um estado de cadastro do servidor. Substituir a credencial só pela troca de senha autenticada ou pela recuperação.
- **OPA-01-005** (falta de memória via logins concorrentes): os estados de login não tinham limite. Nossos estados precisam de expiração, uso único e limite por conta e por IP, além do rate limit que já existe.
- **Modelo de ameaças:** JavaScript malicioso (XSS ou MitM) captura a senha ou a `export_key`. Confirma a exigência de CSP restritiva, HSTS e controle de dependências que a issue já faz.

**O que mudou desde a versão revisada até a 1.1.0** (não revisado por ninguém):

- **Binding:** 113 commits. `src/lib.rs` teve +129/−15 linhas (perfis de `keyStretching`, identificadores, tratamento de erros) e o build (`bin/build.js`) +65/−36.
- **opaque-ke de 3.0.0-pre.4 para 4.0.1:** sincronização com o draft-16 e depois com a RFC 9807, VOPRF draft 19, nova lógica de geração de chaves, formatos de serialização simplificados e registro falso sempre gerado (correção contra ataque de temporização). Inclui também SIGMA-I e semente OPRF remota, que não usamos.
- Não há menção a auditoria mais recente nas issues do serenity-kit nem no README do opaque-ke 4.0.1.

**Mitigação que já temos:** os 9 vetores da RFC passam no WASM em Bun e Chrome (seção abaixo) e os testes de interoperabilidade usam o pacote publicado. Isso prova conformidade, não ausência de falhas.

**Conclusão:** o critério "revisão independente" da issue continua aberto. A proposta é contratar, antes do piloto, uma revisão com escopo enxuto:

1. diff do binding entre 0.8.0 e 1.1.0;
2. diff do opaque-ke entre 3.0.0-pre.4 e 4.0.1, restrito ao que usamos (ristretto255, 3DH, Argon2id);
3. o código Lock Room v2: rotas, estados, migração e embrulho da chave do cofre.

## Suíte criptográfica (lida em `src/lib.rs` do binding)

| Item | Valor |
| --- | --- |
| OPRF | ristretto255-SHA512 |
| AKE | 3DH com ristretto255 e SHA-512 (HKDF-SHA512 e HMAC-SHA512) |
| KSF | Argon2id v0x13, salt de 16 bytes zerados (como a RFC), parâmetros escolhidos pelo cliente |
| `context` | Fixo em vazio pelo binding, sem como configurar |
| Identificadores | Padrão da RFC (chaves públicas), a menos que se passe `identifiers` |
| `export_key` | 64 bytes, base64url. Estável entre logins e diferente da `session_key`. |

## Vetores oficiais da RFC: **os 9 passam no Bun e no Chrome**

Os vetores do Apêndice C exigem aleatoriedade determinística (blinds, nonces e chaves) e a KSF Identity. A API JS do binding não aceita nenhum dos dois, então os vetores não rodam através do pacote publicado.

Solução adotada: compilar para WebAssembly a própria suíte de vetores do opaque-ke 4.0.1 (`tests::test_opaque_vectors`) e executar o mesmo `.wasm` nos dois motores JS.

- **Fonte:** crate 4.0.1 do crates.io, com sha256 conferido contra o índice. Os arquivos `src/tests/` vêm do commit `75fe4cd` (tag `v4.0.1`), porque o crate publicado não os inclui. O código da biblioteca não é alterado.
- **Ajustes só nas dependências de teste:** removidos `criterion`, `cryptoki` e `rustyline` (benchmarks, exemplos e testes de HSM) e desligado o recurso `fork` do proptest. Nenhum deles compila para WASI.
- **Build:** `wasm32-wasip1`, Rust 1.100.1, imagem oficial `rust:1` no Docker, com `--features curve25519` para cobrir todos os grupos. O build é reproduzível: dois builds independentes deram o mesmo sha256 `58938caa…8294`.
- **Cobertura:** vetores reais 1–6 (ristretto255, ristretto255/curve25519 e P-256) e falsos 1–3. Cada um confere byte a byte as mensagens de registro, KE1, KE2, KE3, `export_key` e `session_key`.

| Runtime | Vetores reais | Controle negativo |
| --- | --- | --- |
| Nativo (Linux, no container) | passa | — |
| Bun 1.5.0 (`node:wasi`) | **passa** (exit 0) | falha (exit 101) |
| Chrome 156 (shim WASI próprio, sem dependências) | **passa** (exit 0) | falha (exit 101) |

O **controle negativo** é o mesmo build com um único dígito alterado no `export_key` do vetor real 1. Ele precisa falhar, e falha nos dois runtimes: isso prova que um "passa" não é falso positivo. No Chrome, o shim registrou zero chamadas WASI não implementadas.

Limite desta evidência: ela valida o opaque-ke 4.0.1 compilado para WASM nos dois motores, não o binário exato do serenity-kit (que é outra compilação, via `wasm-bindgen`). A ponte entre os dois são os testes de interoperabilidade abaixo, que usam o pacote publicado.

## O que foi validado

### Bun: `lock-room-api/src/tests/spike/opaque.spike.test.ts` (12 testes, todos passam)

- Cadastro e login completos. A `session_key` coincide nos dois lados e a `export_key` é estável e diferente da `session_key`.
- O novo cadastro da mesma senha gera outra `export_key`. Por isso a troca de senha precisa re-embrulhar a chave do cofre.
- Senha errada: o cliente falha antes de existir KE3.
- Conta inexistente (`registrationRecord: null`): resposta falsa do mesmo tamanho, e o cliente falha da mesma forma.
- Identificador de conta trocado, `serverSetup` trocado ou parâmetros Argon2 diferentes: o login falha.
- KE3 repetido contra outro estado do servidor e KE2 ou KE3 adulterados: rejeitados.
- Nenhuma mensagem do protocolo contém a senha nem a `export_key`.

### Navegador (Chrome 156, cliente) ↔ Bun (servidor), via HTTP: `docs/opaque-spike/`

Todas as verificações passaram nos dois perfis de KSF:

- O servidor aceitou o KE3 e a chave pública do servidor confere com o valor fixado (pin).
- `export_key` → HKDF-SHA-256 (`info = "lock-room/v2/vault-key-wrap"`) → AES-256-GCM, com AAD `cuid|versão do formato`. A chave do cofre volta idêntica e uma AAD de outra conta é rejeitada.
- A chave do cofre é importada como `CryptoKey` com `extractable: false`, e `exportKey` falha.
- Senha errada, conta inexistente, KSF divergente e KE3 repetido (estado de uso único com expiração no servidor): todos rejeitados.
- Registro das 12 requisições: nenhuma contém a senha nem a `export_key`.

## Custo (desktop, 12 threads)

| Perfil Argon2id | Memória | Bun: cadastro / login | Chrome: cadastro / login |
| --- | --- | --- | --- |
| `memory-constrained` (t=3, p=4) | 64 MiB | 220 / 229 ms | 151–161 / 152–162 ms |
| `rfc-recommended` (t=1, p=4) | **2 GiB** | 2645 / 2374 ms | 2082–2224 / 1736–1756 ms |

No servidor, `startLogin` custa cerca de 1,4 ms e `finishLogin` menos de 1 ms. Todo o custo do Argon2 fica no cliente.

**Celular: não medido.** A emulação mobile do navegador muda só o viewport e o user agent, não CPU nem memória. Risco claro: o perfil RFC aloca 2 GiB de memória WASM, o que tende a falhar em celulares, sobretudo no Safari iOS. Além disso, o WASM roda numa única thread, então `p=4` aumenta o custo sem paralelismo real.

Para medir num aparelho real, rode o harness com `SPIKE_HOST=0.0.0.0`. Para manter um contexto seguro (`crypto.subtle` exige HTTPS ou localhost), acesse pelo port forwarding do `chrome://inspect` ou do Safari Web Inspector, não pelo IP da rede local.

## Restrições para a fase 2

1. **Parâmetros da KSF fixos por versão de credencial.** Uma divergência é indistinguível de senha errada. Guardar `ksfVersion` junto do registro OPAQUE e fixar os parâmetros no cliente, nunca vindos da resposta do servidor (evita downgrade). Sugestão a validar em celulares: perfil customizado entre 64 e 256 MiB.
2. **`serverSetup` é um único segredo** (semente OPRF + par de chaves do servidor, 171 caracteres). O binding não permite separar as duas partes. Perder ou trocar esse segredo invalida todas as credenciais v2 (há teste que demonstra isso). Guardar fora do banco, separado de `SERVER_MASTER_KEY`, com backup e ensaio de restauração.
3. **Fixar a chave pública do servidor** no build do cliente e conferir `serverStaticPublicKey` antes de usar a `export_key`.
4. **Estado de login no servidor** (`serverLoginState`): guardar por `loginId`, com expiração curta e uso único, em armazenamento compartilhado entre instâncias.
5. **Identificador OPAQUE:** usar o `cuid` imutável, não o e-mail. Contas inexistentes precisam de um identificador falso estável por e-mail. Verificar na fase 2 se a resposta falsa do opaque-ke é consistente entre tentativas.
6. **CSP:** `WebAssembly.compile` exige `'wasm-unsafe-eval'` em `script-src`. O pacote tem cerca de 890 KB descompactado: carregar sob demanda só nas telas de autenticação.
7. **Dependências `latest` no front:** com elas, qualquer `pnpm add` ou `install` re-resolve os pacotes TanStack, incluindo majors (react-table 8→9, match-sorter-utils 8→9). Por isso este spike **não** adicionou a dependência ao front. Fixar essas versões num PR separado antes da fase 2.

## Pendências antes da fase 2

- [x] Vetores da RFC 9807 no Bun e no Chrome (os 9 do Apêndice C, com controle negativo).
- [ ] Rodar `rfc-vectors/` em CI a cada atualização da biblioteca. O repositório ainda não tem CI.
- [ ] Medição em pelo menos um Android intermediário e um iPhone com o harness. Escolher o perfil da KSF.
- [x] Conferir o escopo da 7ASecurity: cobre serenity-kit 0.8.0 com opaque-ke 3.0.0-pre.4 (2023), não a 1.1.0.
- [ ] Decidir e contratar a revisão independente com escopo enxuto (diffs da biblioteca + integração v2) antes do piloto.
- [ ] Fixar as dependências `latest` do front.

## Como reproduzir

```sh
cd lock-room-api && bun test src/tests/spike/opaque.spike.test.ts
bun run docs/opaque-spike/server.ts   # na raiz do repositório; abrir http://127.0.0.1:5174
```

Vetores da RFC (exige Docker; os binários vão para `rfc-vectors/out/`, que não é versionado):

```sh
cd docs/opaque-spike/rfc-vectors
docker run --rm -v "$PWD:/kit" -e OUT=/kit/out rust:1 bash /kit/build.sh
bun run run-bun.ts out/opaque-ke-4.0.1-vectors.wasm tests::test_opaque_vectors --test-threads=1
bun run run-bun.ts out/opaque-ke-4.0.1-mutated-control.wasm tests::test_opaque_vectors --test-threads=1   # deve falhar
bun run serve.ts   # abrir http://127.0.0.1:5175; o título da aba mostra PASS ou FAIL
```
