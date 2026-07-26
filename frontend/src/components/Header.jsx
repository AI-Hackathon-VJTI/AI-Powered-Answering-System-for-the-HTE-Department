import React from 'react';
import { 
  Bot, 
  Sun, 
  Moon, 
  Settings, 
  Plus, 
  UserCheck, 
  LogIn, 
  LogOut, 
  Server, 
  Activity,
  Cpu,
  Database,
  Zap,
  ShieldCheck,
  Search
} from 'lucide-react';

export function Header({ 
  user, 
  apiMode, 
  onToggleApiMode, 
  theme, 
  onToggleTheme, 
  onOpenSettings, 
  onOpenAuth, 
  onLogout, 
  onNewChat 
}) {
  return (
    <>
      {/* High-Tech System Telemetry HUD Bar */}
      <div className="system-hud-bar">
        <div className="hud-left">
          <div className="hud-stat-item">
            <span className="hud-pulse-light"></span>
            <span>RAG PIPELINE: <strong>ACTIVE</strong></span>
          </div>
          <div className="hud-stat-item">
            <Cpu size={12} className="text-cyan" />
            <span>EMBEDDINGS: <strong>all-MiniLM-L6-v2 (384d)</strong></span>
          </div>
          <div className="hud-stat-item">
            <Database size={12} className="text-cyan" />
            <span>VECTOR DB: <strong>ChromaDB v0.4</strong></span>
          </div>
        </div>

        <div className="hud-right">
          <div className="hud-stat-item">
            <Zap size={12} className="text-cyan" />
            <span>LATENCY: <strong>~240ms</strong></span>
          </div>
          <div className="hud-stat-item">
            <ShieldCheck size={12} className="text-cyan" />
            <span>CONFIDENCE GROUNDING: <strong>STRICT</strong></span>
          </div>
        </div>
      </div>

      {/* Primary Header Navbar */}
      <header className="app-header">
        <div className="header-left">
          <div className="brand-container">
            <div className="brand-logo-wrapper">
              <Bot size={26} className="brand-icon" />
              <span className="live-dot" title="Vector Engine Online"></span>
            </div>
            <div className="brand-text">
              <div className="brand-title">
                <span>HTE Intelligence Assistant</span>
                <span className="badge badge-cyan">RAG v1.0</span>
              </div>
              <span className="brand-subtitle">Higher & Technical Education Policy Search</span>
            </div>
          </div>
        </div>

        <div className="header-right">
          {/* API Mode Toggle Pill */}
          <button 
            onClick={onToggleApiMode}
            className={`api-mode-toggle ${apiMode === 'live' ? 'live-mode' : 'mock-mode'}`}
            title="Toggle between Standalone Mock RAG Engine and Live FastAPI backend"
          >
            <Server size={15} />
            <span>{apiMode === 'live' ? 'Live FastAPI Backend' : 'Mock RAG Engine'}</span>
            <span className="mode-indicator-dot"></span>
          </button>

          {/* New Chat Button */}
          <button className="btn btn-secondary btn-sm" onClick={onNewChat} title="Clear conversation">
            <Plus size={16} />
            <span>New Session</span>
          </button>

          {/* Settings Button */}
          <button className="btn btn-ghost btn-icon" onClick={onOpenSettings} title="RAG Engine Settings">
            <Settings size={18} />
          </button>

          {/* Theme Toggle Button */}
          <button className="btn btn-ghost btn-icon" onClick={onToggleTheme} title="Toggle Cyber Dark / Light Theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* User Profile Pill */}
          {user ? (
            <div className="user-profile-menu">
              <img src={user.avatar} alt={user.name} className="user-avatar" />
              <div className="user-info-text">
                <span className="user-name">{user.name}</span>
                <span className={`role-badge ${user.role}`}>{user.role.toUpperCase()}</span>
              </div>
              <button className="btn btn-ghost btn-icon logout-btn" onClick={onLogout} title="Sign Out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={onOpenAuth}>
              <LogIn size={16} />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>
      </header>
    </>
  );
}
