'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { camAPI, documentAPI } from '@/lib/api';
import { Company, CAMReport } from '@/types';
import { FileText, Download, Loader2, Play, CheckCircle } from 'lucide-react';

function CAMContent() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const companyId = searchParams.get('id');

  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedId, setSelectedId] = useState(companyId || '');
  const [reports, setReports] = useState<CAMReport[]>([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => { if (!isLoading && !user) router.replace('/login'); }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      documentAPI.list().then(res => setCompanies(res.data)).catch(() => { });
    }
  }, [user]);

  useEffect(() => {
    if (selectedId) {
      camAPI.list(selectedId).then(res => setReports(res.data)).catch(() => { });
    }
  }, [selectedId]);

  const generateReport = async () => {
    if (!selectedId) return;
    setGenerating(true);
    try {
      const res = await camAPI.generate(selectedId);
      setReports(prev => [res.data.report, ...prev]);
    } catch (err) { console.error(err); }
    finally { setGenerating(false); }
  };

  const downloadReport = async (reportId: string, filename: string) => {
    try {
      const res = await camAPI.download(reportId);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) { console.error(err); }
  };

  if (isLoading || !user) return null;

  return (
    <div className="page-container animate-in">
      <div className="page-header">
        <h1>CAM Orchestrator</h1>
        <p>Generate audit-ready Credit Appraisal Memorandums using synthesized intelligence</p>
      </div>

      {/* Selector */}
      <div className="card card-glass" style={{ marginBottom: 32, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 300 }}>
          <select className="input" style={{ height: 48 }} value={selectedId}
            onChange={e => { setSelectedId(e.target.value); setReports([]); }}>
            <option value="">Select target company profile...</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <button className="btn-primary" onClick={generateReport} disabled={!selectedId || generating} style={{ height: 48, padding: '0 24px' }}>
          {generating ? <><Loader2 size={18} className="animate-spin" /> Synthesizing PDF...</> : <><Play size={18} /> Compile CAM Report</>}
        </button>
      </div>

      {/* Info Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 20,
        marginBottom: 32
      }}>
        {[
          { title: 'Corporate Intelligence', desc: 'Full profile extraction, sector classification, and regulatory identification.' },
          { title: 'Fiscal Deep-Dive', desc: 'Multi-year financial ratio analysis, liquidity tracking, and leverage metrics.' },
          { title: 'Risk Probability', desc: 'Detailed 5Cs scoring breakdown with neural logic and anomaly detection.' },
        ].map(item => (
          <div key={item.title} className="card card-glass" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: 'rgba(16,185,129,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <CheckCircle size={18} color="var(--success)" />
              </div>
              <span style={{ fontWeight: 700, fontSize: 15, color: '#fff' }}>{item.title}</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Generated Reports */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Compiled Document Library</h3>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Historical PDF Artefacts</div>
        </div>

        {reports.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>
            <FileText size={56} style={{ marginBottom: 20, opacity: 0.1 }} />
            <p style={{ fontSize: 15 }}>No CAM reports found in the current archival stream.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {reports.map(r => (
              <div key={r.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 20px', borderRadius: 12,
                background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border)',
                transition: 'all 0.2s ease',
                cursor: 'default'
              }} className="table-row-hover">
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 10,
                    background: 'rgba(99,102,241,0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <FileText size={22} color="var(--accent)" />
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 2 }}>{r.filename}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
                      Generated on {new Date(r.generatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </div>
                  </div>
                </div>
                <button className="btn-secondary" onClick={() => downloadReport(r.id, r.filename)}
                  style={{ height: 38, padding: '0 16px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, borderRadius: 10 }}>
                  <Download size={16} /> Download <span className="hide-mobile">Report</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CAMPage() {
  return (
    <React.Suspense fallback={<div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><Loader2 className="spinner" /></div>}>
      <CAMContent />
    </React.Suspense>
  );
}
