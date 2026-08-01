import React, { useState } from 'react';
import { 
  FileText, 
  HelpCircle, 
  MessageSquare, 
  UploadCloud, 
  Trash2, 
  BookOpen, 
  ChevronRight, 
  Database,
  CheckCircle,
  Clock,
  Sparkles,
  Layers,
  GitCompare,
  FileCheck
} from 'lucide-react';
import { MOCK_KNOWLEDGE_BASE, ragService } from '../services/ragService';

export function Sidebar({ 
  onSelectPrompt, 
  onOpenDocumentManager, 
  chatHistory, 
  onSelectChatHistory, 
  onClearHistory,
  onOpenSummarizer,
  onOpenComparer
}) {
  const [activeTab, setActiveTab] = useState('prompts'); // 'prompts', 'tools', 'documents', 'history'

  const samplePrompts = [
    {
      category: "शासन निर्णय (GR) - Marathi",
      query: "विद्यापीठाच्या सत्रांत परीक्षांसाठी उपस्थितीचे नियम काय आहेत?",
      badge: "मराठी GR"
    },
    {
      category: "AICTE Norms",
      query: "What is the mandatory Faculty-to-Student ratio for B.Tech and M.Tech programs?",
      badge: "2024-25"
    },
    {
      category: "UGC Guidelines",
      query: "What is the minimum attendance required by UGC for university term exams?",
      badge: "Mandatory"
    },
    {
      category: "Scholarship & GATE",
      query: "What is the monthly stipend for GATE qualified M.Tech students in Maharashtra?",
      badge: "Financial"
    },
    {
      category: "NEP 2020 Policy",
      query: "Explain the multiple entry and exit options in 4-year UG degree programs.",
      badge: "NEP 2020"
    }
  ];

  const uniqueDocs = Array.from(new Set(MOCK_KNOWLEDGE_BASE.map(item => item.documentName)))
    .map(docName => {
      const chunks = MOCK_KNOWLEDGE_BASE.filter(i => i.documentName === docName);
      return {
        name: docName,
        category: chunks[0]?.category || "Government Resolution",
        totalChunks: chunks.length,
        status: "Authenticated & Vectorized"
      };
    });

  return (
    <aside className="app-sidebar">
      {/* Tab Controls */}
      <div className="sidebar-tabs">
        <button 
          className={`tab-btn ${activeTab === 'prompts' ? 'active' : ''}`}
          onClick={() => setActiveTab('prompts')}
          title="Sample HTE Prompts"
        >
          <HelpCircle size={15} />
          <span>Queries</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'tools' ? 'active' : ''}`}
          onClick={() => setActiveTab('tools')}
          title="FR3.5 Government Officer Assistance Tools"
        >
          <Sparkles size={15} />
          <span>Officer Tools</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'documents' ? 'active' : ''}`}
          onClick={() => setActiveTab('documents')}
          title="Knowledge Repository"
        >
          <BookOpen size={15} />
          <span>Docs</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
          title="Conversation History"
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
              <span className="pane-title">Maharashtra HTE Queries</span>
              <span className="pane-desc">Click any question to ask in active language</span>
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
                    <span>Ask Government Assistant</span>
                    <ChevronRight size={14} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Officer Assistance Tools Tab (FR3.5) */}
        {activeTab === 'tools' && (
          <div className="tab-pane animate-fade-in">
            <div className="pane-header">
              <span className="pane-title">Officer Assistance Tools</span>
              <span className="pane-desc">Specialized modules for Desk Officers & Reviewers</span>
            </div>

            <div className="officer-tools-grid">
              <button className="tool-card-btn" onClick={onOpenSummarizer}>
                <div className="tool-card-icon">
                  <FileCheck size={20} className="text-cyan" />
                </div>
                <div className="tool-card-text">
                  <h4>GR Summarizer</h4>
                  <p>Generate structured executive summaries of lengthy Government Resolutions.</p>
                </div>
              </button>

              <button className="tool-card-btn" onClick={onOpenComparer}>
                <div className="tool-card-icon">
                  <GitCompare size={20} className="text-cyan" />
                </div>
                <div className="tool-card-text">
                  <h4>GR Comparison Tool</h4>
                  <p>Compare two GRs or circulars side-by-side to track amendments & superseded rules.</p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <div className="tab-pane animate-fade-in">
            <div className="pane-header flex-between">
              <div>
                <span className="pane-title">Knowledge Repository</span>
                <span className="pane-desc">{uniqueDocs.length} Official GRs & Policies indexed</span>
              </div>
              <button 
                className="btn btn-primary btn-sm"
                onClick={onOpenDocumentManager}
                title="Upload new Government PDF"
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
                  <CheckCircle size={15} className="doc-status-icon" title="Status: Authenticated" />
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
                <span className="pane-title">Saved Audit History</span>
                <span className="pane-desc">Officer session reference</span>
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
          <span>Repository: <strong>Authenticated HTE DB</strong></span>
        </div>
      </div>
    </aside>
  );
}

