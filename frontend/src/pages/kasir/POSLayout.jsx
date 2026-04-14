import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast, formatRupiah } from '../../lib/utils';
import { ShoppingCart, ShoppingBag, Search, CreditCard, Wallet, Banknote, Coffee, Utensils, Sandwich, Cookie, X, CheckCircle2, QrCode } from 'lucide-react';

export default function POSLayout() {
    const { addToast, ToastContainer } = useToast();
    const [categories, setCategories] = useState([]);
    const [menus, setMenus] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [cart, setCart] = useState([]);
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [customerName, setCustomerName] = useState('');
    const [taxPercentage, setTaxPercentage] = useState(0);
    const [discountAmount, setDiscountAmount] = useState(0);
    const [paidAmount, setPaidAmount] = useState(0);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [showReceipt, setShowReceipt] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeShift, setActiveShift] = useState(null);

    const loadData = async () => {
        setLoading(true);
        setError(null);
        try {
            const [catRes, menuRes, shiftRes] = await Promise.all([
                api.get('/menu/categories').catch(e => { throw new Error(`Kategori: ${e.message}`); }),
                api.get('/menu/menus/available').catch(e => { throw new Error(`Menu: ${e.message}`); }),
                api.get('/shifts/active').catch(e => { throw new Error(`Shift: ${e.message}`); })
            ]);

            setCategories(catRes.data.filter(c => c.is_active));
            setMenus(menuRes.data);
            setActiveShift(shiftRes.data);
        } catch (err) {
            console.error('POS loadData error:', err);
            setError(err.message);
            addToast(`Gagal memuat data: ${err.message}`, 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    const filteredMenus = menus.filter(m => {
        const matchCat = selectedCategory === 'all' || m.category_id === parseInt(selectedCategory);
        const matchSearch = String(m?.name || '').toLowerCase().includes(String(search || '').toLowerCase());
        return matchCat && matchSearch;
    });

    const addToCart = (menu) => {
        if (!activeShift) return addToast('Buka shift terlebih dahulu!', 'warning');
        setCart(prev => {
            const existing = prev.find(item => item.id === menu.id);
            if (existing) return prev.map(item => item.id === menu.id ? { ...item, qty: item.qty + 1 } : item);
            return [...prev, { ...menu, qty: 1 }];
        });
    };

    const updateQty = (id, delta) => {
        setCart(prev => prev.map(item => item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item));
    };

    const removeFromCart = (id) => setCart(prev => prev.filter(item => item.id !== id));

    const subtotal = cart.reduce((sum, item) => sum + (item.selling_price * item.qty), 0);
    const taxAmount = Math.round((subtotal - discountAmount) * (taxPercentage / 100));
    const total = Math.round(subtotal - discountAmount + taxAmount);
    const changeAmount = Math.max(0, Math.round(paidAmount - total));

    const handleCheckout = async () => {
        if (cart.length === 0) return addToast('Keranjang kosong', 'warning');
        if (!customerName.trim()) return addToast('Nama pelanggan wajib diisi!', 'warning');
        if (paymentMethod === 'cash' && paidAmount < total) return addToast('Uang tunai kurang', 'warning');

        try {
            const res = await api.post('/transactions', {
                payment_method: paymentMethod,
                shift_id: activeShift.id,
                customer_name: customerName,
                tax_percentage: taxPercentage,
                discount_amount: discountAmount,
                paid_amount: paidAmount,
                items: cart.map(item => ({ menu_id: item.id, qty: item.qty, price: item.selling_price }))
            });
            setShowReceipt(res.data);
            setShowPaymentModal(false);
            setCart([]);
            setCustomerName('');
            setTaxPercentage(0);
            setDiscountAmount(0);
            setPaidAmount(0);
            loadData(); // Refresh stock
            addToast('Transaksi berhasil!', 'success');
        } catch (err) {
            addToast(err.response?.data?.error || 'Transaksi gagal', 'error');
        }
    };

    const printReceipt = () => {
        window.print();
    };

    const getMenuIcon = (catName) => {
        const name = catName?.toLowerCase() || '';
        if (name.includes('coffee')) return <Coffee size={32} />;
        if (name.includes('meal')) return <Utensils size={32} />;
        if (name.includes('snack')) return <Cookie size={32} />;
        return <Sandwich size={32} />;
    };

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F8FAF6', gap: '20px' }}>
            <div className="spinner" style={{ width: '40px', height: '40px', border: '4px solid #e2e8f0', borderTopColor: '#01311F', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
            <p style={{ fontWeight: 600, color: '#4a6b5d' }}>Menyiapkan menu morscafe...</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );

    if (error) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F8FAF6', gap: '16px', padding: '20px', textAlign: 'center' }}>
            <div style={{ color: '#ef4444', marginBottom: '8px' }}><X size={48} /></div>
            <h2 style={{ color: '#01311F' }}>Oops! Gagal Memuat Data</h2>
            <p style={{ color: '#4a6b5d', maxWidth: '400px' }}>{error}. Pastikan server backend sudah menyala dan koneksi internet stabil.</p>
            <button className="btn btn-primary" onClick={loadData} style={{ marginTop: '12px' }}>Coba Lagi Sekarang</button>
        </div>
    );

    return (
        <>
            <ToastContainer />
            <div className="pos-container no-print">
                {/* Left Side: Menus */}
                <div className="pos-left">
                    <div className="page-header" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                            <h2 style={{ fontSize: '1.5rem' }}>MorsCafe POS</h2>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                {!activeShift ? <span className="text-danger" style={{ fontSize: '0.8rem' }}>⚠️ Belum buka shift</span> : <span className="text-success" style={{ fontSize: '0.8rem' }}>✅ Shift Aktif</span>}
                            </div>
                        </div>
                        <div className="search-container" style={{ position: 'relative', flex: '1', minWidth: '200px', maxWidth: '300px' }}>
                            <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
                            <input
                                className="form-control"
                                placeholder="Cari menu..."
                                style={{ paddingLeft: 40, background: 'white', borderRadius: '16px', height: '40px' }}
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="category-tabs">
                        <div className={`category-tab ${selectedCategory === 'all' ? 'active' : ''}`} onClick={() => setSelectedCategory('all')}>Semua</div>
                        {categories.map(c => (
                            <div key={c.id} className={`category-tab ${selectedCategory === c.id ? 'active' : ''}`} onClick={() => setSelectedCategory(c.id)}>{c.name}</div>
                        ))}
                    </div>

                    <div className="menu-grid">
                        {filteredMenus.map(m => (
                            <div key={m.id} className="menu-item-card" onClick={() => addToCart(m)}>
                                <div style={{ color: '#01311F', display: 'flex', justifyContent: 'center', marginBottom: '12px', opacity: 0.8 }}>
                                    {getMenuIcon(m.category_name)}
                                </div>
                                <div className="menu-name">{m.name}</div>
                                <div className="menu-price">{formatRupiah(m.selling_price)}</div>
                            </div>
                        ))}
                        {filteredMenus.length === 0 && <p style={{ textAlign: 'center', gridColumn: '1/-1', padding: '40px', color: '#94a3b8' }}>Menu tidak ditemukan</p>}
                    </div>
                </div>

                {/* Right Side: Cart */}
                <div className="pos-right">
                    <div className="card-header" style={{ borderBottom: '1.5px solid #FDFDF1', background: '#F8FAF6' }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 10 }}><ShoppingCart size={18} /> Keranjang</h3>
                        <button className="btn btn-outline btn-xs" onClick={() => setCart([])}>Bersihkan</button>
                    </div>

                    <div className="cart-items">
                        {cart.length === 0 ? (
                            <div style={{ textAlign: 'center', marginTop: '60px', color: '#cbd5e1' }}>
                                <ShoppingBag size={64} style={{ marginBottom: '16px', opacity: 0.2 }} />
                                <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Keranjang Kosong</p>
                                <p style={{ fontSize: '0.8rem' }}>Pilih menu di samping</p>
                            </div>
                        ) : (
                            cart.map(item => (
                                <div key={item.id} className="cart-item">
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#01311F' }}>{item.name}</div>
                                        <div style={{ fontSize: '0.8rem', color: '#4a6b5d', fontWeight: 600 }}>{formatRupiah(item.selling_price)}</div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <button className="qty-btn" onClick={() => updateQty(item.id, -1)}>-</button>
                                            <span style={{ fontWeight: 800, minWidth: '20px', textAlign: 'center' }}>{item.qty}</span>
                                            <button className="qty-btn" onClick={() => updateQty(item.id, 1)}>+</button>
                                        </div>
                                        <button onClick={() => removeFromCart(item.id)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="cart-footer">
                        <div style={{ marginBottom: '16px' }}>
                            <div className="form-group" style={{ marginBottom: '12px' }}>
                                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#4a6b5d' }}>Nama Pelanggan</label>
                                <input
                                    className="form-control"
                                    style={{ height: '36px', fontSize: '0.85rem' }}
                                    placeholder="Wajib diisi..."
                                    required
                                    value={customerName}
                                    onChange={e => setCustomerName(e.target.value)}
                                />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '8px' }}>
                                <div className="form-group">
                                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#4a6b5d' }}>Pajak (%)</label>
                                    <input
                                        type="number"
                                        className="form-control"
                                        style={{ height: '36px', fontSize: '0.85rem' }}
                                        value={taxPercentage}
                                        placeholder="0"
                                        onChange={e => setTaxPercentage(parseFloat(e.target.value) || 0)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#4a6b5d' }}>Diskon (Rp)</label>
                                    <input
                                        type="number"
                                        className="form-control"
                                        style={{ height: '36px', fontSize: '0.85rem' }}
                                        value={discountAmount}
                                        placeholder="0"
                                        onChange={e => setDiscountAmount(parseFloat(e.target.value) || 0)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '12px', marginBottom: '12px' }}>
                            <div className="total-row" style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                <span>Subtotal</span>
                                <span>{formatRupiah(Math.round(subtotal))}</span>
                            </div>
                            {discountAmount > 0 && (
                                <div className="total-row" style={{ fontSize: '0.85rem', color: '#ef4444' }}>
                                    <span>Diskon</span>
                                    <span>-{formatRupiah(Math.round(discountAmount))}</span>
                                </div>
                            )}
                            {taxPercentage > 0 && (
                                <div className="total-row" style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                    <span>Pajak ({taxPercentage}%)</span>
                                    <span>{formatRupiah(Math.round(taxAmount))}</span>
                                </div>
                            )}
                            <div className="total-row" style={{ marginTop: '8px', borderTop: '2px dashed #e2e8f0', paddingTop: '8px' }}>
                                <span className="total-label">Total Gede</span>
                                <span className="total-value">{formatRupiah(Math.round(total))}</span>
                            </div>
                        </div>

                        <button
                            className="btn btn-primary btn-checkout"
                            onClick={() => setShowPaymentModal(true)}
                            disabled={!activeShift || cart.length === 0}
                        >
                            Bayar Sekarang
                        </button>
                    </div>
                </div>
            </div>

            {/* Payment Processing Modal */}
            {showPaymentModal && (
                <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
                    <div className="modal" style={{ maxWidth: '450px' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Pemrosesan Pembayaran</h3>
                            <button onClick={() => setShowPaymentModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body">
                            <div style={{ textAlign: 'center', marginBottom: '24px', background: '#F8FAF6', padding: '20px', borderRadius: '16px' }}>
                                <p style={{ fontSize: '0.9rem', color: '#4a6b5d', marginBottom: '4px' }}>Total yang harus dibayar</p>
                                <h1 style={{ fontWeight: 900, color: '#01311F' }}>{formatRupiah(Math.round(total))}</h1>
                            </div>

                            <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4a6b5d', textTransform: 'uppercase', marginBottom: '12px' }}>Pilih Metode</p>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '24px' }}>
                                <button className={`btn ${paymentMethod === 'cash' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPaymentMethod('cash')}>
                                    <Banknote size={16} /> Cash
                                </button>
                                <button className={`btn ${paymentMethod === 'qris' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPaymentMethod('qris')}>
                                    <QrCode size={16} /> QRIS
                                </button>
                                <button className={`btn ${paymentMethod === 'transfer' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPaymentMethod('transfer')}>
                                    <CreditCard size={16} /> Bank
                                </button>
                            </div>

                            {paymentMethod === 'cash' ? (
                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4a6b5d' }}>Uang Tunai Diterima</label>
                                    <input
                                        type="number"
                                        className="form-control"
                                        style={{ height: '48px', fontSize: '1.2rem', fontWeight: 700, textAlign: 'center' }}
                                        autoFocus
                                        value={paidAmount}
                                        placeholder="0"
                                        onChange={e => setPaidAmount(parseFloat(e.target.value) || 0)}
                                    />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', padding: '12px', background: paidAmount >= total ? '#f0fdf4' : '#fef2f2', borderRadius: '12px' }}>
                                        <span style={{ fontWeight: 600 }}>{paidAmount >= total ? 'Kembalian' : 'Kekurangan'}</span>
                                        <span style={{ fontWeight: 800, color: paidAmount >= total ? '#166534' : '#991b1b' }}>
                                            {formatRupiah(Math.round(Math.abs(paidAmount - total)))}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', marginBottom: '24px', padding: '20px', border: '2px dashed #01311F', borderRadius: '16px' }}>
                                    {paymentMethod === 'qris' ? (
                                        <>
                                            <div style={{ background: '#eee', width: '150px', height: '150px', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <QrCode size={100} />
                                            </div>
                                            <p style={{ fontSize: '0.8rem', fontWeight: 600 }}>Tunjukkan QRIS ke Pelanggan</p>
                                        </>
                                    ) : (
                                        <>
                                            <div style={{ color: '#01311F', marginBottom: '12px' }}><CreditCard size={48} style={{ margin: '0 auto' }} /></div>
                                            <p style={{ fontWeight: 700 }}>Bank BCA: 123456789</p>
                                            <p style={{ fontSize: '0.8rem' }}>A/N MorsCafe Indonesia</p>
                                        </>
                                    )}
                                    <p style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '12px' }}>*Konfirmasi setelah cek mutasi/berhasil</p>
                                </div>
                            )}

                            <button
                                className="btn btn-primary"
                                style={{ width: '100%', padding: '16px', fontWeight: 800 }}
                                onClick={handleCheckout}
                                disabled={paymentMethod === 'cash' && paidAmount < total}
                            >
                                Konfirmasi & Selesaikan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Success Modal / Printable Receipt */}
            {showReceipt && (
                <div className="modal-overlay no-print" onClick={() => setShowReceipt(null)}>
                    <div className="modal" style={{ maxWidth: '400px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                        <div className="modal-body" style={{ padding: '30px' }}>
                            <div style={{ color: '#01311F', marginBottom: '16px' }}>
                                <CheckCircle2 size={64} style={{ margin: '0 auto' }} />
                            </div>
                            <h2 style={{ fontWeight: 800, color: '#01311F', marginBottom: '8px' }}>Transaksi Berhasil!</h2>
                            <p style={{ color: '#4a6b5d', marginBottom: '24px' }}>Invoice #{showReceipt.transaction.invoice_number}</p>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button className="btn btn-outline" style={{ flex: 1 }} onClick={printReceipt}>Cetak Struk</button>
                                <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setShowReceipt(null)}>Lanjut POS</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Print Area (Hidden in UI) */}
            {showReceipt && (
                <div className="print-only">
                    <div style={{ padding: '20px', fontFamily: 'monospace', width: '300px', margin: '0 auto', textAlign: 'center' }}>
                        <h2 style={{ margin: '0 0 5px' }}>MorsCafe</h2>
                        <p style={{ margin: '0 0 20px', fontSize: '0.8rem' }}>Jl. Raya Cileupeung No. 123<br />Telp: 0812-3456-7890</p>
                        <div style={{ textAlign: 'left', fontSize: '0.8rem', marginBottom: '15px', borderTop: '1px dashed #000', paddingTop: '10px' }}>
                            <p style={{ margin: '0' }}>No: {showReceipt.transaction.invoice_number}</p>
                            <p style={{ margin: '0' }}>Tgl: {new Date(showReceipt.transaction.created_at).toLocaleString()}</p>
                            <p style={{ margin: '0' }}>Kasir: {showReceipt.transaction.cashier_name}</p>
                            <p style={{ margin: '0' }}>Pelanggan: {showReceipt.transaction.customer_name || '-'}</p>
                        </div>
                        <table style={{ width: '100%', fontSize: '0.8rem', borderCollapse: 'collapse', marginBottom: '15px' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px dashed #000' }}>
                                    <th style={{ textAlign: 'left', padding: '5px 0' }}>Item</th>
                                    <th style={{ textAlign: 'center', padding: '5px 0' }}>Qty</th>
                                    <th style={{ textAlign: 'right', padding: '5px 0' }}>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {showReceipt.items.map(item => (
                                    <tr key={item.id}>
                                        <td style={{ padding: '5px 0' }}>{item.menu_name}</td>
                                        <td style={{ textAlign: 'center', padding: '5px 0' }}>{item.qty}</td>
                                        <td style={{ textAlign: 'right', padding: '5px 0' }}>{formatRupiah(item.subtotal)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div style={{ borderTop: '1px dashed #000', paddingTop: '10px', fontSize: '0.8rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Subtotal:</span>
                                <span>{formatRupiah(showReceipt.transaction.subtotal)}</span>
                            </div>
                            {parseFloat(showReceipt.transaction.discount_amount) > 0 && (
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Diskon:</span>
                                    <span>-{formatRupiah(showReceipt.transaction.discount_amount)}</span>
                                </div>
                            )}
                            {parseFloat(showReceipt.transaction.tax_amount) > 0 && (
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Pajak ({showReceipt.transaction.tax_percentage}%):</span>
                                    <span>{formatRupiah(showReceipt.transaction.tax_amount)}</span>
                                </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1rem', marginTop: '5px', borderTop: '1px solid #000', paddingTop: '5px' }}>
                                <span>TOTAL:</span>
                                <span>{formatRupiah(showReceipt.transaction.total_amount)}</span>
                            </div>
                        </div>
                        <div style={{ marginTop: '15px', fontSize: '0.8rem', borderTop: '1px dashed #000', paddingTop: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Metode:</span>
                                <span>{showReceipt.transaction.payment_method.toUpperCase()}</span>
                            </div>
                            {showReceipt.transaction.payment_method === 'cash' && (
                                <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span>Bayar:</span>
                                        <span>{formatRupiah(showReceipt.transaction.paid_amount)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span>Kembali:</span>
                                        <span>{formatRupiah(showReceipt.transaction.change_amount)}</span>
                                    </div>
                                </>
                            )}
                        </div>
                        <div style={{ marginTop: '30px', borderTop: '1px dashed #000', paddingTop: '10px' }}>
                            <p style={{ margin: '0', fontSize: '0.8rem' }}>Terima Kasih</p>
                            <p style={{ margin: '0', fontSize: '0.7rem' }}>Powered by MorsCafe POS</p>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @media screen {
                    .print-only { display: none !important; }
                }
                @media print {
                    .no-print { display: none !important; }
                    .print-only { display: block !important; margin: 0; }
                    body { margin: 0; padding: 0; }
                    @page { size: 80mm auto; margin: 0; }
                }
            `}</style>
        </>
    );
}
