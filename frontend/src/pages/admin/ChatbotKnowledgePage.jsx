import { useState, useEffect } from 'react';
import axios from 'axios';
import ConfirmDialog from '../../components/ConfirmDialog';
import { Upload, Trash2, FileText, CheckCircle, AlertCircle, Info, ChevronDown, Download } from 'lucide-react';

export default function ChatbotKnowledgePage() {
    const [knowledge, setKnowledge] = useState([]);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [file, setFile] = useState(null);
    const [targetRole, setTargetRole] = useState('ALL');
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        fetchKnowledge();
    }, []);

    const fetchKnowledge = async () => {
        setLoading(true);
        try {
            const res = await axios.get('/api/chatbot/knowledge', {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            setKnowledge(res.data);
        } catch (err) {
            console.error('Failed to fetch knowledge:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e) => {
        e.preventDefault();
        if (!file) {
            setMessage({ type: 'error', text: 'Pilih file terlebih dahulu.' });
            return;
        }

        setUploading(true);
        setMessage(null);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('target_role', targetRole);

        try {
            await axios.post('/api/chatbot/knowledge', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                }
            });
            setMessage({ type: 'success', text: 'Dokumen berhasil diunggah!' });
            setFile(null);
            // Reset input file
            document.getElementById('file-upload').value = '';
            fetchKnowledge();
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.error || 'Gagal mengunggah file.' });
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await axios.delete(`/api/chatbot/knowledge/${id}`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            fetchKnowledge();
        } catch (err) {
            setMessage({ type: 'error', text: 'Gagal menghapus dokumen.' });
        }
        setConfirmDeleteId(null);
    };

    const handleDownload = async (id, filename) => {
        try {
            const res = await axios.get(`/api/chatbot/knowledge/${id}/download`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Download failed:', err);
            setMessage({ type: 'error', text: 'Gagal mengunduh dokumen.' });
        }
    };

    const handleRoleUpdate = async (id, newRole) => {
        try {
            await axios.patch(`/api/chatbot/knowledge/${id}`, { target_role: newRole }, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            // Update local state for immediate feedback
            setKnowledge(prev => prev.map(item =>
                item.id === id ? { ...item, target_role: newRole } : item
            ));
        } catch (err) {
            setMessage({ type: 'error', text: 'Gagal memperbarui role.' });
            fetchKnowledge(); // Revert on failure
        }
    };

    return (
        <div className="p-2 sm:p-6 animate-fade-in">
            <div className="page-header mb-8">
                <div>
                    <h2>Knowledge Base Chatbot</h2>
                    <p>Berikan dokumen tambahan agar chatbot lebih pintar dan akurat dalam menjawab.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Upload Section */}
                <div className="lg:col-span-1">
                    <div className="card h-fit">
                        <div className="card-header">
                            <h3 className="flex items-center gap-2">
                                <div className="p-2 bg-[#92Acfe15] rounded-lg text-[#92Acfe]">
                                    <Upload size={18} />
                                </div>
                                Unggah Pengetahuan
                            </h3>
                        </div>

                        <div className="card-body">
                            <form onSubmit={handleFileUpload} className="space-y-5">
                                <div className="form-group">
                                    <label>Target Akses Role</label>
                                    <select
                                        className="form-control"
                                        style={{ background: 'var(--bg-light)', border: '1px solid rgba(14, 9, 40, 0.08)' }}
                                        value={targetRole}
                                        onChange={(e) => setTargetRole(e.target.value)}
                                    >
                                        <option value="ALL">Semua Pengguna</option>
                                        <option value="ADMIN">Khusus Admin</option>
                                        <option value="KASIR">Khusus Kasir</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Dokumen (PDF/TXT)</label>
                                    <div className="relative">
                                        <input
                                            id="file-upload"
                                            type="file"
                                            accept=".pdf,.txt"
                                            onChange={(e) => setFile(e.target.files[0])}
                                            className="form-control"
                                            style={{
                                                padding: '12px',
                                                border: '2px dashed rgba(146, 172, 254, 0.3)',
                                                height: 'auto',
                                                background: file ? 'rgba(146, 172, 254, 0.05)' : 'transparent'
                                            }}
                                        />
                                        {file && (
                                            <p className="text-[10px] font-bold text-[#92Acfe] absolute top-[-8px] right-2 bg-white px-2">FILE SIAP</p>
                                        )}
                                    </div>
                                    <p className="flex items-center gap-1 mt-2 text-[11px] text-[#5c597c] opacity-70">
                                        <Info size={12} /> Maksimal 5MB. Pastikan teks dapat terbaca.
                                    </p>
                                </div>

                                {message && (
                                    <div className={`p-4 rounded-xl flex items-center gap-3 text-sm font-medium animate-slide-up ${message.type === 'success' ? 'bg-[#10b98110] text-[#10b981]' : 'bg-[#ef444410] text-[#ef4444]'
                                        }`}>
                                        {message.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
                                        {message.text}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={uploading || !file}
                                    className="btn btn-primary w-full py-4 shadow-lg shadow-[#0E092820]"
                                >
                                    {uploading ? (
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            Memproses...
                                        </div>
                                    ) : (
                                        'Simpan Pengetahuan'
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* List Section */}
                <div className="lg:col-span-2">
                    <div className="card min-h-[500px]">
                        <div className="card-header">
                            <h3>Daftar Memori Aktif</h3>
                            <div className="badge badge-neutral">{knowledge.length} Dokumen</div>
                        </div>

                        <div className="table-container">
                            <table className="w-full">
                                <thead>
                                    <tr>
                                        <th>Dokumen & Nama File</th>
                                        <th>Target Role</th>
                                        <th>Tanggal Unggah</th>
                                        <th className="text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="4">
                                                <div className="flex flex-col items-center justify-center p-20 gap-3 opacity-50">
                                                    <div className="w-8 h-8 border-3 border-[#92Acfe20] border-t-[#92Acfe] rounded-full animate-spin"></div>
                                                    <p className="text-xs font-bold uppercase tracking-widest">Sinkronisasi Memori...</p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : knowledge.length === 0 ? (
                                        <tr>
                                            <td colSpan="4">
                                                <div className="flex flex-col items-center justify-center p-20 gap-4 opacity-30 text-center">
                                                    <div className="p-5 bg-gray-100 rounded-full">
                                                        <FileText size={40} />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold">Belum Ada Pengetahuan</p>
                                                        <p className="text-xs max-w-[200px] mt-1">Chatbot saat ini hanya menggunakan data dasar aplikasi.</p>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        knowledge.map((item) => (
                                            <tr key={item.id} className="hover:bg-[#FDFDF1]">
                                                <td>
                                                    <div className="flex items-center gap-3">
                                                        <div className="p-2.5 bg-[#0E092810] text-[#0E0928] rounded-xl">
                                                            <FileText size={18} />
                                                        </div>
                                                        <div>
                                                            <p className="font-bold text-sm truncate max-w-[220px]">{item.filename}</p>
                                                            <p className="text-[10px] uppercase tracking-tighter opacity-50">PROCESSED DOCUMENT</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    <div className="relative group w-fit">
                                                        <select
                                                            className={`appearance-none pl-4 pr-10 py-2 rounded-xl text-[10px] font-bold tracking-wider cursor-pointer border-2 transition-all duration-300 outline-none
                                                                ${item.target_role === 'ALL' ? 'bg-[#92Acfe08] border-[#92Acfe20] text-[#92Acfe] hover:border-[#92Acfe40]' :
                                                                    item.target_role === 'ADMIN' ? 'bg-[#ef444408] border-[#ef444420] text-[#ef4444] hover:border-[#ef444440]' :
                                                                        'bg-[#10b98108] border-[#10b98120] text-[#10b981] hover:border-[#10b98140]'
                                                                }`}
                                                            value={item.target_role}
                                                            onChange={(e) => handleRoleUpdate(item.id, e.target.value)}
                                                        >
                                                            <option value="ALL">ALL USERS</option>
                                                            <option value="ADMIN">ADMIN ONLY</option>
                                                            <option value="KASIR">KASIR ONLY</option>
                                                        </select>
                                                        <div className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors duration-300
                                                            ${item.target_role === 'ALL' ? 'text-[#92Acfe80]' :
                                                                item.target_role === 'ADMIN' ? 'text-[#ef444480]' : 'text-[#10b98180]'
                                                            }`}>
                                                            <ChevronDown size={14} strokeWidth={3} />
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="text-sm font-medium opacity-70">
                                                    {new Date(item.created_at).toLocaleDateString('id-ID', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric'
                                                    })}
                                                </td>
                                                <td className="text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <button
                                                            onClick={() => handleDownload(item.id, item.filename)}
                                                            className="p-2.5 text-[#92Acfe] hover:bg-[#92Acfe10] rounded-xl transition-all"
                                                            title="Download Memori"
                                                        >
                                                            <Download size={18} />
                                                        </button>
                                                        <button
                                                            onClick={() => setConfirmDeleteId(item.id)}
                                                            className="p-2.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                                            title="Hapus Memori"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
            <ConfirmDialog
                isOpen={!!confirmDeleteId}
                title="Hapus Dokumen?"
                message="Hapus dokumen ini dari memori chatbot? Tindakan ini tidak dapat dibatalkan."
                type="danger"
                onConfirm={() => handleDelete(confirmDeleteId)}
                onCancel={() => setConfirmDeleteId(null)}
            />
        </div>
    );
}
