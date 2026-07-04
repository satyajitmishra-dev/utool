<div align="center">
  <a href="https://utool.in">
    <img src="https://utool.in/favicon.ico" alt="Utool Logo" width="90" height="90" style="border-radius: 22%">
  </a>

  <h2 align="center">🛠️ UTool — Enterprise Developer & AI Utility Platform</h2>

  <p align="center">
    A robust, secure, and privacy-first SaaS platform packaging 150+ browser-based utilities alongside a centralized, quota-gated, multi-provider AI operational workspace.
    <br />
    <a href="https://utool.in"><strong>Explore UTool Live »</strong></a>
    <br />
    <br />
    <a href="https://utool.in">Live Workspace</a>
    ·
    <a href="https://github.com/satyajitmishra-dev/utool/issues">Report Issue</a>
    ·
    <a href="https://github.com/satyajitmishra-dev/utool/issues">Request Feature</a>
  </p>
</div>

---

## 🌟 Executive Summary

**UTool** is an enterprise-grade suite of digital utilities tailored for developers, creators, and teams. The system runs on a **privacy-first hybrid processing architecture**: standard tools (PDF compression, WebP converters, QR coders) process files 100% locally in the browser sandbox using WebAssembly, ensuring zero data leakage. 

Advanced workflows and text synthesis are directed to a **centralized client-side AI Engine** which validates schemas, checks local credits, routes across secure API proxies to top LLM providers (Groq, OCR.Space, ClipDrop), and delivers real-time token streams.

---

## 🏗️ Core Architecture & Data Flow

UTool employs a decoupled, secure serverless design. The frontend utilizes **Next.js 16 Server Components** for static delivery, while interactive operations run in **React 19 client components** synced with Firestore and IndexedDB.

### System Architecture Flow

```mermaid
flowchart TB
    %% Nodes
    User([👤 User Browser Client])
    
    subgraph ClientWorkspace [Client Sandbox]
        UI[🖥️ React 19 UI Dashboard]
        AIEngine[🧠 Client AI Engine]
        IndexedDB[(💾 IndexedDB / LocalStorage)]
    end

    subgraph APIProxy [Next.js Secure API Routes]
        GenerateRoute[🔌 /api/ai/generate]
        OCRRoute[🔌 /api/ai/ocr]
        WhisperRoute[🔌 /api/ai/whisper]
        ConsumeRoute[🔌 /api/quota/consume]
    end

    subgraph ExternalServices [External Enterprise Services]
        Firebase[(🔥 Firebase Auth & DB)]
        Groq[🤖 Groq LLM API]
        OCRSpace[📷 OCR.Space Engine]
        UpstashRedis[(⚡ Upstash Redis Rate Limiter)]
    end

    %% Connections
    User <--> UI
    UI <--> AIEngine
    AIEngine <--> IndexedDB
    
    AIEngine <-->|1. SSE Token Stream| GenerateRoute
    AIEngine <-->|2. File Upload OCR| OCRRoute
    AIEngine <-->|3. Audio Whisper| WhisperRoute
    AIEngine <-->|4. Quota Deduction| ConsumeRoute

    GenerateRoute <-->|Groq API Key| Groq
    OCRRoute <-->|OCR API Key| OCRSpace
    WhisperRoute <-->|Whisper Key| Groq
    ConsumeRoute <-->|Decrement Credits| Firebase
    ConsumeRoute <-->|IP Rate Limiting| UpstashRedis
```

### AI Pipeline Stream Execution Sequence

1. **Pre-flight Check:** Client checks local IndexedDB/LocalStorage. If logged in, requests credit balance from Firestore; if Guest, enforces a local 2-use daily cap.
2. **Route Resolution:** The Router maps request properties (like language or file size) to the ideal provider model (e.g. `llama-3.3-70b` for code; local synthesis for Speech).
3. **API Proxy Bridge:** Secure Next.js endpoints append authorization keys and stream SSE (Server-Sent Events) deltas back to the client.
4. **Optimistic Sync:** If the stream finishes successfully, `/api/quota/consume` is called to decrement user credits in Firebase. Any error or user cancellation cancels the deduction.

---

## 🏗️ Enterprise Tech Stack

* **Frontend Engine:** Next.js 16.2 (App Router), React 19.2 (Hooks, Suspense)
* **Styling Framework:** Tailwind CSS v4.0 (Cascading CSS Layer tokens)
* **Databases & Auth:** Firebase v12.15 (Firestore PWA Sync, Auth JWTs), Firebase Admin v12.7
* **Caching & Rate-Limiting:** Upstash Redis (`@upstash/redis` & `@upstash/ratelimit`)
* **Local State Caches:** IndexedDB (`idb-keyval`) & LocalStorage drafts
* **PDF Core:** `pdf-lib` v1.17 for browser-based assembly
* **Web Analytics:** `@vercel/analytics` for anonymous traffic metrics
* **Micro-Animations:** Framer Motion v12.4

---

## 📁 Key Directories & Components

```text
utool/
├── firestore.rules      # Firestore subcollection security configurations
├── public/              # Global static PWA web manifests and icons
├── src/
│   ├── app/             # App Router Pages & Secure API endpoints
│   │   ├── api/ai/      # Groq, OCR, Whisper, and Clipdrop server proxies
│   │   └── api/quota/   # Transactional consume credit validations
│   ├── components/      # UI Layer
│   │   ├── layout/      # Shared layout wrappers (Sidebar, Breadcrumbs)
│   │   └── tools/shared/ai/   # 21 modular AI Workspace UI components
│   ├── lib/             # Core Utilities & Library Hooks
│   │   ├── ai/          # Central AI Engine, prompt compilers, local cache, exports
│   │   └── quota/       # Upstash client mappings and global limit parameters
│   └── styles/          # Tailwind v4 globals & typography configurations
```

---

## ⚙️ Development & Setup

### Prerequisites
* **Node.js:** v18.x or later
* **NPM:** v10.x or later

### Environment Configuration
Create a `.env` file in the root directory:
```env
# Firebase API Credentials
NEXT_PUBLIC_FIREBASE_API_KEY=your_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_id

# Secure Server-Side Keys
FIREBASE_SERVICE_ACCOUNT_KEY='{"type": "service_account", ...}'
GROQ_API_KEY=your_groq_key
OCR_SPACE_API_KEY=your_ocr_key
CLIPDROP_API_KEY=your_clipdrop_key

# Caching & Security
UPSTASH_REDIS_REST_URL=your_upstash_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_token
```

### Installation
```bash
# Install dependencies
npm install

# Run hot-reloading development server
npm run dev

# Compile TypeScript checks & build production bundle
npm run build
```

---

## 🔐 Security & Quota Compliance

* **Sandbox Isolated Operations:** All PDF processing, image parsing, and text conversions run locally on client CPU. No client files are ever uploaded or written to UTool log storage.
* **Secured API Enclaves:** Keys for LLM providers (Groq, OCR.Space, Clipdrop) are kept strictly server-side. Next.js routes require valid Firebase JWTs before proxying.
* **Rate Limiting:** Upstash token buckets block DDoS attacks and API abuse, returning standard `429 Too Many Requests` responses with countdown headers.
* **Credits Integrity:** Credits are only deducted on transaction completion. Failed API connections, user abort events, or file validation timeouts preserve credit balances.

---

## 🛡️ License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

## ✉️ Contact & Support

* **Official Website:** [https://utool.in](https://utool.in)
* **Status Updates:** [Utool Status Panel](https://utool.in)
