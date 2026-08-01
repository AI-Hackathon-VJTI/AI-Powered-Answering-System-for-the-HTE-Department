import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ragService } from '../services/ragService';
import { Header } from '../components/Header';
import { Sidebar } from '../components/Sidebar';
import { ChatWindow } from '../components/ChatWindow';
import { CitationModal } from '../components/CitationModal';
import { DocumentManager } from '../components/DocumentManager';
import { SummarizerModal } from '../components/SummarizerModal';
import { ComparerModal } from '../components/ComparerModal';

export function ChatPage() {
  const { user, setUser, theme, setTheme } = useApp();
  const [messages, setMessages] = useState([]);
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingStep, setThinkingStep] = useState('');
  const [apiMode, setApiMode] = useState(ragService.apiMode || 'live');
  const [selectedCitation, setSelectedCitation] = useState(null);
  const [showDocManager, setShowDocManager] = useState(false);
  const [showSummarizer, setShowSummarizer] = useState(false);
  const [showComparer, setShowComparer] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    const handleLang = () => {
      // Re-trigger layout refresh on language change if needed
    };
    window.addEventListener('languageChanged', handleLang);
    return () => window.removeEventListener('languageChanged', handleLang);
  }, []);

  const handleToggleApiMode = () => {
    const next = apiMode === 'live' ? 'mock' : 'live';
    setApiMode(next);
    ragService.setApiMode(next);
  };

  const handleSendMessage = async (queryText) => {
    const userMsg = {
      id: `msg-user-${Date.now()}`,
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setIsThinking(true);
    setThinkingStep('Vectorizing query...');

    try {
      const response = await ragService.askQuestion(queryText, (stepMsg) => {
        setThinkingStep(stepMsg);
      });

      const botMsg = {
        id: `msg-bot-${Date.now()}`,
        sender: 'bot',
        text: response.answer,
        sources: response.sources,
        lowConfidence: response.lowConfidence || !response.foundAnswer,
        fallbackWarning: response.fallbackWarning,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, botMsg]);
      setChatHistory(prev => [
        { query: queryText, timestamp: botMsg.timestamp, messages: [...messages, userMsg, botMsg] },
        ...prev
      ]);
    } catch (err) {
      const errorMsg = {
        id: `msg-err-${Date.now()}`,
        sender: 'bot',
        text: `⚠️ **Service Communication Error**\n\n${err.message}\n\n*Please ensure the FastAPI backend is running on port 8000, or switch to Mock Engine using the header toggle.*`,
        lowConfidence: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsThinking(false);
      setThinkingStep('');
    }
  };

  const handleNewChat = () => {
    setMessages([]);
  };

  const handleSelectChatHistory = (historyItem) => {
    if (historyItem.messages) {
      setMessages(historyItem.messages);
    }
  };

  const handleClearHistory = () => {
    setChatHistory([]);
  };

  return (
    <div className="chat-page-root animate-fade-in">
      <Header 
        user={user}
        apiMode={apiMode}
        onToggleApiMode={handleToggleApiMode}
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        onOpenSettings={() => setShowDocManager(true)}
        onOpenAuth={() => {}}
        onLogout={() => setUser(null)}
        onNewChat={handleNewChat}
      />

      <div className="workspace-layout">
        <Sidebar 
          onSelectPrompt={(promptQuery) => handleSendMessage(promptQuery)}
          onOpenDocumentManager={() => setShowDocManager(true)}
          chatHistory={chatHistory}
          onSelectChatHistory={handleSelectChatHistory}
          onClearHistory={handleClearHistory}
          onOpenSummarizer={() => setShowSummarizer(true)}
          onOpenComparer={() => setShowComparer(true)}
        />

        <ChatWindow 
          messages={messages}
          onSendMessage={handleSendMessage}
          isThinking={isThinking}
          thinkingStep={thinkingStep}
          onSelectCitation={(citation) => setSelectedCitation(citation)}
          user={user}
          onOpenSummarizer={() => setShowSummarizer(true)}
          onOpenComparer={() => setShowComparer(true)}
        />
      </div>

      {selectedCitation && (
        <CitationModal 
          citation={selectedCitation} 
          onClose={() => setSelectedCitation(null)} 
        />
      )}

      {showDocManager && (
        <DocumentManager 
          onClose={() => setShowDocManager(false)} 
        />
      )}

      {showSummarizer && (
        <SummarizerModal 
          onClose={() => setShowSummarizer(false)} 
        />
      )}

      {showComparer && (
        <ComparerModal 
          onClose={() => setShowComparer(false)} 
        />
      )}
    </div>
  );
}
