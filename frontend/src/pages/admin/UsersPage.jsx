import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast } from '../../lib/utils';
import { Plus, Edit, X, UserCircle, Trash2 } from 'lucide-react';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function UsersPage() {
    const { addToast, ToastContainer } = useToast();
    const [users, setUsers] = useState([]);
    const [modal, setModal] = useState(null);
    const [form, setForm] = useState({ username: '', password: '', full_name: '', role: 'kasir', is_active: true });
    const [confirmDelete, setConfirmDelete] = useState(null);

    const loadData = async () => {
        try { const res = await api.get('/auth/users'); setUsers(res.data); }
        catch { addToast('Gagal memuat', 'error'); }
    };
    useEffect(() => { loadData(); }, []);

    const openModal = (user = null) => {
        if (user) { setForm({ username: user.username, password: '', full_name: user.full_name, role: user.role, is_active: user.is_active }); setModal({ mode: 'edit', id: user.id }); }
        else { setForm({ username: '', password: '', full_name: '', role: 'kasir', is_active: true }); setModal({ mode: 'add' }); }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/auth/users/${id}`);
            addToast('Anggota tim dihapus', 'success');
            loadData();
        } catch (err) {
            addToast(err.response?.data?.error || 'Gagal menghapus', 'error');
        }
        setConfirmDelete(null);
    };

    const handleSave = async () => {
        if (modal.mode === 'add' && (!form.username || !form.password || !form.full_name)) return addToast('Semua kolom wajib diisi', 'warning');
        try {
            if (modal.mode === 'add') { await api.post('/auth/users', form); addToast('Staf berhasil didaftarkan', 'success'); }
            else {
                const updateData = { full_name: form.full_name, role: form.role, is_active: form.is_active };
                if (form.password) updateData.password = form.password;
                await api.put(`/auth/users/${modal.id}`, updateData);
                addToast('Akun staf diperbarui', 'success');
            }
            setModal(null); loadData();
        } catch (err) { addToast(err.response?.data?.error || 'Gagal', 'error'); }
    };

    return (
        <>
            <ToastContainer />
            <div className="page-header"><div><h2>Registri Tim</h2><p>{users.length} staf terotorisasi</p></div>
                <button className="btn btn-primary" onClick={() => openModal()}><Plus size={16} /> Tambah Anggota Tim Baru</button></div>
            <div className="page-body">
                <div className="card"><div className="table-container">
                    <table>
                        <thead><tr><th>Username</th><th>Nama Lengkap</th><th>Tingkat Akses</th><th>Status</th><th>Aksi</th></tr></thead>
                        <tbody>
                            {users.map(u => (
                                <tr key={u.id}>
                                    <td className="font-mono" style={{ fontWeight: 800, color: '#01311F' }}>{u.username}</td>
                                    <td style={{ fontWeight: 700, color: '#4a6b5d' }}>{u.full_name}</td>
                                    <td><span className={`badge ${u.role === 'admin' ? 'badge-primary' : 'badge-neutral'}`} style={{ fontWeight: 800 }}>{u.role.toUpperCase()}</span></td>
                                    <td>{u.is_active ? <span className="badge badge-success">Aktif</span> : <span className="badge badge-danger">Non-aktif</span>}</td>
                                    <td>
                                        <div style={{ display: 'flex', gap: 8 }}>
                                            <button className="btn btn-outline btn-xs" onClick={() => openModal(u)}><Edit size={12} /></button>
                                            <button className="btn btn-outline btn-xs" style={{ color: '#991b1b', borderColor: '#991b1b' }} onClick={() => setConfirmDelete({ id: u.id, name: u.full_name })}><Trash2 size={12} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div></div>
            </div>
            {modal && (
                <div className="modal-overlay" onClick={() => setModal(null)}>
                    <div className="modal" style={{ maxWidth: 450 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <UserCircle size={20} color="#01311F" />
                                <h3>{modal.mode === 'add' ? 'Daftar Staf' : 'Sesuaikan Akses'}</h3>
                            </div>
                            <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            {modal.mode === 'add' && (
                                <div className="form-group"><label>Username Akun</label>
                                    <input className="form-control" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="Contoh: barista_mors" /></div>
                            )}
                            <div className="form-group"><label>Nama Lengkap</label>
                                <input className="form-control" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Nama lengkap sesuai identitas" /></div>
                            <div className="form-group"><label>{modal.mode === 'add' ? 'Kata Sandi Keamanan' : 'Kata Sandi Baru (opsional)'}</label>
                                <input type="password" className="form-control" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="••••••••" /></div>
                            <div className="form-group"><label>Tingkat Akses (Peran)</label>
                                <select className="form-control" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                                    <option value="admin">Administrator (Akses Penuh)</option><option value="kasir">Staf / Kasir (Hanya POS)</option>
                                </select></div>
                            {modal.mode === 'edit' && (
                                <div className="form-group"><label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 700, color: '#01311F' }}>
                                    <input type="checkbox" style={{ width: 18, height: 18 }} checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Berikan Akses</label></div>
                            )}
                        </div>
                        <div className="modal-footer"><button className="btn btn-outline" onClick={() => setModal(null)}>Batal</button><button className="btn btn-primary" onClick={handleSave}>Simpan Staf</button></div>
                    </div>
                </div>
            )}
            <ConfirmDialog
                isOpen={!!confirmDelete}
                title="Hapus Anggota Tim?"
                message={`Hapus "${confirmDelete?.name}"? Tindakan ini tidak dapat dibatalkan.`}
                type="danger"
                onConfirm={() => handleDelete(confirmDelete?.id)}
                onCancel={() => setConfirmDelete(null)}
            />
        </>
    );
}
