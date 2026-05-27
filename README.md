# Transparent Aid Tracker

**Transparent Aid Tracker** — платформа для відстеження пожертвувань з повною прозорістю та верифікацією через DID (Decentralized Identity). Платформа дозволяє донорам бачити, куди йдуть їхні кошти, та отримувати підтвердження цільового використання.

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

- **Language**: Solidity
- **Framework**: Hardhat
- **Network**: BNB Smart Chain (Testnet/Mainnet)
- **Testing**: Hardhat Test + Solidity Coverage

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
- **[docs/RAG-INTEGRATION-PLAN.md](./docs/RAG-INTEGRATION-PLAN.md)** — План інтеграції семантичного пошуку (RAG)
- **backend/docs/EPICS/** — Backend EPICS та вертикальні слайси
- **blockchain/docs/EPICS/** — Blockchain EPICS та вертикальні слайси

## Безпека

- **Приватні ключі** — тільки в `.env`, **ніколи не логувати**
- **API ключі** — захищені змінними оточення
- **Аудит** — всі операції логуються
- **Прозорість** — DID-верифікація отримувачів допомоги

## Ліцензія

MIT License

## Контакти

Для питань щодо проекту, див. документацію в `/apps/docs/`.
