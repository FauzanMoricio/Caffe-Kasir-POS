import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast, formatRupiah, formatDate } from '../../lib/utils';
import { Eye, X, Check, XCircle, FileText, Filter, Download, Trash2, AlertTriangle, ChevronDown, Upload } from 'lucide-react';

import * as XLSX from 'xlsx';

export default function TransactionsPage() {
    const { addToast, ToastContainer } = useToast();
    const [data, setData] = useState({ transactions: [], total: 0, page: 1, totalPages: 1 });
    const [detail, setDetail] = useState(null);
    const [page, setPage] = useState(1);

    // Reset Data State
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [resetInput, setResetInput] = useState('');
    const [showActions, setShowActions] = useState(false);

    // Filter State
    const [filterType, setFilterType] = useState('all'); // all, day, month, year
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    const getFilterParams = () => {
        let dateFrom = '';
        let dateTo = '';

        if (filterType === 'day') {
            dateFrom = selectedDate;
            dateTo = selectedDate;
        } else if (filterType === 'month') {
            const firstDay = new Date(selectedYear, selectedMonth - 1, 1);
            const lastDay = new Date(selectedYear, selectedMonth, 0);
            dateFrom = firstDay.toISOString().split('T')[0];
            dateTo = lastDay.toISOString().split('T')[0];
        } else if (filterType === 'year') {
            dateFrom = `${selectedYear}-01-01`;
            dateTo = `${selectedYear}-12-31`;
        }

        return { dateFrom, dateTo };
    };

    const loadData = async (p = page) => {
        try {
            const { dateFrom, dateTo } = getFilterParams();
            let url = `/transactions?page=${p}&limit=20`;
            if (dateFrom) url += `&date_from=${dateFrom}&date_to=${dateTo}`;

            const res = await api.get(url);
            setData(res.data);
        } catch { addToast('Gagal memuat data', 'error'); }
    };

    useEffect(() => { loadData(1); setPage(1); }, [filterType, selectedDate, selectedMonth, selectedYear]);
    useEffect(() => { loadData(page); }, [page]);

    const viewDetail = async (id) => {
        try { const res = await api.get(`/transactions/${id}`); setDetail(res.data); }
        catch { addToast('Gagal memuat detail', 'error'); }
    };

    const processRefund = async (id, action) => {
        try {
            await api.put(`/transactions/${id}/refund/process`, { action });
            addToast(`Refund ${action === 'approve' ? 'disetujui' : 'ditolak'}`, action === 'approve' ? 'success' : 'warning');
            loadData(); setDetail(null);
        } catch (err) { addToast(err.response?.data?.error || 'Gagal memproses refund', 'error'); }
    };

    const handleImportExcel = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (evt) => {
            try {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                if (data.length === 0) return addToast('File Excel kosong', 'warning');

                await api.post('/admin/import-transactions', { data });
                addToast(`${data.length} transaksi berhasil diimpor!`, 'success');
                loadData(1);
                setShowActions(false);
            } catch (err) {
                addToast(err.response?.data?.error || 'Gagal impor Excel', 'error');
            }
        };
        reader.readAsBinaryString(file);
    };

    const exportToExcel = async () => {
        try {
            const { dateFrom, dateTo } = getFilterParams();
            let url = `/transactions?export=true`;
            if (dateFrom) url += `&date_from=${dateFrom}&date_to=${dateTo}`;

            const res = await api.get(url);
            const transactions = res.data.transactions;

            if (transactions.length === 0) return addToast('Tidak ada data untuk diekspor', 'warning');

            // Prepare data for Excel
            const rows = transactions.map(t => ({
                'No. Invoice': t.invoice_number,
                'Host / Kasir': t.cashier_name,
                'Pelanggan': t.customer_name || '-',
                'Waktu': new Date(t.created_at).toLocaleString('id-ID'),
                'Total Akhir': Math.round(parseFloat(t.total_amount)),
                'Metode': t.payment_method.toUpperCase(),
                'Status': t.status === 'completed' ? 'Selesai' : (t.status === 'refunded' ? 'Direfund' : 'Menunggu Refund')
            }));

            const worksheet = XLSX.utils.json_to_sheet(rows);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Transaksi");

            // Fixed column widths
            const wscols = [
                { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 25 },
                { wch: 15 }, { wch: 15 }, { wch: 20 }
            ];
            worksheet['!cols'] = wscols;

            XLSX.writeFile(workbook, `transaksi_${filterType}_${new Date().getTime()}.xlsx`);
            addToast('Laporan Excel berhasil diunduh!', 'success');
            setShowActions(false);
        } catch (err) {
            addToast('Gagal ekspor Excel', 'error');
        }
    };

    const handleResetData = async () => {
        if (resetInput !== 'HAPUS') return addToast('Konfirmasi tidak valid', 'error');
        try {
            await api.delete('/admin/reset-database?type=transactions');
            addToast('Riwayat transaksi berhasil dihapus!', 'success');
            setShowResetConfirm(false);
            setResetInput('');
            loadData(1);
        } catch (err) {
            addToast(err.response?.data?.error || 'Gagal mereset data', 'error');
        }
    }

    const statusBadge = (s) => {
        const m = { completed: 'badge-success', refunded: 'badge-danger', pending_refund: 'badge-warning' };
        const labelMap = { completed: 'Selesai', refunded: 'Direfund', pending_refund: 'Menunggu Refund' };
        return <span className={`badge ${m[s] || 'badge-neutral'}`} style={{ fontWeight: 800 }}>{labelMap[s] || s}</span>;
    };

    return (
        <>
            <ToastContainer />
            <div className="page-header" style={{ marginBottom: 24 }}>
                <div>
                    <h2>Buku Besar & Arsip</h2>
                    <p>{data.total} total transaksi diproses</p>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{ position: 'relative' }}>
                        <button className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => setShowActions(!showActions)}>
                            <Download size={18} /> Aksi Excel <ChevronDown size={14} />
                        </button>
                        {showActions && (
                            <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 8, background: 'white', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0', zIndex: 100, minWidth: 180, overflow: 'hidden' }}>
                                <button onClick={exportToExcel} style={{ width: '100%', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#1e293b' }}>
                                    <Download size={16} /> Ekspor Excel
                                </button>
                                <label style={{ width: '100%', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#1e293b', borderTop: '1px solid #f1f5f9' }}>
                                    <Upload size={16} /> Impor Excel
                                    <input type="file" accept=".xlsx, .xls" onChange={handleImportExcel} style={{ display: 'none' }} />
                                </label>
                            </div>
                        )}
                    </div>
                    <button className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#991b1b', borderColor: '#991b1b' }} onClick={() => setShowResetConfirm(true)}>
                        <Trash2 size={18} /> Hapus Riwayat
                    </button>
                </div>
            </div>

            <div className="card" style={{ marginBottom: 24, padding: '16px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end' }}>
                    <div className="form-group" style={{ minWidth: 150 }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4a6b5d', marginBottom: 8, display: 'block' }}>Tipe Filter</label>
                        <select className="form-control" value={filterType} onChange={e => setFilterType(e.target.value)}>
                            <option value="all">Semua Waktu</option>
                            <option value="day">Per Hari</option>
                            <option value="month">Per Bulan</option>
                            <option value="year">Per Tahun</option>
                        </select>
                    </div>

                    {filterType === 'day' && (
                        <div className="form-group">
                            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4a6b5d', marginBottom: 8, display: 'block' }}>Pilih Tanggal</label>
                            <input type="date" className="form-control" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />
                        </div>
                    )}

                    {filterType === 'month' && (
                        <>
                            <div className="form-group">
                                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4a6b5d', marginBottom: 8, display: 'block' }}>Pilih Bulan</label>
                                <select className="form-control" value={selectedMonth} onChange={e => setSelectedMonth(parseInt(e.target.value))}>
                                    {['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'].map((m, i) => (
                                        <option key={i} value={i + 1}>{m}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4a6b5d', marginBottom: 8, display: 'block' }}>Tahun</label>
                                <input type="number" className="form-control" value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} placeholder="0" />
                            </div>
                        </>
                    )}

                    {filterType === 'year' && (
                        <div className="form-group">
                            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4a6b5d', marginBottom: 8, display: 'block' }}>Pilih Tahun</label>
                            <input type="number" className="form-control" value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} placeholder="0" />
                        </div>
                    )}
                </div>
            </div>

            <div className="page-body">
                <div className="card"><div className="table-container">
                    <table>
                        <thead><tr><th>ID Invoice</th><th>Host / Kasir</th><th>Pelanggan</th><th>Waktu</th><th>Total Akhir</th><th>Metode</th><th>Status</th><th>Aksi</th></tr></thead>
                        <tbody>
                            {data.transactions.map(t => (
                                <tr key={t.id}>
                                    <td className="font-mono" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#01311F' }}>{t.invoice_number}</td>
                                    <td style={{ fontWeight: 600 }}>{t.cashier_name}</td>
                                    <td style={{ fontSize: '0.85rem' }}>{t.customer_name || '-'}</td>
                                    <td style={{ fontSize: '0.8rem', color: '#64748b' }}>{formatDate(t.created_at)}</td>
                                    <td style={{ fontWeight: 900, color: '#01311F', fontSize: '1rem' }}>{formatRupiah(t.total_amount)}</td>
                                    <td><span className="badge badge-neutral" style={{ textTransform: 'uppercase', fontWeight: 800, color: '#01311F' }}>{t.payment_method}</span></td>
                                    <td>{statusBadge(t.status)}</td>
                                    <td>
                                        <div style={{ display: 'flex', gap: 8 }}>
                                            <button className="btn btn-outline btn-xs" onClick={() => viewDetail(t.id)}><Eye size={12} /></button>
                                            {t.status === 'pending_refund' && (
                                                <>
                                                    <button className="btn btn-primary btn-xs" style={{ background: '#065f46' }} onClick={() => processRefund(t.id, 'approve')}><Check size={12} /></button>
                                                    <button className="btn btn-primary btn-xs" style={{ background: '#991b1b' }} onClick={() => processRefund(t.id, 'reject')}><X size={12} /></button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div></div>

                {data.totalPages > 1 && (
                    <div className="pagination" style={{ marginTop: 24, display: 'flex', justifyContent: 'center', gap: 12 }}>
                        <button className="btn btn-outline btn-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
                        <span style={{ fontWeight: 700, color: '#01311F', fontSize: '0.9rem', alignSelf: 'center' }}>Halaman {page} dari {data.totalPages}</span>
                        <button className="btn btn-outline btn-xs" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Selanjutnya</button>
                    </div>
                )}
            </div>

            {/* Reset Confirmation Modal */}
            {showResetConfirm && (
                <div className="modal-overlay">
                    <div className="modal" style={{ maxWidth: 450 }}>
                        <div className="modal-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <AlertTriangle size={24} color="#991b1b" />
                                <h3>Konfirmasi Hapus Riwayat</h3>
                            </div>
                            <button onClick={() => { setShowResetConfirm(false); setResetInput(''); }} style={{ background: 'none', border: 'none' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p style={{ marginBottom: 16, color: '#4a5568', fontWeight: 600 }}>
                                Tindakan ini akan menghapus <strong style={{ color: '#991b1b' }}>SELURUH</strong> data transaksi, item transaksi, dan log audit secara permanen.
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
                                Ya, Hapus Semua Data
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {detail && (
                <div className="modal-overlay" onClick={() => setDetail(null)}>
                    <div className="modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <FileText size={20} color="#01311F" />
                                <h3 style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>{detail.transaction.invoice_number}</h3>
                            </div>
                            <button onClick={() => setDetail(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div style={{ background: '#f8faf6', padding: 16, borderRadius: 16, marginBottom: 20 }}>
                                <p style={{ fontSize: '0.8rem', color: '#4a6b5d', fontWeight: 700, marginBottom: 4 }}>
                                    PELANGGAN: {detail.transaction.customer_name || '-'} | KASIR: {detail.transaction.cashier_name}
                                </p>
                                <p style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                                    WAKTU: {formatDate(detail.transaction.created_at)}
                                </p>
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                {statusBadge(detail.transaction.status)}
                                {detail.transaction.refund_reason && (
                                    <div style={{ marginTop: 12, padding: 12, background: '#fff1f1', borderRadius: 12, fontSize: '0.8rem', color: '#991b1b', fontWeight: 600 }}>
                                        ALASAN REFUND: {detail.transaction.refund_reason}
                                    </div>
                                )}
                            </div>

                            <table style={{ border: 'none' }}>
                                <thead><tr style={{ background: 'transparent' }}><th style={{ paddingLeft: 0 }}>Item</th><th>Qty</th><th style={{ textAlign: 'right', paddingRight: 0 }}>Subtotal</th></tr></thead>
                                <tbody>
                                    {detail.items.map((item, i) => (
                                        <tr key={i}><td style={{ paddingLeft: 0, fontWeight: 700 }}>{item.menu_name}</td><td style={{ fontWeight: 600 }}>x{item.qty}</td><td style={{ textAlign: 'right', paddingRight: 0, fontWeight: 800 }}>{formatRupiah(item.subtotal)}</td></tr>
                                    ))}
                                </tbody>
                            </table>
                            <div style={{ marginTop: 16, borderTop: '1px dashed #e2e8f0', paddingTop: 12, fontSize: '0.9rem', color: '#4a6b5d' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                    <span>Subtotal:</span>
                                    <span>{formatRupiah(detail.transaction.subtotal)}</span>
                                </div>
                                {parseFloat(detail.transaction.discount_amount) > 0 && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, color: '#ef4444' }}>
                                        <span>Diskon:</span>
                                        <span>-{formatRupiah(detail.transaction.discount_amount)}</span>
                                    </div>
                                )}
                                {parseFloat(detail.transaction.tax_amount) > 0 && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                        <span>Pajak ({detail.transaction.tax_percentage}%):</span>
                                        <span>{formatRupiah(detail.transaction.tax_amount)}</span>
                                    </div>
                                )}
                            </div>
                            <div style={{ textAlign: 'right', marginTop: 12, paddingTop: 16, borderTop: '2px solid #01311F', fontSize: '1.4rem', fontWeight: 900, color: '#01311F' }}>
                                {formatRupiah(detail.transaction.total_amount)}
                            </div>
                        </div>
                        {detail.transaction.status === 'pending_refund' && (
                            <div className="modal-footer">
                                <button className="btn btn-outline" style={{ borderColor: '#991b1b', color: '#991b1b' }} onClick={() => processRefund(detail.transaction.id, 'reject')}>Tolak</button>
                                <button className="btn btn-primary" onClick={() => processRefund(detail.transaction.id, 'approve')}>Setujui Refund</button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
