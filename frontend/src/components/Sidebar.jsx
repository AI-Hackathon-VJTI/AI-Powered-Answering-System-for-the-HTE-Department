import React, { useState } from 'react';
import { 
  FileText, 
  HelpCircle, 
  MessageSquare, 
  UploadCloud, 
  Trash2, 
  BookOpen, 
  ChevronRight, 
  Zap, 
  Database,
  CheckCircle,
  Clock,
  Search
} from 'lucide-react';
import { MOCK_KNOWLEDGE_BASE } from '../services/ragService';

export function Sidebar({ 
  onSelectPrompt, 
  onOpenDocumentManager, 
  chatHistory, 
  onSelectChatHistory, 
  onClearHistory 
}) {
  const [activeTab, setActiveTab] = useState('prompts'); // 'prompts', 'documents', 'history'

  const samplePrompts = [
    {
      category: "UGC Regulations",
      query: "What is the minimum attendance required by UGC for university term exams?",
      badge: "Mandatory"
    },
    {
      category: "AICTE Guidelines",
      query: "What is the mandatory Faculty-to-Student ratio for B.Tech and M.Tech programs?",
      badge: "2024-25"
    },
    {
      category: "Scholarships",
      query: "What is the monthly stipend for GATE qualified M.Tech students?",
      badge: "Financial"
    },
    {
      category: "NEP Policies",
      query: "Explain the multiple entry and exit options in 4-year UG degree programs.",
      badge: "NEP 2020"
    },
    {
      category: "College Autonomy",
      query: "What are the NAAC and NBA criteria for UGC Autonomous College status?",
      badge: "Accreditation"
    }
  ];

  // Unique document summaries
  const uniqueDocs = Array.from(new Set(MOCK_KNOWLEDGE_BASE.map(item => item.documentName)))
    .map(docName => {
      const chunks = MOCK_KNOWLEDGE_BASE.filter(i => i.documentName === docName);
      return {
        name: docName,
        category: chunks[0]?.category || "Official Circular",
        totalChunks: chunks.length,
        status: "Indexed & Searchable"
      };
    });

  return (
    <aside className="app-sidebar">
      {/* Tab Controls */}
      <div className="sidebar-tabs">
        <button 
          className={`tab-btn ${activeTab === 'prompts' ? 'active' : ''}`}
          onClick={() => setActiveTab('prompts')}
        >
          <HelpCircle size={15} />
          <span>Prompts</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'documents' ? 'active' : ''}`}
          onClick={() => setActiveTab('documents')}
        >
          <BookOpen size={15} />
          <span>Documents</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <MessageSquare size={15} />
          <span>History</span>
        </button>
      </div>

      <div className="sidebar-content">
        {/* Prompts Tab */}
        {activeTab === 'prompts' && (
          <div className="tab-pane animate-fade-in">
            <div className="pane-header">
              <span className="pane-title">Recommended HTE Queries</span>
              <span className="pane-desc">Click any prompt to ask the RAG system</span>
            </div>

            <div className="prompts-list">
              {samplePrompts.map((p, index) => (
                <button 
                  key={index} 
                  className="prompt-card"
                  onClick={() => onSelectPrompt(p.query)}
                >
                  <div className="prompt-card-header">
                    <span className="prompt-category">{p.category}</span>
                    <span className="badge badge-cyan">{p.badge}</span>
                  </div>
                  <p className="prompt-text">{p.query}</p>
                  <div className="prompt-card-footer">
                    <span>Ask RAG Assistant</span>
                    <ChevronRight size={14} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <div className="tab-pane animate-fade-in">
            <div className="pane-header flex-between">
              <div>
                <span className="pane-title">Active Knowledge Base</span>
                <span className="pane-desc">{uniqueDocs.length} PDFs indexed in ChromaDB</span>
              </div>
              <button 
                className="btn btn-primary btn-sm"
                onClick={onOpenDocumentManager}
                title="Upload new HTE circular PDF"
              >
                <UploadCloud size={14} />
                <span>Upload</span>
              </button>
            </div>

            <div className="documents-list">
              {uniqueDocs.map((doc, idx) => (
                <div key={idx} className="doc-item-card">
                  <div className="doc-icon">
                    <FileText size={18} />
                  </div>
                  <div className="doc-details">
                    <span className="doc-name">{doc.name}</span>
                    <div className="doc-meta">
                      <span className="doc-category">{doc.category}</span>
                      <span className="doc-chunks">{doc.totalChunks} chunks</span>
                    </div>
                  </div>
                  <CheckCircle size={15} className="doc-status-icon" title="Vector status: Ready" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="tab-pane animate-fade-in">
            <div className="pane-header flex-between">
              <div>
                <span className="pane-title">Recent Conversations</span>
                <span className="pane-desc">Saved session queries</span>
              </div>
              {chatHistory.length > 0 && (
                <button 
                  className="btn btn-ghost btn-sm text-danger"
                  onClick={onClearHistory}
                  title="Clear history"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            {chatHistory.length === 0 ? (
              <div className="empty-state">
                <Clock size={28} className="text-muted" />
                <p>No recent conversations saved yet.</p>
              </div>
            ) : (
              <div className="history-list">
                {chatHistory.map((item, idx) => (
                  <button 
                    key={idx} 
                    className="history-item"
                    onClick={() => onSelectChatHistory(item)}
                  >
                    <MessageSquare size={15} className="history-icon" />
                    <div className="history-text">
                      <span className="history-query">{item.query}</span>
                      <span className="history-time">{item.timestamp}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer System Telemetry */}
      <div className="sidebar-footer">
        <div className="telemetry-pill">
          <Database size={14} className="text-cyan" />
          <span>Vector Index: <strong>ChromaDB</strong></span>
        </div>
      </div>
    </aside>
  );
}
