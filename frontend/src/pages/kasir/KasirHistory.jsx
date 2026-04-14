import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast, formatRupiah, formatDate } from '../../lib/utils';
import { History, Eye, X, RotateCcw } from 'lucide-react';

export default function KasirHistory() {
    const { addToast, ToastContainer } = useToast();
    const [transactions, setTransactions] = useState([]);
    const [detail, setDetail] = useState(null);
    const [refundModal, setRefundModal] = useState(null);
    const [refundReason, setRefundReason] = useState('');

    const loadData = async () => {
        try {
            const res = await api.get('/transactions/today');
            setTransactions(res.data);
        } catch { addToast('Gagal load data', 'error'); }
    };

    useEffect(() => { loadData(); }, []);

    const viewDetail = async (id) => {
        try {
            const res = await api.get(`/transactions/${id}`);
            setDetail(res.data);
        } catch { addToast('Gagal load detail', 'error'); }
    };

    const requestRefund = async () => {
        if (!refundReason.trim()) return addToast('Alasan wajib diisi', 'warning');
        try {
            await api.put(`/transactions/${refundModal}/refund`, { reason: refundReason });
            addToast('Refund request berhasil dikirim', 'success');
            setRefundModal(null);
            setRefundReason('');
            loadData();
        } catch (err) {
            addToast(err.response?.data?.error || 'Gagal', 'error');
        }
    };

    const statusBadge = (status) => {
        const map = { completed: 'badge-success', refunded: 'badge-danger', pending_refund: 'badge-warning' };
        return <span className={`badge ${map[status] || 'badge-neutral'}`}>{status}</span>;
    };

    return (
        <>
            <ToastContainer />
            <div className="page-header">
                <div>
                    <h2>Riwayat Hari Ini</h2>
                    <p>{transactions.length} transaksi</p>
                </div>
                <button className="btn btn-outline" onClick={loadData}><RotateCcw size={14} /> Refresh</button>
            </div>
            <div className="page-body">
                <div className="card">
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Invoice</th>
                                    <th>Pelanggan</th>
                                    <th>Waktu</th>
                                    <th>Total</th>
                                    <th>Metode</th>
                                    <th>Status</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map(t => (
                                    <tr key={t.id}>
                                        <td className="font-mono" style={{ fontSize: '0.75rem' }}>{t.invoice_number}</td>
                                        <td style={{ fontWeight: 600 }}>{t.customer_name}</td>
                                        <td>{formatDate(t.created_at)}</td>
                                        <td style={{ fontWeight: 700 }}>{formatRupiah(t.total_amount)}</td>
                                        <td><span className="badge badge-info" style={{ textTransform: 'uppercase' }}>{t.payment_method}</span></td>
                                        <td>{statusBadge(t.status)}</td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 4 }}>
                                                <button className="btn btn-outline btn-xs" onClick={() => viewDetail(t.id)}><Eye size={12} /></button>
                                                {t.status === 'completed' && (
                                                    <button className="btn btn-danger btn-xs" onClick={() => setRefundModal(t.id)}>Refund</button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {transactions.length === 0 && (
                                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Belum ada transaksi hari ini</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Detail Modal */}
            {detail && (
                <div className="modal-overlay" onClick={() => setDetail(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{detail.transaction.invoice_number}</h3>
                            <button onClick={() => setDetail(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p style={{ fontSize: '0.9rem', fontWeight: 700, color: '#01311F', marginBottom: 4 }}>
                                Pelanggan: {detail.transaction.customer_name}
                            </p>
                            <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 16 }}>
                                {formatDate(detail.transaction.created_at)} • {detail.transaction.payment_method.toUpperCase()}
                            </p>
                            <table>
                                <thead><tr><th>Item</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead>
                                <tbody>
                                    {detail.items.map((item, i) => (
                                        <tr key={i}>
                                            <td>{item.menu_name}</td>
                                            <td>{item.qty}</td>
                                            <td>{formatRupiah(item.price)}</td>
                                            <td style={{ fontWeight: 700 }}>{formatRupiah(item.subtotal)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <div style={{ textAlign: 'right', marginTop: 12, fontSize: '1.1rem', fontWeight: 800 }}>
                                Total: {formatRupiah(detail.transaction.total_amount)}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Refund Request Modal */}
            {refundModal && (
                <div className="modal-overlay" onClick={() => setRefundModal(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Request Refund</h3>
                            <button onClick={() => setRefundModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Alasan Refund</label>
                                <textarea
                                    className="form-control"
                                    rows={3}
                                    value={refundReason}
                                    onChange={(e) => setRefundReason(e.target.value)}
                                    placeholder="Jelaskan alasan refund..."
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-outline" onClick={() => setRefundModal(null)}>Batal</button>
                            <button className="btn btn-danger" onClick={requestRefund}>Kirim Request</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
