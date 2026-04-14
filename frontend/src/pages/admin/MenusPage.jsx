import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast, formatRupiah } from '../../lib/utils';
import { Plus, Edit, Trash2, X, Image as ImageIcon, Upload, Link as LinkIcon, AlertCircle } from 'lucide-react';
import ConfirmDialog from '../../components/ConfirmDialog';

const DEFAULT_MENU_IMAGE = "/public/uploads/menus/default-menu.png";

export default function MenusPage() {
    const { addToast, ToastContainer } = useToast();
    const [menus, setMenus] = useState([]);
    const [categories, setCategories] = useState([]);
    const [modal, setModal] = useState(null);
    const [form, setForm] = useState({ name: '', category_id: '', description: '', cost_price: '', selling_price: '', is_available: true, image_url: '', image_source: 'url' });
    const [uploading, setUploading] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(null);

    const loadData = async () => {
        try {
            const [m, c] = await Promise.all([api.get('/menu/menus'), api.get('/menu/categories')]);
            setMenus(m.data);
            setCategories(c.data);
        } catch { addToast('Gagal memuat data', 'error'); }
    };

    useEffect(() => { loadData(); }, []);

    const openModal = (menu = null) => {
        if (menu) {
            setForm({
                name: menu.name,
                category_id: menu.category_id || '',
                description: menu.description || '',
                cost_price: Math.round(menu.cost_price),
                selling_price: Math.round(menu.selling_price),
                is_available: menu.is_available,
                image_url: menu.image_url || '',
                image_source: menu.image_url?.startsWith('/public') ? 'upload' : 'url'
            });
            setModal({ mode: 'edit', id: menu.id });
        } else {
            setForm({ name: '', category_id: '', description: '', cost_price: '', selling_price: '', is_available: true, image_url: DEFAULT_MENU_IMAGE, image_source: 'upload' });
            setModal({ mode: 'add' });
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('image', file);

        setUploading(true);
        try {
            const res = await api.post('/menu/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setForm({ ...form, image_url: res.data.imageUrl });
            addToast('Gambar berhasil diunggah', 'success');
        } catch (err) {
            addToast(err.response?.data?.error || 'Gagal mengunggah gambar', 'error');
        } finally {
            setUploading(false);
        }
    };

    const handleSave = async () => {
        if (!form.name || !form.selling_price) return addToast('Nama dan harga jual wajib diisi', 'warning');
        try {
            if (modal.mode === 'add') {
                await api.post('/menu/menus', form);
                addToast('Menu berhasil ditambahkan', 'success');
            } else {
                await api.put(`/menu/menus/${modal.id}`, form);
                addToast('Menu berhasil diperbarui', 'success');
            }
            setModal(null);
            loadData();
        } catch (err) { addToast(err.response?.data?.error || 'Gagal menyimpan', 'error'); }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/menu/menus/${id}`);
            addToast('Menu berhasil dihapus', 'success');
            loadData();
        } catch { addToast('Gagal menghapus', 'error'); }
        setConfirmDelete(null);
    };

    return (
        <>
            <ToastContainer />
            <div className="page-header">
                <div><h2>Koleksi Menu</h2><p>{menus.length} produk artisanal</p></div>
                <button className="btn btn-primary" onClick={() => openModal()}><Plus size={16} /> Tambah Menu Baru</button>
            </div>
            <div className="page-body">
                <div className="card">
                    <div className="table-container">
                        <table>
                            <thead><tr><th>Gambar</th><th>Nama Produk</th><th>Kategori</th><th>Harga Modal</th><th>Harga Jual</th><th>Laba</th><th>Status Stok</th><th>Aksi</th></tr></thead>
                            <tbody>
                                {menus.map(m => (
                                    <tr key={m.id}>
                                        <td>
                                            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#f1f5f9', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e2e8f0' }}>
                                                {m.image_url ? (
                                                    <img src={m.image_url.startsWith('/public') ? `${api.defaults.baseURL.replace('/api', '')}${m.image_url}` : m.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                ) : (
                                                    <ImageIcon size={18} color="#94a3b8" />
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <div style={{ fontWeight: 800, color: '#01311F', fontSize: '0.95rem' }}>{m.name}</div>
                                            <div style={{ color: '#4a6b5d', fontSize: '0.75rem', fontWeight: 500 }}>{m.description || 'Tanpa deskripsi'}</div>
                                        </td>
                                        <td><span className="badge badge-neutral" style={{ fontWeight: 700 }}>{m.category_name || '-'}</span></td>
                                        <td style={{ fontWeight: 600, color: '#64748b' }}>{formatRupiah(m.cost_price)}</td>
                                        <td style={{ fontWeight: 900, color: '#01311F', fontSize: '1rem' }}>{formatRupiah(m.selling_price)}</td>
                                        <td><span style={{ fontWeight: 800, color: '#065f46' }}>+{formatRupiah(m.selling_price - m.cost_price)}</span></td>
                                        <td>{m.is_available ? <span className="badge badge-success">Tersedia</span> : <span className="badge badge-danger">Habis</span>}</td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 8 }}>
                                                <button className="btn btn-outline btn-xs" onClick={() => openModal(m)}><Edit size={12} /></button>
                                                <button className="btn btn-outline btn-xs" style={{ borderColor: '#ef4444', color: '#ef4444' }} onClick={() => setConfirmDelete(m.id)}><Trash2 size={12} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {modal && (
                <div className="modal-overlay" onClick={() => setModal(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{modal.mode === 'add' ? 'Buat Menu Baru' : 'Perbarui Produk'}</h3>
                            <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Nama Menu</label>
                                <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Signature Latte" />
                            </div>
                            <div className="form-group">
                                <label>Kategori</label>
                                <select className="form-control" value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}>
                                    <option value="">Pilih kategori</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Deskripsi (Ringkasan estetika)</label>
                                <input className="form-control" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Jelaskan profil rasa..." />
                            </div>
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>Harga Modal (Rp)</label>
                                    <input type="number" className="form-control" value={form.cost_price} onChange={e => setForm({ ...form, cost_price: e.target.value })} placeholder="0" />
                                </div>
                                <div className="form-group">
                                    <label>Harga Jual (Rp)</label>
                                    <input type="number" className="form-control" value={form.selling_price} onChange={e => setForm({ ...form, selling_price: e.target.value })} placeholder="0" />
                                </div>
                            </div>
                            <div className="form-group">
                                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 700, color: '#01311F' }}>
                                    <input type="checkbox" style={{ width: 18, height: 18 }} checked={form.is_available} onChange={e => setForm({ ...form, is_available: e.target.checked })} />
                                    Aktif di POS
                                </label>
                            </div>

                            <div style={{ padding: '16px', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0', marginTop: 10 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                    <label style={{ fontWeight: 800, fontSize: '0.85rem', color: '#01311F' }}>Foto Produk (Landing Page)</label>
                                    <div style={{ display: 'flex', background: '#e2e8f0', padding: 3, borderRadius: 8 }}>
                                        <button
                                            onClick={() => setForm({ ...form, image_source: 'url' })}
                                            style={{ padding: '4px 10px', fontSize: '0.7rem', border: 'none', borderRadius: 6, background: form.image_source === 'url' ? 'white' : 'transparent', fontWeight: 700, cursor: 'pointer' }}
                                        >URL Link</button>
                                        <button
                                            onClick={() => setForm({ ...form, image_source: 'upload' })}
                                            style={{ padding: '4px 10px', fontSize: '0.7rem', border: 'none', borderRadius: 6, background: form.image_source === 'upload' ? 'white' : 'transparent', fontWeight: 700, cursor: 'pointer' }}
                                        >Upload</button>
                                    </div>
                                </div>

                                {form.image_source === 'url' ? (
                                    <div className="form-group">
                                        <input className="form-control" value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })} placeholder="https://example.com/image.jpg" />
                                        <p style={{ fontSize: '0.7rem', color: '#64748b', marginTop: 4 }}>Gunakan link gambar dari internet</p>
                                    </div>
                                ) : (
                                    <div className="form-group">
                                        <label className="btn btn-outline" style={{ display: 'flex', borderStyle: 'dashed', height: 40, justifyContent: 'center', cursor: 'pointer' }}>
                                            {uploading ? 'Memproses...' : (form.image_url.startsWith('/public') ? 'Ubah Gambar' : 'Pilih File Gambar')}
                                            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} disabled={uploading} />
                                            {!uploading && <Upload size={14} style={{ marginLeft: 8 }} />}
                                        </label>
                                    </div>
                                )}

                                <div style={{ marginTop: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
                                    <div style={{ width: 60, height: 60, borderRadius: 10, background: 'white', border: '1px solid #e2e8f0', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {form.image_url ? (
                                            <img src={form.image_url.startsWith('/public') ? `${api.defaults.baseURL.replace('/api', '')}${form.image_url}` : form.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        ) : (
                                            <ImageIcon size={20} color="#94a3b8" />
                                        )}
                                    </div>
                                    <div>
                                        <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: 2 }}>{form.image_url ? 'Pratinjau Gambar' : 'Belum ada gambar'}</p>
                                        {!form.image_url && <p style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Gunakan gambar default di landing page</p>}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-outline" onClick={() => setModal(null)}>Batal</button>
                            <button className="btn btn-primary" onClick={handleSave}>{modal.mode === 'add' ? 'Buat Produk' : 'Simpan Perubahan'}</button>
                        </div>
                    </div>
                </div>
            )}
            <ConfirmDialog
                isOpen={!!confirmDelete}
                title="Hapus Menu?"
                message="Menu yang dihapus tidak dapat dikembalikan. Yakin ingin melanjutkan?"
                type="danger"
                onConfirm={() => handleDelete(confirmDelete)}
                onCancel={() => setConfirmDelete(null)}
            />
        </>
    );
}
