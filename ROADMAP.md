# Transparent Aid Tracker - Roadmap

## MVP (Поточна Фаза) ✅

### Реалізовано
- ✅ GEO+SEO оптимізація (Рівні 1-3)
  - Organization, WebSite, LocalBusiness schemas
  - Breadcrumb, FAQ, DataSet schemas
  - HowTo, Video, Event schemas (опціонально)
- ✅ JSON-LD структуровані дані на всіх сторінках
- ✅ Blockchain смарт-контракти (CampaignFactory, NFTVoucher)
- ✅ REST API для кампаній, отримувачів, пожертвувань
- ✅ Frontend на Next.js з Storybook компонентами
- ✅ PostgreSQL база даних
- ✅ DID верифікація отримувачів

### Не включено в MVP
- ❌ Семантичний пошук (RAG)
- ❌ Ollama embeddings
- ❌ Vector база даних
- ❌ AI-агент інтеграція

---

## Фаза 2: Семантичний Пошук (RAG) 🔍

### Мета
Додати можливість семантичного пошуку для AI-агентів і користувачів, щоб вони могли знаходити релевантні кампанії, отримувачів та пожертвування за змістом, а не тільки за ключовими словами.

### Що буде реалізовано

#### 1. Backend API для Пошуку
- **SearchController** з 4 endpoints:
  - `POST /api/search/semantic` - загальний семантичний пошук
  - `POST /api/search/campaigns` - пошук кампаній
  - `POST /api/search/recipients` - пошук отримувачів
  - `POST /api/search/donations` - пошук пожертвувань

#### 2. Embedding Service
- **Вибір сервісу для embeddings:**
  - Вариант 1: OpenAI API (text-embedding-3-small)
  - Вариант 2: Hugging Face Inference API
  - Вариант 3: Локальний Ollama (для self-hosted)

#### 3. Vector Database
- **Вибір сховища:**
  - Вариант 1: Turso (Cloud SQLite) - рекомендується
  - Вариант 2: Pinecone (спеціалізована vector DB)
  - Вариант 3: Weaviate (open-source vector DB)

#### 4. Indexing Pipeline
- Автоматичне індексування при створенні кампаній
- Batch indexing для існуючих даних
- Оновлення індексу при змінах

#### 5. Frontend Search UI
- **SemanticSearch компонент:**
  - Поле введення з debounce
  - Результати з relevance score
  - Фільтри за типом (кампанія, отримувач, пожертвування)
  - Відображення результатів з метаданими

#### 6. AI-Agent Integration
- API для LLM-систем (Google SGE, ChatGPT, Claude)
- Структурований формат результатів для цитування
- Метаінформація для контексту

### Архітектура

```
┌─────────────────────────────────────────┐
│         AI/LLM Agent                    │
│  (Google SGE, ChatGPT, Claude)          │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│      Frontend (Next.js)                 │
│  - SemanticSearch компонент             │
│  - Результати пошуку                    │
└────────────────┬────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────┐
│      Backend API (NestJS)               │
│  - SearchController                     │
│  - SearchService                        │
│  - EmbeddingService                     │
│  - RagService                           │
└────────────────┬────────────────────────┘
                 │
        ┌────────┼────────┐
        │        │        │
        ▼        ▼        ▼
    ┌────────┐ ┌──────┐ ┌────────┐
    │Vector  │ │OpenAI│ │Postgres│
    │  DB    │ │ API  │ │        │
    │(Turso) │ │      │ │        │
    └────────┘ └──────┘ └────────┘
```

### Технічний Стек

**Backend:**
- NestJS 11
- @libsql/client (для Turso)
- @mastra/rag (RAG утилити)
- axios (HTTP запити)

**Frontend:**
- Next.js 15
- React hooks (useSemanticSearch)
- TailwindCSS для стилізації

**Зовнішні Сервіси:**
- OpenAI Embeddings API ($0.02 за 1M токенів)
- Turso Cloud SQLite (бесплатний tier до 9GB)
- Hugging Face Inference API (бесплатний tier)

### Очікувані Результати

**Для користувачів:**
- Пошук за змістом, а не за ключовими словами
- Швидкий пошук релевантних кампаній
- Фільтрація за категоріями та регіонами

**Для AI-агентів:**
- Структурований API для пошуку
- Контекстуальні результати для цитування
- Метаінформація для розуміння контексту

**Для платформи:**
- +15-20% поліпшення видимості в AI-пошуку
- +10-15% поліпшення UX
- Готовність до інтеграції з LLM-системами

### Кошторис

| Компонент | Вартість |
|-----------|----------|
| OpenAI Embeddings | $0-10/місяць |
| Turso (Cloud SQLite) | $0 (free tier) |
| Backend на Railway | $5-10/місяць |
| **TOTAL** | **$5-20/місяць** |

### Часова Шкала

- **Фаза 2.1:** Backend Setup (2-3 години)
  - SearchController
  - EmbeddingService
  - RagService

- **Фаза 2.2:** Indexing Pipeline (2-3 години)
  - Автоматичне індексування
  - Batch indexing
  - Оновлення індексу

