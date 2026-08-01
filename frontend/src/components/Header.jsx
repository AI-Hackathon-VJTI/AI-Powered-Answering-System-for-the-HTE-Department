import React, { useState } from 'react';
import { 
  Bot, 
  Sun, 
  Moon, 
  Settings, 
  Plus, 
  LogOut, 
  Server, 
  Cpu,
  Database,
  Zap,
  ShieldCheck,
  Globe,
  UserCheck,
  Building2,
  FileCheck
} from 'lucide-react';
import { ragService } from '../services/ragService';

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
  const [selectedLang, setSelectedLang] = useState(ragService.language || 'en');
  const [selectedRole, setSelectedRole] = useState(ragService.userRole || 'Desk Officer');

  const handleLanguageChange = (lang) => {
    setSelectedLang(lang);
    ragService.setLanguage(lang);
    window.dispatchEvent(new CustomEvent('languageChanged', { detail: lang }));
  };

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    ragService.setUserRole(role);
  };

  return (
    <>
      {/* High-Tech System Telemetry HUD Bar */}
      <div className="system-hud-bar">
        <div className="hud-left">
          <div className="hud-stat-item">
            <span className="hud-pulse-light"></span>
            <span>MAHARASHTRA GOVT HTE PORTAL: <strong>ONLINE</strong></span>
          </div>
          <div className="hud-stat-item">
            <Globe size={12} className="text-cyan" />
            <span>LANG: <strong>{selectedLang === 'mr' ? 'मराठी (Marathi)' : selectedLang === 'hi' ? 'हिंदी (Hindi)' : 'ENGLISH'}</strong></span>
          </div>
          <div className="hud-stat-item">
            <UserCheck size={12} className="text-cyan" />
            <span>OFFICER ROLE: <strong>{selectedRole}</strong></span>
          </div>
        </div>

        <div className="hud-right">
          <div className="hud-stat-item">
            <Cpu size={12} className="text-cyan" />
            <span>EMBEDDINGS: <strong>all-MiniLM-L6-v2 (384d)</strong></span>
          </div>
          <div className="hud-stat-item">
            <ShieldCheck size={12} className="text-cyan" />
            <span>AUTHENTICATED DOCUMENTS ONLY</span>
          </div>
        </div>
      </div>

      {/* Primary Header Navbar */}
      <header className="app-header">
        <div className="header-left">
          <div className="brand-container">
            <div className="brand-logo-wrapper">
              <Building2 size={26} className="brand-icon" />
              <span className="live-dot" title="Government RAG Online"></span>
            </div>
            <div className="brand-text">
              <div className="brand-title">
                <span>AI-Powered HTE Department System</span>
                <span className="badge badge-cyan">SRS Compliant</span>
              </div>
              <span className="brand-subtitle">Maharashtra Government Resolutions & Policy RAG</span>
            </div>
          </div>
        </div>

        <div className="header-right">
          {/* Language Selector Dropdown */}
          <div className="lang-switcher-pill" title="Change System Language">
            <Globe size={15} className="text-cyan" />
            <select 
              value={selectedLang} 
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="lang-select-input"
            >
              <option value="en">English</option>
              <option value="mr">मराठी (Marathi)</option>
              <option value="hi">हिंदी (Hindi)</option>
            </select>
          </div>

          {/* Role Selector Pill */}
          <div className="role-switcher-pill" title="SRS Section 2.2 User Role">
            <UserCheck size={15} className="text-cyan" />
            <select 
              value={selectedRole} 
              onChange={(e) => handleRoleChange(e.target.value)}
              className="role-select-input"
            >
              <option value="Desk Officer">Desk Officer (GR Drafter)</option>
              <option value="Legal Translator">Legal Translator (MR-EN)</option>
              <option value="Administrative Reviewer">Administrative Reviewer</option>
              <option value="System Administrator">IT Administrator</option>
            </select>
          </div>

          {/* API Mode Toggle Pill */}
          <button 
            onClick={onToggleApiMode}
            className={`api-mode-toggle ${apiMode === 'live' ? 'live-mode' : 'mock-mode'}`}
            title="Toggle between Standalone Mock RAG Engine and Live FastAPI backend"
          >
            <Server size={15} />
            <span>{apiMode === 'live' ? 'Live FastAPI Backend' : 'Mock Engine'}</span>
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
                <span className={`role-badge ${user.role}`}>{selectedRole}</span>
              </div>
              <button className="btn btn-ghost btn-icon logout-btn" onClick={onLogout} title="Sign Out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={onOpenAuth}>
              <UserCheck size={16} />
              <span>Officer Portal</span>
            </button>
          )}
        </div>
      </header>
    </>
  );
}

