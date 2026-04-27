# 🚀 AntiRAG: Advanced Retrieval-Augmented Generation System

AntiRAG is a premium, full-stack RAG (Retrieval-Augmented Generation) system designed to allow users to upload documents and have intelligent conversations with their data. Built with high-performance frameworks and a modern, beautiful UI.

## ✨ Features

- 📄 **Multi-format Document Ingestion**: Supports PDF, DOCX, and TXT files.
- 🧠 **Hybrid Embedding Pipeline**: Flexible integration with OpenAI and Google Gemini.
- 🔍 **Vector Search**: Powered by ChromaDB for lightning-fast retrieval.
- 🎨 **Premium UI/UX**: Dark mode, glassmorphism, and smooth animations.
- ⚡ **Real-time Status**: Monitor backend health and API key configurations.

## 🛠️ Tech Stack

- **Frontend**: Next.js (App Router, TypeScript, Vanilla CSS)
- **Backend**: FastAPI (Python)
- **RAG Orchestration**: LangChain
- **Vector Database**: ChromaDB

## 🏗️ Architecture

```mermaid
graph TD
    User([User]) <-->|Chat / Upload| FE[Next.js Frontend]
    FE <-->|API Requests| BE[FastAPI Backend]
    
    subgraph Backend Pipeline
        BE -->|Process Docs| Chunker[Text Splitter]
        Chunker -->|Embeddings| Embed[OpenAI / Gemini]
        Embed -->|Store Vectors| VDB[(ChromaDB)]
    end
    
    subgraph Query Pipeline
        BE -->|Search| VDB
        VDB -->|Retrieve Context| BE
        BE -->|Prompt + Context| LLM[LLM Generator]
        LLM -->|Answer| BE
    end
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- Python (v3.10+)

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Configure environment variables:
   Copy `.env.example` to `.env` and fill in your API keys:
   ```bash
   cp .env.example .env
   ```

5. Start the FastAPI server:
   ```bash
   uvicorn app.main:app --reload
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Next.js development server:
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## 📝 License

This project is licensed under the MIT License.
