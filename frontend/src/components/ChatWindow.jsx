import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  Copy, 
  Volume2, 
  VolumeX, 
  ThumbsUp, 
  ThumbsDown, 
  RefreshCw, 
  BookOpen, 
  ShieldAlert,
  GraduationCap,
  Cpu,
  Database,
  Layers,
  Zap,
  Activity
} from 'lucide-react';

export function ChatWindow({ 
  messages, 
  onSendMessage, 
  isThinking, 
  thinkingStep, 
  onSelectCitation, 
  user 
}) {
  const [inputText, setInputText] = useState('');
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [feedbackState, setFeedbackState] = useState({});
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

  // Text-to-Speech Audio Playback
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

  const handleCopyText = (text) => {
    const cleanText = text.replace(/[*#_`]/g, '');
    navigator.clipboard.writeText(cleanText);
  };

  const handleFeedback = (msgId, type) => {
    setFeedbackState(prev => ({ ...prev, [msgId]: type }));
  };

  return (
    <main className="chat-window-container">
      <div className="messages-scroll-area">
        {messages.length === 0 ? (
          <div className="welcome-hero-container animate-fade-in">
            <div className="welcome-icon-glow">
              <GraduationCap size={48} className="text-cyan" />
            </div>
            
            <h2 className="welcome-title">
              Higher & Technical Education <span className="gradient-text">Policy RAG Assistant</span>
            </h2>
            
            <p className="welcome-subtitle">
              Instant grounded answers from official UGC notices, AICTE Approval Process Handbook (2024-25), NEP 2020 frameworks, and State Scholarship Schemes.
            </p>

            <div className="welcome-grid">
              <div className="hero-feature-card">
                <FileText size={22} className="text-cyan" />
                <h4>Grounded Citations</h4>
                <p>Every answer is linked directly to extracted PDF page chunks with match confidence scores.</p>
              </div>

              <div className="hero-feature-card">
                <ShieldAlert size={22} className="text-cyan" />
                <h4>Zero Hallucination</h4>
                <p>Strict prompt grounding flags missing clauses when queries fall outside official context.</p>
              </div>

              <div className="hero-feature-card">
                <Sparkles size={22} className="text-cyan" />
                <h4>2024-25 Pre-Indexed Base</h4>
                <p>Includes latest faculty ratios, attendance condonation limits, and NEP credit exit points.</p>
              </div>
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
                      {msg.sender === 'user' ? (user ? user.name : 'You') : 'HTE RAG Intelligence'}
                    </span>
                    <span className="msg-time">{msg.timestamp}</span>
                  </div>

                  {/* Fallback Warning Banner */}
                  {msg.fallbackWarning && (
                    <div className="fallback-banner-warning">
                      <AlertTriangle size={15} />
                      <span>{msg.fallbackWarning}</span>
                    </div>
                  )}

                  {/* Low Confidence Banner */}
                  {msg.lowConfidence && (
                    <div className="low-confidence-banner">
                      <ShieldAlert size={16} />
                      <span>Low Semantic Grounding: No matching clause found in official HTE documents.</span>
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
                          <span>Retrieved Source Citations ({msg.sources.length}):</span>
                        </span>
                        <div className="citation-chips-container">
                          {msg.sources.map((src, sIdx) => (
                            <button 
                              key={sIdx} 
                              className="citation-chip"
                              onClick={() => onSelectCitation(src)}
                              title="Click to view extracted chunk snippet & similarity details"
                            >
                              <FileText size={13} />
                              <span>{src.documentName} (Pg {src.page})</span>
                              <div className="chip-score-gauge">
                                <CheckCircle2 size={12} />
                                <span>{src.similarityScore}% match</span>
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
                        className="action-btn"
                        onClick={() => handleCopyText(msg.text)}
                        title="Copy answer text"
                      >
                        <Copy size={14} />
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
                        onClick={() => handleFeedback(msg.id, 'up')}
                        title="Helpful response"
                      >
                        <ThumbsUp size={14} />
                      </button>

                      <button 
                        className={`action-btn ${feedbackState[msg.id] === 'down' ? 'active-down' : ''}`}
                        onClick={() => handleFeedback(msg.id, 'down')}
                        title="Not helpful"
                      >
                        <ThumbsDown size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Futuristic RAG Pipeline Thinking Card */}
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
                        <Activity size={16} className="text-cyan animate-spin" />
                        <span>RAG RETRIEVAL & GENERATION PIPELINE</span>
                      </div>
                      <span className="badge badge-cyan">{thinkingStep || "Processing..."}</span>
                    </div>

                    {/* 4 Pipeline Node Steps */}
                    <div className="pipeline-nodes-grid">
                      <div className={`pipeline-node ${thinkingStep.includes('Vector') || thinkingStep.includes('384') ? 'active' : ''}`}>
                        <span className="node-step-name">Step 1</span>
                        <span className="node-desc">Query Vectorization</span>
                      </div>

                      <div className={`pipeline-node ${thinkingStep.includes('ChromaDB') || thinkingStep.includes('Searching') ? 'active' : ''}`}>
                        <span className="node-step-name">Step 2</span>
                        <span className="node-desc">ChromaDB Cosine Search</span>
                      </div>

                      <div className={`pipeline-node ${thinkingStep.includes('context') || thinkingStep.includes('prompt') ? 'active' : ''}`}>
                        <span className="node-step-name">Step 3</span>
                        <span className="node-desc">Context Grounding</span>
                      </div>

                      <div className={`pipeline-node ${thinkingStep.includes('LLM') || thinkingStep.includes('answer') ? 'active' : ''}`}>
                        <span className="node-step-name">Step 4</span>
                        <span className="node-desc">Gemini Synthesis</span>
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

      {/* Input Dock */}
      <div className="chat-input-dock">
        <form onSubmit={handleFormSubmit} className="input-form glass-panel">
          <input 
            type="text" 
            className="chat-input"
            placeholder="Ask any question regarding UGC, AICTE, NEP 2020 or State Education circulars..."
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
          HTE Intelligence RAG Assistant • Citations strictly grounded in official higher education circulars
        </span>
      </div>
    </main>
  );
}
