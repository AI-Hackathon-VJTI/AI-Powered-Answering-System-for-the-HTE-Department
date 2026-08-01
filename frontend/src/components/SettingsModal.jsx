import React, { useState } from 'react';
import { X, Server, Sliders, Database, Cpu, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { ragService } from '../services/ragService';

export function SettingsModal({ isOpen, onClose }) {
  const [backendUrl, setBackendUrl] = useState(ragService.backendUrl);
  const [topK, setTopK] = useState(ragService.topK);
  const [apiMode, setApiMode] = useState(ragService.apiMode);
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState(null);

  if (!isOpen) return null;

  const handleSave = () => {
    ragService.setBackendUrl(backendUrl);
    ragService.setTopK(topK);
    ragService.setApiMode(apiMode);
    onClose();
    window.location.reload();
  };

  const handleTestConnection = async () => {
    setTestingConnection(true);
    setTestResult(null);
    try {
      const res = await fetch(`${backendUrl}/health`, { method: 'GET' }).catch(() => null);
      if (res && res.ok) {
        setTestResult({ status: 'success', message: 'FastAPI Backend is online & connected!' });
      } else {
        setTestResult({ status: 'warning', message: `Server reachable but returned non-200 status or endpoint not configured yet.` });
      }
    } catch (err) {
      setTestResult({ status: 'error', message: `Failed to connect to ${backendUrl}. Ensure FastAPI backend is running.` });
    } finally {
      setTestingConnection(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="settings-modal-card glass-panel animate-fade-in">
        <div className="modal-header">
          <div className="modal-title-group">
            <Sliders size={20} className="text-cyan" />
            <h3>RAG System Configuration</h3>
          </div>
          <button className="auth-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Execution Mode */}
          <div className="settings-section">
            <h4 className="section-label">
              <Server size={16} />
              <span>Backend Retrieval Mode</span>
            </h4>
            <div className="mode-selection-grid">
              <label className={`mode-card ${apiMode === 'mock' ? 'selected' : ''}`}>
                <input 
                  type="radio" 
                  name="apiMode" 
                  value="mock" 
                  checked={apiMode === 'mock'} 
                  onChange={() => setApiMode('mock')} 
                />
                <div className="mode-card-content">
                  <span className="mode-name">Mock RAG Engine</span>
                  <span className="mode-desc">Standalone demo pre-loaded with UGC & AICTE policy chunks.</span>
                </div>
              </label>

              <label className={`mode-card ${apiMode === 'live' ? 'selected' : ''}`}>
                <input 
                  type="radio" 
                  name="apiMode" 
                  value="live" 
                  checked={apiMode === 'live'} 
                  onChange={() => setApiMode('live')} 
                />
                <div className="mode-card-content">
                  <span className="mode-name">Live FastAPI Backend</span>
                  <span className="mode-desc">Connects to Person A & B's backend endpoint (/ask).</span>
                </div>
              </label>
            </div>
          </div>

          {/* Backend URL */}
          <div className="settings-section">
            <label className="input-label">FastAPI Backend Server URL</label>
            <div className="url-input-row">
              <input 
                type="text" 
                className="input-field" 
                value={backendUrl}
                onChange={(e) => setBackendUrl(e.target.value)}
                placeholder="http://localhost:8000"
              />
              <button 
                type="button" 
                className="btn btn-secondary btn-sm"
                onClick={handleTestConnection}
                disabled={testingConnection}
              >
                {testingConnection ? <RefreshCw size={14} className="animate-spin" /> : 'Test Connection'}
              </button>
            </div>

            {testResult && (
              <div className={`connection-alert ${testResult.status}`}>
                {testResult.status === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          {/* Top-K Retrieval Slider */}
          <div className="settings-section">
            <div className="slider-header">
              <label className="input-label">Top-K Retrieved Chunks (k)</label>
              <span className="slider-val-badge">{topK} chunks</span>
            </div>
            <input 
              type="range" 
              min="1" 
              max="5" 
              value={topK}
              onChange={(e) => setTopK(parseInt(e.target.value))}
              className="settings-slider"
            />
            <span className="setting-help-text">Number of top semantic context chunks passed to the LLM prompt.</span>
          </div>

          {/* Vector DB Metadata */}
          <div className="telemetry-box">
            <div className="telemetry-item">
              <Database size={15} />
              <span>Vector Index: <strong>ChromaDB / Persistent</strong></span>
            </div>
            <div className="telemetry-item">
              <Cpu size={15} />
              <span>Embeddings: <strong>all-MiniLM-L6-v2 (384d)</strong></span>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save Changes</button>
        </div>
      </div>
    </div>
  );
}
