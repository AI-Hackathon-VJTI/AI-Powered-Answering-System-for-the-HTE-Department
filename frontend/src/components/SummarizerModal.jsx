import React, { useState } from 'react';
import { X, FileCheck, Sparkles, Loader2, Copy, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ragService } from '../services/ragService';

export function SummarizerModal({ onClose }) {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const sampleGRText = `महाराष्ट्र शासन उच्च व तंत्र शिक्षण विभाग - शासन निर्णय क्रमांक: संकीर्ण-२०२४/प्र.क्र.८५/मशी-२.
विषय: अकृषी विद्यापीठे आणि संलग्नित महाविद्यालयांमध्ये उपस्थिती आणि प्राध्यापक भरतीबाबत मार्गदर्शक तत्त्वे.
प्रास्ताविक: राज्यातील सर्व तंत्रशिक्षण व उच्च शिक्षण संस्थांमध्ये शैक्षणिक गुणवत्ता आणि सुसूत्रता आणण्यासाठी विविध उपाययोजना राबवण्याचा शासन विचार करत होता.
शासन निर्णय: 
१. सर्व अभियांत्रिकी व पदवी अभ्यासक्रमासाठी विद्यार्थ्यांना सत्रांत परीक्षेसाठी किमान ७५% उपस्थिती अनिवार्य राहील.
२. एआयसीटीई (AICTE) निकषानुसार बी.टेक. साठी शिक्षक-विद्यार्थी प्रमाण १:१५ आणि एम.टेक. साठी १:१२ लागू राहील.
३. वैद्यकीय कारणास्तव १०% पर्यंत उपस्थितीत सवलत देण्याचे अधिकार संबंधित संस्थेच्या संचालकांना राहतील.
४. सर्व संस्थांनी विद्यार्थ्यांना डिजिटल क्रेडिट्स ट्रान्सफरसाठी 'अकॅडमिक बँक ऑफ क्रेडिट्स' (ABC ID) नोंदणी करणे बंधनकारक आहे.`;

  const handleLoadSample = () => {
    setTitle("शासन निर्णय - उपस्थिती व प्राध्यापक निकष २०२४");
    setText(sampleGRText);
  };

  const handleSummarize = async (e) => {
    e.preventDefault();
    if (!text.trim() || loading) return;
    setLoading(true);
    try {
      const res = await ragService.summarizeDocument(text, title || "Government Resolution");
      setSummary(res);
    } catch (err) {
      setSummary("Error generating summary: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-overlay animate-fade-in">
      <div className="modal-card glass-panel summarizer-modal">
        <div className="modal-header flex-between">
          <div className="modal-title-group">
            <FileCheck size={22} className="text-cyan" />
            <div>
              <h3>Government Resolution (GR) Summarizer</h3>
              <p className="modal-sub">FR3.5 Assistance Module: Generate plain language executive summaries</p>
            </div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          <form onSubmit={handleSummarize} className="summarizer-form">
            <div className="form-group flex-between">
              <label>GR Title / Document Number</label>
              <button type="button" className="btn btn-ghost btn-sm text-cyan" onClick={handleLoadSample}>
                Load Sample Marathi GR
              </button>
            </div>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. GR No: HTE-2024/CR-85/TE-2" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <div className="form-group margin-top-sm">
              <label>Paste GR Document Text / Circular Content</label>
              <textarea 
                className="form-textarea" 
                rows="6" 
                placeholder="Paste the full text of the Government Resolution or circular here..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={!text.trim() || loading}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              <span>{loading ? 'Generating Summary...' : 'Generate Executive Summary'}</span>
            </button>
          </form>

          {summary && (
            <div className="summary-result-box glass-panel animate-fade-in">
              <div className="summary-result-header flex-between">
                <span className="summary-badge"><Sparkles size={14} /> AI Executive Summary</span>
                <button className="btn btn-ghost btn-sm" onClick={handleCopy}>
                  {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div className="markdown-content">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
