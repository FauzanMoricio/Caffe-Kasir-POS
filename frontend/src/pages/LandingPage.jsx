import { useState, useEffect } from 'react';
import { Coffee, ChevronRight, MapPin, Clock, Phone, Instagram, Facebook, Twitter, Star, Image as ImageIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import PixelTransition from '../components/animations/PixelTransition';
import ElectricBorder from '../components/animations/ElectricBorder';

export default function LandingPage() {
    const [menus, setMenus] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPublicData = async () => {
            try {
                const res = await axios.get('/api/menu/public');
                setMenus(res.data.menus.slice(0, 4));
            } catch (err) {
                console.error('Failed to fetch menu:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchPublicData();
    }, []);

    useEffect(() => {
        if (loading) return;

        // Reveal animation on scroll
        const revealCallback = (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                }
            });
        };

        const observer = new IntersectionObserver(revealCallback, { threshold: 0.1 });
        const revealElements = document.querySelectorAll('.reveal, .reveal-scale');
        revealElements.forEach(el => observer.observe(el));

        return () => observer.disconnect();
    }, [loading]);

    return (
        <div style={{ background: '#FDFDF1', color: '#0E0928', overflowX: 'hidden' }}>
            {/* Navigation */}
            <nav style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                padding: '30px 5%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                zIndex: 100,
                background: 'linear-gradient(to bottom, rgba(14, 9, 40, 0.4), transparent)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{
                        background: 'linear-gradient(135deg, #92Acfe, #6c8efc)',
                        padding: '10px',
                        borderRadius: '14px',
                        boxShadow: '0 0 20px rgba(146, 172, 254, 0.4)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <Coffee size={24} color="#0E0928" />
                    </div>
                    <h1 style={{ color: '#fff', fontSize: '1.8rem', fontWeight: 900, letterSpacing: '-0.04em', margin: 0 }}>MorsCafe</h1>
                </div>
                <div style={{ display: 'flex', gap: '30px', alignItems: 'center' }}>
                    <a href="#about" style={{ color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: '0.95rem' }}>Tentang Kami</a>
                    <a href="#menu" style={{ color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: '0.95rem' }}>Menu</a>
                    <a href="#gallery" style={{ color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: '0.95rem' }}>Galeri</a>
                </div>
            </nav>

            {/* Hero Section */}
            <section style={{
                height: '100vh',
                width: '100%',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                overflow: 'hidden'
            }}>
                {/* Background Image with Overlay */}
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    background: 'url("/assets/landing/hero_bg.png") center/cover no-repeat',
                    zIndex: 0
                }}></div>
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    background: 'linear-gradient(to bottom, rgba(14, 9, 40, 0.7), rgba(14, 9, 40, 0.9))',
                    zIndex: 1
                }}></div>

                <div style={{ position: 'relative', zIndex: 2, padding: '0 5%', maxWidth: '900px' }}>
                    <span className="animate-fade" style={{
                        color: '#92Acfe',
                        fontWeight: 800,
                        letterSpacing: '0.3em',
                        textTransform: 'uppercase',
                        fontSize: '0.9rem',
                        display: 'block',
                        marginBottom: '20px',
                        animationDelay: '0.2s'
                    }}>Pengalaman Kopi Eksklusif</span>
                    <h2 className="animate-slide-up" style={{
                        fontSize: '5rem',
                        color: '#fff',
                        fontWeight: 900,
                        letterSpacing: '-0.04em',
                        lineHeight: 1.1,
                        marginBottom: '30px',
                        animationDelay: '0.4s'
                    }}>Seni Seduhan <br />Sempurna.</h2>
                    <p className="animate-fade" style={{
                        color: 'rgba(255,255,255,0.7)',
                        fontSize: '1.2rem',
                        lineHeight: 1.6,
                        marginBottom: '40px',
                        maxWidth: '600px',
                        margin: '0 auto 40px',
                        animationDelay: '0.6s'
                    }}>Nikmati cita rasa canggih dari biji kopi pilihan dalam suasana modern yang tenang, dirancang khusus bagi pecinta kopi sejati.</p>
                    <div className="animate-slide-up" style={{ display: 'flex', gap: '20px', justifyContent: 'center', animationDelay: '0.8s' }}>
                        <a href="#menu" style={{
                            background: '#92Acfe',
                            color: '#0E0928',
                            padding: '18px 40px',
                            borderRadius: '50px',
                            textDecoration: 'none',
                            fontWeight: 800,
                            fontSize: '1rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            transition: 'all 0.3s'
                        }}>Jelajahi Menu Kami <ChevronRight size={20} /></a>
                        <a href="#location" style={{
                            border: '2px solid rgba(255,255,255,0.3)',
                            color: '#fff',
                            padding: '18px 40px',
                            borderRadius: '50px',
                            textDecoration: 'none',
                            fontWeight: 700,
                            fontSize: '1rem'
                        }}>Kunjungi Kami</a>
                    </div>
                </div>
            </section>

            {/* About Section */}
            <section id="about" style={{ padding: '120px 5%', background: '#fff' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '80px', alignItems: 'center' }}>
                    <div className="reveal" style={{ flex: '1', minWidth: '320px' }}>
                        <div style={{ position: 'relative' }}>
                            <div style={{
                                width: '100%',
                                height: '500px',
                                background: 'url("/assets/landing/about_bg.png") center/cover',
                                borderRadius: '30px',
                                boxShadow: '0 30px 60px rgba(14, 9, 40, 0.1)'
                            }}></div>
                            <div className="reveal-scale" style={{
                                position: 'absolute',
                                bottom: '-30px',
                                right: '-30px',
                                background: 'linear-gradient(135deg, #92Acfe, #6c8efc)',
                                padding: '40px',
                                borderRadius: '24px',
                                boxShadow: '0 20px 40px rgba(14, 9, 40, 0.1)',
                                transitionDelay: '0.4s'
                            }}>
                                <h4 style={{ fontSize: '2.5rem', fontWeight: 900, margin: 0, color: '#0E0928' }}>15+</h4>
                                <p style={{ fontSize: '0.9rem', fontWeight: 700, margin: 0, opacity: 0.8 }}>Tahun Keahlian</p>
                            </div>
                        </div>
                    </div>
                    <div className="reveal" style={{ flex: '1', minWidth: '320px', transitionDelay: '0.2s' }}>
                        <h3 style={{ fontSize: '3rem', fontWeight: 900, marginBottom: '30px' }}>Kisah Kami</h3>
                        <p style={{ fontSize: '1.2rem', lineHeight: 1.8, color: '#5c597c', marginBottom: '40px' }}>
                            MorsCafe lahir dari gairah akan metode seduh tradisional yang dipadukan dengan inovasi modern. Kami percaya setiap cangkir menceritakan kualitas, dedikasi, dan kebahagiaan sederhana dari seduhan yang dibuat dengan sepenuh hati.
                        </p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
                            <div className="reveal" style={{ transitionDelay: '0.4s' }}>
                                <h5 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '10px' }}>Biji Kopi Premium</h5>
                                <p style={{ fontSize: '0.95rem', color: '#5c597c' }}>Didatangkan langsung dari perkebunan kopi terbaik di seluruh dunia.</p>
                            </div>
                            <div className="reveal" style={{ transitionDelay: '0.5s' }}>
                                <h5 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '10px' }}>Barista Ahli</h5>
                                <p style={{ fontSize: '0.95rem', color: '#5c597c' }}>Para perajin terampil yang berdedikasi untuk ekstraksi sempurna di setiap sajian.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Menu Preview Section */}
            <section id="menu" style={{ padding: '120px 5%', background: '#FDFDF1', textAlign: 'center' }}>
                <div className="reveal" style={{ marginBottom: '70px' }}>
                    <span style={{ color: '#92Acfe', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.2em', display: 'block', marginBottom: '15px' }}>Spesial Kami</span>
                    <h3 style={{ fontSize: '3.5rem', fontWeight: 900, color: '#0E0928', letterSpacing: '-0.03em' }}>Pilihan Unggulan</h3>
                    <div style={{ width: '60px', height: '4px', background: '#92Acfe', margin: '20px auto 0', borderRadius: '2px' }}></div>
                </div>

                <div className="reveal" style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '40px',
                    justifyContent: 'center',
                    maxWidth: '1300px',
                    margin: '0 auto 80px'
                }}>
                    {loading ? (
                        [1, 2, 3].map(i => <div key={i} style={{ width: '280px', height: '360px', background: 'rgba(0,0,0,0.03)', borderRadius: '24px' }}></div>)
                    ) : (
                        menus.map((item, idx) => {
                            const DEFAULT_IMG = "/public/uploads/menus/default-menu.png";
                            const displayImage = item.image_url || DEFAULT_IMG;

                            return (
                                <div key={item.id} className="reveal-scale" style={{
                                    width: '280px',
                                    transitionDelay: `${idx * 0.1}s`,
                                    position: 'relative'
                                }}>
                                    <ElectricBorder
                                        color="#000000"
                                        speed={1}
                                        chaos={0.20}
                                        borderRadius={26}
                                    >
                                        <div style={{
                                            background: '#fff',
                                            borderRadius: '24px',
                                            overflow: 'hidden',
                                            boxShadow: '0 15px 35px rgba(14, 9, 40, 0.04)',
                                            textAlign: 'left',
                                            border: '1px solid rgba(14, 9, 40, 0.03)',
                                            width: '100%'
                                        }}>
                                            <div style={{ height: '220px', overflow: 'hidden', position: 'relative' }}>
                                                <img src={displayImage} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s' }} />
                                                <div style={{ position: 'absolute', top: '15px', right: '15px', background: 'rgba(255,255,255,0.95)', padding: '5px 12px', borderRadius: '50px', fontSize: '0.75rem', fontWeight: 800, color: '#0E0928' }}>
                                                    {item.category_name}
                                                </div>
                                            </div>
                                            <div style={{ padding: '24px' }}>
                                                <h5 style={{ fontSize: '1.25rem', fontWeight: 900, marginBottom: '8px', color: '#0E0928' }}>{item.name}</h5>
                                                <p style={{ fontSize: '0.85rem', color: '#5c597c', marginBottom: '20px', lineHeight: '1.5', height: '40px', overflow: 'hidden', opacity: 0.8 }}>{item.description || 'Dibuat dengan semangat dan ketepatan untuk setiap tegukan yang sempurna.'}</p>
                                                <div style={{ borderTop: '1px dotted rgba(14, 9, 40, 0.1)', paddingTop: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0E0928' }}>
                                                        Rp {parseInt(item.selling_price || 0).toLocaleString('id-ID')}
                                                    </span>
                                                    <div style={{ background: '#92Acfe', width: '34px', height: '34px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0E0928' }}>
                                                        <Coffee size={16} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </ElectricBorder>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="reveal" style={{ transitionDelay: '0.6s' }}>
                    <Link to="/menu" style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '12px',
                        background: '#92Acfe',
                        color: '#0E0928',
                        padding: '16px 36px',
                        borderRadius: '50px',
                        textDecoration: 'none',
                        fontWeight: 800,
                        fontSize: '1rem',
                        transition: 'all 0.3s'
                    }}>
                        Lihat Menu Lengkap <ChevronRight size={20} />
                    </Link>
                </div>
            </section>

            {/* Gallery Section */}
            <section id="gallery" style={{ padding: '100px 5%', background: '#fff' }}>
                <div className="reveal" style={{ textAlign: 'center', marginBottom: '60px' }}>
                    <h3 style={{ fontSize: '3rem', fontWeight: 900 }}>Galeri Kafe</h3>
                    <p style={{ color: '#5c597c', fontSize: '1.1rem' }}>Masuki dunia estetika modern dan sudut-sudut tenang kami.</p>
                </div>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gridTemplateRows: 'repeat(2, 300px)',
                    gap: '20px'
                }}>
                    <PixelTransition
                        firstContent={
                            <img src="/assets/landing/gallery_interior.png" alt="Interior" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        }
                        secondContent={
                            <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", backgroundColor: "#0E0928" }}>
                                <p style={{ fontWeight: 900, fontSize: "2rem", color: "#92Acfe" }}>Ruang Modern</p>
                            </div>
                        }
                        gridSize={10}
                        pixelColor='#92Acfe'
                        animationStepDuration={0.4}
                        className="reveal-scale"
                        style={{ gridColumn: 'span 2', borderRadius: '20px', border: 'none' }}
                    />
                    <PixelTransition
                        firstContent={
                            <img src="/assets/landing/gallery_latte.png" alt="Latte Art" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        }
                        secondContent={
                            <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", backgroundColor: "#0E0928" }}>
                                <p style={{ fontWeight: 900, fontSize: "2rem", color: "#92Acfe" }}>Seduhan Sempurna</p>
                            </div>
                        }
                        gridSize={10}
                        pixelColor='#92Acfe'
                        animationStepDuration={0.4}
                        className="reveal-scale"
                        style={{ borderRadius: '20px', border: 'none', transitionDelay: '0.2s' }}
                    />
                    <PixelTransition
                        firstContent={
                            <img src="/assets/landing/gallery_beans.png" alt="Coffee Beans" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        }
                        secondContent={
                            <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", backgroundColor: "#0E0928" }}>
                                <p style={{ fontWeight: 900, fontSize: "2rem", color: "#92Acfe" }}>Kualitas Premium</p>
                            </div>
                        }
                        gridSize={10}
                        pixelColor='#92Acfe'
                        animationStepDuration={0.4}
                        className="reveal-scale"
                        style={{ borderRadius: '20px', border: 'none', transitionDelay: '0.3s' }}
                    />
                    <PixelTransition
                        firstContent={
                            <img src="/assets/landing/gallery_outdoor.png" alt="Outdoor" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        }
                        secondContent={
                            <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", backgroundColor: "#0E0928" }}>
                                <p style={{ fontWeight: 900, fontSize: "2rem", color: "#92Acfe" }}>Halaman Belakang Nyaman</p>
                            </div>
                        }
                        gridSize={10}
                        pixelColor='#92Acfe'
                        animationStepDuration={0.4}
                        className="reveal-scale"
                        style={{ gridColumn: 'span 2', borderRadius: '20px', border: 'none', transitionDelay: '0.4s' }}
                    />
                </div>
            </section>

            {/* Location & Visit Section */}
            <section id="location" style={{
                padding: '100px 5%',
                background: '#0E0928',
                color: '#fff',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div style={{
                    position: 'absolute',
                    top: '-50px',
                    left: '-50px',
                    width: '300px',
                    height: '300px',
                    background: 'rgba(146, 172, 254, 0.05)',
                    borderRadius: '50%'
                }}></div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '80px', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                    <div className="reveal" style={{ flex: '1', minWidth: '320px' }}>
                        <h3 style={{ fontSize: '3rem', fontWeight: 900, marginBottom: '30px' }}>Kunjungi Tempat Kami</h3>
                        <p style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.8, marginBottom: '40px' }}>
                            Terletak di jantung kota, MorsCafe menawarkan tempat pelarian sempurna dari hiruk pikuk. Mampirlah untuk seduhan pagi atau habiskan sore yang santai di area lounge kami.
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                            <div className="reveal" style={{ display: 'flex', gap: '20px', transitionDelay: '0.2s' }}>
                                <div style={{
                                    background: 'rgba(146, 172, 254, 0.15)',
                                    padding: '16px',
                                    borderRadius: '16px',
                                    color: '#92Acfe',
                                    boxShadow: 'inset 0 0 10px rgba(146, 172, 254, 0.1)'
                                }}><MapPin size={28} /></div>
                                <div>
                                    <h5 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#fff' }}>Kantor Pusat Bandung</h5>
                                    <p style={{ opacity: 0.7, fontSize: '1rem' }}>Jl. Premium Midnight No. 42, Bandung</p>
                                </div>
                            </div>
                            <div className="reveal" style={{ display: 'flex', gap: '20px', transitionDelay: '0.3s' }}>
                                <div style={{
                                    background: 'rgba(146, 172, 254, 0.15)',
                                    padding: '16px',
                                    borderRadius: '16px',
                                    color: '#92Acfe',
                                    boxShadow: 'inset 0 0 10px rgba(146, 172, 254, 0.1)'
                                }}><Clock size={28} /></div>
                                <div>
                                    <h5 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#fff' }}>Jam Operasional</h5>
                                    <p style={{ opacity: 0.7, fontSize: '1rem' }}>Senin - Minggu: 08:00 - 22:00</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="reveal-scale" style={{ flex: '1.5', minWidth: '320px', transitionDelay: '0.4s' }}>
                        {/* Placeholder for Map */}
                        <div style={{
                            width: '100%',
                            height: '450px',
                            background: '#1a1440',
                            borderRadius: '30px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid rgba(146, 172, 254, 0.1)'
                        }}>
                            <MapPin size={48} color="#92Acfe" />
                            <span style={{ marginLeft: '10px', fontWeight: 700, letterSpacing: '2px' }}>PETA INTERAKTIF</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer style={{ padding: '80px 5% 40px', background: '#09071a', color: '#fff' }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '40px',
                    marginBottom: '80px'
                }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                            <Coffee color="#92Acfe" size={28} />
                            <h4 style={{ fontSize: '1.8rem', fontWeight: 900, margin: 0 }}>MorsCafe</h4>
                        </div>
                        <p style={{ opacity: 0.5, lineHeight: 1.6 }}>Menghadirkan pengalaman kopi terbaik di lingkungan Anda. Kualitas yang bisa Anda rasakan, suasana yang bisa Anda nikmati.</p>
                    </div>
                    <div>
                        <h5 style={{ fontWeight: 800, marginBottom: '25px', color: '#92Acfe' }}>Jelajahi</h5>
                        <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <li><a href="#hero" style={{ color: 'inherit', textDecoration: 'none', opacity: 0.6 }}>Beranda</a></li>
                            <li><a href="#about" style={{ color: 'inherit', textDecoration: 'none', opacity: 0.6 }}>Tentang Kami</a></li>
                            <li><Link to="/menu" style={{ color: 'inherit', textDecoration: 'none', opacity: 0.6 }}>Menu Lengkap</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h5 style={{ fontWeight: 800, marginBottom: '25px', color: '#92Acfe' }}>Hubungi Kami</h5>
                        <div style={{ display: 'flex', gap: '15px' }}>
                            {[Instagram, Facebook, Twitter].map((Icon, i) => (
                                <a key={i} href="#" style={{
                                    color: '#fff',
                                    background: 'rgba(255,255,255,0.05)',
                                    width: '45px',
                                    height: '45px',
                                    borderRadius: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: '0.3s',
                                    border: '1px solid rgba(255,255,255,0.1)'
                                }}>
                                    <Icon size={20} />
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '40px', textAlign: 'center', opacity: 0.3, fontSize: '0.9rem' }}>
                    © 2026 MorsCafe. Seluruh Hak Cipta Dilindungi.
                </div>
            </footer>

            <style>{`
                html { scroll-behavior: smooth; }
                @media (max-width: 768px) {
                    nav div:nth-child(2) { display: none !important; }
                    h2 { font-size: 3rem !important; }
                }
            `}</style>
        </div>
    );
}
