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

## Фаза 3: Оптимізація & Масштабування (Майбутнє)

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

## Фаза 4: Інтеграція з LLM (Майбутнє)

### Планується
- [ ] Google SGE інтеграція
- [ ] ChatGPT Plugin
- [ ] Claude API інтеграція
- [ ] Custom AI-агент для платформи
- [ ] Автоматичне генерування резюме кампаній
- [ ] Рекомендації на основі AI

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

### Фаза 3 (Оптимізація) 📅
- [ ] Hybrid Search
- [ ] Reranking
- [ ] Real-time Indexing
- [ ] Multi-language Support

### Фаза 4 (LLM Integration) 📅
- [ ] Google SGE
- [ ] ChatGPT Plugin
- [ ] Claude API
- [ ] Custom AI-агент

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
