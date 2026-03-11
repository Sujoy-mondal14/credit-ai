'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { analysisAPI, documentAPI } from '@/lib/api';
import { Company, FinancialData, ResearchData } from '@/types';
import {
  Search, Newspaper, Users, TrendingUp, Scale, Play,
  CheckCircle, Loader2, PieChart, Briefcase, AlertTriangle, Shield
} from 'lucide-react';

function AnalysisContent() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const companyId = searchParams.get('id');

  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedId, setSelectedId] = useState(companyId || '');
  const [financialData, setFinancialData] = useState<FinancialData | null>(null);
  const [researchData, setResearchData] = useState<ResearchData | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analyzed, setAnalyzed] = useState(false);

  useEffect(() => { if (!isLoading && !user) router.replace('/login'); }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      documentAPI.list().then(res => {
        setCompanies(res.data);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [user]);

  useEffect(() => {
    if (selectedId) {
      analysisAPI.results(selectedId).then(res => {
        if (res.data.financialData) {
          setFinancialData(res.data.financialData);
          setResearchData(res.data.researchData);
          setAnalyzed(true);
        }
      }).catch(() => { });
    }
  }, [selectedId]);

  const runAnalysis = async () => {
    if (!selectedId) return;
    setAnalyzing(true);
    try {
      const res = await analysisAPI.analyze(selectedId);
      setFinancialData(res.data.financialData);
      setResearchData(res.data.researchData);
      setAnalyzed(true);
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  if (isLoading || !user) return null;

  // Parse shareholding JSON safely
  const parseShareholding = (sh: string | undefined) => {
    if (!sh || sh === '{}') return null;
    try {
      return JSON.parse(sh);
    } catch { return null; }
  };

  const MetricCard = ({ label, value, prefix = '' }: { label: string; value: number | string | undefined; prefix?: string }) => (
    <div className="card card-glass" style={{
      padding: '20px',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      minHeight: 110,
    }}>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 800, color: '#fff' }}>
        {prefix}{value ?? '—'}
      </div>
    </div>
  );

  const shareholding = financialData ? parseShareholding(financialData.shareholding) : null;

  return (
    <div className="page-container animate-in">
      <div className="page-header">
        <h1>Company Analysis</h1>
        <p>AI-driven financial extraction and deep-web research</p>
      </div>

      {/* Company Selector */}
      <div className="card card-glass" style={{ marginBottom: 32, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 300 }}>
          <select className="input" style={{ height: 48 }} value={selectedId}
            onChange={e => { setSelectedId(e.target.value); setAnalyzed(false); setFinancialData(null); setResearchData(null); }}>
            <option value="">Select a company from profile...</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name} ({c.documents?.length || 0} Documents)</option>)}
          </select>
        </div>

        <button className="btn-primary" onClick={runAnalysis} disabled={!selectedId || analyzing} style={{ height: 48, padding: '0 24px' }}>
          {analyzing ? <><Loader2 size={18} className="animate-spin" /> Synthesizing Data...</> : <><Play size={18} /> Initiate Analysis</>}
        </button>

        {analyzed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--success)', background: 'rgba(16,185,129,0.1)', padding: '8px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>
            <CheckCircle size={18} /> Data Synchronized
          </div>
        )}
      </div>

      {analyzed && financialData && (
        <div className="animate-in">
          {/* Financial Metrics */}
          <div className="card" style={{ marginBottom: 32 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
                <TrendingUp size={20} color="var(--accent)" /> Financial Performance (₹ Crores)
              </h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Extracted from Balance Sheet & P&L</div>
            </div>

            <div className="grid-cards">
              <MetricCard label="Annual Revenue" value={financialData.revenue} prefix="₹" />
              <MetricCard label="Net Profit" value={financialData.netProfit} prefix="₹" />
              <MetricCard label="Asset Base" value={financialData.totalAssets} prefix="₹" />
              <MetricCard label="Total Debt" value={financialData.totalLiabilities} prefix="₹" />
              <MetricCard label="Shareholder Equity" value={financialData.equity} prefix="₹" />
              <MetricCard label="Operating Cashflow" value={financialData.cashFlow} prefix="₹" />
              <MetricCard label="Rev Growth (YoY)" value={`${financialData.revenueGrowth}%`} />
              <MetricCard label="LT Borrowings" value={financialData.longTermDebt} prefix="₹" />
            </div>
          </div>

          {/* Directors, Shareholding & Litigation */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
            gap: 24,
            marginBottom: 32
          }}>
            <div className="card card-glass">
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Users size={20} color="var(--accent)" /> Board of Directors
              </h3>
              <div style={{
                padding: '16px',
                background: 'rgba(255,255,255,0.02)',
                borderRadius: 12,
                fontSize: 14,
                color: 'var(--text-secondary)',
                lineHeight: 1.7,
                border: '1px solid var(--border)'
              }}>
                {financialData.directors || 'No director data found in uploaded logs.'}
              </div>
            </div>

            <div className="card card-glass">
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Scale size={20} color="var(--accent)" /> Litigation Tracking
              </h3>
              <div style={{
                padding: '16px',
                background: 'rgba(239, 68, 68, 0.03)',
                borderRadius: 12,
                fontSize: 14,
                color: 'var(--text-secondary)',
                lineHeight: 1.7,
                border: '1px solid rgba(239, 68, 68, 0.1)'
              }}>
                {financialData.litigationMentions || 'Zero litigation mentions detected in current context.'}
              </div>
            </div>
          </div>

          {/* Shareholding Card */}
          {shareholding && (
            <div className="card" style={{ marginBottom: 32 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <PieChart size={20} color="var(--accent)" /> Equity Structure
              </h3>
              <div className="grid-cards">
                {Object.entries(shareholding).map(([key, value]) => (
                  <div key={key} style={{
                    padding: '20px',
                    borderRadius: 14,
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    textAlign: 'center',
                    boxShadow: 'inset 0 0 15px rgba(0,0,0,0.2)'
                  }}>
                    <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent)', marginBottom: 4 }}>{String(value)}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{key}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Research Data */}
          {researchData && (
            <>
              {/* Promoter Background */}
              {researchData.promoterBackground && (
                <div className="card" style={{ marginBottom: 24 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Briefcase size={18} color="var(--accent)" /> Promoter Background
                  </h3>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16 }}>
                    {researchData.promoterBackground.summary}
                  </p>
                  {researchData.promoterBackground.cibilScore && (
                    <div style={{ marginBottom: 16 }}>
                      <span style={{
                        padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                        background: researchData.promoterBackground.cibilScore >= 750 ? 'rgba(34,197,94,0.15)' : 'rgba(245,158,11,0.15)',
                        color: researchData.promoterBackground.cibilScore >= 750 ? '#22c55e' : '#f59e0b',
                        border: `1px solid ${researchData.promoterBackground.cibilScore >= 750 ? 'rgba(34,197,94,0.3)' : 'rgba(245,158,11,0.3)'}`,
                      }}>
                        CIBIL Score: {researchData.promoterBackground.cibilScore}
                      </span>
                    </div>
                  )}
                  {researchData.promoterBackground.keyPersons && researchData.promoterBackground.keyPersons.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
                      {researchData.promoterBackground.keyPersons.map((person, i) => (
                        <div key={i} style={{
                          padding: '12px 16px', borderRadius: 8, background: 'var(--bg-secondary)',
                          border: '1px solid var(--border)',
                        }}>
                          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{person.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--accent)', marginBottom: 6 }}>{person.designation}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{person.experience}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{person.education}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* News */}
              <div className="card" style={{ marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Newspaper size={18} color="var(--accent)" /> Company News & Research
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {researchData.companyNews?.map((news, i) => (
                    <div key={i} style={{
                      padding: '12px 16px', borderRadius: 8,
                      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 14, fontWeight: 600 }}>{news.title}</span>
                        <span className={`badge ${news.sentiment === 'positive' ? 'badge-success' : news.sentiment === 'negative' ? 'badge-danger' : 'badge-info'}`}>
                          {news.sentiment}
                        </span>
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 4px' }}>{news.summary}</p>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{news.source} • {news.date}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sector Trends */}
              <div className="card" style={{ marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Search size={18} color="var(--accent)" /> Sector Analysis
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Outlook</div>
                    <div style={{ fontSize: 15, fontWeight: 600 }}>{researchData.sectorTrends?.outlook}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{researchData.sectorTrends?.growthRate}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Key Drivers</div>
                    {researchData.sectorTrends?.keyDrivers?.map((d, i) => (
                      <div key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '2px 0' }}>• {d}</div>
                    ))}
                  </div>
                </div>
                {researchData.sectorTrends?.risks && researchData.sectorTrends.risks.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Risks</div>
                    {researchData.sectorTrends.risks.map((r, i) => (
                      <div key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '2px 0' }}>⚠️ {r}</div>
                    ))}
                  </div>
                )}
                {researchData.sectorTrends?.peerComparison && (
                  <div style={{ marginTop: 16, padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Peer Comparison</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{researchData.sectorTrends.peerComparison}</div>
                  </div>
                )}
              </div>

              {/* Legal Cases */}
              {researchData.legalCases && researchData.legalCases.length > 0 && (
                <div className="card" style={{ marginBottom: 24 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Shield size={18} color="var(--accent)" /> Legal Cases
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {researchData.legalCases.map((lc, i) => (
                      <div key={i} style={{
                        padding: '12px 16px', borderRadius: 8, background: 'var(--bg-secondary)',
                        border: '1px solid var(--border)',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontSize: 14, fontWeight: 600 }}>{lc.caseType} — {lc.court}</span>
                          <span className={`badge ${lc.risk === 'None' || lc.risk === 'Low' ? 'badge-success' : lc.risk === 'Medium' ? 'badge-warning' : 'badge-danger'}`}>
                            {lc.risk} Risk
                          </span>
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>
                          Amount: {lc.amount} | Status: {lc.status}
                        </div>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>{lc.details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn-primary" onClick={() => router.push(`/risk?id=${selectedId}`)}>
              Proceed to Risk Assessment →
            </button>
            <button className="btn-secondary" onClick={() => router.push(`/chat?id=${selectedId}`)}>
              Ask AI About This Company
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AnalysisPage() {
  return (
    <React.Suspense fallback={<div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><Loader2 className="spinner" /></div>}>
      <AnalysisContent />
    </React.Suspense>
  );
}
