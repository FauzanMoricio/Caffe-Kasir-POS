import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard,
    UtensilsCrossed,
    Layers,
    Package,
    ReceiptText,
    History,
    Timer,
    Users,
    ShieldCheck,
    LogOut,
    Coffee,
    ShoppingBag,
    ChevronLeft,
    ChevronRight,
    Menu,
    BookOpen
} from 'lucide-react';

export default function Sidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isCollapsed, setIsCollapsed] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const adminLinks = [
        { to: '/admin', icon: <LayoutDashboard size={20} />, label: 'Indikator Bisnis' },
        { to: '/admin/menus', icon: <UtensilsCrossed size={20} />, label: 'Katalog Menu' },
        { to: '/admin/categories', icon: <Layers size={20} />, label: 'Kategori' },
        { to: '/admin/inventory', icon: <Package size={20} />, label: 'Stok Bahan' },
        { to: '/admin/transactions', icon: <ReceiptText size={20} />, label: 'Arsip Transaksi' },
        { to: '/admin/shifts', icon: <Timer size={20} />, label: 'Laporan Shift' },
        { to: '/admin/users', icon: <Users size={20} />, label: 'Tim Mors' },
        { to: '/admin/audit', icon: <ShieldCheck size={20} />, label: 'Audit Keamanan' },
        { to: '/admin/knowledge', icon: <BookOpen size={20} />, label: 'Knowledge Base' },
    ];

    const kasirLinks = [
        { to: '/kasir', icon: <ShoppingBag size={20} />, label: 'Layar Kasir' },
        { to: '/kasir/history', icon: <History size={20} />, label: 'Riwayat Hari Ini' },
        { to: '/kasir/shift', icon: <Timer size={20} />, label: 'Status Shift' },
    ];

    const links = user?.role === 'admin' ? adminLinks : kasirLinks;

    return (
        <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="btn-xs"
                style={{
                    position: 'absolute',
                    right: '-12px',
                    top: '24px',
                    background: 'var(--bg-light)',
                    color: 'var(--primary)',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    border: 'none',
                    zIndex: 100,
                    cursor: 'pointer'
                }}
            >
                {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>

            <div className="sidebar-logo">
                <div style={{
                    background: 'rgba(255,255,255,0.15)',
                    padding: isCollapsed ? '8px' : '10px',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 0 10px rgba(0,0,0,0.1)',
                    transition: 'all 0.3s ease'
                }}>
                    <Coffee size={isCollapsed ? 20 : 26} color="#FDFDF1" />
                </div>
                {!isCollapsed && (
                    <div style={{ display: 'flex', flexDirection: 'column', animation: 'fadeIn 0.3s ease' }}>
                        <h1 style={{ marginBottom: -4 }}>MorsCafe</h1>
                        <span style={{ fontSize: '0.6rem', letterSpacing: '0.2em', opacity: 0.6, fontWeight: 700, textTransform: 'uppercase' }}>Boutique Coffee</span>
                    </div>
                )}
            </div>

            <nav style={{ flex: 1, overflowY: 'auto', padding: isCollapsed ? '0 4px' : '0 12px' }}>
                {!isCollapsed && (
                    <p style={{
                        fontSize: '0.65rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.15em',
                        color: 'rgba(253, 253, 241, 0.3)',
                        margin: '24px 12px 14px',
                        animation: 'fadeIn 0.3s ease'
                    }}>
                        Panel Kendali
                    </p>
                )}
                <div style={{ marginTop: isCollapsed ? '20px' : '0' }}>
                    {links.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                            end={link.to === '/admin' || link.to === '/kasir'}
                            style={{ marginBottom: '4px' }}
                            title={isCollapsed ? link.label : ''}
                        >
                            {link.icon}
                            {!isCollapsed && <span style={{ fontWeight: 600, animation: 'fadeIn 0.3s ease' }}>{link.label}</span>}
                        </NavLink>
                    ))}
                </div>
            </nav>

            <div className="sidebar-footer" style={{ padding: isCollapsed ? '16px 4px' : '24px 12px' }}>
                <div className="user-profile" style={{
                    background: isCollapsed ? 'transparent' : 'rgba(255,255,255,0.05)',
                    borderRadius: '16px',
                    padding: isCollapsed ? '0' : '12px',
                    justifyContent: isCollapsed ? 'center' : 'flex-start'
                }}>
                    <div className="avatar" style={{
                        background: '#FDFDF1',
                        color: '#01311F',
                        border: 'none',
                        fontWeight: 900,
                        width: isCollapsed ? '32px' : '40px',
                        height: isCollapsed ? '32px' : '40px',
                        fontSize: isCollapsed ? '0.9rem' : '1.1rem'
                    }}>
                        {user?.full_name?.charAt(0).toUpperCase()}
                    </div>
                    {!isCollapsed && (
                        <div style={{ overflow: 'hidden', animation: 'fadeIn 0.3s ease' }}>
                            <p style={{ fontWeight: 800, fontSize: '0.85rem', color: '#FDFDF1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {user?.full_name}
                            </p>
                            <p style={{ fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(253, 253, 241, 0.5)', fontWeight: 800 }}>
                                {user?.role === 'admin' ? 'Administrator' : 'Staf Kasir'}
                            </p>
                        </div>
                    )}
                </div>
                <button
                    onClick={handleLogout}
                    className="nav-item logout-btn"
                    style={{
                        width: '100%',
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                        marginTop: '16px',
                        padding: isCollapsed ? '12px' : '10px 16px',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: isCollapsed ? 'center' : 'flex-start',
                        gap: '12px',
                        color: '#fca5a5'
                    }}
                    title={isCollapsed ? 'Keluar Sistem' : ''}
                >
                    <LogOut size={18} />
                    {!isCollapsed && <span style={{ fontWeight: 700, animation: 'fadeIn 0.3s ease' }}>Keluar</span>}
                </button>
            </div>
        </aside>
    );
}
