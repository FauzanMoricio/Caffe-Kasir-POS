import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast, formatRupiah, formatDate } from '../../lib/utils';
import { Clock, DollarSign, X } from 'lucide-react';

export default function KasirShift() {
    const { addToast, ToastContainer } = useToast();
    const [activeShift, setActiveShift] = useState(null);
    const [openingCash, setOpeningCash] = useState('');
    const [closingCash, setClosingCash] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(true);
    const [showCloseModal, setShowCloseModal] = useState(false);

    const loadShift = async () => {
        try {
            const res = await api.get('/shifts/active');
            if (res.data) {
                // Ensure no decimals in active shift data
                res.data.opening_cash = Math.round(res.data.opening_cash);
                res.data.total_cash_sales = Math.round(res.data.total_cash_sales);
                res.data.total_non_cash_sales = Math.round(res.data.total_non_cash_sales);
            }
            setActiveShift(res.data);
        } catch { addToast('Gagal load shift', 'error'); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadShift(); }, []);

    const handleOpenShift = async () => {
        if (!openingCash || parseFloat(openingCash) < 0) return addToast('Masukkan modal awal', 'warning');
        try {
            const res = await api.post('/shifts/open', { opening_cash: parseFloat(openingCash) });
            setActiveShift(res.data);
            setOpeningCash('');
            addToast('Shift dibuka! ✅', 'success');
        } catch (err) {
            addToast(err.response?.data?.error || 'Gagal buka shift', 'error');
            if (err.response?.data?.shift) setActiveShift(err.response.data.shift);
        }
    };

    const handleCloseShift = async () => {
        if (!closingCash || parseFloat(closingCash) < 0) return addToast('Masukkan jumlah uang di laci', 'warning');
        try {
            const res = await api.post('/shifts/close', { closing_cash: parseFloat(closingCash), notes });
            setActiveShift(null);
            setShowCloseModal(false);
            setClosingCash('');
            setNotes('');
            addToast('Shift ditutup! ✅', 'success');
            // Show summary
            const diff = parseFloat(res.data.difference);
            if (diff !== 0) {
                addToast(`⚠️ Selisih: ${formatRupiah(diff)}`, diff > 0 ? 'warning' : 'error');
            }
        } catch (err) {
            addToast(err.response?.data?.error || 'Gagal tutup shift', 'error');
        }
    };

    if (loading) return <div className="page-body"><p>Loading...</p></div>;

    const expectedCash = activeShift ? parseFloat(activeShift.opening_cash) + parseFloat(activeShift.total_cash_sales) : 0;

    return (
        <>
            <ToastContainer />
            <div className="page-header">
                <div>
                    <h2>Shift Management</h2>
                    <p>{activeShift ? 'Shift aktif' : 'Belum ada shift aktif'}</p>
                </div>
            </div>
            <div className="page-body">
                {!activeShift ? (
                    <div className="card" style={{ maxWidth: 480 }}>
                        <div className="card-header"><h3>🟢 Buka Shift Baru</h3></div>
                        <div className="card-body">
                            <div className="form-group">
                                <label>Modal Awal (Rp)</label>
                                <input
                                    type="number"
                                    className="form-control"
                                    value={openingCash}
                                    onChange={(e) => setOpeningCash(e.target.value)}
                                    placeholder="0"
                                />
                            </div>
                            <button className="btn btn-primary btn-lg" onClick={handleOpenShift} style={{ width: '100%', justifyContent: 'center' }}>
                                <Clock size={18} /> Buka Shift
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="stats-grid" style={{ maxWidth: 800 }}>
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: '#dbeafe' }}><Clock size={20} color="#3b82f6" /></div>
                                <div className="stat-value">{formatDate(activeShift.opened_at)}</div>
                                <div className="stat-label">Shift Dibuka</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: '#dcfce7' }}><DollarSign size={20} color="#10b981" /></div>
                                <div className="stat-value">{formatRupiah(activeShift.opening_cash)}</div>
                                <div className="stat-label">Modal Awal</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: '#fef3c7' }}><DollarSign size={20} color="#f59e0b" /></div>
                                <div className="stat-value">{formatRupiah(activeShift.total_cash_sales)}</div>
                                <div className="stat-label">Penjualan Cash</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: '#e0e7ff' }}><DollarSign size={20} color="#6366f1" /></div>
                                <div className="stat-value">{formatRupiah(activeShift.total_non_cash_sales)}</div>
                                <div className="stat-label">Non-Cash</div>
                            </div>
                        </div>

                        <div className="card" style={{ maxWidth: 480 }}>
                            <div className="card-body" style={{ textAlign: 'center' }}>
                                <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: 8 }}>
                                    Expected Cash di Laci:
                                </p>
                                <p style={{ fontSize: '1.8rem', fontWeight: 800 }}>{formatRupiah(expectedCash)}</p>
                                <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: 20 }}>
                                    Modal {formatRupiah(activeShift.opening_cash)} + Cash Sales {formatRupiah(activeShift.total_cash_sales)}
                                </p>
                                <button className="btn btn-danger btn-lg" onClick={() => setShowCloseModal(true)} style={{ width: '100%', justifyContent: 'center' }}>
                                    🔴 Tutup Shift
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {showCloseModal && (
                <div className="modal-overlay" onClick={() => setShowCloseModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Tutup Shift</h3>
                            <button onClick={() => setShowCloseModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: 16 }}>
                                Expected: <strong>{formatRupiah(expectedCash)}</strong>
                            </p>
                            <div className="form-group">
                                <label>Jumlah Uang di Laci (Rp)</label>
                                <input
                                    type="number"
                                    className="form-control"
                                    value={closingCash}
                                    onChange={(e) => setClosingCash(e.target.value)}
                                    placeholder="0"
                                />
                            </div>
                            <div className="form-group">
                                <label>Catatan (opsional)</label>
                                <textarea className="form-control" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Catatan shift..." />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-outline" onClick={() => setShowCloseModal(false)}>Batal</button>
                            <button className="btn btn-danger" onClick={handleCloseShift}>Tutup Shift</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
