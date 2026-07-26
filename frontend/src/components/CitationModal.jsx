import React from 'react';
import { X, FileText, CheckCircle2, Copy, BookOpen, ExternalLink } from 'lucide-react';

export function CitationModal({ citation, onClose }) {
  if (!citation) return null;

  const handleCopySnippet = () => {
    navigator.clipboard.writeText(`Source: ${citation.documentName} (Page ${citation.page})\n\n"${citation.snippet}"`);
  };

  return (
    <div className="modal-overlay">
      <div className="citation-modal-card glass-panel animate-fade-in">
        <div className="modal-header">
          <div className="citation-header-info">
            <FileText size={22} className="text-cyan" />
            <div>
              <h3 className="citation-title">{citation.title || citation.documentName}</h3>
              <span className="citation-sub">Official Higher & Technical Education Document Chunk</span>
            </div>
          </div>
          <button className="auth-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Metadata Badges */}
          <div className="citation-meta-row">
            <div className="meta-badge-group">
              <span className="badge badge-cyan">{citation.documentName}</span>
              <span className="badge badge-indigo">Page {citation.page}</span>
            </div>
            <div className="similarity-badge" title="Cosine Similarity Score">
              <CheckCircle2 size={14} className="text-cyan" />
              <span>{citation.similarityScore || 92}% Match Score</span>
            </div>
          </div>

          {/* Snippet Box */}
          <div className="snippet-container">
            <div className="snippet-header">
              <BookOpen size={15} />
              <span>Extracted Vector Chunk Text</span>
            </div>
            <p className="snippet-text">"{citation.snippet}"</p>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary btn-sm" onClick={handleCopySnippet}>
            <Copy size={14} />
            <span>Copy Citation Snippet</span>
          </button>
          <button className="btn btn-primary btn-sm" onClick={onClose}>
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
}
