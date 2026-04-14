import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast } from '../../lib/utils';
import { Plus, Edit, Trash2, X } from 'lucide-react';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function CategoriesPage() {
    const { addToast, ToastContainer } = useToast();
    const [categories, setCategories] = useState([]);
    const [modal, setModal] = useState(null);
    const [form, setForm] = useState({ name: '', description: '', is_active: true });
    const [confirmDelete, setConfirmDelete] = useState(null);

    const loadData = async () => {
        try { const res = await api.get('/menu/categories'); setCategories(res.data); }
        catch { addToast('Gagal memuat', 'error'); }
    };
    useEffect(() => { loadData(); }, []);

    const openModal = (cat = null) => {
        if (cat) { setForm({ name: cat.name, description: cat.description || '', is_active: cat.is_active }); setModal({ mode: 'edit', id: cat.id }); }
        else { setForm({ name: '', description: '', is_active: true }); setModal({ mode: 'add' }); }
    };

    const handleSave = async () => {
        if (!form.name) return addToast('Nama wajib diisi', 'warning');
        try {
            if (modal.mode === 'add') { await api.post('/menu/categories', form); addToast('Kategori berhasil ditambahkan', 'success'); }
            else { await api.put(`/menu/categories/${modal.id}`, form); addToast('Kategori berhasil diperbarui', 'success'); }
            setModal(null); loadData();
        } catch (err) { addToast(err.response?.data?.error || 'Gagal menyimpan', 'error'); }
    };

    const handleDelete = async (id) => {
        try { await api.delete(`/menu/categories/${id}`); addToast('Berhasil dihapus', 'success'); loadData(); }
        catch { addToast('Gagal menghapus', 'error'); }
        setConfirmDelete(null);
    };

    return (
        <>
            <ToastContainer />
            <div className="page-header">
                <div><h2>Katalog Kategori</h2><p>{categories.length} kategori terpilih</p></div>
                <button className="btn btn-primary" onClick={() => openModal()}><Plus size={16} /> Kategori Baru</button>
            </div>
            <div className="page-body">
                <div className="card"><div className="table-container">
                    <table>
                        <thead><tr><th>Nama Kategori</th><th>Deskripsi</th><th>Status</th><th>Aksi</th></tr></thead>
                        <tbody>
                            {categories.map(c => (
                                <tr key={c.id}>
                                    <td style={{ fontWeight: 800, color: '#01311F' }}>{c.name}</td>
                                    <td style={{ color: '#4a6b5d', fontWeight: 500 }}>{c.description || '—'}</td>
                                    <td>{c.is_active ? <span className="badge badge-success">Aktif</span> : <span className="badge badge-neutral">Non-aktif</span>}</td>
                                    <td><div style={{ display: 'flex', gap: 8 }}>
                                        <button className="btn btn-outline btn-xs" onClick={() => openModal(c)}><Edit size={12} /></button>
                                        <button className="btn btn-outline btn-xs" style={{ borderColor: '#ef4444', color: '#ef4444' }} onClick={() => setConfirmDelete(c.id)}><Trash2 size={12} /></button>
                                    </div></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div></div>
            </div>
            {modal && (
                <div className="modal-overlay" onClick={() => setModal(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header"><h3>{modal.mode === 'add' ? 'Kategori Baru' : 'Kelola Kategori'}</h3>
                            <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button></div>
                        <div className="modal-body">
                            <div className="form-group"><label>Nama Kategori</label>
                                <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Kopi Spesialti" /></div>
                            <div className="form-group"><label>Deskripsi</label>
                                <input className="form-control" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi singkat..." /></div>
                            <div className="form-group"><label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 700, color: '#01311F' }}>
                                <input type="checkbox" style={{ width: 18, height: 18 }} checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Aktif di Menu</label></div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-outline" onClick={() => setModal(null)}>Batal</button>
                            <button className="btn btn-primary" onClick={handleSave}>{modal.mode === 'add' ? 'Buat' : 'Simpan Perubahan'}</button>
                        </div>
                    </div>
                </div>
            )}
            <ConfirmDialog
                isOpen={!!confirmDelete}
                title="Hapus Kategori?"
                message="Kategori yang dihapus tidak dapat dikembalikan. Yakin ingin melanjutkan?"
                type="danger"
                onConfirm={() => handleDelete(confirmDelete)}
                onCancel={() => setConfirmDelete(null)}
            />
        </>
    );
}
