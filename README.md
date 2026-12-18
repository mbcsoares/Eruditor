# 📚 Eruditor

> **Gestão de Conhecimento Pessoal com Cartões Interconectados e Visualizações Gráficas Interativas**

[![Ionic](https://img.shields.io/badge/Ionic-8-3880FF?logo=ionic&logoColor=white)](https://ionicframework.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![D3.js](https://img.shields.io/badge/D3.js-v7-F9A03C?logo=d3dotjs&logoColor=white)](https://d3js.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

---

## 📖 Sobre o Projeto

**Eruditor** (do latim *eruditus* = "educado, instruído") é um aplicativo mobile de gestão de conhecimento pessoal que organiza o aprendizado por meio de **cartões interconectados**, com visualizações gráficas interativas e recomendações inteligentes.

O aplicativo resolve um problema comum a estudantes, pesquisadores e autodidatas: consumimos conhecimento de múltiplas fontes — livros, artigos, filmes, cursos — mas não dispomos de uma ferramenta intuitiva para **organizar, conectar e recuperar** essas informações de forma estruturada.

### ✨ Diferenciais

- 🧠 **Rede de conhecimento visual** — cartões conectados formam uma teia semântica que revela relações entre áreas distintas
- 📊 **Visualizações com D3.js** — Chord Diagram e Timeline com algoritmos de layout próprios
- 🤖 **Motor de recomendações inteligente** — consulta 3 APIs externas em paralelo com base no conteúdo real dos seus cartões
- 🎨 **Tema claro/escuro** — paleta cósmica com detecção automática da preferência do sistema
- 📴 **Offline-first** — dados armazenados localmente via Capacitor Preferences (schema SQLite preparado para migração)

---

## 🎯 Público-Alvo

- **Estudantes** (universitários, autodidatas) que precisam integrar conteúdos de diferentes disciplinas
- **Pesquisadores e acadêmicos** que desejam mapear referências e ideias entre áreas
- **Autodidatas** que consomem conteúdos variados (livros, filmes, artigos) e querem reter e relacionar o que aprendem
- **Professores** que buscam organizar conhecimento contínuo
- **Qualquer pessoa** que valorize organizar os pensamentos de forma visual e estruturada

Perfis mapeados no sistema: `estudante`, `professor`, `pesquisador`, `autodidata`, `outro`.

---

## 🚀 Funcionalidades

### 4.1 Conta de Usuário
- Cadastro completo: nome, sobrenome, e-mail, senha, gênero (M/F/NI), perfil, áreas de interesse
- Login com e-mail e senha, com botões de acesso rápido para duas contas demo
- Recuperação de senha em 4 etapas: e-mail → código de verificação → nova senha → confirmação
- Sessão persistente durante o uso do aplicativo

### 4.2 Criação de Cartões
- Formulário com título, conteúdo textual, referência bibliográfica e foto/imagem (câmera ou galeria)
- Seleção de área principal (obrigatória) e áreas secundárias (opcionais)
- Busca sugestiva para conectar o novo cartão a cartões existentes enquanto digita
- Vinculação opcional a uma recomendação convertida

### 4.3 Conexões entre Cartões
- Ligação bidirecional: ao conectar A → B, B também referencia A
- Sugestão automática de cartões conforme o usuário digita o título
- Visualização das conexões nos gráficos

### 4.4 Diagrama de Cordas (Chord Diagram)
- Visualização radial com **D3.js**
- Circunferência dividida em setores coloridos, um para cada área de conhecimento
- Cartões representados por círculos no perímetro, com raio proporcional ao número de conexões
- Arestas como curvas de Bezier entre cartões conectados
- **Zoom e pan** com `d3.zoom()` (escala 0.3x a 3.0x)
- **Filtro por área**: clique no setor para destacar cartões daquela área; núcleo central com botão "LIMPAR"
- **Interação**: single-click abre QuickCardView (modal com resumo), double-click navega para detalhes do cartão
- Efeitos de hover com destaque do nó e das arestas conectadas

### 4.5 Linha do Tempo (Timeline)
- Visualização cronológica horizontal com **D3.js**
- Cartões dispostos ao longo de uma linha central, alternando acima e abaixo
- Espaçamento adaptativo: mais espaço entre cartões distantes no tempo, menos espaço entre cartões próximos
- Marcadores de data com indicadores "maior" (mudança de dia) e "menor" (mesmo dia)
- Marcador especial "HOJE" com posição calculada dinamicamente
- **Zoom inteligente**: botão "Ajustar" para encaixar todo o conteúdo, botão "Recent" para ir ao cartão mais novo
- Filtro por área via dropdown multi-seleção

### 4.6 Áreas de Conhecimento
- Criação, edição e exclusão de áreas
- Cores únicas atribuídas automaticamente via `getNextColor()` (sistema circular de 8 cores)
- Exclusão com duas opções: deletar todos os cartões da área ou manter os cartões sem área principal (área indefinida)

### 4.7 Lista de Cartões
- Visualização em lista com busca por título, conteúdo ou referência
- Filtro por área via chips clicáveis
- Exibição do número de conexões de cada cartão

### 4.8 Recomendações Externas
- Motor integrado a 3 APIs: **Open Library** (livros), **OMDb** (filmes) e **OpenAlex** (artigos científicos)
- Recomendações baseadas nas áreas e palavras-chave extraídas dos cartões do usuário
- Botão "Buscar Mais" aciona o motor de recomendação
- Filtro por tipo: livro, filme ou artigo
- Modal de detalhes com capa, tipo, metadados, descrição completa e termos que motivaram a recomendação
- Botão "Converter em Cartão" para transformar a recomendação em um novo cartão

### 4.9 Notificações
- Três tipos: `REMINDER` (lembrete de revisão), `RECOMMENDATION` (nova recomendação), `SYSTEM` (aviso do sistema)
- Marcar como lida / marcar todas como lidas
- Notificações agendadas com data para revisão periódica (spaced repetition)

### 4.10 Logs de Atividades
- Registro automático de 10 tipos de eventos: criação/edição/exclusão de cartões, conexões, login, erros, conversão de recomendações
- Visualização em lista com filtro por tipo de evento
- Limpeza manual ou automática de logs antigos

### 4.11 Tema Claro/Escuro
- Tema escuro padrão com paleta cósmica (fundo `#050A15`, magenta `#D81B60`, ciano `#00E5FF`, dourado `#FFD54F`)
- Tema claro alternativo com cores correspondentes
- Detecção automática da preferência do sistema (`prefers-color-scheme`)
- Toggle manual no menu lateral e na página de perfil
- Persistência da escolha via Capacitor Preferences

---

## 🛠️ Tecnologias

| Camada | Tecnologia |
|--------|-----------|
| **Framework** | Ionic 8 + React 19 |
| **Linguagem** | TypeScript ~5.9 |
| **Build** | Vite 5 |
| **Roteamento** | React Router 5 (hash) |
| **Plataforma Nativa** | Capacitor 8 (Android) |
| **Visualizações** | D3.js v7 |
| **Animações** | Motion (Framer Motion v12) |
| **Armazenamento (atual)** | `@capacitor/preferences` |
| **Schema preparado** | SQLite via `@capacitor-community/sqlite` |
| **APIs Externas** | Open Library, OMDb API, OpenAlex |
| **Plugins Capacitor** | Camera, Filesystem, Preferences, SQLite, StatusBar, Keyboard, Haptics |
| **Geração de IDs** | uuid v14 |
| **Manipulação de Datas** | date-fns v4 |
| **Testes Unitários** | Vitest + Testing Library |
| **Testes E2E** | Cypress |
| **Processamento de Imagens** | sharp (dev) |

<details>
<summary><strong>📦 Ver stack completa (dependências)</strong></summary>

**Produção:**
- `@ionic/react` + `@ionic/react-router` — Componentes Ionic e navegação
- `@capacitor/core` + `@capacitor/android` — Runtime nativo
- `@capacitor/camera` — Captura de fotos e acesso à galeria
- `@capacitor/filesystem` — Leitura/escrita de arquivos no dispositivo
- `@capacitor/preferences` — Armazenamento chave-valor
- `@capacitor-community/sqlite` — Banco SQLite nativo (schema pronto)
- `d3` — Visualizações gráficas
- `date-fns` — Formatação e cálculo de datas
- `motion` — Animações declarativas
- `uuid` — Geração de identificadores únicos
- `ionicons` — Iconografia minimalista
- `sql.js` + `jeep-sqlite` — Suporte SQLite para web

**Desenvolvimento:**
- `vite` — Bundler e dev server
- `typescript` — Tipagem estática
- `vitest` + `@testing-library/react` — Testes unitários
- `cypress` — Testes end-to-end
- `sharp` — Redimensionamento de imagens (ícone do app)
- `eslint` + `@typescript-eslint` — Linting

</details>

---

## 🏗️ Arquitetura e Implementação

### Estrutura de Pastas

O projeto foi organizado em camadas:

```
src/
├── models/          # Interfaces TypeScript (8 entidades)
├── services/        # Lógica de negócio (7 services)
├── database/        # Persistência (Preferences + schema SQLite)
├── components/      # UI reutilizável
├── pages/           # Telas (10 telas)
├── contexts/        # Estado global
├── hooks/           # Lógica compartilhada
└── theme/           # Design system (60+ variáveis CSS)
```

### 🧠 Lógica de Negócio

#### Motor de Recomendações (`recommendationEngine.ts`)

O coração inteligente do aplicativo:

1. **Coleta de Preferências** — `collectPreferences(userId)` percorre todos os cartões, conta cartões por área, seleciona as **top 3 áreas** e extrai as **top 5 keywords** mais frequentes dos títulos (filtrando stop words em português e inglês)
2. **Construção de Queries** — livros e artigos usam termos em português diretamente; filmes traduzem via dicionário PT→EN (40+ termos técnicos, pois a OMDb é inglesa)
3. **Consultas Paralelas** — 3 chamadas `fetch()` simultâneas com `Promise.allSettled()` — se uma API falhar, as outras continuam
4. **Resultados** — livros (título, autor, capa, ISBN), filmes (diretor, elenco, trama, avaliações), artigos (título, autor, citações, DOI)
5. **Persistência** — `saveRecommendations()` deduplica por `(source, externalId)` e taggeia cada recomendação com os `matchedTerms` que a dispararam

#### Algoritmo de Layout do Chord Diagram

1. Divide 360° em setores iguais por área (`sectorAngle = 360 / areas.length`)
2. Distribui cartões dentro de cada setor com padding de `sectorAngle * 0.2` nas bordas
3. Raio do nó: `8 + min(connections, 8) * 1.6` — cartões mais conectados são visualmente maiores
4. Cartões sem área principal são colocados em um círculo interno (`WHEEL_RADIUS * 0.5`) com raio fixo 6
5. Conexões são curvas Bezier quadráticas com curvatura dinâmica (`min(dist * 0.18, 65)`)

#### Algoritmo de Layout da Timeline

1. Cartões ordenados por `createdAt`
2. Espaçamento base adaptativo (≤5: 190px · >20: 100px · 12-20: 120px · padrão: 140px)
3. **Peso temporal**: `log1p(hoursDifference) * 12` adicionado ao espaçamento
4. Alternância vertical forçada entre nós consecutivos próximos (< 140px)
5. Offset circadiano: `sin(hourOfDay * 2π / 24) * 15` px no eixo Y
6. Arcos de conexão com `arcHeight = distance * 0.45`

#### Regras de Conexão

- Conexões são **bidirecionais**: `connect(A, B)` é idêntico a `connect(B, A)`
- Ordenação `orderCardIds()` garante `cardId1 < cardId2` para consistência no banco
- `UNIQUE(cardId1, cardId2, userId)` previne duplicatas
- Ao deletar um cartão, todas as suas conexões são removidas por CASCADE

### 📱 Recursos do Dispositivo

| Recurso | Plugin | Uso |
|---------|--------|-----|
| **Câmera** | `@capacitor/camera` | Captura de foto para imagem do cartão; seleção da galeria; formato Base64 |
| **Filesystem** | `@capacitor/filesystem` | Salvamento de imagens em `Directory.Data/eruditor/`; leitura; exclusão |
| **Haptics** | `@capacitor/haptics` | Declarado para feedback tátil futuro |
| **StatusBar** | `@capacitor/status-bar` | Declarado para adaptação de cor conforme tema (futuro) |
| **Keyboard** | `@capacitor/keyboard` | Declarado para controle de teclado virtual (futuro) |

**Helper de detecção:** `imageHelper.ts` verifica `hasCameraSupport()` com base na plataforma (`android` ou `ios`).

### 🗄️ Modelo de Dados — 8 Entidades

| Entidade | Campos Principais | Relacionamentos |
|----------|-------------------|-----------------|
| **User** | id, email, passwordHash, firstName, lastName, gender, profileType, interests | Referenciado por todas as entidades |
| **Area** | id, name, colorHex, userId | FK → User; UNIQUE(name, userId) |
| **Card** | id, title, content, referenceInfo, mainAreaId, imagePath, recommendationId | FK → Area (SET NULL), FK → User (CASCADE) |
| **CardArea** | cardId, areaId | PK composta — relação N:N |
| **CardConnection** | id, cardId1, cardId2, userId | UNIQUE(cardId1, cardId2, userId); CHECK(cardId1 < cardId2) |
| **Notification** | id, type, title, message, isRead, relatedCardId, scheduledFor | FK → Card (SET NULL), FK → User (CASCADE) |
| **Recommendation** | id, source, externalId, title, author, contentType, coverImageUrl, isConverted | FK → User (CASCADE) |
| **AppLog** | id, eventType, description, details (JSON), userId, timestamp | FK → User (CASCADE) |

**7 índices** otimizam consultas frequentes: `idx_card_userId`, `idx_card_mainAreaId`, `idx_conn_card1`, `idx_conn_card2`, `idx_notif_userId`, `idx_rec_userId`, `idx_log_userId_timestamp`.

#### Armazenamento Atual vs Futuro

| Aspecto | Atual (MVP 1.0) | Futuro (MVP 2.0) |
|---------|-----------------|-------------------|
| **Engine** | `@capacitor/preferences` (chave-valor) | `@capacitor-community/sqlite` (relacional) |
| **Formato** | JSON arrays serializados por coleção | Tabelas com FKs, constraints, índices |
| **Chaves** | `eruditor_users`, `eruditor_areas`, etc. | N/A (SQL queries) |
| **Schema SQLite** | Criado mas não utilizado | Será ativado |

#### Seed de Dados de Teste

O `seedService.ts` popula automaticamente (executado uma vez):

- **2 usuários demo**: Maria Silva (estudante, Filosofia/História/Literatura) e João Santos (pesquisador, Computação/Matemática/Física). Ambos com senha `senha123`.
- **4 áreas** para Maria: Filosofia, História, Literatura, Sociologia
- **5 cartões interconectados**: Iluminismo, Revolução Francesa, Contrato Social (Rousseau), Machado de Assis, Positivismo
- **6 conexões** entre os cartões
- **2 notificações**: lembrete de revisão + boas-vindas
- **1 recomendação**: "Em Busca do Tempo Perdido" (Marcel Proust)
- **2 logs**: login + criação de cartão

---

## 🎨 Experiência de Usuário

### Estrutura de Navegação

**10 telas** organizadas em:
- **3 telas de autenticação** (pré-login): Login, Cadastro (SignUp), Recuperação de Senha (ForgotPassword)
- **7 telas no aplicativo** (pós-login), acessíveis via tabs + menu lateral: Home (Chord Diagram), Timeline, CardList, CardCreate, CardDetail, AreaManage, Recommendations, Profile, Notifications, AppLogs

### Fluxos Complexos

**Recuperação de Senha (4 etapas):**
1. Usuário informa o e-mail → validação de formato
2. Insere código de 6 dígitos (simulado para MVP) → validação do código
3. Define nova senha → validação de força mínima (6+ caracteres)
4. Confirmação → feedback visual de conclusão + link para login

**Criação de Cartão com Conexão:**
1. Preenche título, conteúdo, referência, imagem (câmera/galeria)
2. Seleciona área principal (dropdown) e áreas secundárias (chips)
3. Opcional: busca outros cartões por título para conectar
4. Define lembrete (data opcional) para revisão futura
5. Salva → feedback "Salvo com sucesso" → novo nó aparece nos gráficos

**Interação Multimodal nos Gráficos:**
- **Single-click** (timer 300ms): abre QuickCardView (IonModal) com badge da área, título, resumo e contagem de conexões
- **Double-click**: navega diretamente para a página CardDetail
- **Clique em aresta**: abre modal mostrando os dois cartões conectados, com links para detalhes
- **Clique em setor da área**: filtra o gráfico para mostrar apenas cartões daquela área

### Identidade Visual

**Paleta cósmica:**
- Fundo escuro: `#050A15` (profundeza do espaço sideral)
- Ação primária: `#D81B60` (magenta — nebulosas de emissão)
- Ação secundária: `#00E5FF` (ciano — cauda de cometas)
- Destaques: `#FFD54F` (dourado — estrelas anãs amarelas)
- Sucesso: `#00E676` (verde — auroras boreais)

**Modo claro:** fundo branco, magenta `#C2185B`, ciano `#00B8D4`, dourado `#FFC107`.

**Estilo minimalista:** ícones simples monocromáticos (IonIcons), sem emojis ou figuras coloridas. Design para uma mão: altura mínima de 48px para botões e inputs, FAB posicionado para alcance do polegar. Tipografia Roboto com sistema de 6 tamanhos (xs a xxl).

---

## 🔌 Integração Externa

O aplicativo consome **3 APIs externas** via `fetch()` nativo, sem dependências HTTP adicionais:

### 1. Open Library — Livros
- **Endpoint**: `https://openlibrary.org/search.json?q={query}&limit=5&language=por`
- **Retorno**: título, autor(es), capa, ISBN, ano de publicação, editora, assunto(s)

### 2. OMDb API — Filmes
- **Endpoint**: `https://www.omdbapi.com/?apikey={KEY}&s={query}&type=movie` (busca) + `&i={imdbID}&plot=full` (detalhes)
- **Desafio**: OMDb é apenas em inglês → dicionário PT→EN com 40+ termos técnicos
- **Fallback**: se a chave da API falhar, retorna 5 filmes mock em português
- **Retorno**: título original, diretor, elenco, trama completa, pôster, ano, gênero, duração, avaliações (IMDB, Metacritic)

### 3. OpenAlex — Artigos Científicos
- **Endpoint**: `https://api.openalex.org/works?search={query}&per_page=5&sort=cited_by_count:desc`
- **Retorno**: título, autor principal, ano, veículo de publicação, contagem de citações, acesso aberto, DOI
- **Diferencial**: decodifica o abstract do formato **inverted-index** próprio da OpenAlex

### Detalhes Técnicos
- Todas as chamadas usam `fetch()` nativo do JavaScript — sem axios ou bibliotecas HTTP
- As 3 consultas são feitas **em paralelo** com `Promise.allSettled()` — se uma API falha, as outras continuam
- Resultados são salvos localmente via `recommendationService`, deduplicados por `(source, externalId)`
- Cada recomendação armazena os `matchedTerms` que a originaram, permitindo ao usuário entender "por que isso foi recomendado"

---

## 🚦 Começando

### Pré-requisitos

- **Node.js** 18+ e npm
- **Ionic CLI** (`npm install -g @ionic/cli`)
- **Android Studio** (para build Android)
- **JDK 17** (para build Android)

### Instalação

```bash
# Clone o repositório
git clone https://github.com/seu-usuario/eruditor.git
cd eruditor

# Instale as dependências
npm install

# Execute em modo desenvolvimento (web)
ionic serve

# Ou com Vite diretamente
npm run dev
```

### Build Android

```bash
# Build da aplicação web
npm run build

# Sincronizar com o projeto nativo
npx cap sync android

# Abrir no Android Studio
npx cap open android

# Ou gerar APK via linha de comando
cd android && ./gradlew assembleDebug
```

O APK gerado estará em `android/app/build/outputs/apk/debug/app-debug.apk`.

### Contas Demo

O aplicativo já vem com duas contas de teste (seed automático):

| Usuário | E-mail | Senha | Perfil |
|---------|--------|-------|--------|
| Maria Silva | `maria@eruditor.app` | `senha123` | Estudante |
| João Santos | `joao@eruditor.app` | `senha123` | Pesquisador |

### Scripts Disponíveis

```bash
npm run dev          # Servidor de desenvolvimento (Vite)
npm run build        # Build de produção
npm run preview      # Preview do build de produção
npm run test         # Testes unitários (Vitest)
npm run test:e2e     # Testes end-to-end (Cypress)
npm run lint         # Linting (ESLint)
```

---

## 🗺️ Roadmap

### ✅ MVP 1.0 (Concluído)

- [x] Autenticação completa (login, cadastro, recuperação de senha)
- [x] CRUD de cartões e áreas de conhecimento
- [x] Conexões bidirecionais entre cartões
- [x] Chord Diagram com D3.js (zoom, pan, filtros, interações)
- [x] Timeline com D3.js (zoom inteligente, filtros)
- [x] Motor de recomendações com 3 APIs externas
- [x] Notificações (lembretes, recomendações, sistema)
- [x] Logs de auditoria (10 tipos de eventos)
- [x] Tema claro/escuro com detecção automática
- [x] Build Android via Capacitor

### 🔜 MVP 2.0 (Próximos Passos)

- [ ] Hash de senhas com bcryptjs
- [ ] Migração do armazenamento para SQLite nativo
- [ ] Validação real do código de recuperação de senha
- [ ] Error Boundaries em todos os componentes
- [ ] Testes unitários (Vitest) e E2E (Cypress) abrangentes
- [ ] Componente CardForm reutilizável
- [ ] Busca global unificada
- [ ] Sincronização em nuvem
- [ ] Versão iOS

---

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Faça um **fork** do projeto
2. Crie uma **branch** para sua feature (`git checkout -b feature/MinhaFeature`)
3. **Commit** suas mudanças (`git commit -m 'feat: Adiciona MinhaFeature'`)
4. **Push** para a branch (`git push origin feature/MinhaFeature`)
5. Abra um **Pull Request**

### Padrões de Commit

Este projeto segue [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` — nova funcionalidade
- `fix:` — correção de bug
- `docs:` — documentação
- `style:` — formatação (não altera lógica)
- `refactor:` — refatoração
- `test:` — testes
- `chore:` — tarefas de build/ferramentas

---

## 📄 Licença

Este projeto está licenciado sob a **MIT License** — veja o arquivo [LICENSE](LICENSE) para detalhes.

---

## 👤 Autor

**Micael Bruno Cassiano Soares**

- 📧 E-mail: [micaelbruno2011@gmail.com](mailto:micaelbruno2011@gmail.com)
- 🐙 GitHub: [@seu-usuario](https://github.com/seu-usuario)

---

## 🙏 Agradecimentos

- [Ionic Framework](https://ionicframework.com/) — framework mobile híbrido
- [Capacitor](https://capacitorjs.com/) — runtime nativo
- [D3.js](https://d3js.org/) — visualizações de dados
- [Open Library](https://openlibrary.org/) — API de livros
- [OMDb API](https://www.omdbapi.com/) — API de filmes
- [OpenAlex](https://openalex.org/) — API de artigos científicos

---

<div align="center">

**Eruditor** — *Organize, conecte e visualize seu conhecimento.*

⭐ Se este projeto foi útil para você, considere dar uma estrela no GitHub!

</div>