import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { AuthModal } from './components/AuthModal';
import { SettingsModal } from './components/SettingsModal';
import { DocumentManager } from './components/DocumentManager';
import { CitationModal } from './components/CitationModal';
import { ragService } from './services/ragService';

export function App() {
  // Theme state
  const [theme, setTheme] = useState(localStorage.getItem('hte_theme') || 'dark');
  
  // Auth User state
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('hte_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // API Mode state
  const [apiMode, setApiMode] = useState(ragService.apiMode);

  // Chat State
  const [messages, setMessages] = useState([]);
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingStep, setThinkingStep] = useState('');
  const [chatHistory, setChatHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('hte_chat_history');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Modals visibility
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDocManagerOpen, setIsDocManagerOpen] = useState(false);
  const [activeCitation, setActiveCitation] = useState(null);

  // Theme Sync
  useEffect(() => {
    document.body.className = theme === 'light' ? 'light-theme' : 'dark-theme';
    localStorage.setItem('hte_theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleToggleApiMode = () => {
    const nextMode = apiMode === 'mock' ? 'live' : 'mock';
    ragService.setApiMode(nextMode);
    setApiMode(nextMode);
  };

  const handleSendMessage = async (queryText) => {
    const userMsg = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setIsThinking(true);
    setThinkingStep('Initializing query context...');

    try {
      const result = await ragService.askQuestion(queryText, (stepName) => {
        setThinkingStep(stepName);
      });

      const botMsg = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: result.answer,
        sources: result.sources || [],
        confidenceScore: result.confidenceScore,
        lowConfidence: result.lowConfidence,
        fallbackWarning: result.fallbackWarning,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, botMsg]);

      // Save to chat history
      const historyItem = {
        id: `hist-${Date.now()}`,
        query: queryText,
        timestamp: new Date().toLocaleDateString([], { month: 'short', day: 'numeric' })
      };
      setChatHistory(prev => {
        const updated = [historyItem, ...prev.filter(h => h.query !== queryText)].slice(0, 15);
        localStorage.setItem('hte_chat_history', JSON.stringify(updated));
        return updated;
      });

    } catch (err) {
      const errorMsg = {
        id: `bot-err-${Date.now()}`,
        sender: 'bot',
        text: `Error processing query: ${err.message}. Please check connection or settings.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsThinking(false);
      setThinkingStep('');
    }
  };

  const handleSelectPrompt = (promptText) => {
    handleSendMessage(promptText);
  };

  const handleNewChat = () => {
    setMessages([]);
  };

  const handleClearHistory = () => {
    setChatHistory([]);
    localStorage.removeItem('hte_chat_history');
  };

  const handleSelectChatHistory = (historyItem) => {
    handleSendMessage(historyItem.query);
  };

  return (
    <div className="app-container">
      {/* Top Navigation */}
      <Header 
        user={user}
        apiMode={apiMode}
        onToggleApiMode={handleToggleApiMode}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={() => { setUser(null); localStorage.removeItem('hte_user'); }}
        onNewChat={handleNewChat}
      />

      {/* Main Workspace Layout */}
      <div className="app-main-layout">
        <Sidebar 
          onSelectPrompt={handleSelectPrompt}
          onOpenDocumentManager={() => setIsDocManagerOpen(true)}
          chatHistory={chatHistory}
          onSelectChatHistory={handleSelectChatHistory}
          onClearHistory={handleClearHistory}
        />

        <ChatWindow 
          messages={messages}
          onSendMessage={handleSendMessage}
          isThinking={isThinking}
          thinkingStep={thinkingStep}
          onSelectCitation={(citation) => setActiveCitation(citation)}
          user={user}
        />
      </div>

      {/* Modals & Drawers */}
      <AuthModal 
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(userData) => setUser(userData)}
      />

      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => {
          setIsSettingsOpen(false);
          setApiMode(ragService.apiMode);
        }}
      />

      <DocumentManager 
        isOpen={isDocManagerOpen}
        onClose={() => setIsDocManagerOpen(false)}
      />

      <CitationModal 
        citation={activeCitation}
        onClose={() => setActiveCitation(null)}
      />
    </div>
  );
}
