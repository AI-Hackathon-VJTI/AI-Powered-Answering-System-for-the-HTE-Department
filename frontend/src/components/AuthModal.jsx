import React, { useState } from 'react';
import { 
  ShieldCheck, 
  GraduationCap, 
  Building2, 
  KeyRound, 
  Mail, 
  Lock, 
  User, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  X,
  FileCheck2
} from 'lucide-react';
import confetti from 'canvas-confetti';

export function AuthModal({ isOpen, onClose, onLoginSuccess }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [role, setRole] = useState('student'); // 'student', 'officer', 'admin'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('Computer Engineering & Tech');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password || (isSignUp && !name)) {
      setError('Please fill in all mandatory fields');
      return;
    }

    // Trigger celebration confetti
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch (e) {}

    const userData = {
      name: name || (email.split('@')[0].toUpperCase()),
      email,
      role,
      department,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email || 'user'}`
    };

    localStorage.setItem('hte_user', JSON.stringify(userData));
    onLoginSuccess(userData);
    onClose();
  };

  const handleQuickDemoLogin = (selectedRole) => {
    const demoProfiles = {
      student: { name: "Aarav Sharma", email: "aarav.sharma@vjti.ac.in", role: "student", department: "B.Tech Information Tech" },
      officer: { name: "Dr. Rajesh K. Verma", email: "rverma.officer@hte.gov.in", role: "officer", department: "Higher Education Directorate" },
      admin: { name: "Person C (QA Lead)", email: "personC.qa@rag-hte.internal", role: "admin", department: "RAG System Integration" }
    };
    const p = demoProfiles[selectedRole];
    setName(p.name);
    setEmail(p.email);
    setRole(p.role);
    setDepartment(p.department);

    try {
      confetti({ particleCount: 70, spread: 50, origin: { y: 0.6 } });
    } catch (e) {}

    localStorage.setItem('hte_user', JSON.stringify(p));
    onLoginSuccess(p);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="auth-card-container glass-panel">
        <button className="auth-close-btn" onClick={onClose} title="Close">
          <X size={20} />
        </button>

        <div className="auth-grid">
          {/* Left Decorative Banner */}
          <div className="auth-banner">
            <div className="banner-badge">
              <ShieldCheck size={18} />
              <span>Official HTE Portal</span>
            </div>

            <h2 className="banner-title">AI-Powered Higher Education Assistant</h2>
            <p className="banner-subtitle">
              Instant, verified answers grounded in official UGC, AICTE, and state policy circulars with precise page citations.
            </p>

            <div className="banner-features">
              <div className="feature-item">
                <CheckCircle2 size={18} className="text-cyan" />
                <span>Zero Hallucination Vector Grounding</span>
              </div>
              <div className="feature-item">
                <CheckCircle2 size={18} className="text-cyan" />
                <span>Interactive Source Page Inspector</span>
              </div>
              <div className="feature-item">
                <CheckCircle2 size={18} className="text-cyan" />
                <span>UGC & AICTE 2024-25 Pre-indexed Base</span>
              </div>
            </div>

            {/* Quick Demo Sign-in Pills */}
            <div className="quick-demo-box">
              <span className="demo-label">1-Click Quick Demo Login:</span>
              <div className="demo-buttons-grid">
                <button type="button" onClick={() => handleQuickDemoLogin('student')} className="demo-chip student">
                  <GraduationCap size={14} /> Student / Faculty
                </button>
                <button type="button" onClick={() => handleQuickDemoLogin('officer')} className="demo-chip officer">
                  <Building2 size={14} /> HTE Nodal Officer
                </button>
                <button type="button" onClick={() => handleQuickDemoLogin('admin')} className="demo-chip admin">
                  <KeyRound size={14} /> Person C (QA Admin)
                </button>
              </div>
            </div>
          </div>

          {/* Right Form Container */}
          <div className="auth-form-side">
            <div className="auth-header">
              <h3 className="auth-title">
                {isSignUp ? 'Create your account' : 'Welcome back'}
              </h3>
              <p className="auth-desc">
                {isSignUp ? 'Register to access citation search & document indexing' : 'Sign in to access your HTE AI workspace'}
              </p>
            </div>

            {error && <div className="auth-error-banner">{error}</div>}

            <form onSubmit={handleSubmit} className="auth-form">
              {/* Role Selection */}
              <div className="role-selector-container">
                <label className="input-label">Select Your Role</label>
                <div className="role-options">
                  <button
                    type="button"
                    className={`role-btn ${role === 'student' ? 'active' : ''}`}
                    onClick={() => setRole('student')}
                  >
                    <GraduationCap size={16} />
                    <span>Student / Faculty</span>
                  </button>
                  <button
                    type="button"
                    className={`role-btn ${role === 'officer' ? 'active' : ''}`}
                    onClick={() => setRole('officer')}
                  >
                    <Building2 size={16} />
                    <span>HTE Officer</span>
                  </button>
                  <button
                    type="button"
                    className={`role-btn ${role === 'admin' ? 'active' : ''}`}
                    onClick={() => setRole('admin')}
                  >
                    <KeyRound size={16} />
                    <span>System Admin</span>
                  </button>
                </div>
              </div>

              {isSignUp && (
                <div className="input-group">
                  <label className="input-label">Full Name</label>
                  <div className="input-wrapper">
                    <User size={18} className="input-icon" />
                    <input 
                      type="text" 
                      className="input-field with-icon"
                      placeholder="e.g. Dr. Aarav Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="input-group">
                <label className="input-label">Institutional Email</label>
                <div className="input-wrapper">
                  <Mail size={18} className="input-icon" />
                  <input 
                    type="email" 
                    className="input-field with-icon"
                    placeholder="user@university.edu.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Password</label>
                <div className="input-wrapper">
                  <Lock size={18} className="input-icon" />
                  <input 
                    type="password" 
                    className="input-field with-icon"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary auth-submit-btn">
                <span>{isSignUp ? 'Register & Continue' : 'Sign In to Portal'}</span>
                <ArrowRight size={18} />
              </button>
            </form>

            <div className="auth-footer">
              <span>
                {isSignUp ? 'Already have an institutional account?' : "Don't have an account yet?"}
              </span>
              <button 
                type="button" 
                className="auth-switch-btn"
                onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
              >
                {isSignUp ? 'Sign In' : 'Sign Up'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
