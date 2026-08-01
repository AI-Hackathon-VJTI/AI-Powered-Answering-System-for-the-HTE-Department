import React, { useState } from 'react';
import { X, GitCompare, Sparkles, Loader2, Copy, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ragService } from '../services/ragService';

export function ComparerModal({ onClose }) {
  const [titleA, setTitleA] = useState('GR 2022 (Earlier Policy)');
  const [textA, setTextA] = useState('');
  const [titleB, setTitleB] = useState('GR 2024 (Amended Policy)');
  const [textB, setTextB] = useState('');
  const [comparison, setComparison] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleLoadSamples = () => {
    setTitleA("GR 2022 - शिक्षक भरती प्रमाण नियमावली");
    setTextA("अभियांत्रिकी महाविद्यालयांमध्ये पदवी अभ्याक्रमासाठी शिक्षक विद्यार्थी प्रमाण १:२० राहील. वैद्यकीय सवलत कमाल ५% राहील.");
    
    setTitleB("GR 2024 - सुधारित तंत्रशिक्षण नियमावली");
    setTextB("सुधारित एआयसीटीई निकषानुसार पदवीसाठी शिक्षक-विद्यार्थी प्रमाण १:१५ अनिवार्य राहील. वैध वैद्यकीय कारणास्तव १०% पर्यंत सवलत अनुज्ञेय राहील.");
  };

  const handleCompare = async (e) => {
    e.preventDefault();
    if (!textA.trim() || !textB.trim() || loading) return;
    setLoading(true);
    try {
      const res = await ragService.compareDocuments(textA, textB, titleA, titleB);
      setComparison(res);
    } catch (err) {
      setComparison("Error comparing documents: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(comparison);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-overlay animate-fade-in">
      <div className="modal-card glass-panel comparer-modal">
        <div className="modal-header flex-between">
          <div className="modal-title-group">
            <GitCompare size={22} className="text-cyan" />
            <div>
              <h3>Government Resolution (GR) Comparison Tool</h3>
              <p className="modal-sub">FR3.5 Assistance Module: Compare 2 GRs & track amended/superseded rules</p>
            </div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          <form onSubmit={handleCompare} className="comparer-form">
            <div className="flex-between margin-bottom-xs">
              <span className="form-label-header">Compare Documents</span>
              <button type="button" className="btn btn-ghost btn-sm text-cyan" onClick={handleLoadSamples}>
                Load Sample Comparison Pair
              </button>
            </div>

            <div className="compare-grid">
              <div className="compare-col">
                <label>Document A Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={titleA} 
                  onChange={(e) => setTitleA(e.target.value)} 
                />
                <label className="margin-top-xs">Document A Excerpt / Text</label>
                <textarea 
                  className="form-textarea" 
                  rows="5" 
                  value={textA} 
                  onChange={(e) => setTextA(e.target.value)} 
                  placeholder="Paste text of Document A..."
                  required
                />
              </div>

              <div className="compare-col">
                <label>Document B Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={titleB} 
                  onChange={(e) => setTitleB(e.target.value)} 
                />
                <label className="margin-top-xs">Document B Excerpt / Text</label>
                <textarea 
                  className="form-textarea" 
                  rows="5" 
                  value={textB} 
                  onChange={(e) => setTextB(e.target.value)} 
                  placeholder="Paste text of Document B..."
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block margin-top-sm" disabled={!textA.trim() || !textB.trim() || loading}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              <span>{loading ? 'Comparing Documents...' : 'Run Comparative Analysis & Amendment Check'}</span>
            </button>
          </form>

          {comparison && (
            <div className="comparison-result-box glass-panel animate-fade-in margin-top-md">
              <div className="summary-result-header flex-between">
                <span className="summary-badge"><GitCompare size={14} /> Comparative Analysis & Differences</span>
                <button className="btn btn-ghost btn-sm" onClick={handleCopy}>
                  {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy Analysis'}</span>
                </button>
              </div>
              <div className="markdown-content">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{comparison}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
