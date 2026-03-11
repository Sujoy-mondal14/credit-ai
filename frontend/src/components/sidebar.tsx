import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  LayoutDashboard, Upload, Search, ShieldCheck, FileText,
  MessageSquare, LogOut, Brain, Menu, X
} from 'lucide-react';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/upload', label: 'Document Upload', icon: Upload },
  { href: '/analysis', label: 'Analysis', icon: Search },
  { href: '/risk', label: 'Risk Assessment', icon: ShieldCheck },
  { href: '/cam', label: 'CAM Generator', icon: FileText },
  { href: '/chat', label: 'AI Assistant', icon: MessageSquare },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'fixed', top: 16, left: 16, zIndex: 60,
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 8, padding: 8, cursor: 'pointer', color: 'white',
          display: 'none', // Shown only via media query
        }}
        className="mobile-header-btn"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(4px)', zIndex: 45
          }}
        />
      )}

      <aside
        className={`sidebar-aside ${isOpen ? 'active' : ''}`}
        style={{
          width: 270,
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 50,
          boxShadow: '20px 0 50px rgba(0,0,0,0.3)',
        }}
      >
        {/* Logo */}
        <div style={{
          padding: '32px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}>
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: 'var(--accent-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 16px var(--accent-glow)',
            transform: 'rotate(-5deg)',
          }}>
            <Brain size={24} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 900, fontSize: 20, letterSpacing: '-0.8px', color: '#fff' }}>CyberKnot</div>
            <div style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px' }}>Nexus Core</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 14px', overflowY: 'auto' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 16, paddingLeft: 12 }}>Principal Menu</div>
          {navItems.map(item => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '12px 16px', borderRadius: 12, marginBottom: 6,
                  textDecoration: 'none', fontSize: 14, fontWeight: isActive ? 700 : 500,
                  color: isActive ? '#fff' : 'var(--text-secondary)',
                  background: isActive ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
                  border: isActive ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid transparent',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                className={isActive ? 'sidebar-active-item' : 'sidebar-hover-item'}
              >
                {isActive && (
                  <div style={{
                    position: 'absolute', left: 0, top: '20%', bottom: '20%', width: 4,
                    background: 'var(--accent)', borderRadius: '0 4px 4px 0',
                    boxShadow: '0 0 10px var(--accent)'
                  }} />
                )}
                <item.icon size={19} color={isActive ? 'var(--accent)' : 'inherit'} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User */}
        {user && (
          <div style={{
            padding: '24px',
            borderTop: '1px solid var(--border)',
            background: 'rgba(255,255,255,0.01)'
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '2px', marginBottom: 16,
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 12,
                background: 'var(--accent-gradient)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, fontWeight: 800, color: 'white',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
              }}>
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
                <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>{user.role.replace('_', ' ')}</div>
              </div>
            </div>
            <button onClick={logout} className="btn-secondary" style={{
              width: '100%',
              padding: '10px',
              borderRadius: 10,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              fontSize: 13, fontWeight: 600,
              background: 'rgba(239, 68, 68, 0.05)',
              border: '1px solid rgba(239, 68, 68, 0.1)',
              color: 'var(--danger)'
            }}>
              <LogOut size={16} />
              Sign Out
            </button>
          </div>
        )}
      </aside>
      <style jsx>{`
        @media (max-width: 1024px) {
          .mobile-header-btn {
            display: flex !important;
          }
        }
      `}</style>
    </>
  );
}
