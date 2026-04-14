import { AlertTriangle, Info, X } from 'lucide-react';

export default function ConfirmDialog({ isOpen, title, message, onConfirm, onCancel, type = 'danger' }) {
    if (!isOpen) return null;

    const iconColor = type === 'danger' ? '#991b1b' : type === 'warning' ? '#92400e' : '#01311F';
    const iconBg = type === 'danger' ? '#fef2f2' : type === 'warning' ? '#fffbeb' : '#f0fdf4';
    const btnClass = type === 'danger' ? 'btn-danger' : 'btn-primary';

    return (
        <div className="modal-overlay" style={{ zIndex: 9999 }} onClick={onCancel}>
            <div className="modal" style={{ maxWidth: 400, textAlign: 'center', animation: 'fadeInUp 0.25s ease' }} onClick={e => e.stopPropagation()}>
                <div className="modal-body" style={{ padding: '32px 28px 24px' }}>
                    <div style={{
                        width: 56, height: 56, borderRadius: '50%', background: iconBg,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 20px'
                    }}>
                        {type === 'info' ? <Info size={28} color={iconColor} /> : <AlertTriangle size={28} color={iconColor} />}
                    </div>
                    <h3 style={{ fontWeight: 800, color: '#01311F', marginBottom: 8, fontSize: '1.1rem' }}>{title}</h3>
                    <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.5, marginBottom: 24 }}>{message}</p>
                    <div style={{ display: 'flex', gap: 10 }}>
                        {onCancel && (
                            <button className="btn btn-outline" style={{ flex: 1, padding: '12px' }} onClick={onCancel}>
                                Batal
                            </button>
                        )}
                        <button className={`btn ${btnClass}`} style={{ flex: 1, padding: '12px', fontWeight: 700 }} onClick={onConfirm}>
                            {onCancel ? 'Ya, Lanjutkan' : 'OK'}
                        </button>
                    </div>
                </div>
            </div>
            <style>{`
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(16px) scale(0.96); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
            `}</style>
        </div>
    );
}
