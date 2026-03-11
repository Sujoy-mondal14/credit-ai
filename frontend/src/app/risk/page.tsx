'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { riskAPI, documentAPI } from '@/lib/api';
import { Company, RiskAssessment } from '@/types';
import { ShieldCheck, AlertTriangle, Play, Loader2 } from 'lucide-react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

function RiskContent() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const companyId = searchParams.get('id');

  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedId, setSelectedId] = useState(companyId || '');
  const [risk, setRisk] = useState<RiskAssessment | null>(null);
  const [scoring, setScoring] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (!isLoading && !user) router.replace('/login'); }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      documentAPI.list().then(res => { setCompanies(res.data); setLoading(false); }).catch(() => setLoading(false));
    }
  }, [user]);

  useEffect(() => {
    if (selectedId) {
      riskAPI.get(selectedId).then(res => setRisk(res.data)).catch(() => { });
    }
  }, [selectedId]);

  const runScoring = async () => {
    if (!selectedId) return;
    setScoring(true);
    try {
      const res = await riskAPI.score(selectedId);
      setRisk(res.data.riskAssessment);
    } catch (err) { console.error(err); }
    finally { setScoring(false); }
  };

  if (isLoading || !user) return null;

  const radarData = risk ? [
    { subject: 'Character', score: risk.characterScore },
    { subject: 'Capacity', score: risk.capacityScore },
    { subject: 'Capital', score: risk.capitalScore },
    { subject: 'Collateral', score: risk.collateralScore },
    { subject: 'Conditions', score: risk.conditionsScore },
  ] : [];

  const scoreColor = (score: number) =>
    score >= 75 ? 'var(--success)' : score >= 50 ? 'var(--warning)' : 'var(--danger)';

  const CCard = ({ title, score, reason }: { title: string; score: number; reason: string }) => (
    <div className="card card-glass" style={{ padding: '24px', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <span style={{ fontWeight: 700, fontSize: 16, color: '#fff' }}>{title}</span>
        <div style={{
          fontSize: 20, fontWeight: 800, color: scoreColor(score),
          background: `${scoreColor(score)}15`,
          width: 44, height: 44,
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: `1px solid ${scoreColor(score)}30`
        }}>{score}</div>
      </div>

      {/* Score bar */}
      <div style={{ height: 6, borderRadius: 10, background: 'rgba(255,255,255,0.05)', marginBottom: 16, overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          borderRadius: 10,
          width: `${score}%`,
          background: scoreColor(score),
          transition: 'width 1s cubic-bezier(0.16, 1, 0.3, 1)',
          boxShadow: `0 0 10px ${scoreColor(score)}50`
        }} />
      </div>

      <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>{reason}</p>
    </div>
  );

  return (
    <div className="page-container animate-in">
      <div className="page-header">
        <h1>Risk Intelligence</h1>
        <p>Advanced five-Cs credit framework with explainable neural insights</p>
      </div>

      {/* Selector */}
      <div className="card card-glass" style={{ marginBottom: 32, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 300 }}>
          <select className="input" style={{ height: 48 }} value={selectedId}
            onChange={e => { setSelectedId(e.target.value); setRisk(null); }}>
            <option value="">Select company profile...</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <button className="btn-primary" onClick={runScoring} disabled={!selectedId || scoring} style={{ height: 48, padding: '0 24px' }}>
          {scoring ? <><Loader2 size={18} className="animate-spin" /> Computing Vectors...</> : <><Play size={18} /> Run Risk Engine</>}
        </button>
      </div>

      {risk && (
        <div className="animate-in">
          {/* Overall Score + Radar */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
            gap: 24,
            marginBottom: 32
          }}>
            {/* Score Card */}
            <div className="card" style={{
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '40px'
            }}>
              <div style={{ position: 'relative', marginBottom: 24 }}>
                <div style={{
                  width: 160, height: 160, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: `conic-gradient(${scoreColor(risk.overallScore)} ${risk.overallScore * 3.6}deg, rgba(255,255,255,0.05) 0deg)`,
                  boxShadow: `0 0 40px ${scoreColor(risk.overallScore)}15`,
                  position: 'relative',
                  transform: 'rotate(-90deg)'
                }}>
                  {/* Internal Ring */}
                  <div style={{
                    width: 130, height: 130, borderRadius: '50%', background: 'var(--bg-card)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column',
                    transform: 'rotate(90deg)',
                    boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)'
                  }}>
                    <span style={{ fontSize: 48, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{risk.overallScore}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 700, marginTop: 4, letterSpacing: '1px' }}>INDEX</span>
                  </div>
                </div>
              </div>

              <div style={{
                padding: '6px 20px',
                borderRadius: 99,
                background: `${scoreColor(risk.overallScore)}10`,
                border: `1px solid ${scoreColor(risk.overallScore)}20`,
                color: scoreColor(risk.overallScore),
                fontSize: 14,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '1px'
              }}>
                {risk.riskLevel} RATING
              </div>
            </div>

            {/* Radar Chart */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Metric Breakdown</h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Comparison to Benchmarks</div>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.08)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-secondary)', fontSize: 12, fontWeight: 500 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="var(--accent)"
                    fill="var(--accent)"
                    fillOpacity={0.1}
                    strokeWidth={3}
                    animationDuration={1500}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      borderRadius: 12
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Five Cs Detail */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 20,
            marginBottom: 32
          }}>
            <CCard title="🏛️ Character" score={risk.characterScore} reason={risk.characterReason} />
            <CCard title="📈 Capacity" score={risk.capacityScore} reason={risk.capacityReason} />
            <CCard title="💰 Capital" score={risk.capitalScore} reason={risk.capitalReason} />
            <CCard title="🔒 Collateral" score={risk.collateralScore} reason={risk.collateralReason} />
            <CCard title="🌍 Conditions" score={risk.conditionsScore} reason={risk.conditionsReason} />
          </div>

          {/* Red Flags */}
          <div className="card" style={{ marginBottom: 32 }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={20} color="var(--warning)" /> Critical Anomalies Detected
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {risk.redFlags?.map((flag, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  padding: '16px 20px', borderRadius: 12,
                  background: flag.severity === 'high' ? 'rgba(239,68,68,0.05)' : flag.severity === 'medium' ? 'rgba(245,158,11,0.05)' : 'rgba(16,185,129,0.05)',
                  border: `1px solid ${flag.severity === 'high' ? 'rgba(239,68,68,0.1)' : flag.severity === 'medium' ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)'}`,
                }}>
                  <div className={`badge ${flag.severity === 'high' ? 'badge-danger' : flag.severity === 'medium' ? 'badge-warning' : 'badge-success'}`}>
                    {flag.severity}
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{flag.flag}</span>
                </div>
              ))}
              {(!risk.redFlags || risk.redFlags.length === 0) && (
                <div style={{ color: 'var(--text-muted)', fontSize: 14, textAlign: 'center', padding: '20px' }}>
                  No significant red flags identified in this assessment.
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <button className="btn-primary" onClick={() => router.push(`/cam?id=${selectedId}`)} style={{ padding: '0 24px', height: 48 }}>
              Generate Audit-Ready CAM →
            </button>
            <button className="btn-secondary" onClick={() => router.push(`/chat?id=${selectedId}`)} style={{ padding: '0 24px', height: 48 }}>
              Ask AI Deep Context
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RiskPage() {
  return (
    <React.Suspense fallback={<div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><Loader2 className="spinner" /></div>}>
      <RiskContent />
    </React.Suspense>
  );
}
