import os
from typing import List, Optional
from langchain_community.document_loaders import PyPDFLoader, TextLoader, Docx2txtLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_google_genai import GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough
from app.core.config import settings

class RAGService:
    def __init__(self):
        self.db_dir = settings.CHROMA_DB_DIR
        self.embeddings = self._get_embeddings()
        self.vector_store = self._get_vector_store()

    def _get_embeddings(self):
        if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here":
            return GoogleGenerativeAIEmbeddings(
                model="models/embedding-001", 
                google_api_key=settings.GEMINI_API_KEY
            )
        elif settings.OPENAI_API_KEY and settings.OPENAI_API_KEY != "your_openai_api_key_here":
            return OpenAIEmbeddings(openai_api_key=settings.OPENAI_API_KEY)
        else:
            # Fallback for GitHub/Placeholder
            return OpenAIEmbeddings(openai_api_key="placeholder")

    def _get_vector_store(self):
        if not os.path.exists(self.db_dir):
            os.makedirs(self.db_dir)
        return Chroma(
            persist_directory=self.db_dir,
            embedding_function=self.embeddings
        )

    def process_document(self, file_path: str, file_type: str) -> int:
        """Loads, chunks, and embeds a document."""
        if file_type == "pdf":
            loader = PyPDFLoader(file_path)
        elif file_type == "docx":
            loader = Docx2txtLoader(file_path)
        else:
            loader = TextLoader(file_path)
            
        documents = loader.load()
        
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len,
        )
        chunks = text_splitter.split_documents(documents)
        
        self.vector_store.add_documents(chunks)
        return len(chunks)

    def query(self, question: str) -> str:
        """Queries the RAG pipeline."""
        # If keys are missing, return a helpful message instead of crashing
        if (not settings.OPENAI_API_KEY or settings.OPENAI_API_KEY == "your_openai_api_key_here") and \
           (not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY == "your_gemini_api_key_here"):
            return "Error: API Key is missing. Please configure OPENAI_API_KEY or GEMINI_API_KEY in the backend/.env file."

        retriever = self.vector_store.as_retriever(search_kwargs={"k": 5})
        
        if settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here":
            llm = ChatGoogleGenerativeAI(
                model="gemini-1.5-pro", 
                google_api_key=settings.GEMINI_API_KEY
            )
        else:
            llm = ChatOpenAI(
                model="gpt-4-turbo", 
                openai_api_key=settings.OPENAI_API_KEY
            )
            
        template = """Answer the question based only on the following context:
{context}

Question: {question}
"""
        prompt = ChatPromptTemplate.from_template(template)
        
        def format_docs(docs):
            return "\n\n".join(doc.page_content for doc in docs)
            
        rag_chain = (
            {"context": retriever | format_docs, "question": RunnablePassthrough()}
            | prompt
            | llm
            | StrOutputParser()
        )
        
        return rag_chain.invoke(question)

rag_service = RAGService()
