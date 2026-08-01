import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Bot, 
  Sparkles, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  Copy, 
  Volume2, 
  VolumeX, 
  ThumbsUp, 
  ThumbsDown, 
  BookOpen, 
  ShieldAlert,
  Building2,
  Globe,
  FileCheck,
  GitCompare,
  MessageSquare,
  Check,
  X
} from 'lucide-react';
import { ragService } from '../services/ragService';

export function ChatWindow({ 
  messages, 
  onSendMessage, 
  isThinking, 
  thinkingStep, 
  onSelectCitation, 
  user,
  onOpenSummarizer,
  onOpenComparer
}) {
  const [inputText, setInputText] = useState('');
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [feedbackState, setFeedbackState] = useState({});
  const [feedbackDialogMsgId, setFeedbackDialogMsgId] = useState(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackType, setFeedbackType] = useState('up');
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking, thinkingStep]);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!inputText.trim() || isThinking) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleTextToSpeech = (msgId, text) => {
    if ('speechSynthesis' in window) {
      if (speakingMsgId === msgId) {
        window.speechSynthesis.cancel();
        setSpeakingMsgId(null);
      } else {
        window.speechSynthesis.cancel();
        const cleanText = text.replace(/[*#_`]/g, '');
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.rate = 1.0;
        utterance.onend = () => setSpeakingMsgId(null);
        window.speechSynthesis.speak(utterance);
        setSpeakingMsgId(msgId);
      }
    }
  };

  const handleCopyText = (msgId, text) => {
    const cleanText = text.replace(/[*#_`]/g, '');
    navigator.clipboard.writeText(cleanText);
    setCopiedMsgId(msgId);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  const openFeedbackDialog = (msgId, type) => {
    setFeedbackDialogMsgId(msgId);
    setFeedbackType(type);
    setFeedbackComment('');
  };

  const submitFeedback = async () => {
    if (!feedbackDialogMsgId) return;
    setFeedbackState(prev => ({ ...prev, [feedbackDialogMsgId]: feedbackType }));
    await ragService.submitFeedback(feedbackDialogMsgId, feedbackType, feedbackComment);
    setFeedbackDialogMsgId(null);
  };

  return (
    <main className="chat-window-container">
      <div className="messages-scroll-area">
        {messages.length === 0 ? (
          <div className="welcome-hero-container animate-fade-in">
            <div className="welcome-icon-glow">
              <Building2 size={48} className="text-cyan" />
            </div>
            
            <h2 className="welcome-title">
              Maharashtra Government <span className="gradient-text">HTE Department AI Assistant</span>
            </h2>
            
            <p className="welcome-subtitle">
              Source-grounded decision support for Desk Officers & Reviewers across Government Resolutions (GRs), UGC regulations, AICTE process handbooks, and State education policies.
            </p>

            <div className="welcome-grid">
              <div className="hero-feature-card">
                <Globe size={22} className="text-cyan" />
                <h4>Multilingual (English / मराठी / हिंदी)</h4>
                <p>Accepts queries and generates answers in English, Marathi, or Hindi while preserving official terminology.</p>
              </div>

              <div className="hero-feature-card">
                <BookOpen size={22} className="text-cyan" />
                <h4>Source Citations & Relevance</h4>
                <p>Every response is linked to authenticated Government documents with similarity match confidence scores.</p>
              </div>

              <div className="hero-feature-card">
                <FileCheck size={22} className="text-cyan" />
                <h4>GR Summarizer & Comparison</h4>
                <p>Structured executive summaries and side-by-side policy amendment trackers for officer decision support.</p>
              </div>
            </div>

            <div className="quick-hero-actions">
              <button className="btn btn-secondary btn-sm" onClick={onOpenSummarizer}>
                <FileCheck size={16} />
                <span>Open GR Summarizer</span>
              </button>
              <button className="btn btn-secondary btn-sm" onClick={onOpenComparer}>
                <GitCompare size={16} />
                <span>Compare Two GRs</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="messages-thread">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`message-row ${msg.sender === 'user' ? 'user-row' : 'bot-row'} animate-fade-in`}
              >
                <div className="avatar-col">
                  {msg.sender === 'user' ? (
                    <img 
                      src={user ? user.avatar : "https://api.dicebear.com/7.x/avataaars/svg?seed=user"} 
                      alt="User" 
                      className="msg-avatar"
                    />
                  ) : (
                    <div className="bot-msg-avatar">
                      <Bot size={20} />
                    </div>
                  )}
                </div>

                <div className="msg-content-col">
                  <div className="msg-header">
                    <span className="sender-name">
                      {msg.sender === 'user' ? (user ? user.name : 'Government Officer') : 'HTE AI Assistant'}
                    </span>
                    <span className="msg-time">{msg.timestamp}</span>
                  </div>

                  {msg.fallbackWarning && (
                    <div className="fallback-banner-warning">
                      <AlertTriangle size={15} />
                      <span>{msg.fallbackWarning}</span>
                    </div>
                  )}

                  {msg.lowConfidence && (
                    <div className="low-confidence-banner">
                      <ShieldAlert size={16} />
                      <span>FR3.3 Grounding Notice: No supporting clause found in authenticated Government documents.</span>
                    </div>
                  )}

                  <div className="msg-bubble glass-panel">
                    <div className="msg-markdown-body">
                      {msg.text.split('\n').map((line, lIdx) => (
                        <p key={lIdx}>{line}</p>
                      ))}
                    </div>

                    {/* Source Citations */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="citations-bar">
                        <span className="citations-label">
                          <BookOpen size={14} />
                          <span>Government Source Citations ({msg.sources.length}):</span>
                        </span>
                        <div className="citation-chips-container">
                          {msg.sources.map((src, sIdx) => (
                            <button 
                              key={sIdx} 
                              className="citation-chip"
                              onClick={() => onSelectCitation(src)}
                              title="Click to view extracted GR chunk details"
                            >
                              <FileText size={13} />
                              <span>{src.documentName || src.title} (Pg {src.page || 1})</span>
                              <div className="chip-score-gauge">
                                <CheckCircle2 size={12} />
                                <span>{src.similarityScore || 85}% match</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Toolbar */}
                  {msg.sender === 'bot' && (
                    <div className="msg-actions-toolbar">
                      <button 
                        className={`action-btn ${copiedMsgId === msg.id ? 'active-up' : ''}`}
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        title="Copy answer text"
                      >
                        {copiedMsgId === msg.id ? <Check size={14} /> : <Copy size={14} />}
                      </button>

                      <button 
                        className={`action-btn ${speakingMsgId === msg.id ? 'active' : ''}`}
                        onClick={() => handleTextToSpeech(msg.id, msg.text)}
                        title="Listen to audio response"
                      >
                        {speakingMsgId === msg.id ? (
                          <>
                            <VolumeX size={14} />
                            <div className="audio-waves-container">
                              <span className="audio-wave-bar"></span>
                              <span className="audio-wave-bar"></span>
                              <span className="audio-wave-bar"></span>
                            </div>
                          </>
                        ) : (
                          <Volume2 size={14} />
                        )}
                      </button>

                      <button 
                        className={`action-btn ${feedbackState[msg.id] === 'up' ? 'active-up' : ''}`}
                        onClick={() => openFeedbackDialog(msg.id, 'up')}
                        title="Upvote response (FR3.7 Feedback)"
                      >
                        <ThumbsUp size={14} />
                      </button>

                      <button 
                        className={`action-btn ${feedbackState[msg.id] === 'down' ? 'active-down' : ''}`}
                        onClick={() => openFeedbackDialog(msg.id, 'down')}
                        title="Downvote response (FR3.7 Feedback)"
                      >
                        <ThumbsDown size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isThinking && (
              <div className="message-row bot-row animate-fade-in">
                <div className="avatar-col">
                  <div className="bot-msg-avatar thinking">
                    <Bot size={20} className="animate-spin" />
                  </div>
                </div>

                <div className="msg-content-col">
                  <div className="pipeline-thinking-card glass-panel">
                    <div className="pipeline-title-row">
                      <div className="pipeline-badge">
                        <Sparkles size={16} className="text-cyan animate-spin" />
                        <span>RAG RETRIEVAL & SEMANTIC SEARCH</span>
                      </div>
                      <span className="badge badge-cyan">{thinkingStep || "Retrieving GRs..."}</span>
                    </div>

                    <div className="pipeline-nodes-grid">
                      <div className={`pipeline-node ${thinkingStep.includes('Vector') || thinkingStep.includes('384') ? 'active' : ''}`}>
                        <span className="node-step-name">Step 1</span>
                        <span className="node-desc">Query Embedding</span>
                      </div>

                      <div className={`pipeline-node ${thinkingStep.includes('ChromaDB') || thinkingStep.includes('Searching') ? 'active' : ''}`}>
                        <span className="node-step-name">Step 2</span>
                        <span className="node-desc">Semantic Search</span>
                      </div>

                      <div className={`pipeline-node ${thinkingStep.includes('context') || thinkingStep.includes('prompt') ? 'active' : ''}`}>
                        <span className="node-step-name">Step 3</span>
                        <span className="node-desc">Context Grounding</span>
                      </div>

                      <div className={`pipeline-node ${thinkingStep.includes('LLM') || thinkingStep.includes('answer') || thinkingStep.includes('Synthesizing') ? 'active' : ''}`}>
                        <span className="node-step-name">Step 4</span>
                        <span className="node-desc">Answer Generation</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Officer Feedback Dialog Modal */}
      {feedbackDialogMsgId && (
        <div className="modal-overlay">
          <div className="feedback-dialog-card glass-panel animate-fade-in">
            <div className="dialog-header flex-between">
              <h3>
                {feedbackType === 'up' ? <ThumbsUp size={18} className="text-success" /> : <ThumbsDown size={18} className="text-danger" />}
                <span>Officer Audit Feedback (FR3.7)</span>
              </h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setFeedbackDialogMsgId(null)}>
                <X size={16} />
              </button>
            </div>
            <p className="dialog-sub">Your rating and comments will be logged for administrative AI quality assurance.</p>
            <textarea 
              className="feedback-textarea" 
              placeholder="Add optional notes (e.g. Accurate GR clause referenced, missing section number, terminology feedback)..."
              value={feedbackComment}
              onChange={(e) => setFeedbackComment(e.target.value)}
              rows="3"
            />
            <div className="dialog-footer">
              <button className="btn btn-ghost btn-sm" onClick={() => setFeedbackDialogMsgId(null)}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={submitFeedback}>Submit Feedback</button>
            </div>
          </div>
        </div>
      )}

      {/* Input Dock */}
      <div className="chat-input-dock">
        <form onSubmit={handleFormSubmit} className="input-form glass-panel">
          <input 
            type="text" 
            className="chat-input"
            placeholder="Ask a question in English, मराठी (Marathi), or हिंदी (Hindi) regarding HTE GRs & policies..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isThinking}
          />

          <div className="input-actions-right">
            <button 
              type="submit" 
              className={`send-btn ${inputText.trim() ? 'active' : ''}`}
              disabled={!inputText.trim() || isThinking}
            >
              <Send size={18} />
            </button>
          </div>
        </form>
        <span className="dock-disclaimer">
          Maharashtra Government HTE AI Assistant • Source-grounded answers with official citations
        </span>
      </div>
    </main>
  );
}

