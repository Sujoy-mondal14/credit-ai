'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Brain, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || 'Login failed');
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
      {/* Dynamic Background Elements */}
      <div style={{
        position: 'absolute', width: '60vw', height: '60vw', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,255,255,0.03) 0%, transparent 70%)',
        top: '-10%', right: '-10%', pointerEvents: 'none',
        animation: 'pulse-glow 10s infinite alternate'
      }} />
      <div style={{
        position: 'absolute', width: '50vw', height: '50vw', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,255,255,0.02) 0%, transparent 70%)',
        bottom: '-10%', left: '-10%', pointerEvents: 'none',
        animation: 'pulse-glow 8s infinite alternate-reverse'
      }} />

      <div className="card card-glass animate-in" style={{
        width: '100%',
        maxWidth: 440,
        padding: '48px 40px',
        borderRadius: 24,
        position: 'relative',
        zIndex: 1,
        boxShadow: '0 40px 100px rgba(0,0,0,0.5)',
        border: '1px solid rgba(255,255,255,0.05)'
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            width: 64, height: 64, borderRadius: 18, margin: '0 auto 20px',
            background: 'var(--accent-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 12px 24px var(--accent-glow)',
            transform: 'rotate(-5deg)'
          }}>
            <Brain size={32} color="white" />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 900, margin: '0 0 8px', color: '#fff', letterSpacing: '-0.8px' }}>Sign In</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 15, margin: 0, fontWeight: 500 }}>Enter your credentials to access CyberKnot</p>
        </div>

        {error && (
          <div style={{
            padding: '12px 16px', borderRadius: 12, marginBottom: 24,
            background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.1)',
            color: 'var(--danger)', fontSize: 13, fontWeight: 600,
            display: 'flex', alignItems: 'center', gap: 10,
            animation: 'fadeIn 0.3s ease'
          }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--danger)' }} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Email
            </label>
            <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="admin@cyberknot.ai" required style={{ height: 50, fontSize: 15 }} />
          </div>
          <div style={{ marginBottom: 32 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input className="input" type={showPassword ? 'text' : 'password'} value={password}
                onChange={e => setPassword(e.target.value)} placeholder="••••••••••••" required
                style={{ paddingRight: 44, height: 50, fontSize: 15 }} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} style={{
                position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                padding: 6, opacity: 0.5, transition: 'opacity 0.2s'
              }}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" className="btn-primary" disabled={loading}
            style={{ width: '100%', height: 52, justifyContent: 'center', fontSize: 16, fontWeight: 700 }}>
            {loading ? <><div className="spinner" style={{ width: 18, height: 18, marginRight: 10 }} /> Signing In...</> : 'Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 32, fontSize: 14, color: 'var(--text-muted)' }}>
          Don't have an account?{' '}
          <Link href="/register" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 700 }}>
            Create Account
          </Link>
        </p>
      </div>
    </div>
  );
}
