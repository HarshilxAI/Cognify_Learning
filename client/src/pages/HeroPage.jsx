import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

/* ───── Particle canvas background ───── */
function ParticleBackground() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let animId;
        let particles = [];

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        class Particle {
            constructor() {
                this.reset();
            }
            reset() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * 2 + 0.5;
                this.speedX = (Math.random() - 0.5) * 0.3;
                this.speedY = (Math.random() - 0.5) * 0.3;
                this.opacity = Math.random() * 0.5 + 0.1;
                this.twinkleSpeed = Math.random() * 0.02 + 0.005;
                this.twinkleOffset = Math.random() * Math.PI * 2;
            }
            update(t) {
                this.x += this.speedX;
                this.y += this.speedY;
                if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
                if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
                this.currentOpacity = this.opacity * (0.5 + 0.5 * Math.sin(t * this.twinkleSpeed + this.twinkleOffset));
            }
            draw() {
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255,255,255,${this.currentOpacity})`;
                ctx.fill();
            }
        }

        for (let i = 0; i < 120; i++) particles.push(new Particle());

        let t = 0;
        const loop = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            t++;
            particles.forEach(p => { p.update(t); p.draw(); });
            animId = requestAnimationFrame(loop);
        };
        loop();

        return () => {
            cancelAnimationFrame(animId);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} />;
}

/* ───── Data ───── */
const FEATURES_CAROUSEL = [
    { title: 'ADHD Personalization', desc: 'Every interaction adapts in real time with cognitive signals, helping students stay focused and confident.' },
    { title: 'Dyslexia Comfort', desc: 'Every interaction adapts in real time with cognitive signals, helping students stay focused and confident.' },
    { title: 'Teacher + Parent Collaboration', desc: 'Every interaction adapts in real time with cognitive signals, helping students stay focused and confident.' },
];

const ABOUT_CARDS = [
    { icon: '🧠', title: 'About Our Project', desc: 'Our AI Cognitive Adaptation Engine is designed to support neurodiverse learners, especially students with ADHD and dyslexia. It monitors reading behavior and dynamically adjusts content to improve understanding and focus.' },
    { icon: '⚙️', title: 'How It Works', desc: 'The system analyzes reading patterns such as speed, pauses, and re-reading behavior to calculate a Cognitive Load Index. Based on this, it simplifies text, restructures content, and provides adaptive learning support in real time.' },
    { icon: '💡', title: 'Why It Matters', desc: 'Many students struggle with traditional one-size-fits-all learning systems. Our solution promotes inclusive education by providing personalized support, improving learning outcomes, and reducing dropout risks.' },
];

const FEATURE_CARDS = [
    { icon: '📖', title: 'Adaptive Reading', desc: 'Live text restructuring and simplification from CLI patterns.' },
    { icon: '🤖', title: 'AI Study Companion', desc: 'Motivation nudges, reminders, and personalized guidance.' },
    { icon: '🏆', title: 'Gamified Progress', desc: 'Streaks, badges, and points designed for sustained engagement.' },
];

const TEAM = [
    {
        name: 'Anushreya Chauhan', initials: 'AC', photo: '/team/anushreya.jpg',
        linkedin: 'https://www.linkedin.com/in/anushreya-chauhan-396793346',
        github: 'https://github.com/Anushreya-Chauhan',
        email: 'anushreya2803@gmail.com',
    },
    {
        name: 'Harshil Gurjar', initials: 'HG', photo: '/team/harshil.jpg',
        linkedin: 'https://www.linkedin.com/in/harshil-gurjar23',
        github: 'https://github.com/HarshilxAI',
        email: 'hdgurjar2323@gmail.com',
    },
    {
        name: 'Sharan M P', initials: 'SM', photo: '/team/sharan.jpg',
        linkedin: 'https://www.linkedin.com/in/sharan-m-p',
        github: 'https://github.com/Sharan0118',
        email: 'sharanpoojari797@gmail.com',
    },
    {
        name: 'Suhas Kattimani', initials: 'SK', photo: '/team/suhas.jpg',
        linkedin: 'https://www.linkedin.com/in/suhas-sk',
        github: 'https://github.com/Suhas352005',
        email: 'suhaskattimanisk@gmail.com',
    },
];

/* ── SVG Icons for social links ── */
const LinkedInIcon = () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
);

const GitHubIcon = () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
    </svg>
);

const EmailIcon = () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
    </svg>
);

function FlipCard({ member }) {
    return (
        <div style={styles.flipContainer}>
            <div className="hero-flip-inner">
                {/* Front */}
                <div className="hero-flip-front" style={styles.teamCard}>
                    <div style={styles.photoWrap}>
                        <img src={member.photo} alt={member.name} style={styles.teamPhoto} />
                    </div>
                    <p style={styles.teamName}>{member.name}</p>
                    <p style={styles.teamRole}>Hover to connect</p>
                </div>
                {/* Back */}
                <div className="hero-flip-back" style={styles.teamCardBack}>
                    <p style={styles.teamBackName}>{member.name}</p>
                    <div style={styles.socialLinks}>
                        <a href={member.linkedin} target="_blank" rel="noopener noreferrer" style={styles.socialLink} title="LinkedIn">
                            <LinkedInIcon />
                            <span>LinkedIn</span>
                        </a>
                        <a href={member.github} target="_blank" rel="noopener noreferrer" style={styles.socialLink} title="GitHub">
                            <GitHubIcon />
                            <span>GitHub</span>
                        </a>
                        <a href={`mailto:${member.email}`} style={styles.socialLink} title="Email">
                            <EmailIcon />
                            <span>Email</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ───── Component ───── */
export default function HeroPage() {
    const navigate = useNavigate();
    const [currentSlide, setCurrentSlide] = useState(0);
    const [scrollY, setScrollY] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentSlide(prev => (prev + 1) % FEATURES_CAROUSEL.length);
        }, 4000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const handleScroll = () => setScrollY(window.scrollY);
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <div style={styles.page}>
            <ParticleBackground />

            {/* ──── Navbar ──── */}
            <nav style={{ ...styles.nav, backdropFilter: scrollY > 50 ? 'blur(20px)' : 'none', background: scrollY > 50 ? 'rgba(10,10,15,0.85)' : 'transparent' }}>
                <div style={styles.navInner}>
                    <img src="/logo.jpg" alt="Deccan Chargers Logo" style={{ height: 40, borderRadius: 4 }} />
                    <div style={styles.navLinks}>
                        <a href="#about" style={styles.navLink}>About</a>
                        <a href="#features" style={styles.navLink}>Features</a>
                        <a href="#team" style={styles.navLink}>Team</a>
                        <button onClick={() => navigate('/login')} style={styles.loginBtn}>Login</button>
                        <button onClick={() => navigate('/get-started')} style={styles.getStartedBtn}>Get Started</button>
                    </div>
                </div>
            </nav>

            {/* ──── Hero Section ──── */}
            <section style={styles.heroSection}>


                <div style={styles.heroContent}>
                    <div style={styles.heroBadge}>
                        <span style={styles.heroBadgeDot} />
                        MADE BY DECCAN CHARGERS
                    </div>
                    <h1 style={styles.heroTitle}>
                        AI Cognitive Adaptation Engine
                    </h1>
                    <p style={styles.heroSub}>For Neurodiverse Learning</p>
                    <p style={styles.heroDesc}>
                        Real-time AI that adapts learning based on how you read and understand.
                    </p>
                    <p style={styles.heroAccent}>Designed for ADHD and Dyslexia support</p>

                    <div style={styles.heroBtns}>
                        <button onClick={() => navigate('/get-started')} style={styles.ctaPrimary}>
                            Start Learning
                        </button>
                        <button onClick={() => { document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' }); }} style={styles.ctaSecondary}>
                            Learn More
                        </button>
                    </div>

                </div>
            </section>

            {/* ──── Features Carousel ──── */}
            <section style={styles.carouselSection}>
                <div style={styles.carouselCard}>
                    <h2 style={styles.carouselTitle}>{FEATURES_CAROUSEL[currentSlide].title}</h2>
                    <p style={styles.carouselDesc}>{FEATURES_CAROUSEL[currentSlide].desc}</p>
                </div>
                <div style={styles.dots}>
                    {FEATURES_CAROUSEL.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => setCurrentSlide(i)}
                            style={{ ...styles.dot, background: i === currentSlide ? '#e53e3e' : 'rgba(255,255,255,0.2)' }}
                        />
                    ))}
                </div>
            </section>

            {/* ──── About Section ──── */}
            <section id="about" style={styles.section}>
                <h2 style={styles.sectionTitle}>About Our Project</h2>
                <div style={styles.aboutGrid}>
                    {ABOUT_CARDS.map((card, i) => (
                        <div key={i} style={styles.aboutCard}>
                            <span style={styles.aboutIcon}>{card.icon}</span>
                            <h3 style={styles.aboutCardTitle}>{card.title}</h3>
                            <p style={styles.aboutCardDesc}>{card.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ──── Features Section ──── */}
            <section id="features" style={styles.section}>
                <h2 style={styles.sectionTitle}>Key Features</h2>
                <div style={styles.featuresGrid}>
                    {FEATURE_CARDS.map((card, i) => (
                        <div key={i} style={styles.featureCard}>
                            <span style={styles.featureIcon}>{card.icon}</span>
                            <h3 style={styles.featureTitle}>{card.title}</h3>
                            <p style={styles.featureDesc}>{card.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ──── Team Section ──── */}
            <section id="team" style={styles.section}>
                <h2 style={styles.sectionTitle}>Our Team</h2>
                <div style={styles.teamGrid}>
                    {TEAM.map((member, i) => (
                        <FlipCard key={i} member={member} />
                    ))}
                </div>
            </section>

            {/* ──── CTA Banner ──── */}
            <section style={styles.ctaSection}>
                <h2 style={styles.ctaBannerTitle}>Ready to Transform Learning?</h2>
                <p style={styles.ctaBannerDesc}>Join thousands of neurodiverse learners already benefiting from AI-adaptive education.</p>
                <button onClick={() => navigate('/get-started')} style={styles.ctaPrimary}>
                    Get Started Now →
                </button>
            </section>

            {/* ──── Footer ──── */}
            <footer style={styles.footer}>
                <span style={styles.footerBrand}>Deccan Chargers</span>
                <p style={styles.footerText}>© 2026 Neuro-Adapt AI. Built for inclusive education.</p>
            </footer>

            {/* ──── Global keyframe injection ──── */}
            <style>{`
                @keyframes hero-badge-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
                @keyframes hero-float-in { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes hero-card-in { from { opacity: 0; transform: translateY(20px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }

                .hero-page-root a:hover { color: #e53e3e !important; }

                /* Flip card styles */
                .hero-flip-inner {
                    position: relative;
                    width: 100%;
                    height: 100%;
                    transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
                    transform-style: preserve-3d;
                }
                .hero-flip-inner:hover,
                .hero-flip-inner:focus-within {
                    transform: rotateY(180deg);
                }
                .hero-flip-front,
                .hero-flip-back {
                    position: absolute;
                    width: 100%;
                    height: 100%;
                    backface-visibility: hidden;
                    -webkit-backface-visibility: hidden;
                    border-radius: 20px;
                }
                .hero-flip-back {
                    transform: rotateY(180deg);
                }
            `}</style>
        </div>
    );
}


/* ───── Styles ───── */
const styles = {
    page: {
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #0a0a0f 0%, #0d0d14 40%, #12101e 100%)',
        color: '#f5f0e8',
        fontFamily: "'Plus Jakarta Sans', 'Space Grotesk', system-ui, sans-serif",
        overflow: 'hidden',
        position: 'relative',
    },

    /* Navbar */
    nav: {
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        transition: 'all 0.3s ease',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
    },
    navInner: {
        maxWidth: 1200, margin: '0 auto', padding: '16px 32px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    },
    brand: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '1.4rem', fontWeight: 800,
        background: 'linear-gradient(135deg, #e53e3e, #f6ad55)',
        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
    },
    navLinks: { display: 'flex', alignItems: 'center', gap: 24 },
    navLink: {
        color: 'rgba(255,255,255,0.6)', textDecoration: 'none', fontSize: '0.9rem',
        fontWeight: 500, transition: 'color 0.2s',
    },
    loginBtn: {
        background: 'transparent', border: '1px solid rgba(255,255,255,0.2)',
        color: '#f5f0e8', padding: '8px 20px', borderRadius: 8,
        cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem',
        transition: 'all 0.3s',
        fontFamily: 'inherit',
    },
    getStartedBtn: {
        background: 'linear-gradient(135deg, #e53e3e, #c53030)',
        border: 'none', color: '#fff', padding: '8px 22px', borderRadius: 8,
        cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem',
        boxShadow: '0 4px 20px rgba(229,62,62,0.3)',
        transition: 'all 0.3s',
        fontFamily: 'inherit',
    },

    /* Hero */
    heroSection: {
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        position: 'relative', padding: '120px 32px 80px', overflow: 'hidden',
    },

    heroContent: {
        position: 'relative', zIndex: 2, maxWidth: 600,
        animation: 'hero-float-in 1s ease-out',
    },
    heroBadge: {
        display: 'inline-flex', alignItems: 'center', gap: 8,
        padding: '6px 16px', borderRadius: 100,
        border: '1px solid rgba(229,62,62,0.3)',
        background: 'rgba(229,62,62,0.08)',
        fontSize: '0.72rem', fontWeight: 700,
        letterSpacing: '0.1em', color: '#e53e3e',
        marginBottom: 24,
    },
    heroBadgeDot: {
        width: 6, height: 6, borderRadius: '50%', background: '#e53e3e',
        animation: 'hero-badge-pulse 2s ease-in-out infinite',
    },
    heroTitle: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: 'clamp(2.2rem, 5vw, 3.8rem)', fontWeight: 900,
        lineHeight: 1.1, marginBottom: 12,
        background: 'linear-gradient(135deg, #ffffff 0%, #f5f0e8 50%, #e53e3e 100%)',
        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
    },
    heroSub: {
        fontSize: '1.3rem', fontWeight: 600, color: 'rgba(255,255,255,0.7)',
        marginBottom: 16,
    },
    heroDesc: {
        fontSize: '1rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.7,
        marginBottom: 12, maxWidth: 480,
    },
    heroAccent: {
        fontSize: '0.95rem', fontWeight: 700, color: '#e53e3e',
        marginBottom: 32,
    },
    heroBtns: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' },
    ctaPrimary: {
        background: 'linear-gradient(135deg, #e53e3e, #c53030)',
        border: 'none', color: '#fff', padding: '14px 32px', borderRadius: 12,
        cursor: 'pointer', fontWeight: 700, fontSize: '1rem',
        boxShadow: '0 8px 30px rgba(229,62,62,0.3)',
        transition: 'all 0.3s', fontFamily: 'inherit',
    },
    ctaSecondary: {
        background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
        color: '#f5f0e8', padding: '14px 32px', borderRadius: 12,
        cursor: 'pointer', fontWeight: 600, fontSize: '1rem',
        transition: 'all 0.3s', fontFamily: 'inherit',
    },
    /* Carousel */
    carouselSection: {
        padding: '40px 32px 80px', display: 'flex', flexDirection: 'column',
        alignItems: 'center', position: 'relative', zIndex: 1,
    },
    carouselCard: {
        maxWidth: 800, width: '100%', padding: '60px 48px',
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(229,62,62,0.15)',
        borderRadius: 24, textAlign: 'center',
        animation: 'hero-card-in 0.5s ease',
    },
    carouselTitle: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '2rem', fontWeight: 800, marginBottom: 16,
        color: '#f5f0e8',
    },
    carouselDesc: {
        fontSize: '1rem', color: 'rgba(255,255,255,0.5)',
        lineHeight: 1.7, maxWidth: 500, margin: '0 auto',
    },
    dots: { display: 'flex', gap: 10, marginTop: 24 },
    dot: {
        width: 10, height: 10, borderRadius: '50%', border: 'none',
        cursor: 'pointer', transition: 'all 0.3s',
    },

    /* Sections */
    section: {
        padding: '80px 32px', maxWidth: 1200, margin: '0 auto',
        position: 'relative', zIndex: 1,
    },
    sectionTitle: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '2rem', fontWeight: 800, marginBottom: 48,
        color: '#f5f0e8',
    },

    /* About */
    aboutGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 },
    aboutCard: {
        padding: '32px 28px',
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 20, transition: 'all 0.3s',
    },
    aboutIcon: { fontSize: '2rem', display: 'block', marginBottom: 16 },
    aboutCardTitle: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '1.15rem', fontWeight: 800, marginBottom: 12, color: '#f5f0e8',
    },
    aboutCardDesc: { fontSize: '0.9rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.7 },

    /* Features */
    featuresGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 },
    featureCard: {
        padding: '32px 28px',
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 20, transition: 'all 0.3s',
    },
    featureIcon: { fontSize: '2rem', display: 'block', marginBottom: 16 },
    featureTitle: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '1.1rem', fontWeight: 800, marginBottom: 10, color: '#f5f0e8',
    },
    featureDesc: { fontSize: '0.88rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 },

    /* Team */
    teamGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 },
    flipContainer: {
        perspective: 1000, height: 300, cursor: 'pointer',
    },
    teamCard: {
        padding: '32px 20px', textAlign: 'center',
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 20,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        height: '100%', boxSizing: 'border-box',
    },
    teamCardBack: {
        padding: '28px 20px', textAlign: 'center',
        background: 'linear-gradient(135deg, rgba(229,62,62,0.12), rgba(255,255,255,0.04))',
        border: '1px solid rgba(229,62,62,0.25)',
        borderRadius: 20,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 16, height: '100%', boxSizing: 'border-box',
    },
    teamBackName: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontWeight: 800, fontSize: '1.05rem', color: '#f5f0e8', marginBottom: 4,
    },
    socialLinks: {
        display: 'flex', flexDirection: 'column', gap: 12, width: '100%',
    },
    socialLink: {
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
        padding: '10px 16px', borderRadius: 12,
        background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
        color: 'rgba(255,255,255,0.7)', textDecoration: 'none',
        fontSize: '0.85rem', fontWeight: 600, transition: 'all 0.2s',
    },
    photoWrap: {
        width: 100, height: 100, borderRadius: '50%', margin: '0 auto 16px',
        overflow: 'hidden',
        border: '3px solid rgba(229,62,62,0.4)',
        boxShadow: '0 4px 20px rgba(229,62,62,0.2)',
    },
    teamPhoto: {
        width: '100%', height: '100%', objectFit: 'cover',
    },
    avatar: {
        width: 80, height: 80, borderRadius: '50%', margin: '0 auto 16px',
        background: 'radial-gradient(circle at 35% 35%, #8b3a3a, #5a1a1a 60%, #2d0e0e)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 4px 20px rgba(229,62,62,0.2)',
    },
    avatarText: {
        fontSize: '1.2rem', fontWeight: 800, color: 'rgba(255,255,255,0.7)',
    },
    teamName: {
        fontWeight: 700, fontSize: '1rem', color: '#f5f0e8', marginBottom: 4,
    },
    teamRole: {
        fontSize: '0.82rem', color: 'rgba(255,255,255,0.4)',
    },

    /* CTA Banner */
    ctaSection: {
        padding: '80px 32px', textAlign: 'center',
        position: 'relative', zIndex: 1,
        background: 'linear-gradient(180deg, transparent 0%, rgba(229,62,62,0.05) 50%, transparent 100%)',
    },
    ctaBannerTitle: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '2.2rem', fontWeight: 900, marginBottom: 16,
        background: 'linear-gradient(135deg, #ffffff, #e53e3e)',
        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
    },
    ctaBannerDesc: {
        fontSize: '1rem', color: 'rgba(255,255,255,0.5)',
        marginBottom: 32, maxWidth: 500, margin: '0 auto 32px',
    },

    /* Footer */
    footer: {
        padding: '40px 32px', textAlign: 'center',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        position: 'relative', zIndex: 1,
    },
    footerBrand: {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '1.2rem', fontWeight: 800,
        background: 'linear-gradient(135deg, #e53e3e, #f6ad55)',
        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        display: 'block', marginBottom: 8,
    },
    footerText: { fontSize: '0.85rem', color: 'rgba(255,255,255,0.3)' },
};
