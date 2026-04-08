import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

/* ═══════════════════════════════════════════════════════
   SINGLE QUESTION — Which condition do you have?
   ═══════════════════════════════════════════════════════ */
const CONDITION_OPTIONS = [
    { id: 'ADHD', label: 'ADHD', emoji: '⚡', description: 'Attention Deficit Hyperactivity Disorder' },
    { id: 'Dyslexia', label: 'Dyslexia', emoji: '📖', description: 'Reading and language processing' },
];

/* ═══════════════════════════════════════════════════════
   FLOATING DECORATIONS
   ═══════════════════════════════════════════════════════ */
function FloatingEmojis() {
    const items = ['🧠', '📚', '✨', '🎯', '💡', '🔬', '🌟', '📖'];
    return (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
            {items.map((emoji, i) => (
                <div key={i} style={{
                    position: 'absolute',
                    fontSize: 20 + Math.random() * 16,
                    left: `${5 + (i * 12) + Math.random() * 5}%`,
                    top: `${10 + (i * 10) + Math.random() * 10}%`,
                    animation: `gentleFloat ${5 + i * 0.8}s ease-in-out infinite`,
                    animationDelay: `${i * 0.5}s`,
                    opacity: 0.15 + Math.random() * 0.1,
                    filter: 'blur(0.5px)',
                }}>
                    {emoji}
                </div>
            ))}
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════ */
export default function DiagnosticPage() {
    const navigate = useNavigate();
    const { updateUser } = useAuth();
    const [phase, setPhase] = useState('intro');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    const handleSelectCondition = async (conditionId) => {
        setSaving(true);
        setError(null);
        try {
            const res = await api.put('/users/cognitive-profile', {
                cognitiveProfile: conditionId,
                onboardingComplete: true,
            });
            updateUser({
                cognitiveProfile: res.data.user.cognitiveProfile,
                onboardingComplete: res.data.user.onboardingComplete,
            });
            const path = conditionId === 'ADHD' ? '/dashboard/student/adhd' : '/dashboard/student/dyslexia';
            navigate(path);
        } catch (err) {
            console.error('Error saving condition:', err);
            setError(err.response?.data?.error || 'Failed to save. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const startQuestion = () => setPhase('question');

    /* ═════════════════════════════════════════
       RENDER — INTRO PHASE
       ═════════════════════════════════════════ */
    if (phase === 'intro') {
        return (
            <div style={styles.wrapper}>
                <FloatingEmojis />
                <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
                    <div className="morph-blob" style={{ position: 'absolute', width: 350, height: 350, background: 'rgba(124,92,252,0.06)', top: '-5%', right: '-5%', filter: 'blur(60px)' }} />
                    <div className="morph-blob" style={{ position: 'absolute', width: 280, height: 280, background: 'rgba(224,82,151,0.05)', bottom: '-5%', left: '-3%', filter: 'blur(60px)', animationDelay: '3s' }} />
                </div>

                <div style={styles.centered} className="animate-bounce-in">
                    <div style={styles.introCard}>
                        <div style={{ animation: 'wiggle 2s ease-in-out infinite', display: 'inline-block' }}>
                            <span style={{ fontSize: 72 }}>🧪</span>
                        </div>
                        <h1 style={styles.introTitle}>Let's Get to Know You!</h1>
                        <p style={styles.introDesc}>
                            To personalize your learning experience, tell us which condition applies to you.
                            We'll take you to a dashboard tailored for you.
                        </p>
                        <button
                            id="start-diagnostic"
                            onClick={startQuestion}
                            className="btn-primary"
                            style={{ width: '100%', padding: '16px', fontSize: '1.05rem', marginTop: 16 }}
                        >
                            🚀 Continue
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    /* ═════════════════════════════════════════
       RENDER — SINGLE QUESTION PHASE
       ═════════════════════════════════════════ */
    if (phase === 'question') {
        return (
            <div style={styles.wrapper}>
                <FloatingEmojis />
                <div style={styles.centered}>
                    <div style={styles.phaseLabel} className="animate-fade-in">Choose your condition</div>

                    <div style={styles.questionCard} className="animate-scale-in">
                        <h2 style={styles.questionText}>Which condition do you have?</h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 24 }}>
                            Select one to go to your personalized dashboard.
                        </p>
                        <div style={styles.optionsGrid}>
                            {CONDITION_OPTIONS.map((opt, i) => (
                                <button
                                    key={opt.id}
                                    onClick={() => handleSelectCondition(opt.id)}
                                    disabled={saving}
                                    style={styles.optionBtn}
                                    className={`animate-slide-up stagger-${i + 1}`}
                                    onMouseEnter={e => {
                                        if (saving) return;
                                        e.currentTarget.style.transform = 'translateY(-3px) scale(1.02)';
                                        e.currentTarget.style.borderColor = 'var(--accent-primary)';
                                        e.currentTarget.style.boxShadow = '0 8px 25px var(--accent-glow)';
                                    }}
                                    onMouseLeave={e => {
                                        e.currentTarget.style.transform = '';
                                        e.currentTarget.style.borderColor = 'var(--border-color)';
                                        e.currentTarget.style.boxShadow = '';
                                    }}
                                >
                                    <span style={{ fontSize: 36, display: 'block', marginBottom: 8 }}>{opt.emoji}</span>
                                    <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{opt.label}</span>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
                                        {opt.description}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {error && (
                            <div style={styles.mediaError}>
                                <span style={styles.mediaErrorIcon}>⚠️</span>
                                {error}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return null;
}

/* ═══════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════ */
const styles = {
    wrapper: {
        minHeight: '100vh', padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
    },
    centered: { width: '100%', maxWidth: 580, position: 'relative', zIndex: 1 },

    phaseLabel: {
        textAlign: 'center', fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-primary)',
        textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 20,
    },

    introCard: {
        background: 'var(--bg-card)', border: '2px solid var(--border-color)', borderRadius: 'var(--radius-xl)',
        padding: '48px 40px', textAlign: 'center', boxShadow: 'var(--shadow-lg)', position: 'relative', zIndex: 1,
    },
    introTitle: {
        fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800,
        background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginTop: 12,
    },
    introDesc: {
        color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.7, margin: '16px 0 24px',
    },

    questionCard: {
        background: 'var(--bg-card)', border: '2px solid var(--border-color)', borderRadius: 'var(--radius-xl)',
        padding: '40px 36px', textAlign: 'center', boxShadow: 'var(--shadow-lg)', position: 'relative',
    },
    questionText: {
        fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)',
        lineHeight: 1.5, marginBottom: 8,
    },
    optionsGrid: { display: 'flex', flexDirection: 'column', gap: 12 },
    optionBtn: {
        padding: '24px 20px', borderRadius: 'var(--radius-md)', border: '2px solid var(--border-color)',
        background: 'var(--bg-card)', cursor: 'pointer', fontFamily: 'var(--font-primary)', fontWeight: 600,
        fontSize: '0.95rem', color: 'var(--text-primary)', transition: 'all 0.3s', textAlign: 'center',
    },

    mediaError: {
        background: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', borderRadius: 'var(--radius-md)',
        padding: '12px 16px', color: '#dc2626', fontSize: '0.88rem', marginTop: 16, display: 'flex', alignItems: 'center', gap: 8,
    },
    mediaErrorIcon: { fontSize: '1.2rem' },
};