- **Фаза 2.3:** Frontend Integration (2-3 години)
  - SemanticSearch компонент
  - Результати пошуку
  - Фільтри

- **Фаза 2.4:** Testing & Optimization (2-3 години)
  - Unit тести
  - Integration тести
  - Performance optimization

**Загальний час:** 8-12 годин розробки

### Залежності

- ✅ MVP повинен бути завершений
- ✅ PostgreSQL база повинна мати дані
- ✅ REST API повинен працювати
- ✅ Frontend повинен бути розгорнутий

### Документація

Детальна документація знаходиться в `/apps/docs/`:
- `SEMANTIC-SEARCH-RAG-INTEGRATION.md` - повна технічна документація
- `RAG-INTEGRATION-PLAN.md` - план реалізації з прикладами коду
- `MVP-FREE-DEPLOYMENT.md` - варіанти розгортування на Railway

---

## Фаза 3: Mainnet Deploy & Git Integration (Майбутнє)

### Мета
Розгорнути платформу на BNB Smart Chain Mainnet та інтегрувати Backend зі смарт-контрактами через Git/GitHub Actions.

### Що буде реалізовано

#### 1. Mainnet Deployment
- [ ] Деплой смарт-контрактів на BNB Smart Chain Mainnet
- [ ] Верифікація контрактів на BscScan
- [ ] Конфігурація mainnet RPC endpoints
- [ ] Міграція даних з testnet на mainnet
- [ ] Безпечне управління приватними ключами (mainnet)

#### 2. Backend - Smart Contract Integration
- [ ] Інтеграція NestJS Backend зі смарт-контрактами
- [ ] Event listeners для contract events (Donation, Refund, NFT Mint)
- [ ] Синхронізація даних між blockchain та PostgreSQL
- [ ] Webhook notifications для фронтенду
- [ ] Gas estimation та optimization

#### 3. Git/GitHub Actions CI/CD
- [ ] Автоматичний деплой контрактів через GitHub Actions
- [ ] Automated testing перед деплоєм
- [ ] Security checks (Slither, MythX)
- [ ] Environment management (testnet vs mainnet)
- [ ] Rollback procedures

#### 4. Security & Monitoring
- [ ] Audit смарт-контрактів перед mainnet
- [ ] Rate limiting для API endpoints
- [ ] DDoS protection
- [ ] Real-time monitoring (alerts, logs)
- [ ] Incident response plan

### Технічний Стек
- **Blockchain:** BNB Smart Chain Mainnet
- **CI/CD:** GitHub Actions
- **Security:** Slither, MythX, OpenZeppelin Defender
- **Monitoring:** Sentry, Grafana
- **Gas Optimization:** Etherscan Gas Tracker

### Часова Шкала
- **Фаза 3.1:** Mainnet Setup (1-2 тижні)
- **Фаза 3.2:** Backend Integration (2-3 тижні)
- **Фаза 3.3:** CI/CD Pipeline (1-2 тижні)
- **Фаза 3.4:** Security Audit (2-3 тижні)
- **Фаза 3.5:** Testing & Launch (1-2 тижні)

**Загальний час:** 7-12 тижнів

---

## Фаза 4: Scaling & opBNB Migration (Майбутнє)

### Мета
Мігрувати на opBNB (L2) для дешевших транзакцій та масштабування платформи.

### Що буде реалізовано

#### 1. opBNB Migration
- [ ] Деплой контрактів на opBNB (Layer 2)
- [ ] Міграція даних з BSC L1 на opBNB
- [ ] Bridge для USDC між L1 та L2
- [ ] Gas optimization для L2
- [ ] Backward compatibility з L1

#### 2. Binance Greenfield Integration
- [ ] Міграція з IPFS на Binance Greenfield
- [ ] Децентралізоване сховище документів
- [ ] Access control для приватних даних
- [ ] CDN для швидкого доступу

#### 3. AI Analytics
- [ ] Детекція аномалій у витратах
- [ ] Predictive analytics для кампаній
- [ ] Fraud detection
- [ ] Risk scoring для отримувачів

#### 4. GPS & Biometric Verification
- [ ] GPS верифікація доставки допомоги
- [ ] Biometric ID для отримувачів
- [ ] Geofencing для кампаній
- [ ] Real-time tracking

### Технічний Стек
- **L2:** opBNB (Optimism-based)
- **Storage:** Binance Greenfield
- **AI:** TensorFlow / PyTorch
- **GPS:** Mapbox / Google Maps API
- **Biometric:** Veriff / Onfido

### Часова Шкала
- **Фаза 4.1:** opBNB Setup (2-3 тижні)
- **Фаза 4.2:** Greenfield Migration (2-3 тижні)
- **Фаза 4.3:** AI Analytics (3-4 тижні)
- **Фаза 4.4:** GPS/Biometric (2-3 тижні)

**Загальний час:** 9-13 тижнів

---

## Фаза 5: Enterprise & Marketing (Майбутнє)

