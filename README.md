# Transparent Aid Tracker

**Transparent Aid Tracker** — платформа для відстеження пожертвувань з повною прозорістю та верифікацією через DID (Decentralized Identity). Платформа дозволяє донорам бачити, куди йдуть їхні кошти, та отримувати підтвердження цільового використання.

**🌐 Live Demo:** [https://aid-tracker.vercel.app](https://aid-tracker.vercel.app)

## Ключова інновація

**DID-верифікація та прозорість** — платформа використовує децентралізовані ідентифікатори для верифікації отримувачів допомоги та повного аудиту транзакцій:

- **Донори** бачать повний трекінг своїх пожертвувань
- **Отримувачі** верифіковані через DID
- **Модератори** можуть перевіряти та схвалювати кампанії
- **Аудит** — всі операції прозорі та відстежувані

## Структура репозиторію

```text
apps/
├── aid-tracker-fe/              ← Frontend (Next.js 15 + TypeScript)
│   ├── src/                    ← React компоненти
│   ├── app/                    ← Next.js App Router
│   ├── stories/                ← Storybook stories
│   └── package.json
│
├── backend/                    ← Backend (NestJS + TypeScript)
│   ├── transparent-aid-be/    ← NestJS API додаток
│   │   ├── src/                ← NestJS код
│   │   ├── test/               ← Тести
│   │   └── prisma/             ← Prisma schema
│   └── docs/                   ← Backend документація
│       └── EPICS/              ← Backend EPICS
│
├── blockchain/                 ← Blockchain (Solidity + Hardhat)
│   ├── app/                    ← Hardhat проект
│   │   ├── contracts/          ← Solidity смарт-контракти
│   │   ├── scripts/            ← Deployment скрипти
│   │   └── test/               ← Тести
│   └── docs/                   ← Blockchain документація
│       └── EPICS/              ← Blockchain EPICS
│
├── docs/                       ← Загальна документація
│   ├── RAG-INTEGRATION-PLAN.md ← План інтеграції RAG
│   └── ROADMAP.md              ← Roadmap проекту
│
├── README.md                   ← Цей файл
└── .gitignore                  ← Git ігнорує файли
```

## Технологічний стек

### Frontend

- **Runtime**: Node.js ≥ 20.11, Bun (пакет-менеджер)
- **Framework**: Next.js 15 + TypeScript 5.9
- **UI**: Tailwind CSS, shadcn/ui, Lucide icons
- **Testing**: Vitest (unit) + Playwright (e2e)
- **Storybook**: Компонентна документація

### Backend

- **Framework**: NestJS + TypeScript
- **Database**: PostgreSQL через Prisma
- **Testing**: Jest (unit + e2e)
- **Lint**: ESLint + Prettier

### Blockchain

- **Language**: Solidity 0.8.20+
- **Framework**: Hardhat 2.19+
- **Libraries**: OpenZeppelin Contracts 5.0+ (UUPS Proxies, ERC-5192)
- **Network**: BNB Smart Chain (L1) — MVP, opBNB (L2) — Phase 2
- **Storage**: IPFS (Pinata/Infura) — MVP, Binance Greenfield — Phase 2
- **Web3 Integration**: ethers.js + wagmi, MetaMask
- **Testing**: Hardhat + Chai, Solidity Coverage (>80%)
- **Security**: Slither (static analysis), Reentrancy Protection
- **Patterns**: UUPS Proxy (upgradeable contracts), Factory Pattern, ERC-5192 (Soulbound tokens)

## Архітектура та Потоки Даних

### Архітектура Системи

![System Architecture](system-architecture.svg)

**Компоненти:**

| Компонент | Технологія | Функція |
|-----------|-----------|---------|
| **Frontend** | Next.js 15 | Користувацький інтерфейс |
| **Backend** | NestJS | Обробка запитів, бізнес-логіка |
| **Blockchain** | BNB Chain | Smart contracts, записи транзакцій |
| **Database** | PostgreSQL | Зберігання даних користувачів |
| **External** | Binance DID, Binance Greenfield | Верифікація, зберігання документів |

---

### Потік Даних Донора

![Donor Flow](donor-flow.svg)

**Ключові кроки:**

1. **Перегляд кампаній** — Донор переглядає верифіковані кампанії
2. **Вибір кампанії** — Донор вибирає кампанію для підтримки
3. **Донат** — Донор донатить USDC через платформу
4. **NFT-квитанця** — Отримує NFT як доказ пожертви
5. **Моніторинг** — Стежить за використанням коштів на dashboard

---

### Потік Даних Отримувача

![Recipient Flow](recipient-flow.svg)

**Ключові кроки:**

1. **Створення кампанії** — Отримувач заповнює форму кампанії
2. **Верифікація DID** — Проходить верифікацію через Binance DID
3. **Подання на одобрення** — Модератор перевіряє документи
4. **Активація** — Кампанія активна, донори можуть донатити
5. **Отримання коштів** — USDC переводяться в wallet отримувача
6. **Витрати** — Отримувач витрачає кошти з одобренням модератора
7. **AI-валідація** — AI-модель перевіряє витрати на аномалії

---

### Цикл Верифікації Витрат

![Expense Validation](expense-validation.svg)

**Результати AI:**

- **90-100%:** Автоматично затверджується
- **70-89%:** Потребує перевірки модератора
- **<70%:** Автоматично відхиляється, потребує нового чека

---

### Послідовність Транзакції

![Transaction Sequence](transaction-sequence.svg)

**Часова шкала:**

1. **0-1 сек:** Запит від користувача
2. **1-3 сек:** Обробка backend
3. **3-15 сек:** Виконання smart contract
4. **15-30 сек:** Видача NFT
5. **30+ сек:** Підтвердження в блокчейні

---

### AI-Чат для Підтримки

![AI Chat Support](ai-chat-support.svg)

**Типи питань:**

**AI-чат обробляє:**

- "Як створити кампанію?"
- "Як пройти верифікацію?"
- "Як отримати NFT?"
- "Які комісії?"

**Модератор обробляє:**

- "Чому моя кампанія була відхилена?"
- "Як оскаржити рішення?"
- "Технічні проблеми"

---

## Roadmap Проекту

### MVP (Поточна Фаза) ✅

**Реалізовано:**
- ✅ GEO+SEO оптимізація (Рівні 1-3)
- ✅ JSON-LD структуровані дані на всіх сторінках
- ✅ Blockchain смарт-контракти (CampaignFactory, NFTVoucher)
- ✅ REST API для кампаній, отримувачів, пожертвувань
- ✅ Frontend на Next.js з Storybook компонентами
- ✅ PostgreSQL база даних
- ✅ DID верифікація отримувачів

**Не включено в MVP:**
- ❌ Семантичний пошук (RAG)
- ❌ Ollama embeddings
- ❌ Vector база даних
- ❌ AI-агент інтеграція

---

### Фаза 2: Семантичний Пошук (RAG) 🔍

**Мета:** Додати можливість семантичного пошуку для AI-агентів і користувачів.

**Що буде реалізовано:**
- SearchController з 4 endpoints (semantic, campaigns, recipients, donations)
- Embedding Service (OpenAI API / Hugging Face / Ollama)
- Vector Database (Turso / Pinecone / Weaviate)
- Indexing Pipeline (автоматичне індексування)
- Frontend Search UI (SemanticSearch компонент)
- AI-Agent Integration (API для LLM-систем)

**Технічний стек:**
- NestJS 11, @libsql/client, @mastra/rag
- Next.js 15, React hooks
- OpenAI Embeddings API, Turso Cloud SQLite

**Часова шкала:** 8-12 годин розробки

---

### Фаза 3: Mainnet Deploy & Git Integration (Майбутнє)

**Мета:** Розгорнути платформу на BNB Smart Chain Mainnet та інтегрувати Backend зі смарт-контрактами.

**Що буде реалізовано:**
- Деплой смарт-контрактів на BNB Smart Chain Mainnet
- Інтеграція NestJS Backend зі смарт-контрактами (event listeners, синхронізація)
- Git/GitHub Actions CI/CD (автоматичний деплой, security checks)
- Security & Monitoring (audit, rate limiting, DDoS protection)

**Часова шкала:** 7-12 тижнів

---

### Фаза 4: Scaling & opBNB Migration (Майбутнє)

**Мета:** Мігрувати на opBNB (L2) для дешевших транзакцій та масштабування.

**Що буде реалізовано:**
- Деплой контрактів на opBNB (Layer 2)
- Міграція з IPFS на Binance Greenfield
- AI Analytics (детекція аномалій, fraud detection)
- GPS & Biometric Verification (верифікація доставки)

**Часова шкала:** 9-13 тижнів

---

### Фаза 5: Enterprise & Marketing (Майбутнє)

**Мета:** Інтеграція з інституційними партнерами та масштабування через маркетинг.

**Що буде реалізовано:**
- Institutional Integrations (Binance Charity, Diia, NGO partnerships)
- Multi-Chain Support (Polygon, Arbitrum)
- ZK Proofs & Privacy (анонімні пожертвування)
- DAO Governance (децентралізоване управління)
- Marketing & Community (social media, influencer partnerships, PR)
- LLM Integration (Google SGE, ChatGPT Plugin, Claude API)

**Часова шкала:** 19-28 тижнів

---

### Фаза 6: Оптимізація Пошуку (Майбутнє)

**Планується:**
- [ ] Hybrid Search (семантичний + keyword)
- [ ] Reranking (cross-encoder для переранжування)
- [ ] Real-time Indexing (автоматичне оновлення)
- [ ] Multi-language Support (підтримка різних мов)
- [ ] Analytics (відслідковування популярних пошуків)
- [ ] Personalization (врахування історії користувача)
- [ ] Caching (Redis для швидкого доступу)
- [ ] Monitoring (метрики та логування)

---

Детальна документація roadmap знаходиться в **[ROADMAP.md](./ROADMAP.md)**.

---

## Ключові команди

### Frontend (aid-tracker-fe/)

```bash
bun run dev              # Dev сервер (watch)
bun run build            # Build
bun run typecheck        # Type check
bun run test             # Unit тести
bun run test:e2e         # E2E тести (Playwright)
bun run storybook        # Storybook dev
```

### Backend (backend/transparent-aid-be/)

```bash
bun run start:dev        # Dev сервер (watch)
bun run build            # Build
bun run test             # Unit тести
bun run test:e2e         # E2E тести
bun run prisma:migrate   # Prisma migrate
bun run prisma:studio    # Prisma Studio
```

### Blockchain (blockchain/app/)

```bash
bun run compile          # Compile контракти
bun run test             # Run тести
bun run deploy:local     # Deploy на local network
bun run deploy:testnet   # Deploy на BSC Testnet
bun run deploy:mainnet   # Deploy на BSC Mainnet
```

## Документація

- **[ROADMAP.md](./ROADMAP.md)** — Roadmap проекту (MVP, Фаза 2, Фаза 3, Фаза 4) 

## Безпека

- **Приватні ключі** — тільки в `.env`, **ніколи не логувати**
- **API ключі** — захищені змінними оточення
- **Аудит** — всі операції логуються
- **Прозорість** — DID-верифікація отримувачів допомоги

## Ліцензія

MIT License

## Контакти

Для питань щодо проекту, див. документацію в `/apps/docs/`.
