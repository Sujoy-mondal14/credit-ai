'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { chatAPI, documentAPI } from '@/lib/api';
import { Company, ChatMessage } from '@/types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function ChatbotWidget() {
  const searchParams = useSearchParams();
  const companyIdFromUrl = searchParams.get('id');

  const [isOpen, setIsOpen] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedId, setSelectedId] = useState(companyIdFromUrl || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    documentAPI.list().then(res => setCompanies(res.data)).catch(() => { });
  }, []);

  useEffect(() => {
    if (companyIdFromUrl) setSelectedId(companyIdFromUrl);
  }, [companyIdFromUrl]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text?: string) => {
    const question = (text || input).trim();
    if (!question || sending) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: question }]);
    setSending(true);

    try {
      const res = await chatAPI.ask({ question, companyId: selectedId });
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: res.data.answer,
        sources: res.data.sources
      }]);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      const errorMsg = error.response?.data?.error || 'The neural downlink encountered an interruption. Please try again.';
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `⚠️ **Protocol Error**: ${errorMsg}`
      }]);
    } finally {
      setSending(false);
    }
  };

  const suggestions = [
    'Explain the 5C framework in credit analysis',
    'What are the common red flags in financial statements?',
    'Show me a standard risk assessment checklist',
    'How do I evaluate corporate debt capacity?',
  ];

  return (
    <>
      {/* Floating Button */}
      <button
        id="chatbot-toggle"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'fixed',
          bottom: 28,
          right: 28,
          width: 60,
          height: 60,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(99, 102, 241, 0.5)',
          zIndex: 9999,
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          animation: isOpen ? 'none' : 'chatbot-pulse 2s ease-in-out infinite',
        }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.transform = 'scale(1.1)';
          (e.currentTarget as HTMLElement).style.boxShadow = '0 6px 30px rgba(99, 102, 241, 0.7)';
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.transform = 'scale(1)';
          (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 20px rgba(99, 102, 241, 0.5)';
        }}
      >
        {isOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            <circle cx="9" cy="10" r="1" fill="white" />
            <circle cx="12" cy="10" r="1" fill="white" />
            <circle cx="15" cy="10" r="1" fill="white" />
          </svg>
        )}
      </button>

      {/* Notification Badge */}
      {!isOpen && messages.length === 0 && (
        <div style={{
          position: 'fixed',
          bottom: 80,
          right: 28,
          background: 'var(--bg-card, #1a1a2e)',
          border: '1px solid var(--border, #2a2a4a)',
          borderRadius: 12,
          padding: '8px 14px',
          fontSize: 12,
          color: 'var(--text-secondary, #a0a0c0)',
          zIndex: 9998,
          boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
          animation: 'chatbot-slide-in 0.5s ease-out',
          whiteSpace: 'nowrap',
        }}>
          💬 Need help? Ask AI!
        </div>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div id="chatbot-panel" className="card-glass" style={{
          position: 'fixed',
          bottom: 'clamp(80px, 10vh, 100px)',
          right: 'clamp(20px, 2vw, 28px)',
          width: 'clamp(320px, 90vw, 400px)',
          height: 'clamp(450px, 70vh, 600px)',
          borderRadius: 24,
          boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          zIndex: 9998,
          border: '1px solid rgba(255,255,255,0.08)',
          animation: 'chatbot-open 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        }}>
          {/* Header */}
          <div style={{
            padding: '20px 24px',
            background: 'var(--accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'rgba(255,255,255,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.1)'
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M12 2a4 4 0 0 1 4 4v1h1a3 3 0 0 1 3 3v1a3 3 0 0 1-3 3h-1v2l-3-2H8l-3 2v-2H4a3 3 0 0 1-3-3v-1a3 3 0 0 1 3-3h1V6a4 4 0 0 1 4-4h3z" />
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15, color: 'white', letterSpacing: '-0.3px' }}>Neural Assistant</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>
                CyberKnot Core Interface
              </div>
            </div>
            <div style={{
              marginLeft: 'auto', width: 9, height: 9, borderRadius: '50%',
              background: '#22c55e', border: '2px solid rgba(255,255,255,0.3)',
              boxShadow: '0 0 10px #22c55e',
            }} className="animate-pulse" />
          </div>

          {/* Company Selector */}
          <div style={{ padding: '12px 16px', background: 'rgba(0,0,0,0.2)', borderBottom: '1px solid var(--border)' }}>
            <div style={{ position: 'relative' }}>
              <select
                value={selectedId}
                onChange={e => { setSelectedId(e.target.value); setMessages([]); }}
                style={{
                  width: '100%', height: 36, padding: '0 32px 0 12px', borderRadius: 10, fontSize: 12,
                  background: 'var(--bg-secondary)', color: '#fff',
                  border: '1px solid var(--border)', outline: 'none',
                  appearance: 'none', fontWeight: 600
                }}
              >
                <option value="">General Protocol Inquiry</option>
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', opacity: 0.5 }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M6 9l6 6 6-6" /></svg>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '24px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            background: 'rgba(255,255,255,0.01)'
          }}>
            {messages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <div style={{
                  width: 56, height: 56, borderRadius: 16, margin: '0 auto 16px',
                  background: 'var(--accent-gradient)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 8px 16px var(--accent-glow)',
                  transform: 'rotate(-5deg)'
                }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                    <path d="M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 1 1 7.072 0l-.548.547A3.374 3.374 0 0 0 14 18.469V19a2 2 0 1 1-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <p style={{ fontSize: 16, fontWeight: 800, color: '#fff', marginBottom: 8 }}>
                  Neural Uplink Ready
                </p>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 24, lineHeight: 1.5 }}>
                  {selectedId ? 'The neural interface is synchronized. Query any dataset parameter for instant synthesis.' : 'The global intelligence core is active. Ask general questions about credit analysis frameworks.'}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(selectedId ? [
                    'What is the risk score?',
                    'Financial summary',
                    'Any red flags?',
                    'Recommendations?',
                  ] : suggestions).map(s => (
                    <button key={s} onClick={() => sendMessage(s)}
                      style={{
                        padding: '10px 14px', borderRadius: 12, fontSize: 12, cursor: 'pointer',
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid var(--border)',
                        color: 'var(--text-secondary)',
                        textAlign: 'left', transition: 'all 0.2s',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10
                      }}
                      className="table-row-hover"
                    >
                      <span style={{ color: 'var(--accent)' }}>✨</span> {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} style={{
                  display: 'flex', gap: 12,
                  flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                  animation: 'fadeIn 0.3s ease-out'
                }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 10, flexShrink: 0,
                    background: msg.role === 'user' ? 'rgba(255,255,255,0.1)' : 'var(--accent-gradient)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: msg.role === 'user' ? 'none' : '0 4px 8px var(--accent-glow)',
                    marginTop: 2
                  }}>
                    {msg.role === 'user' ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                    )}
                  </div>
                  <div className="markdown-body shadow-lg" style={{
                    maxWidth: '85%', padding: '12px 16px', borderRadius: 16,
                    background: msg.role === 'user' ? 'var(--accent)' : 'rgba(255,255,255,0.05)',
                    border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                    color: '#fff',
                    fontSize: 13, lineHeight: 1.6, overflowX: 'auto',
                  }}>
                    {msg.role === 'user' ? (
                      <span style={{ fontWeight: 500 }}>{msg.content}</span>
                    ) : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                    )}
                    {msg.sources && msg.sources.length > 0 && (
                      <div style={{ marginTop: 10, display: 'flex', gap: 4, flexWrap: 'wrap', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 8 }}>
                        {msg.sources.map((s, j) => (
                          <span key={j} style={{
                            fontSize: 9, padding: '2px 6px', borderRadius: 4,
                            background: 'rgba(99,102,241,0.15)', color: 'var(--accent)',
                            fontWeight: 700, border: '1px solid rgba(99,102,241,0.2)'
                          }}>📎 {s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 10, flexShrink: 0,
                  background: 'var(--accent-gradient)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 4px 8px var(--accent-glow)'
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                </div>
                <div style={{
                  padding: '12px 18px', borderRadius: 16,
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--border)',
                }}>
                  <div style={{ display: 'flex', gap: 5 }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} style={{
                        width: 7, height: 7, borderRadius: '50%', background: 'var(--accent)',
                        animation: `chatbot-dot-bounce 1.2s ease-in-out ${i * 0.15}s infinite`,
                      }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div style={{
            padding: '16px 20px',
            background: 'rgba(0,0,0,0.3)',
            borderTop: '1px solid var(--border)',
            display: 'flex', gap: 10,
          }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Query neural core..."
              style={{
                flex: 1, height: 44, padding: '0 16px', borderRadius: 12, fontSize: 13,
                background: 'var(--bg-secondary)',
                color: '#fff',
                border: '1px solid var(--border)',
                outline: 'none',
                transition: 'all 0.2s'
              }}
              onFocus={e => e.currentTarget.style.borderColor = 'var(--accent)'}
              onBlur={e => e.currentTarget.style.borderColor = 'var(--border)'}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || sending}
              style={{
                width: 44, height: 44, borderRadius: 12, border: 'none',
                background: input.trim() && !sending ? 'var(--accent-gradient)' : 'rgba(255,255,255,0.03)',
                cursor: input.trim() && !sending ? 'pointer' : 'not-allowed',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: input.trim() && !sending ? '0 4px 12px var(--accent-glow)' : 'none'
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* CSS Animations */}
      <style jsx global>{`
        @keyframes chatbot-pulse {
          0%, 100% { transform: scale(1); box-shadow: 0 4px 20px rgba(99,102,241,0.5); }
          50% { transform: scale(1.05); box-shadow: 0 4px 30px rgba(99,102,241,0.8), 0 0 40px rgba(139,92,246,0.2); }
        }
        @keyframes chatbot-open {
          from { opacity: 0; transform: translateY(30px) scale(0.9) blur(10px); }
          to { opacity: 1; transform: translateY(0) scale(1) blur(0); }
        }
        @keyframes chatbot-slide-in {
          from { opacity: 0; transform: translateX(30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes chatbot-dot-bounce {
          0%, 80%, 100% { transform: scale(0.7); opacity: 0.3; }
          40% { transform: scale(1.2); opacity: 1; }
        }
        .markdown-body p, .markdown-body ul, .markdown-body ol { margin: 0 0 12px 0; }
        .markdown-body p:last-child { margin-bottom: 0; }
        .markdown-body h1, .markdown-body h2, .markdown-body h3, .markdown-body h4 { margin: 12px 0 8px 0; font-size: 1.1em; color: var(--accent); font-weight: 800; }
        .markdown-body h1:first-child, .markdown-body h2:first-child { margin-top: 0; }
        .markdown-body ul, .markdown-body ol { padding-left: 20px; }
        .markdown-body li { margin-bottom: 6px; }
        .markdown-body strong { font-weight: 700; color: #fff; }
        .markdown-body table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 0.9em; border-radius: 8px; overflow-x: auto; display: block; border: 1px solid rgba(255,255,255,0.05); }
        .markdown-body th, .markdown-body td { border: 1px solid rgba(255,255,255,0.08); padding: 8px; text-align: left; min-width: 80px; }
        .markdown-body th { background: rgba(255,255,255,0.05); color: var(--accent); font-weight: 700; }
        .markdown-body .task-list-item { list-style-type: none; display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
        .markdown-body .task-list-item input { pointer-events: none; accent-color: var(--accent); }
      `}</style>
    </>
  );
}
