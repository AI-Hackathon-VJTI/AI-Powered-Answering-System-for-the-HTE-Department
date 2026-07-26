import React, { useState } from 'react';
import { X, UploadCloud, FileText, CheckCircle2, RefreshCw, Database, Layers, ShieldCheck } from 'lucide-react';
import { ragService, MOCK_KNOWLEDGE_BASE } from '../services/ragService';

export function DocumentManager({ isOpen, onClose }) {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [uploadedSuccess, setUploadedSuccess] = useState(null);

  if (!isOpen) return null;

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = async (file) => {
    if (!file.name.endsWith('.pdf')) {
      alert("Please upload an official PDF document.");
      return;
    }

    setUploading(true);
    setUploadedSuccess(null);

    const result = await ragService.uploadDocument(file, (status, percent) => {
      setUploadStatus(status);
      setProgressPercent(percent);
    });

    setUploading(false);
    setUploadedSuccess(result);
  };

  return (
    <div className="modal-overlay">
      <div className="doc-manager-modal glass-panel animate-fade-in">
        <div className="modal-header">
          <div className="modal-title-group">
            <Database size={22} className="text-cyan" />
            <div>
              <h3>RAG Knowledge Base Document Manager</h3>
              <span className="modal-sub">Add official HTE policy circulars & notices to ChromaDB</span>
            </div>
          </div>
          <button className="auth-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Drag & Drop Box */}
          <div 
            className={`drag-drop-area ${dragActive ? 'active' : ''} ${uploading ? 'disabled' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            {uploading ? (
              <div className="upload-progress-box">
                <RefreshCw size={28} className="animate-spin text-cyan" />
                <span className="upload-status-text">{uploadStatus}</span>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }}></div>
                </div>
                <span className="percent-text">{progressPercent}% complete</span>
              </div>
            ) : uploadedSuccess ? (
              <div className="upload-success-box">
                <CheckCircle2 size={32} className="text-success" />
                <h4>Document Successfully Vectorized & Indexed!</h4>
                <p>"{uploadedSuccess.fileName}" has been split into 12 chunks & stored in ChromaDB.</p>
                <button className="btn btn-secondary btn-sm" onClick={() => setUploadedSuccess(null)}>
                  Upload Another Document
                </button>
              </div>
            ) : (
              <>
                <UploadCloud size={40} className="upload-icon" />
                <h4 className="drag-title">Drag & drop your HTE Circular PDF here</h4>
                <span className="drag-desc">Supports UGC Notices, AICTE handbooks, state department PDFs (Max 25MB)</span>
                <label className="btn btn-primary btn-sm browse-btn">
                  <span>Browse File</span>
                  <input type="file" accept=".pdf" onChange={handleFileInput} hidden />
                </label>
              </>
            )}
          </div>

          {/* Currently Indexed Documents List */}
          <div className="indexed-docs-section">
            <h4 className="section-title">
              <Layers size={16} />
              <span>Active Vector DB Documents ({MOCK_KNOWLEDGE_BASE.length} Chunks Total)</span>
            </h4>

            <div className="docs-table-wrapper">
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Document Name</th>
                    <th>Category</th>
                    <th>Page Count</th>
                    <th>ChromaDB Status</th>
                  </tr>
                </thead>
                <tbody>
                  {MOCK_KNOWLEDGE_BASE.map((item, i) => (
                    <tr key={i}>
                      <td className="doc-name-cell">
                        <FileText size={15} className="text-cyan" />
                        <span>{item.documentName}</span>
                      </td>
                      <td><span className="badge badge-indigo">{item.category}</span></td>
                      <td>Page {item.page}</td>
                      <td>
                        <span className="badge badge-success">Vectorized</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
