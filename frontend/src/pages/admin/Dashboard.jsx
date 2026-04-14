import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { formatRupiah } from '../../lib/utils';
import { DollarSign, TrendingUp, ShoppingCart, AlertTriangle, RotateCcw, Package, Percent, Filter } from 'lucide-react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

export default function Dashboard() {
    const [stats, setStats] = useState(null);
    const [chart, setChart] = useState([]);
    const [payment, setPayment] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        setLoading(true);
        try {
            const [statsRes, chartRes, payRes] = await Promise.all([
                api.get('/admin/dashboard'),
                api.get('/admin/sales-chart'),
                api.get('/admin/payment-breakdown'),
            ]);
            setStats(statsRes.data);
            setChart(chartRes.data);
            setPayment(payRes.data);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadData(); }, []);

    const chartData = {
        labels: chart.map(c => new Date(c.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })),
        datasets: [{
            label: 'Pendapatan',
            data: chart.map(c => Math.round(parseFloat(c.revenue))),
            backgroundColor: '#01311F',
            borderRadius: 10,
            borderSkipped: false,
        }]
    };

    const paymentData = {
        labels: payment.map(p => p.payment_method.toUpperCase()),
        datasets: [{
            data: payment.map(p => Math.round(parseFloat(p.total))),
            backgroundColor: ['#01311F', '#0d4d35', '#2d6a4f', '#40916c', '#74c69d'],
            borderWidth: 0,
        }]
    };

    return (
        <>
            <div className="page-header" style={{ marginBottom: 24 }}>
                <div>
                    <h2>Dashboard Eksekutif</h2>
                    <p>Ringkasan Bisnis Premium MorsCafe</p>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                    <button className="btn btn-outline" onClick={loadData}><RotateCcw size={14} /> Perbarui</button>
                </div>
            </div>

            <div className="page-body">
                {loading ? <p>Memuat data...</p> : (
                    <>
                        {/* Stats */}
                        <div className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: '#f8faf6' }}><DollarSign size={20} color="#01311F" /></div>
                                <div className="stat-value">{formatRupiah(stats?.revenue_today || 0)}</div>
                                <div className="stat-label">Pendapatan Hari Ini</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: '#f8faf6' }}><TrendingUp size={20} color="#01311F" /></div>
                                <div className="stat-value">{formatRupiah(stats?.revenue_month || 0)}</div>
                                <div className="stat-label">Pendapatan Bulan Ini</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: '#f8faf6' }}><ShoppingCart size={20} color="#01311F" /></div>
                                <div className="stat-value">{stats?.transactions_today || 0}</div>
                                <div className="stat-label">Transaksi Hari Ini</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: '#f8faf6' }}><DollarSign size={20} color="#01311F" /></div>
                                <div className="stat-value">{formatRupiah(stats?.profit_today || 0)}</div>
                                <div className="stat-label">Laba Hari Ini</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: '#f8faf6' }}><Percent size={20} color="#01311F" /></div>
                                <div className="stat-value">{Math.round(stats?.margin_today || 0)}%</div>
                                <div className="stat-label">Margin Hari Ini</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon" style={{ background: (stats?.low_stock_count || 0) > 0 ? '#fef2f2' : '#f8faf6' }}>
                                    <Package size={20} color={(stats?.low_stock_count || 0) > 0 ? '#991b1b' : '#01311F'} />
                                </div>
                                <div className="stat-value">{stats?.low_stock_count || 0}</div>
                                <div className="stat-label">Stok Tipis</div>
                            </div>
                        </div>

                        <div className="grid-2">
                            {/* Sales Chart */}
                            <div className="card">
                                <div className="card-header"><h3>📊 Performa Penjualan</h3></div>
                                <div className="card-body">
                                    {chart.length > 0 ? (
                                        <Bar data={chartData} options={{
                                            responsive: true,
                                            plugins: { legend: { display: false } },
                                            scales: {
                                                y: { border: { display: false }, grid: { color: '#f1f5f9' }, ticks: { callback: v => formatRupiah(v), font: { weight: 600 } } },
                                                x: { border: { display: false }, grid: { display: false }, ticks: { font: { weight: 600 } } }
                                            }
                                        }} />
                                    ) : (
                                        <p style={{ textAlign: 'center', color: '#94a3b8', padding: 40 }}>Belum ada data</p>
                                    )}
                                </div>
                            </div>

                            {/* Payment Breakdown */}
                            <div className="card">
                                <div className="card-header"><h3>💳 Analitik Pembayaran</h3></div>
                                <div className="card-body" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
                                    {payment.length > 0 ? (
                                        <div style={{ maxWidth: 220 }}>
                                            <Doughnut data={paymentData} options={{ responsive: true, plugins: { legend: { position: 'bottom', labels: { font: { weight: 600 } } } } }} />
                                        </div>
                                    ) : (
                                        <p style={{ color: '#94a3b8' }}>Belum ada data</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Best Selling */}
                        <div className="card" style={{ marginTop: 24 }}>
                            <div className="card-header"><h3>🏆 Produk Terlaris Hari Ini</h3></div>
                            <div className="table-container">
                                <table>
                                    <thead>
                                        <tr><th>#</th><th>Menu</th><th>Unit Terjual</th><th>Dampak Pendapatan</th></tr>
                                    </thead>
                                    <tbody>
                                        {stats?.best_selling.map((item, i) => (
                                            <tr key={i}>
                                                <td><span style={{ fontWeight: 800, color: i < 3 ? '#01311F' : '#94a3b8' }}>{i + 1}</span></td>
                                                <td style={{ fontWeight: 700, color: '#01311F' }}>{item.menu_name}</td>
                                                <td><span className="badge badge-neutral" style={{ fontWeight: 700 }}>{Math.round(item.total_qty)} unit</span></td>
                                                <td style={{ fontWeight: 800, color: '#01311F' }}>{formatRupiah(item.total_revenue)}</td>
                                            </tr>
                                        ))}
                                        {(stats?.best_selling.length || 0) === 0 && (
                                            <tr><td colSpan={4} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Belum ada data</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Pending Refunds Alert */}
                        {(stats?.pending_refunds || 0) > 0 && (
                            <div style={{ marginTop: 24, padding: '18px 24px', background: '#fffbeb', borderRadius: 18, display: 'flex', alignItems: 'center', gap: 14, border: '1.5px solid #fef3c7' }}>
                                <AlertTriangle size={24} color="#92400e" strokeWidth={2.5} />
                                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#92400e' }}>
                                    Perhatian! Ada {stats.pending_refunds} permintaan refund menunggu tinjauan Anda
                                </span>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
