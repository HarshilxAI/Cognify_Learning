import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useTheme } from '../context/ThemeContext';
import PracticeReadingPanel from '../components/PracticeReadingPanel';
import ProgressDashboard from '../components/ProgressDashboard';

function assignmentVoiceSrc(a) {
    const v = a?.voiceInstructionAudio;
    if (typeof v !== 'string') return null;
    const t = v.trim();
    if (!t) return null;
    if (t.startsWith('data:') && t.length > 32) return t;
    if (t.startsWith('http://') || t.startsWith('https://')) return t;
    return null;
}

export default function DyslexiaDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { darkMode, toggleDarkMode } = useTheme();
    const [contents, setContents] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [selectedContent, setSelectedContent] = useState(null);
    const [adaptedText, setAdaptedText] = useState(null);
    const [adapting, setAdapting] = useState(false);
    const [activeTab, setActiveTab] = useState('reader');
    const [contentDifficulty, setContentDifficulty] = useState('all');

    useEffect(() => {
        loadData();
    }, []);

    const DEFAULT_CONTENT = [
        { _id: 'default-1', title: 'The Solar System', topicTag: 'Science', difficulty: 'easy', recommendedFor: ['Dyslexia', 'ADHD', 'Typical'], originalText: 'Our solar system is made up of the Sun and everything that orbits around it. There are eight planets in our solar system. The four inner planets — Mercury, Venus, Earth, and Mars — are called rocky planets because they have solid surfaces. The four outer planets — Jupiter, Saturn, Uranus, and Neptune — are called gas giants because they are made mostly of gas and liquid.\n\nEarth is the third planet from the Sun. It is the only planet known to have life. Earth has one moon, while some planets have many moons. Jupiter has over 90 known moons!\n\nThe Sun is a star at the center of our solar system. It gives us light and heat. Without the Sun, life on Earth would not be possible.' },
        { _id: 'default-2', title: 'The Amazing Rainforest', topicTag: 'Nature', difficulty: 'easy', recommendedFor: ['Dyslexia', 'ADHD', 'Typical'], originalText: 'Rainforests are forests that get a lot of rain every year. They are home to more than half of the world\'s plant and animal species. The largest rainforest in the world is the Amazon Rainforest in South America.\n\nRainforests have four main layers. The topmost layer is called the emergent layer, where the tallest trees reach above the rest. Below that is the canopy, a thick layer of leaves that blocks most sunlight. The understory is darker and cooler, and the forest floor gets very little light.\n\nMany animals live in the rainforest, including parrots, monkeys, jaguars, and frogs. Some of these animals cannot be found anywhere else on Earth. Rainforests are very important because they help produce the oxygen we breathe.' },
        { _id: 'default-3', title: 'How Water Moves: The Water Cycle', topicTag: 'Science', difficulty: 'medium', recommendedFor: ['Dyslexia', 'ADHD', 'Typical'], originalText: 'The water cycle describes how water moves around the Earth. It is a continuous process that keeps repeating.\n\nFirst, the Sun heats up water in oceans, lakes, and rivers. This causes the water to evaporate, which means it turns from liquid into water vapor (a gas). The water vapor rises into the air.\n\nAs the water vapor goes higher, it cools down and turns back into tiny water droplets. This process is called condensation. These droplets come together to form clouds.\n\nWhen the clouds get heavy with water, the water falls back to Earth as rain, snow, sleet, or hail. This is called precipitation. The water then flows into rivers, lakes, and oceans, and the cycle starts all over again.\n\nThe water cycle is important because it provides fresh water for plants, animals, and people.' },
        { _id: 'default-4', title: 'The Human Body: Bones and Muscles', topicTag: 'Biology', difficulty: 'medium', recommendedFor: ['Dyslexia', 'ADHD', 'Typical'], originalText: 'Your body is an amazing machine. It is made up of many parts that work together to keep you alive and moving.\n\nYour skeleton is made up of 206 bones. Bones give your body its shape and protect important organs. For example, your skull protects your brain, and your ribs protect your heart and lungs. Bones also store minerals like calcium that keep them strong.\n\nMuscles are attached to your bones and help you move. You have over 600 muscles in your body! When your brain sends a signal to a muscle, the muscle contracts (gets shorter) and pulls on the bone, which makes you move.\n\nThere are three types of muscles: skeletal muscles (which you can control), smooth muscles (which work automatically, like in your stomach), and cardiac muscle (which makes your heart beat). Your heart beats about 100,000 times every day!' },
        { _id: 'default-5', title: 'Plants and Photosynthesis', topicTag: 'Science', difficulty: 'hard', recommendedFor: ['Dyslexia', 'ADHD', 'Typical'], originalText: 'Plants are living things that make their own food through a process called photosynthesis. The word "photosynthesis" comes from two Greek words: "photo" (meaning light) and "synthesis" (meaning putting together).\n\nDuring photosynthesis, plants use three ingredients: sunlight, water, and carbon dioxide (a gas in the air). The leaves of a plant contain a green substance called chlorophyll, which captures energy from sunlight. Using this energy, the plant combines water (absorbed through its roots) and carbon dioxide (taken in through tiny holes in its leaves) to make glucose, a type of sugar that serves as food for the plant.\n\nAs a byproduct of photosynthesis, plants release oxygen into the air. This is the oxygen that humans and animals need to breathe. Without plants performing photosynthesis, there would not be enough oxygen in the air for us to survive.\n\nPhotosynthesis is one of the most important processes on Earth because it provides food for plants and oxygen for all living things.' },
    ];

    const loadData = async () => {
        try {
            const [contentRes, sessionRes, assignRes] = await Promise.all([
                api.get('/content'),
                api.get('/test-sessions/my'),
                api.get('/assignments').catch(() => ({ data: { assignments: [] } }))
            ]);
            const serverContents = contentRes.data.contents || [];
            // Always merge server content with defaults to ensure content is never empty
            const list = serverContents.length > 0 ? [...DEFAULT_CONTENT, ...serverContents] : DEFAULT_CONTENT;
            setContents(list);
            // automatically select first piece so reader isn't empty
            if (list.length > 0 && !selectedContent) setSelectedContent(list[0]);
            setSessions(sessionRes.data.sessions || []);
            setAssignments(assignRes.data.assignments || []);
        } catch (err) {
            console.error(err);
            setContents(DEFAULT_CONTENT);
            if (DEFAULT_CONTENT.length > 0 && !selectedContent) setSelectedContent(DEFAULT_CONTENT[0]);
        }
    };

    const handleAdapt = async (text) => {
        setAdapting(true);
        try {
            const res = await api.post('/adapt', { text, mode: 'simplify' });
            setAdaptedText(res.data);
        } catch (err) { console.error(err); }
        finally { setAdapting(false); }
    };

    const latestCLI = sessions[0]?.calculatedCLI || 0;

    const profileStyles = {
        ADHD: {
            badge: 'badge-adhd',
            note: '🎯 Focus Mode is active — calming colors, structured layout, reduced animations',
            welcomeEmoji: '⚡',
            welcomeMsg: 'Your calming, structured dashboard',
        },
        Dyslexia: {
            badge: 'badge-dyslexia',
            note: '📖 Dyslexia-friendly font, warm colors, and comfortable spacing active',
            welcomeEmoji: '📖',
            welcomeMsg: 'Your warm, reader-friendly dashboard',
        },
        Typical: {
            badge: 'badge-typical',
            note: '✨ Standard adaptive interface',
            welcomeEmoji: '✨',
            welcomeMsg: 'Your personalized learning dashboard',
        },
    };
    const pStyle = profileStyles[user?.cognitiveProfile] || profileStyles.Typical;

    const tabs = [
        { id: 'reader', label: '📚 Adaptive Reader', icon: '📚' },
        { id: 'practice', label: '🎤 Practice Reading', icon: '🎤' },
        { id: 'canvas', label: '✏️ Letter Canvas', icon: '✏️' },
        { id: 'progress', label: '📈 My Progress', icon: '📈' },
        { id: 'history', label: '📊 My Sessions', icon: '📊' },
        { id: 'test', label: '🧪 Retake Test', icon: '🧪' },
    ];

    return (
        <div style={styles.page} className="animate-fade-in">
            {/* Header */}
            <header style={styles.header} className="animate-slide-down">
                <div style={styles.headerLeft}>
                    <span style={{ fontSize: 28, animation: 'wiggle 3s ease-in-out infinite' }}>🧠</span>
                    <h1 style={styles.logo}>NeuroAdapt</h1>
                </div>
                <div style={styles.headerRight}>
                    <button onClick={toggleDarkMode} style={styles.themeToggle} title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
                        {darkMode ? '☀️' : '🌙'}
                    </button>
                    <span className={`badge ${pStyle.badge}`}>{user?.cognitiveProfile || 'Typical'}</span>
                    <span style={styles.userName}>{user?.name}</span>
                    <button onClick={logout} style={styles.logoutBtn}>Logout</button>
                </div>
            </header>

            {/* Welcome Banner */}
            <div style={styles.welcomeBanner} className="animate-slide-up">
                <div style={styles.welcomeLeft}>
                    <span style={{ fontSize: 40, animation: 'popIn 0.8s ease forwards' }}>{pStyle.welcomeEmoji}</span>
                    <div>
                        <h2 style={styles.welcomeTitle}>Welcome back, {user?.name?.split(' ')[0]}!</h2>
                        <p style={styles.welcomeSubtitle}>{pStyle.welcomeMsg}</p>
                    </div>
                </div>
                <div style={styles.profileNoteBadge}>{pStyle.note}</div>
            </div>

            {/* Tabs */}
            <div style={styles.tabs} className="animate-fade-in stagger-2">
                {tabs.map((tab, i) => (
                    <button
                        key={tab.id}
                        onClick={() => tab.id === 'test' ? navigate('/diagnostic') : setActiveTab(tab.id)}
                        style={{
                            ...styles.tab,
                            ...(activeTab === tab.id ? styles.tabActive : {}),
                        }}
                        onMouseEnter={e => {
                            if (activeTab !== tab.id) {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 12px var(--accent-glow)';
                            }
                        }}
                        onMouseLeave={e => {
                            if (activeTab !== tab.id) {
                                e.currentTarget.style.transform = '';
                                e.currentTarget.style.boxShadow = '';
                            }
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Reader Tab */}
            {activeTab === 'reader' && (
                <div style={styles.content} className="animate-fade-in" key="reader">
                    <div style={styles.splitLayout}>
                        {/* Content List */}
                        <div style={styles.contentList}>
                            <h3 style={styles.sectionTitle}>Available Content</h3>
                            <div style={styles.difficultyFilter}>
                                <span style={styles.filterLabel}>Difficulty:</span>
                                {['all', 'easy', 'medium', 'hard'].map(d => (
                                    <button
                                        key={d}
                                        onClick={() => setContentDifficulty(d)}
                                        style={{ ...styles.filterBtn, ...(contentDifficulty === d ? styles.filterBtnActive : {}) }}
                                    >
                                        {d === 'all' ? 'All' : d.charAt(0).toUpperCase() + d.slice(1)}
                                    </button>
                                ))}
                            </div>
                            {contents.length === 0 && <p style={styles.emptyText}>Loading content...</p>}
                            {contents
                                .filter(c => contentDifficulty === 'all' || (c.difficulty || 'medium') === contentDifficulty)
                                .filter(c => {
                                    const profile = user?.cognitiveProfile || 'Typical';
                                    const recommended = c.recommendedFor || ['ADHD', 'Dyslexia', 'Typical'];
                                    return recommended.includes(profile);
                                })
                                .map(c => (
                                    <button
                                        key={c._id}
                                        onClick={() => { setSelectedContent(c); setAdaptedText(null); }}
                                        style={{ ...styles.contentItem, ...(selectedContent?._id === c._id ? styles.contentItemActive : {}) }}
                                        onMouseEnter={e => {
                                            if (selectedContent?._id !== c._id) {
                                                e.currentTarget.style.background = 'var(--bg-input)';
                                                e.currentTarget.style.transform = 'translateX(4px)';
                                            }
                                        }}
                                        onMouseLeave={e => {
                                            if (selectedContent?._id !== c._id) {
                                                e.currentTarget.style.background = 'transparent';
                                                e.currentTarget.style.transform = '';
                                            }
                                        }}
                                    >
                                        <span style={styles.contentTag}>{c.topicTag} · {(c.difficulty || 'medium').charAt(0).toUpperCase() + (c.difficulty || 'medium').slice(1)}</span>
                                        <span style={styles.contentTitle}>{c.title}</span>
                                    </button>
                                ))}
                        </div>

                        {/* Reader Panel */}
                        <div style={styles.readerPanel}>
                            {!selectedContent ? (
                                <div style={styles.readerEmpty}>
                                    <span style={{ fontSize: 56, opacity: 0.3, animation: 'gentleFloat 4s ease-in-out infinite' }}>📖</span>
                                    <p style={{ color: 'var(--text-muted)', marginTop: 12 }}>Select content from the left to start reading</p>
                                </div>
                            ) : (
                                <>
                                    <div style={styles.readerHeader}>
                                        <h2 style={styles.readerTitle}>{selectedContent.title}</h2>
                                        {latestCLI > 0.7 && (
                                            <button
                                                onClick={() => handleAdapt(selectedContent.originalText)}
                                                className="btn-primary"
                                                style={{ fontSize: '0.85rem', padding: '8px 20px' }}
                                                disabled={adapting}
                                            >
                                                {adapting ? 'Simplifying...' : '✨ Simplify Text'}
                                            </button>
                                        )}
                                        {latestCLI <= 0.7 && latestCLI > 0 && (
                                            <span style={styles.cliNote}>CLI: {(latestCLI * 100).toFixed(0)}% — Standard mode</span>
                                        )}
                                    </div>

                                    {adaptedText ? (
                                        <div className="animate-fade-in">
                                            <div style={styles.adaptedSection}>
                                                <h4 style={styles.adaptedLabel}>🔹 Simplified Version</h4>
                                                <p style={styles.adaptedText}>{adaptedText.simplified}</p>
                                            </div>
                                            <div style={styles.adaptedSection}>
                                                <h4 style={styles.adaptedLabel}>📌 Key Points</h4>
                                                <ul style={styles.bulletList}>
                                                    {adaptedText.bullets?.map((b, i) => <li key={i} style={styles.bulletItem}>{b}</li>)}
                                                </ul>
                                            </div>
                                            <div style={styles.adaptedSection}>
                                                <h4 style={styles.adaptedLabel}>🏷️ Keywords</h4>
                                                <div style={styles.keywordRow}>
                                                    {adaptedText.keyKeywords?.map((k, i) => <span key={i} style={styles.keyword}>{k}</span>)}
                                                </div>
                                            </div>
                                            <button onClick={() => setAdaptedText(null)} className="btn-secondary" style={{ marginTop: 12, fontSize: '0.85rem' }}>Show Original</button>
                                        </div>
                                    ) : (
                                        <div style={styles.originalText}>{selectedContent.originalText}</div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Practice Reading Tab */}
            {activeTab === 'practice' && (
                <div style={styles.content} className="animate-fade-in" key="practice">
                    <PracticeReadingPanel user={user} />
                </div>
            )}

            {/* Letter Canvas — draw letters with mouse or touch */}
            {activeTab === 'canvas' && (
                <div style={styles.content} className="animate-fade-in" key="canvas">
                    <LetterCanvasBoard />
                </div>
            )}

            {/* Progress Tab */}
            {activeTab === 'progress' && (
                <div style={styles.content} className="animate-fade-in" key="progress">
                    <ProgressDashboard />
                </div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
                <div style={styles.content} className="animate-fade-in" key="history">
                    <h3 style={styles.sectionTitle}>My Assignments</h3>
                    {assignments.length === 0 && <p style={styles.emptyText}>No pending assignments.</p>}
                    <div style={styles.sessionGrid}>
                        {assignments.map((a, idx) => {
                            const studentAssignment = a.assignedTo.find(ass => {
                                const studentId = typeof ass.studentId === 'object' && ass.studentId !== null ? ass.studentId._id : ass.studentId;
                                return String(studentId) === String(user?._id);
                            });
                            const status = studentAssignment?.status || 'pending';
                            const isCompleted = status === 'completed';
                            const voiceUrl = assignmentVoiceSrc(a);

                            return (
                                <div key={a._id} style={{ ...styles.sessionCard, borderLeft: '4px solid var(--accent-primary)', marginBottom: 20 }} className={`animate-slide-up stagger-${Math.min(idx + 1, 6)}`}>
                                    <div style={styles.sessionHeader}>
                                        <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>{a.title}</span>
                                        <span className={!isCompleted ? 'badge badge-adhd' : 'badge badge-typical'}>{status.toUpperCase()}</span>
                                    </div>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 12 }}>{a.description}</p>
                                    {voiceUrl ? (
                                        <div style={{ marginBottom: 12, padding: 10, background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                                            <p style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>🎧 Teacher voice instructions</p>
                                            <audio controls preload="auto" key={`${a._id}-voice`} src={voiceUrl} style={{ width: '100%', maxWidth: 400, height: 36 }} />
                                        </div>
                                    ) : null}
                                    <span style={styles.sessionDate}>Due: {new Date(a.dueDate).toLocaleDateString()}</span>
                                    {!isCompleted && (
                                        <button
                                            onClick={async () => {
                                                try { await api.put(`/assignments/${a._id}/submit`); loadData(); } catch (e) { }
                                            }}
                                            className="btn-primary"
                                            style={{ display: 'block', width: '100%', marginTop: 12, padding: '6px 12px', fontSize: '0.85rem' }}
                                        >
                                            Mark as Complete
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <h3 style={{ ...styles.sectionTitle, marginTop: 40 }}>Test Session History</h3>
                    {sessions.length === 0 && <p style={styles.emptyText}>No sessions yet. Take the diagnostic test to get started!</p>}
                    <div style={styles.sessionGrid}>
                        {sessions.map((s, idx) => (
                            <div key={s._id} style={styles.sessionCard} className={`animate-slide-up stagger-${Math.min(idx + 1, 6)}`}>
                                <div style={styles.sessionHeader}>
                                    <span style={styles.sessionNum}>Session #{sessions.length - idx}</span>
                                    <span className={`badge badge-${s.resultProfile?.toLowerCase()}`}>{s.resultProfile}</span>
                                </div>
                                <div style={styles.sessionStats}>
                                    <div><span style={styles.statVal}>{(s.calculatedCLI * 100).toFixed(0)}%</span><span style={styles.statLbl}>CLI</span></div>
                                    <div><span style={styles.statVal}>{(s.rawBehaviorData?.totalTimeMs / 1000).toFixed(0)}s</span><span style={styles.statLbl}>Time</span></div>
                                    <div><span style={styles.statVal}>{s.rawBehaviorData?.reReadingCount || 0}</span><span style={styles.statLbl}>Re-reads</span></div>
                                </div>
                                <span style={styles.sessionDate}>{new Date(s.createdAt).toLocaleDateString()}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

const CANVAS_COLORS = ['#1e293b', '#dc2626', '#2563eb', '#059669', '#d97706', '#7c3aed'];

function LetterCanvasBoard() {
    const canvasRef = useRef(null);
    const drawing = useRef(false);
    const lastPos = useRef({ x: 0, y: 0 });
    const [color, setColor] = useState('#1e293b');
    const [brush, setBrush] = useState(6);

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#faf8f5';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    useEffect(() => {
        clearCanvas();
    }, []);

    const getPos = (e) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        const sx = canvas.width / rect.width;
        const sy = canvas.height / rect.height;
        return { x: x * sx, y: y * sy };
    };

    const startDraw = (e) => {
        e.preventDefault();
        drawing.current = true;
        lastPos.current = getPos(e);
    };

    const moveDraw = (e) => {
        if (!drawing.current) return;
        e.preventDefault();
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const pos = getPos(e);
        ctx.strokeStyle = color;
        ctx.lineWidth = brush;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(lastPos.current.x, lastPos.current.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        lastPos.current = pos;
    };

    const endDraw = () => {
        drawing.current = false;
    };

    return (
        <div>
            <h3 style={styles.sectionTitle}>✏️ Letter practice canvas</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: 16, lineHeight: 1.6 }}>
                Use your mouse or trackpad to draw letters and words. Pick a color and brush size, or clear the board to start again.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Colors:</span>
                {CANVAS_COLORS.map(c => (
                    <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        style={{
                            width: 32, height: 32, borderRadius: 8, background: c,
                            border: color === c ? '3px solid var(--accent-primary)' : '2px solid var(--border-color)',
                            cursor: 'pointer',
                        }}
                        title={c}
                    />
                ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 12 }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Brush: {brush}px
                    <input type="range" min={2} max={24} value={brush} onChange={e => setBrush(Number(e.target.value))} style={{ marginLeft: 8, verticalAlign: 'middle' }} />
                </label>
                <button type="button" className="btn-secondary" style={{ padding: '8px 16px' }} onClick={clearCanvas}>Clear board</button>
            </div>
            <div style={{ border: '2px solid var(--border-color)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: '#faf8f5' }}>
                <canvas
                    ref={canvasRef}
                    width={800}
                    height={400}
                    style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', cursor: 'crosshair' }}
                    onMouseDown={startDraw}
                    onMouseMove={moveDraw}
                    onMouseUp={endDraw}
                    onMouseLeave={endDraw}
                    onTouchStart={startDraw}
                    onTouchMove={moveDraw}
                    onTouchEnd={endDraw}
                />
            </div>
        </div>
    );
}

const styles = {
    page: { maxWidth: 1200, margin: '0 auto', padding: 24, minHeight: '100vh' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
    headerLeft: { display: 'flex', alignItems: 'center', gap: 10 },
    logo: { fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
    headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
    userName: { color: 'var(--text-secondary)', fontSize: '0.9rem' },
    logoutBtn: { background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-muted)', padding: '6px 16px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.82rem', fontFamily: 'var(--font-primary)', transition: 'all 0.3s' },
    themeToggle: { width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--border-color)', background: 'var(--bg-input)', cursor: 'pointer', fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s', padding: 0 },

    // Welcome banner
    welcomeBanner: {
        background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)',
        padding: '20px 24px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: 12, boxShadow: 'var(--shadow-sm)',
    },
    welcomeLeft: { display: 'flex', alignItems: 'center', gap: 16 },
    welcomeTitle: { fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' },
    welcomeSubtitle: { color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 2 },
    profileNoteBadge: {
        background: 'var(--bg-input)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)',
        padding: '8px 14px', color: 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: 600,
    },

    tabs: { display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' },
    tab: { padding: '10px 20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'var(--font-primary)', fontWeight: 600, fontSize: '0.88rem', transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)' },
    tabActive: { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)', boxShadow: '0 4px 15px var(--accent-glow)', transform: 'translateY(-1px)' },
    content: {},
    splitLayout: { display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20, minHeight: 400 },
    contentList: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 16, overflowY: 'auto', maxHeight: '70vh' },
    difficultyFilter: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
    filterLabel: { fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 },
    filterBtn: { padding: '6px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-primary)', fontSize: '0.8rem', transition: 'all 0.2s' },
    filterBtnActive: { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)' },
    sectionTitle: { fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 },
    emptyText: { color: 'var(--text-muted)', fontSize: '0.88rem' },
    contentItem: { display: 'flex', flexDirection: 'column', gap: 4, width: '100%', padding: '12px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid transparent', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-primary)', color: 'var(--text-primary)', transition: 'all 0.3s', marginBottom: 4 },
    contentItemActive: { background: 'rgba(124,92,252,0.1)', borderColor: 'var(--accent-primary)' },
    contentTag: { fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent-primary)', fontWeight: 700 },
    contentTitle: { fontSize: '0.88rem', fontWeight: 600 },
    readerPanel: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 28, overflowY: 'auto', maxHeight: '70vh' },
    readerEmpty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300 },
    readerHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
    readerTitle: { fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700 },
    cliNote: { fontSize: '0.78rem', color: 'var(--text-muted)', background: 'var(--bg-input)', padding: '6px 14px', borderRadius: 'var(--radius-sm)' },
    originalText: { lineHeight: 1.9, fontSize: '1.02rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' },
    adaptedSection: { marginBottom: 20 },
    adaptedLabel: { fontSize: '0.88rem', fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 8 },
    adaptedText: { lineHeight: 1.8, fontSize: '0.98rem', color: 'var(--text-primary)' },
    bulletList: { listStyle: 'none', padding: 0 },
    bulletItem: { padding: '8px 0', borderBottom: '1px solid var(--border-color)', fontSize: '0.92rem', color: 'var(--text-primary)', lineHeight: 1.6 },
    keywordRow: { display: 'flex', flexWrap: 'wrap', gap: 8 },
    keyword: { background: 'var(--bg-input)', border: '1px solid var(--border-color)', padding: '4px 12px', borderRadius: 100, fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 600 },
    sessionGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 },
    sessionCard: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 20, transition: 'all 0.3s', cursor: 'default' },
    sessionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    sessionNum: { fontWeight: 700, fontSize: '0.92rem' },
    sessionStats: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12, textAlign: 'center' },
    statVal: { fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-primary)', display: 'block' },
    statLbl: { fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' },
    sessionDate: { fontSize: '0.78rem', color: 'var(--text-muted)' },
};
