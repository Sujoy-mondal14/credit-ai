'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { chatAPI, documentAPI } from '@/lib/api';
import { Company, ChatMessage } from '@/types';
import { Send, Bot, User, Brain, Sparkles, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function ChatContent() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const companyId = searchParams.get('id');

  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedId, setSelectedId] = useState(companyId || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (!isLoading && !user) router.replace('/login'); }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      documentAPI.list().then(res => setCompanies(res.data)).catch(() => { });
    }
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || sending) return;

    const question = input.trim();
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
      const errorMsg = error.response?.data?.error || 'Neural link failed. Re-initializing query...';
      setMessages(prev => [...prev, { role: 'assistant', content: `⚠️ **Error**: ${errorMsg}` }]);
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

  if (isLoading || !user) return null;

  return (
    <div className="page-container animate-in" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 40px)', paddingBottom: 20 }}>
      <div className="page-header" style={{ marginBottom: 20 }}>
        <h1>AI Neural Assistant</h1>
        <p>Interrogate datasets using distributed retrieval-augmented generation</p>
      </div>

      {/* Company Selector */}
      <div className="card card-glass" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <select className="input" style={{ height: 44, paddingLeft: 40 }} value={selectedId}
            onChange={e => { setSelectedId(e.target.value); setMessages([]); }}>
            <option value="">Global Intelligence Mode (No company)...</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>
            <Brain size={18} color="var(--accent)" />
          </div>
        </div>
        {selectedId && (
          <div className="badge badge-success animate-pulse" style={{ height: 28 }}>
            Synced
          </div>
        )}
      </div>

      {/* Chat Window */}
      <div className="card card-glass" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        padding: 0,
        boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
        border: '1px solid var(--border)'
      }}>
        {/* Messages */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '32px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
          background: 'rgba(255,255,255,0.01)'
        }}>
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 40px' }}>
              <div style={{
                width: 80, height: 80, borderRadius: 20, margin: '0 auto 24px',
                background: 'var(--accent-gradient)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 10px 30px var(--accent-glow)',
                transform: 'rotate(-5deg)'
              }}>
                <Brain size={42} color="white" />
              </div>
              <h3 style={{ fontSize: 24, fontWeight: 800, marginBottom: 12, color: '#fff' }}>Neural Intelligence Interface</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 16, marginBottom: 40, maxWidth: 500, marginInline: 'auto', lineHeight: 1.6 }}>
                {selectedId ? 'The neural engine is online. Query any parameter from the extracted datasets for instant synthesis.' : 'The global core is active. Ask questions about credit analysis frameworks and corporate finance.'}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', maxWidth: 600, margin: '0 auto' }}>
                {(selectedId ? [
                  'What is the overall risk score?',
                  'Show me the financial summary',
                  'Are there any red flags?',
                  'What is the recommendation?',
                ] : suggestions).map(s => (
                  <button key={s} className="btn-secondary" onClick={() => { setInput(s); }}
                    style={{
                      fontSize: 13,
                      padding: '10px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      borderRadius: 12,
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid var(--border)'
                    }}>
                    <Sparkles size={14} color="var(--accent)" /> {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={i} style={{
                display: 'flex', gap: 16,
                flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                animation: 'fadeIn 0.3s ease-out'
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                  background: msg.role === 'user' ? 'rgba(255,255,255,0.1)' : 'var(--accent-gradient)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: msg.role === 'user' ? 'none' : '0 4px 12px var(--accent-glow)',
                  marginTop: 4
                }}>
                  {msg.role === 'user' ? <User size={20} color="white" /> : <Bot size={20} color="white" />}
                </div>
                <div className="markdown-body shadow-lg" style={{
                  maxWidth: '85%', padding: '16px 20px', borderRadius: 16,
                  background: msg.role === 'user' ? '#ffffff26' : 'rgba(255,255,255,0.03)',
                  border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                  color: '#fff',
                  fontSize: 15, lineHeight: 1.7,
                  position: 'relative'
                }}>
                  {msg.role === 'user' ? (
                    <span style={{ fontWeight: 500 }}>{msg.content}</span>
                  ) : (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  )}
                  {msg.sources && (
                    <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 10 }}>
                      {msg.sources.map((s, j) => (
                        <span key={j} style={{
                          fontSize: 11, padding: '4px 10px', borderRadius: 6,
                          background: 'rgba(99,102,241,0.1)', color: 'var(--accent)',
                          fontWeight: 600, border: '1px solid rgba(99,102,241,0.2)'
                        }}>📎 {s}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
              <div style={{
                width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                background: 'var(--accent-gradient)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px var(--accent-glow)'
              }}>
                <Bot size={20} color="white" />
              </div>
              <div style={{
                padding: '16px 24px', borderRadius: 16,
                background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)',
              }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{
                      width: 10, height: 10, borderRadius: '50%', background: 'var(--accent)',
                      animation: `pulse-glow 1s ease-in-out ${i * 0.2}s infinite`,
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
          padding: '24px 32px',
          background: 'rgba(0,0,0,0.2)',
          borderTop: '1px solid var(--border)',
          display: 'flex', gap: 16,
        }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input className="input" value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder={selectedId ? 'Query corporate datasets...' : 'Ask general questions...'}
              style={{ height: 52, paddingRight: 60, fontSize: 15 }} />
            <div style={{ position: 'absolute', right: 18, top: '50%', transform: 'translateY(-50%)', opacity: 0.2 }}>
              <Sparkles size={18} />
            </div>
          </div>
          <button className="btn-primary" onClick={sendMessage} disabled={!input.trim() || sending}
            style={{ width: 52, height: 52, padding: 0, justifyContent: 'center', borderRadius: 14 }}>
            <Send size={22} />
          </button>
        </div>
      </div>

      {/* Global CSS for Markdown in Chat Page */}
      <style jsx global>{`
        .markdown-body p, .markdown-body ul, .markdown-body ol { margin: 0 0 10px 0; }
        .markdown-body p:last-child { margin-bottom: 0; }
        .markdown-body h1, .markdown-body h2, .markdown-body h3, .markdown-body h4 { margin: 10px 0 6px 0; font-size: 1.15em; color: var(--accent); font-weight: 700; }
        .markdown-body h1:first-child, .markdown-body h2:first-child { margin-top: 0; }
        .markdown-body ul, .markdown-body ol { padding-left: 20px; }
        .markdown-body li { margin-bottom: 4px; }
        .markdown-body strong { font-weight: 700; color: #fff; }
        .markdown-body table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 10px; font-size: 0.9em; background: rgba(0,0,0,0.2); border-radius: 8px; overflow-x: auto; display: block; }
        .markdown-body th, .markdown-body td { border: 1px solid var(--border); padding: 8px 12px; text-align: left; min-width: 100px; }
        .markdown-body th { background: rgba(99, 102, 241, 0.1); color: var(--accent); font-weight: 700; }
        .markdown-body tr:nth-child(even) { background: rgba(255, 255, 255, 0.02); }
        .markdown-body .task-list-item { list-style-type: none; display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
        .markdown-body .task-list-item input { pointer-events: none; accent-color: var(--accent); }
      `}</style>
    </div>
  );
}

export default function ChatPage() {
  return (
    <React.Suspense fallback={<div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><Loader2 className="spinner" /></div>}>
      <ChatContent />
    </React.Suspense>
  );
}
