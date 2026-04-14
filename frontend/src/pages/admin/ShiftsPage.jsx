import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast, formatRupiah, formatDate } from '../../lib/utils';
import { Edit, X, Timer, Download, Trash2, AlertTriangle, ChevronDown, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function ShiftsPage() {
    const { addToast, ToastContainer } = useToast();
    const [data, setData] = useState({ shifts: [], total: 0, page: 1, totalPages: 1 });
    const [page, setPage] = useState(1);
    const [editModal, setEditModal] = useState(null);
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [resetInput, setResetInput] = useState('');
    const [form, setForm] = useState({ opening_cash: '', closing_cash: '', notes: '' });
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
            let url = `/shifts?page=${p}&limit=20`;
            if (dateFrom) url += `&date_from=${dateFrom}&date_to=${dateTo}`;

            const res = await api.get(url);
            const formattedShifts = res.data.shifts.map(s => ({
                ...s,
                opening_cash: Math.round(s.opening_cash),
                closing_cash: s.closing_cash !== null ? Math.round(s.closing_cash) : 0,
                total_cash_sales: Math.round(s.total_cash_sales),
                total_non_cash_sales: Math.round(s.total_non_cash_sales),
                difference: s.difference !== null ? Math.round(s.difference) : 0
            }));
            setData({ ...res.data, shifts: formattedShifts });
        } catch { addToast('Gagal memuat data', 'error'); }
    };

    useEffect(() => { loadData(1); setPage(1); }, [filterType, selectedDate, selectedMonth, selectedYear]);
    useEffect(() => { loadData(page); }, [page]);

    const openEdit = (shift) => {
        setForm({
            opening_cash: Math.round(shift.opening_cash) || '',
            closing_cash: shift.closing_cash ? Math.round(shift.closing_cash) : '',
            notes: shift.notes || '',
        });
        setEditModal(shift);
    };

    const handleSave = async () => {
        try {
            await api.put(`/shifts/${editModal.id}`, {
                opening_cash: parseFloat(form.opening_cash) || 0,
                closing_cash: form.closing_cash !== '' ? parseFloat(form.closing_cash) : undefined,
                notes: form.notes,
            });
            addToast('Laporan shift diperbarui', 'success');
            setEditModal(null);
            loadData(page);
        } catch (err) {
            addToast(err.response?.data?.error || 'Gagal memperbarui', 'error');
        }
    };

    const handleResetData = async () => {
        if (resetInput !== 'HAPUS') return addToast('Konfirmasi tidak valid', 'error');
        try {
            await api.delete('/admin/reset-database?type=shifts');
            addToast('Riwayat shift berhasil dihapus!', 'success');
            setShowResetConfirm(false);
            setResetInput('');
            loadData(1);
        } catch (err) {
            addToast(err.response?.data?.error || 'Gagal mereset data', 'error');
        }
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

                await api.post('/admin/import-shifts', { data });
                addToast(`${data.length} laporan shift berhasil diimpor!`, 'success');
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
            let url = `/shifts?export=true`;
            if (dateFrom) url += `&date_from=${dateFrom}&date_to=${dateTo}`;

            const res = await api.get(url);
            const shifts = res.data.shifts;

            if (shifts.length === 0) return addToast('Tidak ada data untuk diekspor', 'warning');

            // Prepare data for Excel
            const rows = shifts.map(s => ({
                'Host / Kasir': s.cashier_name,
                'Waktu Mulai': new Date(s.opened_at).toLocaleString('id-ID'),
                'Waktu Selesai': s.closed_at ? new Date(s.closed_at).toLocaleString('id-ID') : 'MASIH AKTIF',
                'Modal Awal': parseFloat(s.opening_cash),
                'Total Tunai': parseFloat(s.total_cash_sales),
                'Total Non-Tunai': parseFloat(s.total_non_cash_sales),
                'Laci Penutupan': s.closing_cash ? parseFloat(s.closing_cash) : '-',
                'Selisih': s.difference ? parseFloat(s.difference) : 0,
                'Catatan': s.notes || '-'
            }));

            const worksheet = XLSX.utils.json_to_sheet(rows);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Shift");

            // Fixed column widths
            const wscols = [
                { wch: 20 }, { wch: 25 }, { wch: 25 },
                { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 },
                { wch: 15 }, { wch: 30 }
            ];
            worksheet['!cols'] = wscols;

            XLSX.writeFile(workbook, `laporan_shift_${filterType}_${new Date().getTime()}.xlsx`);
            addToast('Laporan Excel berhasil diunduh!', 'success');
            setShowActions(false);
        } catch (err) {
            addToast('Gagal ekspor Excel', 'error');
        }
    };

    return (
        <>
            <ToastContainer />
            <div className="page-header" style={{ marginBottom: 24 }}>
                <div><h2>Analitik Shift</h2><p>{data.total} shift tercatat</p></div>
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
                        <thead><tr><th>Host</th><th>Mulai Shift</th><th>Selesai Shift</th><th>Modal</th><th>Penjualan Tunai</th><th>Bank/E-Pay</th><th>Laci Aktual</th><th>Selisih</th><th>Aksi</th></tr></thead>
                        <tbody>
                            {data.shifts.map(s => {
                                return (
                                    <tr key={s.id}>
                                        <td style={{ fontWeight: 800, color: '#01311F' }}>{s.cashier_name}</td>
                                        <td style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>{formatDate(s.opened_at)}</td>
                                        <td style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                                            {s.closed_at ? <span style={{ color: '#4a6b5d' }}>{formatDate(s.closed_at)}</span> : <span className="badge badge-success">AKTIF</span>}
                                        </td>
                                        <td style={{ fontWeight: 600 }}>{formatRupiah(s.opening_cash)}</td>
                                        <td style={{ fontWeight: 700, color: '#01311F' }}>{formatRupiah(s.total_cash_sales)}</td>
                                        <td style={{ fontWeight: 600, color: '#64748b' }}>{formatRupiah(s.total_non_cash_sales)}</td>
                                        <td style={{ fontWeight: 800, color: '#01311F' }}>{formatRupiah(s.closing_cash)}</td>
                                        <td>
                                            <span style={{ fontWeight: 900, fontSize: '0.9rem', color: s.difference === 0 ? '#065f46' : '#991b1b' }}>
                                                {s.difference === 0 ? 'COCOK' : `${s.difference > 0 ? '+' : ''}${formatRupiah(s.difference)}`}
                                            </span>
                                        </td>
                                        <td>
                                            <button className="btn btn-outline btn-xs" onClick={() => openEdit(s)}>
                                                <Edit size={12} /> Edit
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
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

            {/* Reset Confirmation */}
            {showResetConfirm && (
                <div className="modal-overlay" onClick={() => setShowResetConfirm(false)}>
                    <div className="modal" style={{ maxWidth: 450 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <AlertTriangle size={24} color="#991b1b" />
                                <h3>Konfirmasi Hapus Riwayat Shift</h3>
                            </div>
                            <button onClick={() => { setShowResetConfirm(false); setResetInput(''); }} style={{ background: 'none', border: 'none' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <p style={{ marginBottom: 16, color: '#4a5568', fontWeight: 600 }}>
                                Tindakan ini akan menghapus <strong style={{ color: '#991b1b' }}>SELURUH</strong> data laporan shift secara permanen.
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

            {editModal && (
                <div className="modal-overlay" onClick={() => setEditModal(null)}>
                    <div className="modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <Timer size={20} color="#01311F" />
                                <h3>Sesuaikan Shift #{editModal.id}</h3>
                            </div>
                            <button onClick={() => setEditModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div style={{ background: '#f8faf6', padding: 14, borderRadius: 14, marginBottom: 20 }}>
                                <p style={{ fontSize: '0.85rem', color: '#01311F', fontWeight: 800 }}>HOST: {editModal.cashier_name}</p>
                                <p style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>DIMULAI: {formatDate(editModal.opened_at)}</p>
                            </div>

                            <div className="grid-2">
                                <div className="form-group"><label>Modal Awal (Rp)</label>
                                    <input type="number" className="form-control" value={form.opening_cash} onChange={e => setForm({ ...form, opening_cash: e.target.value })} placeholder="0" /></div>
                                <div className="form-group"><label>Kas Penutupan (Rp)</label>
                                    <input type="number" className="form-control" value={form.closing_cash} onChange={e => setForm({ ...form, closing_cash: e.target.value })} placeholder={editModal.closed_at ? '' : 'Shift Aktif'} /></div>
                            </div>

                            <div style={{ background: '#F8FAF6', borderRadius: 16, padding: 18, marginBottom: 20 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={{ color: '#4a6b5d', fontWeight: 600, fontSize: '0.8rem' }}>Penjualan Tunai:</span><strong style={{ color: '#01311F' }}>{formatRupiah(editModal.total_cash_sales)}</strong></div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1.5px solid #FDFDF1', paddingTop: 8 }}><span style={{ color: '#4a6b5d', fontWeight: 800, fontSize: '0.85rem' }}>Ekspektasi Kas:</span><strong style={{ color: '#01311F', fontSize: '1rem' }}>{formatRupiah((parseFloat(form.opening_cash) || 0) + parseFloat(editModal.total_cash_sales))}</strong></div>
                            </div>

                            <div className="form-group"><label>Catatan Manajer</label>
                                <textarea className="form-control" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan administratif terkait shift ini..." /></div>
                        </div>
                        <div className="modal-footer"><button className="btn btn-outline" onClick={() => setEditModal(null)}>Batal</button><button className="btn btn-primary" onClick={handleSave}>Simpan Audit</button></div>
                    </div>
                </div>
            )}
        </>
    );
}
