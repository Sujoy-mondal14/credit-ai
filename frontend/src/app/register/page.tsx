'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Brain } from 'lucide-react';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password);
      router.push('/dashboard');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-main)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background Elements */}
      <div style={{
        position: 'absolute', width: '60vw', height: '60vw', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,255,255,0.03) 0%, transparent 70%)',
        top: '-10%', right: '-10%', pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', width: '50vw', height: '50vw', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,255,255,0.02) 0%, transparent 70%)',
        bottom: '-10%', left: '-10%', pointerEvents: 'none',
      }} />

      <div className="card card-glass animate-in" style={{
        width: '100%',
        maxWidth: 440,
        padding: '40px',
        borderRadius: 24,
        position: 'relative',
        zIndex: 1,
        boxShadow: '0 40px 100px rgba(0,0,0,0.5)',
        border: '1px solid rgba(255,255,255,0.05)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 64, height: 64, borderRadius: 18, margin: '0 auto 20px',
            background: 'var(--accent-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 12px 24px var(--accent-glow)',
            transform: 'rotate(-5deg)'
          }}>
            <Brain size={32} color="white" />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 900, margin: '0 0 8px', color: '#fff', letterSpacing: '-0.8px' }}>Create Account</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0, fontWeight: 500 }}>Join the CyberKnot Nexus</p>
        </div>

        {error && (
          <div style={{
            padding: '12px 14px', borderRadius: 12, marginBottom: 20,
            background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.1)',
            color: 'var(--danger)', fontSize: 13, fontWeight: 600,
            animation: 'fadeIn 0.3s ease'
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 6, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Name</label>
            <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="Your Name" required style={{ height: 48 }} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 6, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email</label>
            <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@cyberknot.ai" required style={{ height: 48 }} />
          </div>
          <div style={{ marginBottom: 28 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 6, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Password</label>
            <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 6 characters" required minLength={6} style={{ height: 48 }} />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}
            style={{ width: '100%', height: 48, justifyContent: 'center', fontSize: 15, fontWeight: 700 }}>
            {loading ? <><div className="spinner" style={{ width: 18, height: 18, marginRight: 10 }} /> Processing...</> : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 32, fontSize: 14, color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}
