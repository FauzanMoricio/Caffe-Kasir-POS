import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../lib/utils';
import { Coffee, ArrowRight } from 'lucide-react';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const { addToast, ToastContainer } = useToast();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await login(username, password);
        } catch (err) {
            addToast(err.response?.data?.error || 'Login gagal. Cek username/password.', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page" style={{
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #01311F 0%, #001f14 100%)',
            padding: '20px'
        }}>
            <ToastContainer />
            <div className="card" style={{
                width: '100%',
                maxWidth: '420px',
                padding: '50px 40px',
                textAlign: 'center',
                background: 'rgba(253, 253, 241, 0.98)',
                borderRadius: '24px',
                boxShadow: '0 30px 60px rgba(0, 0, 0, 0.4)'
            }}>
                <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '70px',
                    height: '70px',
                    borderRadius: '20px',
                    background: '#01311F',
                    color: '#FDFDF1',
                    marginBottom: '24px',
                    boxShadow: '0 8px 20px rgba(1, 49, 31, 0.3)'
                }}>
                    <Coffee size={36} />
                </div>

                <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#01311F', marginBottom: '8px', letterSpacing: '-0.02em' }}>MorsCafe</h1>
                <p style={{ color: '#4a6b5d', marginBottom: '40px', fontSize: '0.95rem', fontWeight: 500 }}>Premium Coffee Management</p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group" style={{ textAlign: 'left' }}>
                        <label style={{ color: '#01311F', fontWeight: 700 }}>Username</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Masukkan username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            style={{ padding: '14px 18px', border: '1.5px solid #e2e8f0' }}
                        />
                    </div>
                    <div className="form-group" style={{ textAlign: 'left', marginBottom: '32px' }}>
                        <label style={{ color: '#01311F', fontWeight: 700 }}>Password</label>
                        <input
                            type="password"
                            className="form-control"
                            placeholder="Masukkan password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            style={{ padding: '14px 18px', border: '1.5px solid #e2e8f0' }}
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: '16px',
                            fontSize: '1rem',
                            borderRadius: '16px',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            gap: '12px'
                        }}
                    >
                        {loading ? 'Masuk...' : 'Sign In'}
                        {!loading && <ArrowRight size={18} />}
                    </button>
                </form>

                <p style={{ marginTop: '40px', fontSize: '0.75rem', color: '#889990', fontWeight: 600, letterSpacing: '0.05em' }}>
                    v2.0 Premium • MorsCafe Management System
                </p>
            </div>
        </div>
    );
}
