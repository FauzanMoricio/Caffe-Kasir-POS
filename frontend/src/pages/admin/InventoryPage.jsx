import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast } from '../../lib/utils';
import { Plus, Edit, Trash2, X, AlertTriangle, Package } from 'lucide-react';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function InventoryPage() {
    const { addToast, ToastContainer } = useToast();
    const [ingredients, setIngredients] = useState([]);
    const [modal, setModal] = useState(null);
    const [form, setForm] = useState({ name: '', unit: 'gram', current_stock: '', minimum_stock: '' });
    const [confirmDelete, setConfirmDelete] = useState(null);

    const loadData = async () => {
        try { const res = await api.get('/inventory'); setIngredients(res.data); }
        catch { addToast('Gagal memuat', 'error'); }
    };
    useEffect(() => { loadData(); }, []);

    const openModal = (item = null) => {
        if (item) {
            setForm({
                name: item.name,
                unit: item.unit,
                current_stock: Math.round(item.current_stock),
                minimum_stock: Math.round(item.minimum_stock)
            });
            setModal({ mode: 'edit', id: item.id });
        }
        else { setForm({ name: '', unit: 'gram', current_stock: '', minimum_stock: '' }); setModal({ mode: 'add' }); }
    };

    const handleSave = async () => {
        if (!form.name) return addToast('Nama wajib diisi', 'warning');
        try {
            if (modal.mode === 'add') { await api.post('/inventory', form); addToast('Bahan berhasil ditambahkan', 'success'); }
            else { await api.put(`/inventory/${modal.id}`, form); addToast('Bahan berhasil diperbarui', 'success'); }
            setModal(null); loadData();
        } catch (err) { addToast(err.response?.data?.error || 'Gagal menyimpan', 'error'); }
    };

    const handleDelete = async (id) => {
        try { await api.delete(`/inventory/${id}`); addToast('Berhasil dihapus', 'success'); loadData(); }
        catch { addToast('Gagal menghapus', 'error'); }
        setConfirmDelete(null);
    };

    const lowStock = ingredients.filter(i => parseFloat(i.current_stock) < parseFloat(i.minimum_stock));

    return (
        <>
            <ToastContainer />
            <div className="page-header">
                <div><h2>Buku Inventaris</h2><p>{ingredients.length} bahan baku • {lowStock.length} item kritis</p></div>
                <button className="btn btn-primary" onClick={() => openModal()}><Plus size={16} /> Daftar Bahan Baru</button>
            </div>
            <div className="page-body">
                {lowStock.length > 0 && (
                    <div style={{ marginBottom: 24, padding: '18px 24px', background: '#fef2f2', borderRadius: 18, border: '1.5px solid #fecaca' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <AlertTriangle size={22} color="#991b1b" />
                            <strong style={{ color: '#991b1b', fontSize: '1rem', fontWeight: 800 }}>Peringatan Stok!</strong>
                        </div>
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            {lowStock.map(i => (
                                <span key={i.id} className="badge badge-danger" style={{ fontWeight: 700 }}>{i.name}: {Math.round(i.current_stock)} {i.unit}</span>
                            ))}
                        </div>
                    </div>
                )}

                <div className="card"><div className="table-container">
                    <table>
                        <thead><tr><th>Nama Bahan</th><th>Satuan Ukur</th><th>Stok Fisik</th><th>Ambang Min.</th><th>Status Kesehatan</th><th>Aksi</th></tr></thead>
                        <tbody>
                            {ingredients.map(i => {
                                const isLow = parseFloat(i.current_stock) < parseFloat(i.minimum_stock);
                                return (
                                    <tr key={i.id} style={isLow ? { background: '#fff5f5' } : {}}>
                                        <td style={{ fontWeight: 800, color: '#01311F' }}>{i.name}</td>
                                        <td style={{ fontWeight: 600, color: '#4a6b5d' }}>{i.unit}</td>
                                        <td style={{ fontWeight: 900, color: isLow ? '#991b1b' : '#065f46', fontSize: '1rem' }}>{Math.round(i.current_stock).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</td>
                                        <td style={{ fontWeight: 700, color: '#64748b' }}>{Math.round(i.minimum_stock).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</td>
                                        <td>{isLow ? <span className="badge badge-danger">⚠️ STOK RENDAH</span> : <span className="badge badge-success">STABIL</span>}</td>
                                        <td><div style={{ display: 'flex', gap: 8 }}>
                                            <button className="btn btn-outline btn-xs" onClick={() => openModal(i)}><Edit size={12} /></button>
                                            <button className="btn btn-outline btn-xs" style={{ borderColor: '#ef4444', color: '#ef4444' }} onClick={() => setConfirmDelete(i.id)}><Trash2 size={12} /></button>
                                        </div></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div></div>
            </div>

            {modal && (
                <div className="modal-overlay" onClick={() => setModal(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <Package size={20} color="#01311F" />
                                <h3>{modal.mode === 'add' ? 'Daftar Stok' : 'Sesuaikan Level Stok'}</h3>
                            </div>
                            <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button></div>
                        <div className="modal-body">
                            <div className="form-group"><label>Nama Bahan</label>
                                <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Biji Kopi Arabika" /></div>
                            <div className="form-group"><label>Satuan</label>
                                <select className="form-control" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })}>
                                    <option value="gram">gram (g)</option><option value="ml">mililiter (ml)</option><option value="pcs">buah (pcs)</option><option value="kg">kilogram (kg)</option><option value="liter">liter (L)</option>
                                </select></div>
                            <div className="grid-2">
                                <div className="form-group"><label>Stok Fisik</label>
                                    <input type="number" className="form-control" value={form.current_stock} onChange={e => setForm({ ...form, current_stock: e.target.value })} placeholder="0" /></div>
                                <div className="form-group"><label>Ambang Batas Minimum</label>
                                    <input type="number" className="form-control" value={form.minimum_stock} onChange={e => setForm({ ...form, minimum_stock: e.target.value })} placeholder="0" /></div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-outline" onClick={() => setModal(null)}>Batal</button>
                            <button className="btn btn-primary" onClick={handleSave}>{modal.mode === 'add' ? 'Daftar' : 'Simpan Status'}</button>
                        </div>
                    </div>
                </div>
            )}
            <ConfirmDialog
                isOpen={!!confirmDelete}
                title="Hapus Bahan?"
                message="Bahan yang dihapus tidak dapat dikembalikan. Yakin ingin melanjutkan?"
                type="danger"
                onConfirm={() => handleDelete(confirmDelete)}
                onCancel={() => setConfirmDelete(null)}
            />
        </>
    );
}
