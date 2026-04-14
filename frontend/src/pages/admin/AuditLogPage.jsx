import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast, formatDate } from '../../lib/utils';
import { Activity, RotateCcw, Trash2, AlertTriangle, X } from 'lucide-react';

const actionColors = {
    LOGIN: 'badge-info', CREATE_USER: 'badge-success', UPDATE_USER: 'badge-warning', DELETE_USER: 'badge-danger',
    CREATE_CATEGORY: 'badge-success', UPDATE_CATEGORY: 'badge-warning', DELETE_CATEGORY: 'badge-danger',
    CREATE_MENU: 'badge-success', UPDATE_MENU: 'badge-warning', DELETE_MENU: 'badge-danger', UPDATE_PRICE: 'badge-warning',
    REQUEST_REFUND: 'badge-warning', APPROVE_REFUND: 'badge-success', REJECT_REFUND: 'badge-danger',
    OPEN_SHIFT: 'badge-info', CLOSE_SHIFT: 'badge-neutral', UPDATE_SHIFT: 'badge-warning'
};

export default function AuditLogPage() {
    const { addToast, ToastContainer } = useToast();
    const [data, setData] = useState({ logs: [], total: 0, page: 1, totalPages: 1 });
    const [page, setPage] = useState(1);

    // Reset State
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [resetInput, setResetInput] = useState('');

    const loadData = async (p = page) => {
        try { const res = await api.get(`/admin/audit-logs?page=${p}&limit=30`); setData(res.data); }
        catch { addToast('Gagal memuat log audit', 'error'); }
    };

    const handleResetData = async () => {
        if (resetInput !== 'HAPUS') return addToast('Konfirmasi tidak valid', 'error');
        try {
            await api.delete('/admin/reset-database?type=audit_logs');
            addToast('Seluruh log audit berhasil dihapus!', 'success');
            setShowResetConfirm(false);
            setResetInput('');
            loadData(1);
        } catch (err) {
            addToast(err.response?.data?.error || 'Gagal mereset data', 'error');
        }
    };

    useEffect(() => { loadData(page); }, [page]);

    return (
        <>
            <ToastContainer />
            <div className="page-header">
                <div>
                    <h2 style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Activity size={28} color="#01311F" /> Audit Keamanan</h2>
                    <p>Log operasional lengkap untuk aktivitas sistem ({data.total} catatan)</p>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                    <button className="btn btn-outline" onClick={() => loadData(page)}><RotateCcw size={14} /> Segarkan</button>
                    <button className="btn btn-outline" style={{ color: '#991b1b', borderColor: '#991b1b' }} onClick={() => setShowResetConfirm(true)}>
                        <Trash2 size={14} /> Hapus Riwayat
                    </button>
                </div>
            </div>
            <div className="page-body">
                <div className="card"><div className="table-container">
                    <table>
                        <thead><tr><th>Waktu (WIB)</th><th>Agen Otoritas</th><th>Tipe Aksi</th><th>Referensi Entitas</th><th>Detail Operasional</th></tr></thead>
                        <tbody>
                            {data.logs.map(log => (
                                <tr key={log.id}>
                                    <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap', color: '#64748b', fontWeight: 600 }}>{formatDate(log.created_at)}</td>
                                    <td style={{ fontWeight: 800, color: '#01311F' }}>{log.user_name || 'System'}</td>
                                    <td><span className={`badge ${actionColors[log.action] || 'badge-neutral'}`} style={{ fontWeight: 800 }}>{log.action}</span></td>
                                    <td className="font-mono" style={{ fontSize: '0.75rem', color: '#4a6b5d', fontWeight: 700 }}>{log.entity_type} #{log.entity_id}</td>
                                    <td style={{ fontSize: '0.825rem', fontWeight: 500, color: '#01311F' }}>{log.description}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div></div>
                {data.totalPages > 1 && (
                    <div className="pagination" style={{ marginTop: 24, display: 'flex', justifyContent: 'center', gap: 12 }}>
                        <button className="btn btn-outline btn-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
                        <span style={{ fontWeight: 700, color: '#01311F', fontSize: '0.9rem', alignSelf: 'center' }}>Halaman {page} dari {data.totalPages}</span>
                        <button className="btn btn-outline btn-xs" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Berikutnya</button>
                    </div>
                )}
            </div>

            {/* Reset Confirmation */}
            {showResetConfirm && (
                <div className="modal-overlay" onClick={() => setShowResetConfirm(false)}>
                    <div className="modal" style={{ maxWidth: 450 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <AlertTriangle size={24} color="#991b1b" />
                                <h3>Konfirmasi Hapus Log Audit</h3>
                            </div>
                            <button onClick={() => { setShowResetConfirm(false); setResetInput(''); }} style={{ background: 'none', border: 'none' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p style={{ marginBottom: 16, color: '#4a5568', fontWeight: 600 }}>
                                Tindakan ini akan menghapus <strong style={{ color: '#991b1b' }}>SELURUH</strong> catatan aktivitas sistem secara permanen.
                                <br /><br />
                                Data yang sudah dihapus tidak dapat dikembalikan.
                            </p>
                            <div className="form-group">
                                <label style={{ fontSize: '0.85rem', fontWeight: 800, color: '#01311F', marginBottom: 10, display: 'block' }}>
                                    Ketik <span style={{ color: '#991b1b' }}>"HAPUS"</span> untuk mengonfirmasi:
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="HAPUS"
                                    value={resetInput}
                                    onChange={e => setResetInput(e.target.value)}
                                    style={{ textAlign: 'center', fontSize: '1.2rem', letterSpacing: '0.2em', fontWeight: 900 }}
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-outline" onClick={() => { setShowResetConfirm(false); setResetInput(''); }}>Batal</button>
                            <button
                                className="btn btn-primary"
                                style={{ background: resetInput === 'HAPUS' ? '#991b1b' : '#cbd5e1', cursor: resetInput === 'HAPUS' ? 'pointer' : 'not-allowed' }}
                                disabled={resetInput !== 'HAPUS'}
                                onClick={handleResetData}
                            >
                                Ya, Hapus Semua Log
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
