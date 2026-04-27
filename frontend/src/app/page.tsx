"use client";

import { useState, useEffect, useRef } from "react";

interface Message {
  role: "user" | "ai";
  content: string;
  timestamp: Date;
}

interface BackendStatus {
  status: string;
  openai_configured: boolean;
  gemini_configured: boolean;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "ai",
      content: "Hello! I am your RAG Assistant. Upload your documents to get started.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);
  const [backendStatus, setBackendStatus] = useState<BackendStatus | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const API_URL = "http://localhost:8000/api/v1";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch(`${API_URL}/status`);
        if (res.ok) {
          const data = await res.json();
          setBackendStatus(data);
        } else {
          setBackendStatus({ status: "Offline", openai_configured: false, gemini_configured: false });
        }
      } catch (error) {
        setBackendStatus({ status: "Offline", openai_configured: false, gemini_configured: false });
      }
    };
    
    checkStatus();
    const interval = setInterval(checkStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    // Convert Date to string for simpler state handling if needed, or keep as Date
    const userMessage: Message = {
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch(`${API_URL}/query`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: input }),
      });

      if (!res.ok) {
        throw new Error("Failed to get response from server");
      }

      const data = await res.json();
      
      const aiMessage: Message = {
        role: "ai",
        content: data.answer,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      const errorMessage: Message = {
        role: "ai",
        content: "Sorry, I encountered an error. Please make sure the backend is running and API keys are configured.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setUploadStatus("");
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setIsUploading(true);
    setUploadStatus("Uploading...");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Upload failed");
      }

      const data = await res.json();
      setUploadStatus(`Success! Processed ${data.chunks_count} chunks.`);
      setFile(null);
      
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          content: `📄 Document processed successfully. I am now ready to answer questions about it.`,
          timestamp: new Date(),
        },
      ]);
    } catch (error: any) {
      setUploadStatus(`Error: ${error.message || "Upload failed"}`);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <main className="app-container">
      <div className="sidebar">
        <div className="logo-section">
          <h1>AntiRAG</h1>
          <p className="subtitle">Retrieval-Augmented Generation</p>
        </div>

        <div className="status-panel">
          <h3>Backend Status</h3>
          <div className="status-indicator">
            <span className={`status-dot ${backendStatus?.status === "Online" ? "online" : "offline"}`}></span>
            <span>{backendStatus?.status || "Checking..."}</span>
          </div>
          
          {backendStatus?.status === "Online" && (
            <div className="keys-status">
              <p>Providers Configured:</p>
              <ul>
                <li className={backendStatus.openai_configured ? "configured" : "not-configured"}>
                  OpenAI: {backendStatus.openai_configured ? "✅ Ready" : "❌ Missing Key"}
                </li>
                <li className={backendStatus.gemini_configured ? "configured" : "not-configured"}>
                  Gemini: {backendStatus.gemini_configured ? "✅ Ready" : "❌ Missing Key"}
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="upload-section">
          <h3>Knowledge Base</h3>
          <p className="upload-hint">Upload PDF, DOCX, or TXT</p>
          
          <label className="file-input-label">
            <input type="file" accept=".pdf,.docx,.txt" onChange={handleFileChange} style={{ display: "none" }} />
            {file ? file.name : "Choose File"}
          </label>
          
          <button 
            onClick={handleUpload} 
            disabled={!file || isUploading}
            className="upload-btn"
          >
            {isUploading ? "Processing..." : "Upload Document"}
          </button>
          
          {uploadStatus && (
            <p className={`upload-message ${uploadStatus.startsWith("Error") ? "error" : "success"}`}>
              {uploadStatus}
            </p>
          )}
        </div>
      </div>

      <div className="chat-area">
        <div className="chat-header">
          <h2>AI Assistant</h2>
        </div>

        <div className="messages-container">
          {messages.map((msg, index) => (
            <div key={index} className={`message-wrapper ${msg.role}`}>
              <div className={`message-bubble ${msg.role}`}>
                <div className="message-content">{msg.content}</div>
                <div className="message-time">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSend} className="input-form">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={backendStatus?.status === "Offline" ? "Backend Offline..." : "Ask a question about your documents..."}
            disabled={isLoading || backendStatus?.status === "Offline"}
            className="chat-input"
          />
          <button 
            type="submit" 
            disabled={!input.trim() || isLoading || backendStatus?.status === "Offline"}
            className="send-btn"
          >
            {isLoading ? "Thinking..." : "Send"}
          </button>
        </form>
      </div>
    </main>
  );
}
