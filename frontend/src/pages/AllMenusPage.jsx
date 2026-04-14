import { useState, useEffect } from 'react';
import { Coffee, Search, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';

export default function AllMenusPage() {
    const [categories, setCategories] = useState([]);
    const [menus, setMenus] = useState([]);
    const [activeTab, setActiveTab] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPublicData = async () => {
            try {
                const res = await axios.get('/api/menu/public');
                setCategories(res.data.categories);
                setMenus(res.data.menus);
            } catch (err) {
                console.error('Failed to fetch menu:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchPublicData();
    }, []);

    const filteredMenus = menus.filter(item => {
        const matchesCategory = activeTab === 'all' || item.category_id === activeTab;
        const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    return (
        <div style={{ background: '#FDFDF1', minHeight: '100vh', color: '#0E0928' }}>
            {/* Simple Navbar */}
            <nav style={{
                padding: '20px 5%',
                background: '#0E0928',
                color: '#FDFDF1',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                position: 'sticky',
                top: 0,
                zIndex: 1000
            }}>
                <Link to="/" style={{ color: '#FDFDF1', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                    <ArrowLeft size={20} /> Kembali
                </Link>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ background: '#92Acfe', padding: '6px', borderRadius: '8px', color: '#0E0928' }}>
                        <Coffee size={20} />
                    </div>
                    <span style={{ fontWeight: 800 }}>MorsCafe Menu</span>
                </div>
                <div style={{ width: '80px' }}></div> {/* Spacer */}
            </nav>

            <header style={{ padding: '60px 5%', textAlign: 'center' }}>
                <h1 style={{ fontSize: '3rem', fontWeight: 900, marginBottom: '16px' }}>Katalog Lengkap</h1>
                <p style={{ color: '#5c597c' }}>Pilihan menu terbaik kami untuk hari istimewamu</p>

                {/* Search Bar */}
                <div style={{
                    maxWidth: '500px',
                    margin: '40px auto 0',
                    position: 'relative'
                }}>
                    <Search style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#5c597c' }} size={20} />
                    <input
                        type="text"
                        placeholder="Cari menu..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '16px 16px 16px 48px',
                            borderRadius: '50px',
                            border: '1.5px solid #0E0928',
                            background: '#fff',
                            fontSize: '1rem',
                            outline: 'none'
                        }}
                    />
                </div>
            </header>

            <main style={{ padding: '0 5% 100px' }}>
                {/* Category Filter */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '10px',
                    marginBottom: '40px',
                    flexWrap: 'wrap'
                }}>
                    <button
                        onClick={() => setActiveTab('all')}
                        style={{
                            padding: '10px 20px',
                            borderRadius: '50px',
                            border: '1px solid #0E0928',
                            background: activeTab === 'all' ? '#0E0928' : 'transparent',
                            color: activeTab === 'all' ? '#FDFDF1' : '#0E0928',
                            fontWeight: 700,
                            cursor: 'pointer'
                        }}
                    >Semua</button>
                    {categories.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveTab(cat.id)}
                            style={{
                                padding: '10px 20px',
                                borderRadius: '50px',
                                border: '1px solid #0E0928',
                                background: activeTab === cat.id ? '#0E0928' : 'transparent',
                                color: activeTab === cat.id ? '#FDFDF1' : '#0E0928',
                                fontWeight: 700,
                                cursor: 'pointer'
                            }}
                        >{cat.name}</button>
                    ))}
                </div>

                {loading ? (
                    <div style={{ textAlign: 'center' }}>Memuat...</div>
                ) : (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                        gap: '24px'
                    }}>
                        {filteredMenus.map(item => (
                            <div key={item.id} style={{
                                background: '#fff',
                                border: '1px solid rgba(14, 9, 40, 0.05)',
                                borderRadius: '20px',
                                overflow: 'hidden',
                                boxShadow: '0 10px 20px rgba(0,0,0,0.02)'
                            }}>
                                <div style={{ height: '220px', background: '#f8faf6', position: 'relative' }}>
                                    {item.image_url ? (
                                        <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.1 }}>
                                            <Coffee size={60} />
                                        </div>
                                    )}
                                </div>
                                <div style={{ padding: '20px' }}>
                                    <h4 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '6px' }}>{item.name}</h4>
                                    <p style={{ fontSize: '0.85rem', color: '#5c597c', margin: '0 0 16px', lineHeight: '1.4' }}>{item.description}</p>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: '1.2rem', fontWeight: 900, color: '#92Acfe' }}>
                                            Rp {parseInt(item.selling_price).toLocaleString('id-ID')}
                                        </span>
                                        <span style={{ fontSize: '0.75rem', fontWeight: 700, background: 'rgba(146, 172, 254, 0.1)', color: '#0E0928', padding: '4px 10px', borderRadius: '50px' }}>
                                            {item.category_name}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                {filteredMenus.length === 0 && !loading && (
                    <div style={{ textAlign: 'center', padding: '100px 0', color: '#5c597c' }}>
                        Menu tidak ditemukan.
                    </div>
                )}
            </main>
        </div>
    );
}
