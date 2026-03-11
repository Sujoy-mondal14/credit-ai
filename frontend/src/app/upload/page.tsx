'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { documentAPI } from '@/lib/api';
import { Upload, FileText, X, CheckCircle, AlertCircle } from 'lucide-react';

export default function UploadPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [companyName, setCompanyName] = useState('');
  const [category, setCategory] = useState('annual_report');
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string; companyId?: string } | null>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => { if (!isLoading && !user) router.replace('/login'); }, [user, isLoading, router]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = Array.from(e.dataTransfer.files);
    setFiles(prev => [...prev, ...dropped]);
  }, []);

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (!files.length || !companyName.trim()) return;
    setUploading(true);
    setResult(null);

    const formData = new FormData();
    formData.append('companyName', companyName);
    formData.append('category', category);
    files.forEach(f => formData.append('files', f));

    try {
      const res = await documentAPI.upload(formData);
      setResult({ success: true, message: res.data.message, companyId: res.data.company.id });
      setFiles([]);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setResult({ success: false, message: error.response?.data?.error || 'Upload failed' });
    } finally {
      setUploading(false);
    }
  };

  const fileIcon = (type: string) => {
    if (type.includes('pdf')) return '📄';
    if (type.includes('spreadsheet') || type.includes('excel')) return '📊';
    if (type.includes('image')) return '🖼️';
    return '📎';
  };

  if (isLoading || !user) return null;

  return (
    <div className="page-container animate-in">
      <div className="page-header">
        <h1>Ingestion Hub</h1>
        <p>Onboard corporate identities and synchronize financial datasets for AI synthesis</p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: 32
      }}>
        {/* Configuration Area */}
        <div className="animate-in" style={{ animationDelay: '0.1s' }}>
          {/* Identity Parameters */}
          <div className="card card-glass" style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 20px', color: '#fff' }}>Entity Parameters</h3>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Corporate Name</label>
              <input className="input" style={{ height: 48 }} value={companyName} onChange={e => setCompanyName(e.target.value)}
                placeholder="e.g., Quantum Dynamics Corp." />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Dataset Classification</label>
              <select className="input" style={{ height: 48 }} value={category} onChange={e => setCategory(e.target.value)}>
                <option value="annual_report">Consolidated Annual Report</option>
                <option value="gst_returns">GST Compliance Filings</option>
                <option value="bank_statement">Institutional Bank Statement</option>
                <option value="balance_sheet">Corporate Balance Sheet</option>
                <option value="profit_loss">P&L Performance Summary</option>
                <option value="legal_document">Regulatory & Legal Archives</option>
                <option value="other">Ancillary Documentation</option>
              </select>
            </div>
          </div>

          {/* Drop Zone */}
          <div className="card card-glass"
            onDrop={handleDrop}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            style={{
              border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border)'}`,
              textAlign: 'center', padding: '60px 40px', cursor: 'pointer',
              background: dragOver ? 'var(--accent-glow)' : 'rgba(255,255,255,0.01)',
              transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              borderRadius: 20,
              boxShadow: dragOver ? '0 0 30px var(--accent-glow)' : 'none'
            }}
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <div style={{
              width: 80, height: 80, borderRadius: '50%',
              background: 'rgba(99,102,241,0.05)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 24px',
              border: '1px solid var(--border)'
            }}>
              <Upload size={32} color="var(--accent)" />
            </div>
            <p style={{ fontSize: 17, fontWeight: 700, margin: '0 0 8px', color: '#fff' }}>Deploy Data Stream</p>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, maxWidth: 280, marginInline: 'auto' }}>
              Drag & drop consolidated archives or
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}> browse local files</span>
            </p>
            <div style={{ marginTop: 24, fontSize: 12, color: 'var(--text-muted)', display: 'flex', justifyContent: 'center', gap: 12 }}>
              <span>PDF</span><span>•</span><span>Excel</span><span>•</span><span>CSV</span><span>•</span><span>Max 50MB</span>
            </div>
            <input id="file-input" type="file" multiple
              accept=".pdf,.xlsx,.xls,.png,.jpg,.jpeg,.csv"
              onChange={e => setFiles(prev => [...prev, ...Array.from(e.target.files || [])])}
              style={{ display: 'none' }} />
          </div>
        </div>

        {/* Transmission Registry & Actions */}
        <div className="animate-in" style={{ animationDelay: '0.2s' }}>
          <div className="card" style={{ minHeight: 500, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#fff' }}>
                Pending Transmission ({files.length})
              </h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Security Encrypted Link</div>
            </div>

            <div style={{ flex: 1 }}>
              {files.length === 0 ? (
                <div style={{ padding: '80px 40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <FileText size={56} style={{ marginBottom: 20, opacity: 0.1 }} />
                  <p style={{ fontSize: 15 }}>No datasets queued for ingestion.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {files.map((f, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      padding: '14px 16px', borderRadius: 12,
                      background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)',
                      transition: 'all 0.2s ease'
                    }} className="table-row-hover">
                      <div style={{
                        width: 40, height: 40, borderRadius: 10,
                        background: 'rgba(255,255,255,0.05)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 20
                      }}>
                        {fileIcon(f.type)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{(f.size / 1024 / 1024).toFixed(2)} MB</div>
                      </div>
                      <button onClick={() => removeFile(i)} style={{
                        background: 'rgba(239, 68, 68, 0.05)', border: 'none', color: 'var(--danger)',
                        cursor: 'pointer', padding: 8, borderRadius: 8,
                        transition: 'all 0.2s ease'
                      }}>
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Controls */}
            <div style={{ marginTop: 24, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
              <button className="btn-primary" onClick={handleUpload}
                disabled={uploading || !files.length || !companyName.trim()}
                style={{ width: '100%', height: 48, justifyContent: 'center', fontSize: 15 }}>
                {uploading ? (
                  <><div className="spinner" style={{ width: 18, height: 18, marginRight: 10 }} /> Synchronizing Data...</>
                ) : (
                  <>Initialise Batch Ingestion ({files.length})</>
                )}
              </button>

              {/* Status Indicator */}
              {result && (
                <div style={{
                  marginTop: 16, padding: '16px', borderRadius: 12,
                  background: result.success ? 'rgba(16,185,129,0.05)' : 'rgba(239,68,68,0.05)',
                  border: `1px solid ${result.success ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)'}`,
                  display: 'flex', alignItems: 'flex-start', gap: 12,
                  animation: 'fadeIn 0.4s ease'
                }}>
                  {result.success ? <CheckCircle size={20} color="var(--success)" style={{ marginTop: 2 }} /> : <AlertCircle size={20} color="var(--danger)" style={{ marginTop: 2 }} />}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: result.success ? 'var(--success)' : 'var(--danger)', marginBottom: 4 }}>
                      {result.success ? 'Ingestion Successful' : 'Transmission Interrupted'}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{result.message}</div>
                    {result.companyId && (
                      <button className="btn-secondary" onClick={() => router.push(`/analysis?id=${result.companyId}`)}
                        style={{ marginTop: 12, width: '100%', height: 38, fontSize: 13, fontWeight: 700, borderRadius: 10 }}>
                        View Extracted Insight Intelligence →
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
