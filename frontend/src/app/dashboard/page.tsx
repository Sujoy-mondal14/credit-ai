'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { documentAPI } from '@/lib/api';
import { Company } from '@/types';
import {
  TrendingUp, AlertTriangle, FileText, Building2,
  ArrowRight, ShieldCheck, Clock
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd'];

export default function DashboardPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      documentAPI.list().then(res => {
        setCompanies(res.data);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [user]);

  if (isLoading || !user) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="spinner" /></div>;

  const totalCompanies = companies.length;
  const totalDocs = companies.reduce((sum, c) => sum + (c.documents?.length || 0), 0);
  const assessed = companies.filter(c => c.riskAssessment).length;
  const avgScore = assessed > 0
    ? Math.round(companies.filter(c => c.riskAssessment).reduce((sum, c) => sum + (c.riskAssessment?.overallScore || 0), 0) / assessed)
    : 0;

  const riskDistribution = [
    { name: 'Low Risk', value: companies.filter(c => c.riskAssessment && c.riskAssessment.overallScore >= 75).length },
    { name: 'Moderate', value: companies.filter(c => c.riskAssessment && c.riskAssessment.overallScore >= 50 && c.riskAssessment.overallScore < 75).length },
    { name: 'High Risk', value: companies.filter(c => c.riskAssessment && c.riskAssessment.overallScore < 50).length },
  ].filter(d => d.value > 0);

  const statCards = [
    { label: 'Companies', value: totalCompanies, icon: Building2, color: '#6366f1' },
    { label: 'Documents', value: totalDocs, icon: FileText, color: '#8b5cf6' },
    { label: 'Assessed', value: assessed, icon: ShieldCheck, color: '#22c55e' },
    { label: 'Avg Score', value: avgScore || '—', icon: TrendingUp, color: '#f59e0b' },
  ];

  const chartData = companies.filter(c => c.riskAssessment).map(c => ({
    name: c.name.length > 12 ? c.name.substring(0, 12) + '…' : c.name,
    score: c.riskAssessment?.overallScore || 0,
  }));

  return (
    <div className="page-container animate-in">
      <div className="page-header">
        <h1>Dashboard Overview</h1>
        <p>Welcome back, {user.name}. You have {totalCompanies} active company profiles.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid-cards" style={{ marginBottom: 40 }}>
        {statCards.map(s => (
          <div key={s.label} className="card card-glass" style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            padding: '24px 28px'
          }}>
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: `${s.color}15`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `inset 0 0 12px ${s.color}10`,
              border: `1px solid ${s.color}20`
            }}>
              <s.icon size={26} color={s.color} />
            </div>
            <div>
              <div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.1, marginBottom: 4 }}>{s.value}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: 24,
        marginBottom: 40
      }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Company Risk Distribution</h3>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Portfolio Exposure</div>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
                  }}
                />
                <Bar dataKey="score" fill="var(--accent)" radius={[6, 6, 0, 0]} barSize={32}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.score >= 75 ? 'var(--success)' : entry.score >= 50 ? 'var(--warning)' : 'var(--danger)'} opacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              <div style={{ textAlign: 'center' }}>
                <ShieldCheck size={48} style={{ marginBottom: 16, opacity: 0.1 }} />
                <p style={{ maxWidth: 200, fontSize: 14 }}>No risk data available yet. Start by analyzing documents.</p>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 28, marginTop: 0 }}>Risk Segmentation</h3>
          {riskDistribution.length > 0 ? (
            <div style={{ position: 'relative' }}>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={riskDistribution}
                    cx="50%" cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={8}
                    dataKey="value"
                    animationBegin={0}
                    animationDuration={1500}
                  >
                    {riskDistribution.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.name === 'Low Risk' ? 'var(--success)' : entry.name === 'Moderate' ? 'var(--warning)' : 'var(--danger)'}
                        stroke="none"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      borderRadius: 12
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: 24, fontWeight: 800 }}>{assessed}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assets</div>
              </div>
            </div>
          ) : (
            <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
              No portfolio distribution data
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, marginTop: 12 }}>
            {[
              { label: 'Low', color: 'var(--success)' },
              { label: 'Mod', color: 'var(--warning)' },
              { label: 'High', color: 'var(--danger)' }
            ].map(l => (
              <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)' }}>
                <div style={{ width: 10, height: 10, borderRadius: 3, background: l.color }} />
                {l.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Companies */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.01)' }}>
          <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Recent Portfolio Activity</h3>
          <button className="btn-primary" onClick={() => router.push('/upload')} style={{ height: 38, padding: '0 16px' }}>
            <ArrowRight size={16} /> New Assessment
          </button>
        </div>

        {companies.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
            <Building2 size={56} style={{ marginBottom: 20, opacity: 0.1 }} />
            <p style={{ fontSize: 15, marginBottom: 24 }}>Your corporate portfolio is currently empty.</p>
            <button className="btn-secondary" onClick={() => router.push('/upload')}>
              Start First Upload
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                  {['Company Profile', 'Documents', 'Risk Index', 'Workflow Status', 'Analysis'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '16px 32px', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {companies.slice(0, 10).map(c => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s' }} className="table-row-hover">
                    <td style={{ padding: '20px 32px' }}>
                      <div style={{ fontWeight: 700, fontSize: 15, color: '#fff', marginBottom: 2 }}>{c.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>ID: {c.id.substring(0, 8)}...</div>
                    </td>
                    <td style={{ padding: '20px 32px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ background: 'var(--bg-secondary)', padding: '4px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>{c.documents?.length || 0}</div>
                        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Files</span>
                      </div>
                    </td>
                    <td style={{ padding: '20px 32px' }}>
                      {c.riskAssessment ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className={`badge ${c.riskAssessment.overallScore >= 75 ? 'badge-success' : c.riskAssessment.overallScore >= 50 ? 'badge-warning' : 'badge-danger'}`}>
                            {c.riskAssessment.overallScore}/100
                          </span>
                        </div>
                      ) : <span className="badge badge-info">Pending</span>}
                    </td>
                    <td style={{ padding: '20px 32px' }}>
                      {c.riskAssessment
                        ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--success)', fontSize: 13, fontWeight: 600 }}>
                          <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 10px var(--success)' }} />
                          Completed
                        </div>
                        : <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 13, fontWeight: 500 }}>
                          <Clock size={14} className="animate-pulse" />
                          Awaiting Data
                        </div>}
                    </td>
                    <td style={{ padding: '20px 32px' }}>
                      <button className="btn-secondary" onClick={() => router.push(`/analysis?id=${c.id}`)}
                        style={{ height: 32, padding: '0 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, borderRadius: 8 }}>
                        Details <ArrowRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
