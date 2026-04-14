import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, User, Bot, HelpCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function ChatbotWidget() {
    const { user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'assistant', content: 'Halo! Saya Smart Café Assistant. Ada yang bisa saya bantu terkait penggunaan sistem MorsCafe?' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (isOpen) scrollToBottom();
    }, [messages, isOpen]);

    const handleSend = async (content = input) => {
        if (!content.trim() || loading) return;

        const userMsg = { role: 'user', content };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        try {
            const res = await api.post('/chatbot', { message: content });
            setMessages(prev => [...prev, { role: 'assistant', content: res.data.reply }]);
        } catch (err) {
            console.error('Chatbot error:', err);
            setMessages(prev => [...prev, { role: 'assistant', content: 'Maaf, saya sedang mengalami kendala teknis. Silakan coba lagi nanti.' }]);
        } finally {
            setLoading(false);
        }
    };

    const quickHelp = user?.role === 'admin'
        ? [
            { label: 'Cara tambah menu', query: 'Bagaimana cara menambah menu baru?' },
            { label: 'Cek stok bahan', query: 'Bagaimana cara cek stok bahan baku?' },
            { label: 'Laporan shift', query: 'Di mana saya bisa melihat laporan shift?' },
            { label: 'Audit keamanan', query: 'Apa itu fitur audit keamanan?' }
        ]
        : [
            { label: 'Cara transaksi', query: 'Bagaimana alur melakukan transaksi kasir?' },
            { label: 'Buka/Tutup Shift', query: 'Bagaimana cara memulai dan mengakhiri shift?' },
            { label: 'Riwayat hari ini', query: 'Bagaimana melihat transaksi yang baru saja dilakukan?' },
            { label: 'Masalah pembayaran', query: 'Solusi jika pembayaran pelanggan gagal?' }
        ];

    if (!user) return null;

    return (
        <>
            {/* Floating Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    position: 'fixed',
                    bottom: '24px',
                    right: '24px',
                    width: '60px',
                    height: '60px',
                    borderRadius: '30px',
                    backgroundColor: '#01311F',
                    color: '#FDFDF1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 32px rgba(1, 49, 31, 0.3)',
                    cursor: 'pointer',
                    border: 'none',
                    zIndex: 2000,
                    transition: 'transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                }}
                className="chatbot-toggle-btn"
            >
                {isOpen ? <X size={28} /> : <MessageCircle size={28} />}
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div style={{
                    position: 'fixed',
                    bottom: '100px',
                    right: '24px',
                    width: '380px',
                    height: '550px',
                    background: '#FDFDF1',
                    borderRadius: '24px',
                    boxShadow: '0 12px 48px rgba(0,0,0,0.15)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    zIndex: 2000,
                    border: '1px solid rgba(1, 49, 31, 0.1)',
                    animation: 'slideUp 0.3s ease'
                }}>
                    {/* Header */}
                    <div style={{
                        padding: '20px',
                        background: '#01311F',
                        color: '#FDFDF1',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                    }}>
                        <div style={{ background: 'rgba(255,255,255,0.2)', padding: '8px', borderRadius: '12px' }}>
                            <Bot size={20} />
                        </div>
                        <div>
                            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>Smart Café Assistant</h4>
                            <span style={{ fontSize: '0.65rem', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Online • {user.role} Mode</span>
                        </div>
                    </div>

                    {/* Chat Area */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {messages.map((msg, i) => (
                            <div key={i} style={{
                                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                                maxWidth: '85%',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start'
                            }}>
                                <div style={{
                                    padding: '12px 16px',
                                    borderRadius: msg.role === 'user' ? '18px 18px 2px 18px' : '18px 18px 18px 2px',
                                    background: msg.role === 'user' ? '#01311F' : 'white',
                                    color: msg.role === 'user' ? 'white' : '#01311F',
                                    fontSize: '0.85rem',
                                    lineHeight: '1.5',
                                    boxShadow: msg.role === 'user' ? 'none' : '0 2px 10px rgba(0,0,0,0.05)',
                                    border: msg.role === 'user' ? 'none' : '1px solid #eee'
                                }}>
                                    <div className="chatbot-md"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div style={{ alignSelf: 'flex-start', background: 'white', padding: '12px 16px', borderRadius: '18px 18px 18px 2px', border: '1px solid #eee' }}>
                                <div className="typing-loader"><span></span><span></span><span></span></div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick Help */}
                    {messages.length === 1 && (
                        <div style={{ padding: '0 20px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#4a6b5d', textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <HelpCircle size={12} /> Quick Help
                            </p>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                {quickHelp.map((btn, i) => (
                                    <button
                                        key={i}
                                        onClick={() => handleSend(btn.query)}
                                        style={{
                                            padding: '8px 14px',
                                            borderRadius: '20px',
                                            border: '1px solid #01311F',
                                            background: 'transparent',
                                            color: '#01311F',
                                            fontSize: '0.75rem',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                            transition: 'all 0.2s'
                                        }}
                                        onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(1, 49, 31, 0.05)' }}
                                        onMouseOut={(e) => { e.currentTarget.style.background = 'transparent' }}
                                    >
                                        🔘 {btn.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Input Area */}
                    <div style={{ padding: '20px', background: 'white', borderTop: '1px solid #eee' }}>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Tanyakan sesuatu..."
                                style={{
                                    width: '100%',
                                    padding: '12px 45px 12px 16px',
                                    borderRadius: '12px',
                                    border: '1.5px solid #e2e8f0',
                                    fontSize: '0.85rem',
                                    outline: 'none',
                                    background: '#f8faf6'
                                }}
                            />
                            <button
                                onClick={() => handleSend()}
                                style={{
                                    position: 'absolute',
                                    right: '8px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: '#01311F',
                                    color: 'white',
                                    border: 'none',
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer'
                                }}
                            >
                                <Send size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .typing-loader { display: flex; gap: 4px; }
                .typing-loader span { width: 6px; height: 6px; background: #01311F; border-radius: 50%; animation: bounce 1.4s infinite ease-in-out both; }
                .typing-loader span:nth-child(1) { animation-delay: -0.32s; }
                .typing-loader span:nth-child(2) { animation-delay: -0.16s; }
                @keyframes bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1.0); } }
                @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

                .chatbot-md { margin: 0; }
                .chatbot-md p { margin: 0 0 8px 0; }
                .chatbot-md p:last-child { margin-bottom: 0; }
                .chatbot-md ol, .chatbot-md ul { margin: 6px 0; padding-left: 20px; }
                .chatbot-md ol li, .chatbot-md ul li { margin-bottom: 4px; line-height: 1.5; }
                .chatbot-md strong { font-weight: 700; }
                .chatbot-md code { background: rgba(1, 49, 31, 0.08); padding: 1px 5px; border-radius: 4px; font-size: 0.8rem; font-family: 'Courier New', monospace; }
                .chatbot-md pre { background: rgba(1, 49, 31, 0.06); padding: 10px; border-radius: 8px; overflow-x: auto; margin: 6px 0; }
                .chatbot-md pre code { background: none; padding: 0; }
                .chatbot-md h1, .chatbot-md h2, .chatbot-md h3, .chatbot-md h4 { margin: 8px 0 4px 0; font-weight: 700; }
                .chatbot-md h3 { font-size: 0.85rem; }
                .chatbot-md h4 { font-size: 0.82rem; }
                .chatbot-md blockquote { border-left: 3px solid #01311F; margin: 6px 0; padding: 4px 10px; opacity: 0.85; }
            `}</style>
        </>
    );
}