### Мета
Інтеграція з інституційними партнерами та масштабування через маркетинг.

### Що буде реалізовано

#### 1. Institutional Integrations
- [ ] Binance Charity API integration
- [ ] Diia (Ukrainian government) integration
- [ ] NGO partnerships (Red Cross, UNICEF)
- [ ] Corporate social responsibility programs
- [ ] Grant applications

#### 2. Multi-Chain Support
- [ ] Polygon integration
- [ ] Arbitrum integration
- [ ] Cross-chain bridges
- [ ] Unified wallet experience

#### 3. ZK Proofs & Privacy
- [ ] Zero-knowledge proofs для приватності донорів
- [ ] Anonymous donations
- [ ] Selective disclosure
- [ ] Compliance з GDPR

#### 4. Advanced Analytics & ML
- [ ] Machine Learning для рекомендацій
- [ ] Predictive modeling для успішності кампаній
- [ ] A/B testing для UX
- [ ] User segmentation

#### 5. DAO Governance
- [ ] Децентралізованое управління
- [ ] Token-based voting
- [ ] Community proposals
- [ ] Treasury management

#### 6. Marketing & Community
- [ ] Social media campaigns
- [ ] Influencer partnerships
- [ ] Content marketing (blog, videos)
- [ ] Community events
- [ ] Ambassador program
- [ ] PR & media outreach

#### 7. LLM Integration
- [ ] Google SGE інтеграція
- [ ] ChatGPT Plugin
- [ ] Claude API інтеграція
- [ ] Custom AI-агент для платформи
- [ ] Автоматичне генерування резюме кампаній
- [ ] Рекомендації на основі AI

### Технічний Стек
- **ZK:** zk-SNARKs, zk-STARKs
- **ML:** TensorFlow, scikit-learn
- **DAO:** Aragon, Snapshot
- **Marketing:** HubSpot, Mailchimp
- **LLM:** OpenAI, Anthropic

### Часова Шкала
- **Фаза 5.1:** Institutional Integrations (4-6 тижнів)
- **Фаза 5.2:** Multi-Chain (3-4 тижні)
- **Фаза 5.3:** ZK Proofs (4-6 тижнів)
- **Фаза 5.4:** Marketing (8-12 тижнів — паралельно з розробкою)

**Загальний час:** 19-28 тижнів

---

## Фаза 6: Оптимізація Пошуку (Майбутнє)

### Планується
- [ ] Hybrid Search (семантичний + keyword)
- [ ] Reranking (cross-encoder для переранжування)
- [ ] Real-time Indexing (автоматичне оновлення)
- [ ] Multi-language Support (підтримка різних мов)
- [ ] Analytics (відслідковування популярних пошуків)
- [ ] Personalization (врахування історії користувача)
- [ ] Caching (Redis для швидкого доступу)
- [ ] Monitoring (метрики та логування)

---

## Контрольні Точки

### MVP ✅
- [x] GEO+SEO оптимізація
- [x] Blockchain смарт-контракти
- [x] REST API
- [x] Frontend на Next.js
- [x] PostgreSQL база

### Фаза 2 (Семантичний Пошук) ⏳
- [ ] Backend API для пошуку
- [ ] Embedding Service
- [ ] Vector Database
- [ ] Indexing Pipeline
- [ ] Frontend Search UI
- [ ] AI-Agent Integration

### Фаза 3 (Mainnet Deploy & Git Integration) 📅
- [ ] Mainnet Deployment
- [ ] Backend - Smart Contract Integration
- [ ] Git/GitHub Actions CI/CD
- [ ] Security & Monitoring

### Фаза 4 (Scaling & opBNB Migration) 📅
- [ ] opBNB Migration
- [ ] Binance Greenfield Integration
- [ ] AI Analytics
- [ ] GPS & Biometric Verification

### Фаза 5 (Enterprise & Marketing) 📅
- [ ] Institutional Integrations
- [ ] Multi-Chain Support
- [ ] ZK Proofs & Privacy
- [ ] Advanced Analytics & ML
- [ ] DAO Governance
- [ ] Marketing & Community
- [ ] LLM Integration

### Фаза 6 (Оптимізація Пошуку) 📅
- [ ] Hybrid Search
- [ ] Reranking
- [ ] Real-time Indexing
- [ ] Multi-language Support
- [ ] Analytics
- [ ] Personalization
- [ ] Caching
- [ ] Monitoring

---

## Ресурси

- [Semantic Search RAG Integration](/apps/docs/SEMANTIC-SEARCH-RAG-INTEGRATION.md)
- [RAG Integration Plan](/apps/docs/RAG-INTEGRATION-PLAN.md)
- [MVP Free Deployment](/apps/docs/MVP-FREE-DEPLOYMENT.md)
- [GEO Methodology Guide](/apps/docs/GEO-METHODOLOGY-GUIDE.md)
- [GEO Implementation Examples](/apps/docs/GEO-IMPLEMENTATION-EXAMPLES.md)

---

## Контакти & Питання

Для питань щодо roadmap або реалізації, див. документацію в `/apps/docs/`.
