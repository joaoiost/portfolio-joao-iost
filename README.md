# Portfólio — João Iost

Site de portfólio pessoal com seções **Sobre**, **Projetos**, **Habilidades** e **Contato**, com API REST e área administrativa para manter os projetos.

Trabalho individual — UniFOA, Sistemas de Informação — disciplinas **DBE2**, **BD2** e **QSS**.

## Tecnologias

- **Back-end:** Node.js, Express, Helmet
- **Banco de dados:** PostgreSQL (driver `pg`)
- **Front-end:** HTML, Bootstrap 5 e JavaScript puro
- **Hospedagem:** Vercel (site estático + API como função serverless)
- **Testes:** Jest, Supertest, pg-mem (PostgreSQL em memória)
- **Qualidade:** SonarQube Cloud (SonarCloud) via GitHub Actions

## Requisitos atendidos

| Disciplina | Requisito | Onde está |
|---|---|---|
| DBE2 | Consulta com **paginação, filtros e ordenação** | `GET /api/projetos` — `src/routes/projetos.js`, `src/repositories/projetoRepository.js` |
| BD2 | **Inclusão, alteração e exclusão** de registros | `POST`, `PUT`, `DELETE /api/projetos` + tela `admin.html` |
| QSS | Relatório do **SonarQube** do back-end | `sonar-project.properties`, `.github/workflows/sonarcloud.yml` |

### API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/projetos` | Lista com paginação, filtros e ordenação |
| GET | `/api/projetos/categorias` | Categorias distintas (para o filtro) |
| GET | `/api/projetos/:id` | Um projeto |
| POST | `/api/projetos` | Inclui (exige header `x-admin-key`) |
| PUT | `/api/projetos/:id` | Altera (exige header `x-admin-key`) |
| DELETE | `/api/projetos/:id` | Exclui (exige header `x-admin-key`) |
| GET | `/api/perfil` | Conteúdo do site (nome, textos, habilidades, contatos) |
| PUT | `/api/perfil` | Altera o conteúdo (exige header `x-admin-key`) |
| GET | `/api/perfil/foto` | Foto de perfil |
| PUT | `/api/perfil/foto` | Envia a foto: corpo binário JPG/PNG/WebP até 2 MB (exige header `x-admin-key`) |
| DELETE | `/api/perfil/foto` | Remove a foto (exige header `x-admin-key`) |

Todo o conteúdo do site, não só os projetos, é editado em `admin.html` e fica salvo no banco, na tabela `perfil` (`src/database/perfil.sql`). A foto é guardada no próprio banco (`BYTEA`), porque a Vercel não tem disco permanente.

Parâmetros de consulta de `GET /api/projetos`:

| Parâmetro | Exemplo | Descrição |
|---|---|---|
| `pagina` | `2` | Página (padrão 1) |
| `limite` | `6` | Itens por página (padrão 6, máximo 50) |
| `busca` | `adoção` | Texto no título ou descrição |
| `categoria` | `Web` | Categoria exata |
| `tecnologia` | `react` | Parte do campo tecnologias |
| `ano` | `2026` | Ano exato |
| `destaque` | `true` | Só destaques (`true`/`false`) |
| `ordenarPor` | `titulo` | `titulo`, `ano`, `categoria`, `criado`, `atualizado` |
| `ordem` | `asc` | `asc` ou `desc` |

Exemplo: `/api/projetos?tecnologia=react&ordenarPor=ano&ordem=desc&pagina=1&limite=6`

Resposta:

```json
{
  "dados": [ { "id": 1, "titulo": "GuardPets", "...": "..." } ],
  "paginacao": { "pagina": 1, "limite": 6, "total": 8, "totalPaginas": 2 }
}
```

### Segurança

- Ordenação por **lista branca** de colunas e filtros com **parâmetros** (`$1, $2…`) — sem SQL injection.
- Rotas de escrita protegidas por chave (`ADMIN_KEY`), comparada em tempo constante.
- Validação de todos os campos no servidor (tamanho, ano, URLs só `http/https`).
- Front-end monta o HTML com `textContent` (sem `innerHTML`) — sem XSS.
- Helmet (cabeçalhos de segurança), limite de tamanho do JSON e erros internos não expostos ao cliente.

## Rodar localmente

```bash
npm install
cp .env.example .env   # preencha DATABASE_URL e ADMIN_KEY
npm start              # http://localhost:3000
npm test               # testes + cobertura (não precisa de banco)
```

A tabela é criada automaticamente na primeira execução e recebe dados de exemplo se estiver vazia (`src/database/schema.sql` e `seed.sql`).

## Publicar (passo a passo)

### 1. GitHub
Crie o repositório `portfolio-joao-iost` (público) e envie o código:

```bash
git init
git add .
git commit -m "Portfólio: API, CRUD, testes e SonarCloud"
git branch -M main
git remote add origin https://github.com/joaoiost/portfolio-joao-iost.git
git push -u origin main
```

### 2. Site + banco (Vercel + Neon — grátis)
1. vercel.com → entre com o GitHub → **Add New → Project** → importe o repositório. Framework: **Other**. Não precisa mudar nada (o `vercel.json` já configura).
2. No projeto, aba **Storage → Create Database → Neon (Postgres)** → conecte ao projeto. A Vercel cria a variável `DATABASE_URL` sozinha.
   - Se a variável vier com outro nome (ex.: `POSTGRES_URL`), crie `DATABASE_URL` com o mesmo valor em **Settings → Environment Variables**.
3. Em **Settings → Environment Variables**, crie `ADMIN_KEY` com uma senha forte.
4. **Deployments → Redeploy**. O link fica `https://portfolio-joao-iost.vercel.app`.

Na primeira chamada à API a tabela é criada e recebe os projetos de exemplo. Depois disso, o que você apagar não volta.

### 3. SonarQube Cloud (relatório de QSS)
1. sonarcloud.io → entre com o GitHub → **Analyze new project** → escolha o repositório.
2. Em **Administration → Analysis Method**, desligue a *Automatic Analysis*.
3. Gere um token (**My Account → Security**) e salve no GitHub em **Settings → Secrets and variables → Actions** como `SONAR_TOKEN`.
4. Confira `sonar.organization` e `sonar.projectKey` em `sonar-project.properties` (são mostrados no SonarCloud).
5. Faça um push: a action roda os testes e envia a análise com cobertura.

Prints para os slides: *Overview* (Quality Gate), *Issues*, *Security Hotspots* e *Coverage*.

## Estrutura

```
src/
  app.js                       # configuração do Express
  server.js                    # execução local
api/index.js                   # entrada da API na Vercel
  database/                    # conexão, schema.sql, seed.sql, migrate.js
  repositories/                # SQL (consulta paginada, CRUD)
  validators/                  # validação de entrada e de consulta
  middlewares/auth.js          # proteção das rotas de escrita
  routes/projetos.js           # rotas REST
public/                        # site (index.html) e admin (admin.html)
tests/                         # testes automatizados
```
