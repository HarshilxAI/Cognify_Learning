import { useState, useEffect, useRef } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, BarChart, Bar, Legend } from 'recharts';
import api from '../utils/api';

function AnimatedNumber({ end, duration = 800 }) {
    const [val, setVal] = useState(0);
    const ref = useRef(null);
    useEffect(() => {
        let start = 0;
        const step = (timestamp) => {
            if (!ref.current) ref.current = timestamp;
            const progress = Math.min((timestamp - ref.current) / duration, 1);
            setVal(Math.round(progress * end));
            if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        return () => { ref.current = null; };
    }, [end, duration]);
    return <span>{val}</span>;
}

export default function ProgressDashboard() {
    const [progress, setProgress] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadProgress();
    }, []);

    const loadProgress = async () => {
        try {
            const res = await api.get('/reading-practice/progress');
            setProgress(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (loading || !progress) {
        return (
            <div style={styles.panel}>
                <div style={styles.loading}>
                    <span style={{ fontSize: 32, animation: 'spin 1.2s linear infinite', display: 'inline-block' }}>🧠</span>
                    <p style={{ marginTop: 12 }}>Loading your progress...</p>
                </div>
            </div>
        );
    }

    const chartData = progress.recentSessions
        .slice()
        .reverse()
        .map((s, i) => ({
            name: `Session ${i + 1}`,
            accuracy: s.accuracy,
            words: s.words,
            wpm: s.wpm || 0,
            mistakes: Math.round((100 - s.accuracy) * s.words / 100),
            date: new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        }));

    const getAccuracyColor = (acc) => {
        if (acc >= 80) return 'var(--success)';
        if (acc >= 50) return 'var(--warning)';
        return 'var(--danger)';
    };

    // Calculate improvement trend
    const getTrend = () => {
        if (chartData.length < 2) return null;
        const recent = chartData.slice(-3);
        const older = chartData.slice(0, Math.min(3, chartData.length - 3));
        if (older.length === 0) return null;
        const recentAvg = recent.reduce((sum, d) => sum + d.accuracy, 0) / recent.length;
        const olderAvg = older.reduce((sum, d) => sum + d.accuracy, 0) / older.length;
        const diff = recentAvg - olderAvg;
        if (diff > 5) return { text: 'Improving! 📈', color: '#10b981' };
        if (diff < -5) return { text: 'Needs focus 📉', color: '#ef4444' };
        return { text: 'Steady progress ➡️', color: '#f59e0b' };
    };

    const trend = getTrend();

    return (
        <div style={styles.panel} className="animate-fade-in">
            <h3 style={styles.sectionTitle}>
                <span style={{ animation: 'gentleFloat 3s ease-in-out infinite', display: 'inline-block', marginRight: 8 }}>📈</span>
                My Reading Progress
            </h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
                <p style={styles.hint}>Track your improvement over time</p>
                {trend && (
                    <div style={{ ...styles.trendBadge, borderColor: trend.color + '40', color: trend.color }}>
                        {trend.text}
                    </div>
                )}
            </div>

            <div style={styles.statsGrid}>
                <div style={styles.statCard} className="animate-slide-up stagger-1">
                    <span style={styles.statIcon}>📚</span>
                    <span style={styles.statValue}><AnimatedNumber end={progress.totalSessions} /></span>
                    <span style={styles.statLabel}>Total Sessions</span>
                </div>
                <div style={styles.statCard} className="animate-slide-up stagger-2">
                    <span style={styles.statIcon}>🎯</span>
                    <span style={{ ...styles.statValue, color: getAccuracyColor(progress.avgAccuracy) }}>
                        <AnimatedNumber end={Math.round(progress.avgAccuracy)} />%
                    </span>
                    <span style={styles.statLabel}>Average Accuracy</span>
                    {/* Accuracy indicator bar */}
                    <div style={styles.miniBar}>
                        <div style={{ ...styles.miniBarFill, width: `${progress.avgAccuracy}%`, background: getAccuracyColor(progress.avgAccuracy) }} />
                    </div>
                </div>
                <div style={styles.statCard} className="animate-slide-up stagger-3">
                    <span style={styles.statIcon}>📊</span>
                    <div style={styles.difficultyBreakdown}>
                        <span style={styles.diffItem}>🟢 {progress.byDifficulty.easy}</span>
                        <span style={styles.diffItem}>🟡 {progress.byDifficulty.medium}</span>
                        <span style={styles.diffItem}>🔴 {progress.byDifficulty.hard}</span>
                    </div>
                    <span style={styles.statLabel}>Easy / Medium / Hard</span>
                </div>
                <div style={styles.statCard} className="animate-slide-up stagger-4">
                    <span style={styles.statIcon}>🧠</span>
                    <span style={styles.statValue}>{Math.round(progress.avgWords || 0)}<small style={{ fontSize: '0.6rem' }}>w</small></span>
                    <span style={styles.statLabel}>Avg. Words/session</span>
                </div>
                <div style={styles.statCard} className="animate-slide-up stagger-5">
                    <span style={styles.statIcon}>⏱️</span>
                    <span style={styles.statValue}>{Math.round(progress.avgWPM || 0)}<small style={{ fontSize: '0.6rem' }}>wpm</small></span>
                    <span style={styles.statLabel}>Avg. WPM</span>
                </div>
            </div>

            {chartData.length > 0 ? (
                <>
                    <div style={styles.chartContainer} className="animate-fade-in stagger-4">
                        <h4 style={styles.chartTitle}>Accuracy Over Recent Sessions</h4>
                        <ResponsiveContainer width="100%" height={220}>
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="accuracyGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.4} />
                                        <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                <Tooltip
                                    contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-md)' }}
                                    formatter={(value) => [`${value}%`, 'Accuracy']}
                                    labelFormatter={(_, payload) => payload[0]?.payload?.date}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="accuracy"
                                    stroke="var(--accent-primary)"
                                    strokeWidth={2}
                                    fill="url(#accuracyGradient)"
                                    dot={{ fill: 'var(--accent-primary)', r: 4, strokeWidth: 2, stroke: 'var(--bg-card)' }}
                                    activeDot={{ r: 6, stroke: 'var(--accent-primary)', strokeWidth: 2 }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                    <div style={styles.chartContainer} className="animate-fade-in stagger-7">
                        <h4 style={styles.chartTitle}>Reading Speed (WPM) Trend</h4>
                        <ResponsiveContainer width="100%" height={220}>
                            <LineChart data={chartData}>
                                <defs>
                                    <linearGradient id="wpmGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                <YAxis tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                <Tooltip
                                    contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-md)' }}
                                    formatter={(value) => [`${value} wpm`, 'Speed']}
                                    labelFormatter={(_, payload) => payload[0]?.payload?.date}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="wpm"
                                    stroke="#10b981"
                                    strokeWidth={3}
                                    dot={{ fill: '#10b981', r: 5, strokeWidth: 2, stroke: 'var(--bg-card)' }}
                                    activeDot={{ r: 7, stroke: '#10b981', strokeWidth: 2 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                    <div style={styles.chartContainer} className="animate-fade-in stagger-6">
                        <h4 style={styles.chartTitle}>Words & WPM Over Sessions</h4>
                        <ResponsiveContainer width="100%" height={220}>
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="wordsGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--accent-secondary)" stopOpacity={0.4} />
                                        <stop offset="95%" stopColor="var(--accent-secondary)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                <YAxis tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                <Tooltip
                                    contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-md)' }}
                                    formatter={(value, name) => [name === 'wpm' ? `${value} wpm` : value, name === 'wpm' ? 'WPM' : 'Words']}
                                    labelFormatter={(_, payload) => payload[0]?.payload?.date}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="words"
                                    stroke="var(--accent-secondary)"
                                    strokeWidth={2}
                                    fill="url(#wordsGradient)"
                                    dot={{ fill: 'var(--accent-secondary)', r: 4, strokeWidth: 2, stroke: 'var(--bg-card)' }}
                                    activeDot={{ r: 6, stroke: 'var(--accent-secondary)', strokeWidth: 2 }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                    <div style={styles.chartContainer} className="animate-fade-in stagger-7">
                        <h4 style={styles.chartTitle}>Accuracy vs Mistakes Comparison</h4>
                        <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={chartData}>
                                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                <YAxis tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                <Tooltip
                                    contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-md)' }}
                                    labelFormatter={(_, payload) => payload[0]?.payload?.date}
                                />
                                <Legend wrapperStyle={{ fontSize: '0.85rem' }} />
                                <Bar dataKey="accuracy" fill="#10b981" name="Accuracy %" radius={[8, 8, 0, 0]} />
                                <Bar dataKey="mistakes" fill="#ef4444" name="Mistakes" radius={[8, 8, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </>
            ) : (
                <div style={styles.emptyState} className="animate-bounce-in">
                    <span style={{ fontSize: 56, opacity: 0.3, animation: 'gentleFloat 4s ease-in-out infinite' }}>📈</span>
                    <p style={styles.emptyText}>No reading practice sessions yet.</p>
                    <p style={styles.emptySub}>Use the "Practice Reading" tab to paste text and read aloud — your progress will appear here.</p>
                </div>
            )}
        </div>
    );
}

const styles = {
    panel: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 24 },
    sectionTitle: { fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, marginBottom: 8 },
    hint: { color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 24 },
    loading: { textAlign: 'center', padding: 40, color: 'var(--text-muted)' },
    statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 32 },
    statCard: {
        background: 'var(--bg-input)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)',
        padding: 20, textAlign: 'center', transition: 'all 0.3s',
    },
    statIcon: { fontSize: '1.5rem', display: 'block', marginBottom: 8 },
    statValue: { fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: 'var(--accent-primary)', display: 'block' },
    statLabel: { fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 4, display: 'block' },
    miniBar: { width: '80%', height: 6, background: 'var(--bg-card)', borderRadius: 3, margin: '8px auto 0', overflow: 'hidden' },
    miniBarFill: { height: '100%', borderRadius: 3, transition: 'width 1s ease' },
    difficultyBreakdown: { display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 4 },
    diffItem: { fontSize: '1.1rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' },
    chartContainer: { marginTop: 16 },
    chartTitle: { fontSize: '0.95rem', fontWeight: 700, marginBottom: 12 },
    emptyState: { textAlign: 'center', padding: 48 },
    emptyText: { color: 'var(--text-secondary)', marginTop: 12 },
    emptySub: { color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 8 },
    trendBadge: { padding: '8px 16px', borderRadius: 'var(--radius-md)', border: '2px solid', fontWeight: 700, fontSize: '0.88rem', animation: 'popIn 0.5s ease' },
};
