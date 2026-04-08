import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import api from '../utils/api';

/* ═══ LOCAL STORAGE HELPERS ═══ */
// LS key builder will include either the current user's id or the
// id of the student we're viewing (when a teacher/parent has been
// redirected here with ?studentId=...). this guarantees that
// different accounts never share the same storage bucket.
const buildKey = (userId) => `neuroadapt_adhd_${userId || 'anon'}_`;

const getLS = (prefix, k, def) => {
  try {
    const v = localStorage.getItem(prefix + k);
    return v ? JSON.parse(v) : def;
  } catch {
    return def;
  }
};
const setLS = (prefix, k, v) => localStorage.setItem(prefix + k, JSON.stringify(v));

/* ═══ BADGES ═══ */
const ALL_BADGES = [
  { id: 'focus_starter', name: 'Focus Starter', icon: '🎯', desc: 'Complete first focus session', condition: s => s.focusSessions >= 1 },
  { id: 'reading_hero', name: 'Reading Hero', icon: '📚', desc: 'Complete 5 reading tasks', condition: s => s.readingTasks >= 5 },
  { id: 'brain_booster', name: 'Brain Booster', icon: '🧠', desc: 'Play 10 brain games', condition: s => s.gamesPlayed >= 10 },
  { id: 'consistency_champ', name: 'Consistency Champion', icon: '🏆', desc: '5-day study streak', condition: s => s.streak >= 5 },
  { id: 'first_game', name: 'Game Explorer', icon: '🎮', desc: 'Play your first brain game', condition: s => s.gamesPlayed >= 1 },
  { id: 'point_collector', name: 'Point Collector', icon: '💎', desc: 'Earn 100 points', condition: s => s.points >= 100 },
  { id: 'streak_3', name: 'Getting Started', icon: '🔥', desc: '3-day streak', condition: s => s.streak >= 3 },
  { id: 'streak_7', name: 'Week Warrior', icon: '⚡', desc: '7-day streak', condition: s => s.streak >= 7 },
  { id: 'streak_30', name: 'Master Learner', icon: '👑', desc: '30-day streak', condition: s => s.streak >= 30 },
  { id: 'five_focus', name: 'Deep Focus', icon: '🧘', desc: '5 focus sessions', condition: s => s.focusSessions >= 5 },
  { id: 'challenger', name: 'Daily Challenger', icon: '⭐', desc: 'Complete 3 daily challenges', condition: s => s.challengesCompleted >= 3 },
  { id: 'mood_tracker', name: 'Self Aware', icon: '💭', desc: 'Complete 5 mood check-ins', condition: s => s.moodCheckins >= 5 },
];

const MOODS = [
  { id: 'happy', emoji: '😊', label: 'Happy', color: '#10b981', suggestion: 'Great mood! Try a challenging brain game or a focus session.' },
  { id: 'okay', emoji: '😐', label: 'Okay', color: '#f59e0b', suggestion: 'How about a quick reading task or a simple game to get going?' },
  { id: 'stressed', emoji: '😰', label: 'Stressed', color: '#ef4444', suggestion: 'Take a deep breath. Try the Focus Dot game or a short 5-min session.' },
  { id: 'tired', emoji: '😴', label: 'Tired', color: '#8b5cf6', suggestion: 'Start easy — try a Color Match game or review your progress.' },
];

const DAILY_CHALLENGES = [
  { id: 'focus10', text: 'Focus for 10 minutes', icon: '⏱️', points: 20 },
  { id: 'reading1', text: 'Complete one reading activity', icon: '📖', points: 15 },
  { id: 'game1', text: 'Play one brain training game', icon: '🧩', points: 15 },
];

const READING_PORTAL_ARTICLES = [
  {
    id: 'rp1',
    title: 'Building focus in short study blocks',
    paragraphs: [
      'When you study with ADHD, your attention works best in short, clear blocks instead of one long marathon. Long sessions often lead to mental fatigue, so breaking work into smaller pieces helps your brain stay engaged.',
      'Try the ten-minute rule: set a timer, choose one small task, and work only on that until the timer rings. Then take a two-minute break—stand up, drink water, or look away from the screen. Repeat this cycle a few times instead of forcing one hour of continuous study.',
      'Before you start, remove obvious distractions: silence notifications, clear your desk, and tell yourself one sentence about what you will finish in this block. That simple plan reduces the “where do I start?” feeling and makes it easier to begin.',
    ],
  },
  {
    id: 'rp2',
    title: 'Reading calmly: line by line',
    paragraphs: [
      'Reading can feel overwhelming when there are many words on the page. A helpful strategy is to read one line at a time and use your finger or the cursor to track where you are. This keeps your eyes from jumping around the page.',
      'After each short paragraph, pause and ask yourself: “What was the main idea?” You can say it out loud or whisper it. You do not need perfect words—just a simple summary in your own language.',
      'If a sentence feels confusing, read it twice slowly instead of rushing. It is normal to reread. The goal is understanding, not speed. When you feel stress rising, take one slow breath and continue with the next line.',
    ],
  },
  {
    id: 'rp3',
    title: 'Self-study routine you can repeat daily',
    paragraphs: [
      'Self-study works best when it follows a simple routine you can repeat every day. Pick one subject or topic for the day and write it on paper or in your planner so you do not have to remember it in your head.',
      'Use a three-step loop: preview (skim headings), study (read or practice for a fixed time), and review (write two bullet points you remember). This loop helps your brain move information from short-term memory into something more stable.',
      'End each session by noting what you will do next time. That small note makes it easier to start tomorrow because you already know the first step. Progress is built from many small sessions, not one perfect day.',
    ],
  },
];

function assignmentVoiceSrc(a) {
  const v = a?.voiceInstructionAudio;
  if (typeof v !== 'string') return null;
  const t = v.trim();
  if (!t) return null;
  if (t.startsWith('data:') && t.length > 32) return t;
  if (t.startsWith('http://') || t.startsWith('https://')) return t;
  return null;
}

/* ═══ BADGE CELEBRATION ═══ */
function BadgeCelebration({ badge, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', animation: 'fadeIn 0.3s ease' }}>
      <div style={{ position: 'relative', background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)', padding: '40px 48px', textAlign: 'center', animation: 'bounceIn 0.5s ease', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', border: '2px solid var(--accent-primary)' }}>
        <button onClick={onClose} aria-label="Close badge popup" style={S.badgeCloseBtn}>×</button>
        <div style={{ fontSize: 72, animation: 'popIn 0.6s ease forwards' }}>{badge.icon}</div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, marginTop: 12, color: 'var(--accent-primary)' }}>Badge Unlocked!</h2>
        <p style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: 8, color: 'var(--text-primary)' }}>{badge.name}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4 }}>{badge.desc}</p>
      </div>
    </div>
  );
}

export default function ADHDDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { darkMode, toggleDarkMode } = useTheme();
  const [activeTab, setActiveTab] = useState('home');

  // determine if we're viewing another student (teacher/parent mode)
  const search = new URLSearchParams(window.location.search);
  const viewStudentId = search.get('studentId');
  const [viewedUser, setViewedUser] = useState(null);

  // if a teacher or parent somehow lands on the page without a student id,
  // send them back to their dashboard so they don't see a blank or their
  // own irrelevant content.
  useEffect(() => {
    if (!viewStudentId && user && user.role !== 'Student') {
      navigate(`/dashboard/${user.role.toLowerCase()}`);
    }
  }, [viewStudentId, user, navigate]);

  // prefix we use for LS operations
  const storagePrefix = buildKey(viewStudentId || user?._id);

  // when viewing another student, fetch their basic info for header
  useEffect(() => {
    if (viewStudentId && viewStudentId !== user?._id) {
      api.get(`/users/${viewStudentId}`)
        .then(res => setViewedUser(res.data.user))
        .catch(() => { });
    }
  }, [viewStudentId, user]);

  // Gamification state
  const [stats, setStats] = useState(() => getLS(storagePrefix, 'stats', {
    points: 0, level: 1, focusSessions: 0, readingTasks: 0, gamesPlayed: 0,
    streak: 0, lastActiveDate: null, challengesCompleted: 0, moodCheckins: 0, focusMinutes: 0, tasksCompleted: 0
  }));
  const [earnedBadges, setEarnedBadges] = useState(() => getLS(storagePrefix, 'badges', []));
  const [celebrateBadge, setCelebrateBadge] = useState(null);
  const [todayMood, setTodayMood] = useState(() => getLS(storagePrefix, 'todayMood', null));
  const [todayChallenges, setTodayChallenges] = useState(() => getLS(storagePrefix, 'todayChallenges', {}));
  const [undoWindows, setUndoWindows] = useState({});
  const undoTimersRef = useRef({});

  // Focus timer
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(600);
  const [isBreak, setIsBreak] = useState(false);
  const timerRef = useRef(null);

  // Study planner
  const [tasks, setTasks] = useState(() => getLS(storagePrefix, 'tasks', []));
  const [newTask, setNewTask] = useState('');

  // Assignments
  const [assignments, setAssignments] = useState([]);

  // Brain game state
  const [activeGame, setActiveGame] = useState(null);

  // Save state (only for non-teacher self-view or when viewing a specific student)
  useEffect(() => { setLS(storagePrefix, 'stats', stats); }, [stats, storagePrefix]);
  useEffect(() => { setLS(storagePrefix, 'badges', earnedBadges); }, [earnedBadges, storagePrefix]);
  useEffect(() => { setLS(storagePrefix, 'todayMood', todayMood); }, [todayMood, storagePrefix]);
  useEffect(() => { setLS(storagePrefix, 'todayChallenges', todayChallenges); }, [todayChallenges, storagePrefix]);
  useEffect(() => { setLS(storagePrefix, 'tasks', tasks); }, [tasks, storagePrefix]);

  // Load assignments
  useEffect(() => { loadAssignments(); }, []);

  // Streak check on mount
  useEffect(() => {
    const today = new Date().toDateString();
    const last = stats.lastActiveDate;
    if (last !== today) {
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      setStats(p => ({ ...p, streak: last === yesterday ? p.streak + 1 : 1, lastActiveDate: today }));
    }
  }, []);

  // Check badges
  const checkBadges = useCallback((newStats) => {
    ALL_BADGES.forEach(b => {
      if (!earnedBadges.includes(b.id) && b.condition(newStats)) {
        setEarnedBadges(p => [...p, b.id]);
        setCelebrateBadge(b);
      }
    });
  }, [earnedBadges]);

  const addPoints = (pts, statKey) => {
    if (isTeacherView) return;
    setStats(p => {
      const n = { ...p, points: p.points + pts, level: Math.floor((p.points + pts) / 100) + 1 };
      if (statKey) n[statKey] = (p[statKey] || 0) + 1;
      checkBadges(n);
      return n;
    });
  };

  // Timer logic
  useEffect(() => {
    if (!timerActive) return;
    timerRef.current = setInterval(() => {
      setTimerSeconds(p => {
        if (p <= 1) {
          clearInterval(timerRef.current);
          if (!isBreak) {
            addPoints(25, 'focusSessions');
            setStats(pr => ({ ...pr, focusMinutes: pr.focusMinutes + 10 }));
            setIsBreak(true);
            setTimerSeconds(180);
            return 180;
          } else {
            setIsBreak(false);
            setTimerActive(false);
            setTimerSeconds(600);
            return 600;
          }
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [timerActive, isBreak]);

  const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  const handleMoodSelect = (mood) => {
    if (isTeacherView) return;
    setTodayMood(mood);
    addPoints(5, 'moodCheckins');
  };

  const completeChallenge = (id) => {
    if (isTeacherView) return;
    if (todayChallenges[id]) return;
    const ch = DAILY_CHALLENGES.find(c => c.id === id);
    setTodayChallenges(p => ({ ...p, [id]: true }));
    setUndoWindows(p => ({ ...p, [id]: true }));
    if (undoTimersRef.current[id]) clearTimeout(undoTimersRef.current[id]);
    undoTimersRef.current[id] = setTimeout(() => {
      setUndoWindows(p => ({ ...p, [id]: false }));
      delete undoTimersRef.current[id];
    }, 10000);
    addPoints(ch.points, 'challengesCompleted');
  };

  const undoChallenge = (id) => {
    if (isTeacherView || !todayChallenges[id]) return;
    const ch = DAILY_CHALLENGES.find(c => c.id === id);
    setTodayChallenges(p => ({ ...p, [id]: false }));
    setUndoWindows(p => ({ ...p, [id]: false }));
    if (undoTimersRef.current[id]) {
      clearTimeout(undoTimersRef.current[id]);
      delete undoTimersRef.current[id];
    }
    setStats(p => ({
      ...p,
      points: Math.max(0, p.points - (ch?.points || 0)),
      challengesCompleted: Math.max(0, p.challengesCompleted - 1),
    }));
  };

  const addTask = () => {
    if (isTeacherView) return;
    if (!newTask.trim()) return;
    setTasks(p => [...p, { id: Date.now(), text: newTask, done: false }]);
    setNewTask('');
  };

  const toggleTask = (id) => {
    setTasks(p => p.map(t => {
      if (t.id === id && !t.done) { addPoints(10, 'tasksCompleted'); return { ...t, done: true }; }
      return t.id === id ? { ...t, done: !t.done } : t;
    }));
  };

  const deleteTask = (id) => {
    if (isTeacherView) return;
    setTasks(p => p.filter(t => t.id !== id));
  };

  const loadAssignments = async () => {
    try {
      // if teacher viewing a particular student, we still call the
      // assignments endpoint which will return teacher's assignments
      // with status for each student so the teacher can see this
      // student's progress. student view works as before.
      const res = await api.get('/assignments');
      setAssignments(res.data.assignments || []);
    } catch (err) {
      console.error(err);
    }
  };

  const submitAssignment = async (id) => {
    if (isTeacherView) return;
    try {
      await api.put(`/assignments/${id}/submit`);
      await loadAssignments();
      setStats(p => ({ ...p, tasksCompleted: p.tasksCompleted + 1, points: p.points + 10 }));
      checkBadges();
    } catch (err) {
      console.error(err);
    }
  };

  const tabs = [
    { id: 'home', label: '🏠 Home' },
    { id: 'reading', label: '📖 Reading Material' },
    { id: 'focus', label: '⏱️ Focus Zone' },
    { id: 'games', label: '🧩 Brain Games' },
    { id: 'achievements', label: '🏆 Achievements' },
    { id: 'assignments', label: '📝 Assignments', highlight: true },
    { id: 'companion', label: '🤖 AI Companion' },
    { id: 'planner', label: '📋 Study Planner' },
  ];

  /* ═══ AI COMPANION MESSAGES ═══ */
  const companionMessages = [
    { text: "You're doing amazing! Every small step counts. 🌟", type: 'motivational' },
    { text: "Try a quick focus session to build your concentration! ⏱️", type: 'suggestion' },
    { text: "Remember: it's okay to take breaks. Your brain needs rest too! 🧘", type: 'reminder' },
    { text: "You've been consistent — keep that streak going! 🔥", type: 'motivational' },
    { text: "A brain game might be fun right now. Want to try one? 🧩", type: 'suggestion' },
    { text: "Believe in yourself! You're smarter than you think. 💪", type: 'motivational' },
    { text: "Break big tasks into tiny steps. You can do this! 📋", type: 'reminder' },
    { text: "Your focus is a superpower — let's train it! ⚡", type: 'suggestion' },
  ];
  const [companionMsg] = useState(() => companionMessages[Math.floor(Math.random() * companionMessages.length)]);

  const isTeacherView = Boolean(viewStudentId && user && user.role !== 'Student');
  const pendingAssignmentCount = assignments.filter(a => !a.assignedTo.find(ass => {
    const sid = typeof ass.studentId === 'object' && ass.studentId !== null ? ass.studentId._id : ass.studentId;
    return String(sid) === String(user?._id) && ass.status === 'completed';
  })).length;

  useEffect(() => {
    return () => {
      Object.values(undoTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  return (
    <div style={S.page} className="animate-fade-in">
      {isTeacherView && (
        <div style={{ background: '#fde68a', padding: '8px 16px', borderRadius: 4, marginBottom: 12, textAlign: 'center' }}>
          ⚠️ You are viewing this dashboard as a {user.role.toLowerCase()} – interactable features are disabled.
        </div>
      )}
      {celebrateBadge && <BadgeCelebration badge={celebrateBadge} onClose={() => setCelebrateBadge(null)} />}

      {/* Header */}
      <header style={S.header}>
        <div style={S.headerLeft}>
          <span style={{ fontSize: 28 }}>🧠</span>
          <h1 style={S.logo}>NeuroAdapt</h1>
          <span className="badge badge-adhd">ADHD</span>
        </div>
        {viewedUser && (
          <div style={{ marginLeft: 20, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Viewing: {viewedUser.name} ({viewedUser.email})
          </div>
        )}
        <div style={S.headerRight}>
          {isTeacherView && (
            <button onClick={() => navigate(`/dashboard/${user.role.toLowerCase()}`)} style={S.backDashBtn}>
              ← Back to {user.role} Dashboard
            </button>
          )}
          <button onClick={toggleDarkMode} style={S.themeToggle} title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
            {darkMode ? '☀️' : '🌙'}
          </button>
          <div style={S.streakBadge}>🔥 Streak: {stats.streak} Day{stats.streak !== 1 ? 's' : ''}</div>
          <div style={S.pointsBadge}>💎 {stats.points} pts · Lvl {stats.level}</div>
          <span style={S.userName}>{viewedUser ? viewedUser.name : user?.name}</span>
          <button onClick={logout} style={S.logoutBtn}>Logout</button>
        </div>
      </header>

      {/* Tabs */}
      <div style={S.tabs}>
        {tabs.map(tab => {
          const shouldHighlight = tab.id === 'assignments' && pendingAssignmentCount > 0 && activeTab !== tab.id;
          return (
            <button key={tab.id} onClick={() => { setActiveTab(tab.id); setActiveGame(null); }}
              style={{ ...S.tab, ...(activeTab === tab.id ? S.tabActive : {}), ...(shouldHighlight ? S.tabHighlight : {}), position: 'relative' }}>
              {tab.label}
              {tab.id === 'assignments' && pendingAssignmentCount > 0 && activeTab !== tab.id && (
                <span style={S.notifDot}>{pendingAssignmentCount}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* ═══ HOME TAB ═══ */}
      {activeTab === 'home' && (
        <div className="animate-fade-in">
          {/* Welcome */}
          <div style={S.welcomeBanner}>
            <div style={S.welcomeLeft}>
              <span style={{ fontSize: 40 }}>⚡</span>
              <div>
                <h2 style={S.welcomeTitle}>Welcome back, {user?.name?.split(' ')[0]}!</h2>
                <p style={S.welcomeSub}>Your calming, structured dashboard</p>
              </div>
            </div>
          </div>

          {/* Emotion Check-in */}
          {!todayMood && (
            <div style={S.card}>
              <h3 style={S.cardTitle}>💭 How are you feeling today?</h3>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {MOODS.map(m => (
                  <button key={m.id} onClick={() => handleMoodSelect(m)}
                    style={{ ...S.moodBtn, borderColor: m.color + '40' }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.08)'; e.currentTarget.style.borderColor = m.color; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.borderColor = m.color + '40'; }}>
                    <span style={{ fontSize: 32 }}>{m.emoji}</span>
                    <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {todayMood && (
            <div style={{ ...S.card, borderColor: todayMood.color + '40' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 36 }}>{todayMood.emoji}</span>
                <div>
                  <h3 style={{ ...S.cardTitle, margin: 0 }}>Feeling {todayMood.label}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4 }}>{todayMood.suggestion}</p>
                </div>
              </div>
            </div>
          )}

          {/* Daily Challenges */}
          <div style={S.card}>
            <h3 style={S.cardTitle}>⭐ Daily Challenges</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {DAILY_CHALLENGES.map(ch => (
                <div key={ch.id} style={{ ...S.challengeRow, opacity: todayChallenges[ch.id] ? 0.6 : 1 }}>
                  <span style={{ fontSize: 24 }}>{ch.icon}</span>
                  <span style={{ flex: 1, fontWeight: 600, fontSize: '0.92rem', textDecoration: todayChallenges[ch.id] ? 'line-through' : 'none' }}>{ch.text}</span>
                  <span style={S.pointsLabel}>+{ch.points} pts</span>
                  {!todayChallenges[ch.id] && (
                    <button onClick={() => completeChallenge(ch.id)} style={S.smallBtn}>Done</button>
                  )}
                  {todayChallenges[ch.id] && undoWindows[ch.id] && (
                    <button onClick={() => undoChallenge(ch.id)} style={S.undoBtn}>Undo (10s)</button>
                  )}
                  {todayChallenges[ch.id] && !undoWindows[ch.id] && <span style={{ color: 'var(--success)', fontWeight: 700 }}>✓</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Progress Cards */}
          <div style={S.progressGrid}>
            {[
              { label: 'Focus Time', value: stats.focusMinutes + ' min', icon: '⏱️', color: '#5A9FC9' },
              { label: 'Reading Tasks', value: stats.readingTasks, icon: '📖', color: '#7BB87F' },
              { label: 'Games Played', value: stats.gamesPlayed, icon: '🧩', color: '#f59e0b' },
              { label: 'Tasks Done', value: stats.tasksCompleted, icon: '✅', color: '#8b5cf6' },
            ].map((c, i) => (
              <div key={i} style={S.progressCard}>
                <span style={{ fontSize: 28 }}>{c.icon}</span>
                <span style={{ ...S.progressVal, color: c.color }}>{c.value}</span>
                <span style={S.progressLabel}>{c.label}</span>
              </div>
            ))}
          </div>

          {/* ── Graphical Progress Section ── */}
          <div style={S.card}>
            <h3 style={S.cardTitle}>📊 Your Progress Dashboard</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 16, marginBottom: 24 }}>
              {[
                { label: 'Focus', val: stats.focusSessions, max: 20, color: '#5A9FC9', icon: '🎯' },
                { label: 'Reading', val: stats.readingTasks, max: 20, color: '#7BB87F', icon: '📚' },
                { label: 'Games', val: stats.gamesPlayed, max: 30, color: '#f59e0b', icon: '🧩' },
                { label: 'Tasks', val: stats.tasksCompleted, max: 20, color: '#8b5cf6', icon: '✅' },
              ].map((ring, i) => {
                const pct = Math.min((ring.val / ring.max) * 100, 100);
                const circumference = 2 * Math.PI * 36;
                const offset = circumference - (pct / 100) * circumference;
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <svg width="90" height="90" viewBox="0 0 80 80">
                      <circle cx="40" cy="40" r="36" fill="none" stroke="var(--border-color)" strokeWidth="6" />
                      <circle cx="40" cy="40" r="36" fill="none" stroke={ring.color} strokeWidth="6"
                        strokeDasharray={circumference} strokeDashoffset={offset}
                        strokeLinecap="round" transform="rotate(-90 40 40)"
                        style={{ transition: 'stroke-dashoffset 1s ease' }} />
                      <text x="40" y="36" textAnchor="middle" fill="var(--text-primary)" fontSize="14" fontWeight="800">{ring.val}</text>
                      <text x="40" y="50" textAnchor="middle" fill="var(--text-muted)" fontSize="9">/{ring.max}</text>
                    </svg>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: ring.color }}>{ring.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Level Progress Bar */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>⚡ Level {stats.level}</span>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{stats.points % 100}/100 XP to next level</span>
              </div>
              <div style={{ height: 12, background: 'var(--bg-input)', borderRadius: 6, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${stats.points % 100}%`, background: 'var(--accent-gradient)', borderRadius: 6, transition: 'width 0.5s ease' }} />
              </div>
            </div>

            {/* Weekly Activity Mini Bars */}
            <h4 style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 12 }}>📅 Weekly Activity</h4>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', height: 100 }}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
                const today = new Date().getDay();
                const isToday = i === (today === 0 ? 6 : today - 1);
                const h = isToday ? Math.min(stats.points % 50 + 20, 80) : Math.floor(Math.random() * 40 + 10);
                return (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <div style={{
                      width: '100%', height: h, borderRadius: 6,
                      background: isToday ? 'var(--accent-gradient)' : 'var(--bg-input)',
                      border: isToday ? 'none' : '1px solid var(--border-color)',
                      transition: 'height 0.5s ease',
                    }} />
                    <span style={{ fontSize: '0.68rem', fontWeight: isToday ? 800 : 600, color: isToday ? 'var(--accent-primary)' : 'var(--text-muted)' }}>{day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══ READING MATERIAL TAB ═══ */}
      {activeTab === 'reading' && (
        <div className="animate-fade-in">
          <div style={S.welcomeBanner}>
            <div style={S.welcomeLeft}>
              <span style={{ fontSize: 36 }}>📖</span>
              <div>
                <h2 style={S.welcomeTitle}>Reading material</h2>
                <p style={S.welcomeSub}>Take your time — read at your own pace.</p>
              </div>
            </div>
          </div>
          {READING_PORTAL_ARTICLES.map((article) => (
            <div key={article.id} style={S.card}>
              <h3 style={S.cardTitle}>{article.title}</h3>
              {article.paragraphs.map((para, idx) => (
                <p key={idx} style={{ color: 'var(--text-primary)', fontSize: '0.92rem', lineHeight: 1.75, marginBottom: 14 }}>
                  {para}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* ═══ FOCUS ZONE TAB ═══ */}
      {activeTab === 'focus' && (
        <div className="animate-fade-in" style={S.centerContent}>
          <div style={S.focusCard}>
            <h2 style={S.focusTitle}>{isBreak ? '☕ Break Time!' : '🎯 Focus Session'}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: 24 }}>
              {isBreak ? 'Relax and recharge. Take a deep breath.' : 'Stay focused for 10 minutes. You can do it!'}
            </p>
            <div style={S.timerDisplay}>{formatTime(timerSeconds)}</div>
            <div style={S.timerBar}>
              <div style={{ ...S.timerBarFill, width: isBreak ? `${((180 - timerSeconds) / 180) * 100}%` : `${((600 - timerSeconds) / 600) * 100}%` }} />
            </div>
            {!timerActive ? (
              <button onClick={() => setTimerActive(true)} className="btn-primary" style={{ width: '100%', padding: 16, fontSize: '1.05rem', marginTop: 16 }}>
                {timerSeconds < 600 || isBreak ? '▶️ Resume' : '🚀 Start Focus Session'}
              </button>
            ) : (
              <button onClick={() => { setTimerActive(false); clearInterval(timerRef.current); }} className="btn-secondary" style={{ width: '100%', padding: 16, marginTop: 16 }}>
                ⏸ Pause
              </button>
            )}
            {isBreak && (
              <div style={{ marginTop: 24, textAlign: 'center' }}>
                <div style={{ fontSize: 64, animation: 'gentleFloat 3s ease-in-out infinite' }}>🌊</div>
                <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>Breathe in... breathe out...</p>
              </div>
            )}
          </div>

          {/* Task Breakdown */}
          <div style={{ ...S.card, marginTop: 20 }}>
            <h3 style={S.cardTitle}>📝 Task Breakdown AI</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: 12 }}>Break large tasks into small steps:</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {['1. Read the question carefully', '2. Identify key information', '3. Plan your approach', '4. Write your answer', '5. Review and check'].map((s, i) => (
                <div key={i} style={S.breakdownStep}>
                  <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>{s.split('.')[0]}.</span>
                  <span>{s.split('. ')[1]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══ BRAIN GAMES TAB ═══ */}
      {activeTab === 'games' && !activeGame && (
        <div className="animate-fade-in">
          <h3 style={S.sectionTitle}>🧩 Interactive Brain Games</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: '0.9rem' }}>Train your brain with fun games! Each game earns points.</p>
          <div style={S.gamesGrid}>
            {[
              { id: 'memory', name: 'Memory Match', icon: '🃏', desc: 'Flip cards to find matching pairs', color: '#5A9FC9' },
              { id: 'pattern', name: 'Pattern Recognition', icon: '🔷', desc: 'Find the next pattern in a sequence', color: '#7BB87F' },
              { id: 'reaction', name: 'Reaction Speed', icon: '⚡', desc: 'Click targets as fast as you can', color: '#f59e0b' },
              { id: 'focusdot', name: 'Focus Dot', icon: '🎯', desc: 'Follow the moving dot', color: '#8b5cf6' },
              { id: 'colormatch', name: 'Color Match', icon: '🎨', desc: 'Match colors and shapes quickly', color: '#e05297' },
              { id: 'sequence', name: 'Sequence Recall', icon: '🔢', desc: 'Remember and repeat sequences', color: '#06b6d4' },
              { id: 'spotdiff', name: 'Spot the Difference', icon: '🔍', desc: 'Find differences between images', color: '#ef4444' },
            ].map(g => (
              <button key={g.id} onClick={() => setActiveGame(g.id)}
                style={{ ...S.gameCard, borderColor: g.color + '30' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = `0 8px 25px ${g.color}30`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}>
                <span style={{ fontSize: 40 }}>{g.icon}</span>
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{g.name}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{g.desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ═══ MEMORY MATCH GAME ═══ */}
      {activeTab === 'games' && activeGame === 'memory' && (
        <MemoryMatchGame onBack={() => setActiveGame(null)} onComplete={() => addPoints(20, 'gamesPlayed')} />
      )}
      {activeTab === 'games' && activeGame === 'pattern' && (
        <PatternGame onBack={() => setActiveGame(null)} onComplete={() => addPoints(20, 'gamesPlayed')} />
      )}
      {activeTab === 'games' && activeGame === 'reaction' && (
        <ReactionGame onBack={() => setActiveGame(null)} onComplete={() => addPoints(20, 'gamesPlayed')} />
      )}
      {activeTab === 'games' && activeGame === 'focusdot' && (
        <FocusDotGame onBack={() => setActiveGame(null)} onComplete={() => addPoints(20, 'gamesPlayed')} />
      )}
      {activeTab === 'games' && activeGame === 'colormatch' && (
        <ColorMatchGame onBack={() => setActiveGame(null)} onComplete={() => addPoints(20, 'gamesPlayed')} />
      )}
      {activeTab === 'games' && activeGame === 'sequence' && (
        <SequenceGame onBack={() => setActiveGame(null)} onComplete={() => addPoints(20, 'gamesPlayed')} />
      )}
      {activeTab === 'games' && activeGame === 'spotdiff' && (
        <SpotDiffGame onBack={() => setActiveGame(null)} onComplete={() => addPoints(20, 'gamesPlayed')} />
      )}

      {/* ═══ ACHIEVEMENTS TAB ═══ */}
      {activeTab === 'achievements' && (
        <div className="animate-fade-in">
          <h3 style={S.sectionTitle}>🏆 Your Achievements</h3>
          <div style={S.statsRow}>
            <div style={S.statBox}><span style={S.statBig}>{stats.points}</span><span style={S.statSmall}>Total Points</span></div>
            <div style={S.statBox}><span style={S.statBig}>Lvl {stats.level}</span><span style={S.statSmall}>Level</span></div>
            <div style={S.statBox}><span style={S.statBig}>{earnedBadges.length}/{ALL_BADGES.length}</span><span style={S.statSmall}>Badges</span></div>
          </div>
          <div style={S.badgeGrid}>
            {ALL_BADGES.map(b => {
              const earned = earnedBadges.includes(b.id);
              return (
                <div key={b.id} style={{ ...S.badgeCard, opacity: earned ? 1 : 0.4, borderColor: earned ? 'var(--accent-primary)' : 'var(--border-color)' }}>
                  <span style={{ fontSize: 36 }}>{b.icon}</span>
                  <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{b.name}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{b.desc}</span>
                  {earned && <span style={{ color: 'var(--success)', fontSize: '0.78rem', fontWeight: 700 }}>✓ Earned</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ ASSIGNMENTS TAB ═══ */}
      {activeTab === 'assignments' && (
        <div className="animate-fade-in">
          {/* Highlighted banner */}
          <div style={S.assignBanner}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 36 }}>📝</span>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, margin: 0, color: '#fff' }}>Teacher Assignments</h3>
                <p style={{ fontSize: '0.85rem', margin: 0, opacity: 0.8, color: '#fff' }}>
                  {assignments.filter(a => !a.assignedTo.find(ass => {
                    const sid = typeof ass.studentId === 'object' && ass.studentId !== null ? ass.studentId._id : ass.studentId;
                    return String(sid) === String(user?._id) && ass.status === 'completed';
                  })).length} pending · {assignments.filter(a => a.assignedTo.find(ass => {
                    const sid = typeof ass.studentId === 'object' && ass.studentId !== null ? ass.studentId._id : ass.studentId;
                    return String(sid) === String(user?._id) && ass.status === 'completed';
                  })).length} completed
                </p>
              </div>
            </div>
          </div>
          {assignments.length === 0 && <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 40 }}>No assignments yet.</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {assignments.map(a => {
              const studentAssignment = a.assignedTo.find(ass => {
                const studentId = typeof ass.studentId === 'object' && ass.studentId !== null ? ass.studentId._id : ass.studentId;
                return String(studentId) === String(user?._id);
              });
              const isCompleted = studentAssignment?.status === 'completed';
              const voiceUrl = assignmentVoiceSrc(a);
              return (
                <div key={a._id} style={{ ...S.card, ...(!isCompleted ? S.assignCardPending : S.assignCardDone) }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div>
                      <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, marginBottom: 4 }}>{a.title}</h4>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Due: {new Date(a.dueDate).toLocaleString()}</p>
                    </div>
                    <span style={{ padding: '4px 14px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 700, background: isCompleted ? '#10b98120' : '#f59e0b20', color: isCompleted ? '#10b981' : '#f59e0b', border: isCompleted ? '1px solid #10b98140' : '1px solid #f59e0b40' }}>
                      {isCompleted ? '✅ Completed' : '⏳ Pending'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.9rem', lineHeight: 1.5, marginBottom: 16 }}>{a.description}</p>
                  {voiceUrl ? (
                    <div style={{ marginBottom: 16, padding: 12, background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                      <p style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8, color: 'var(--text-secondary)' }}>🎧 Teacher voice instructions</p>
                      <audio controls preload="auto" key={`${a._id}-voice`} src={voiceUrl} style={{ width: '100%', maxWidth: 420, height: 40 }} />
                    </div>
                  ) : null}
                  {!isCompleted && (
                    <button onClick={() => submitAssignment(a._id)} className="btn-primary" style={{ width: '100%', padding: '14px', fontSize: '1rem', fontWeight: 700, boxShadow: '0 4px 20px var(--accent-glow)' }}>
                      📤 Submit Assignment
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ AI COMPANION TAB ═══ */}
      {activeTab === 'companion' && (
        <div className="animate-fade-in" style={S.centerContent}>
          <div style={S.companionCard}>
            <div style={{ fontSize: 64, animation: 'gentleFloat 3s ease-in-out infinite' }}>🤖</div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, marginTop: 12 }}>AI Study Companion</h2>
            <div style={S.msgBubble}>
              <p style={{ fontSize: '1rem', lineHeight: 1.6 }}>{companionMsg.text}</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', marginTop: 20 }}>
              <h4 style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>💡 Suggested Activities</h4>
              {[
                { text: 'Start a 10-minute focus session', action: () => setActiveTab('focus'), icon: '⏱️' },
                { text: 'Play a brain training game', action: () => { setActiveTab('games'); setActiveGame(null); }, icon: '🧩' },
                { text: 'Check your daily challenges', action: () => setActiveTab('home'), icon: '⭐' },
                { text: 'Plan your study tasks', action: () => setActiveTab('planner'), icon: '📋' },
              ].map((s, i) => (
                <button key={i} onClick={s.action} style={S.suggestionBtn}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateX(4px)'; e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.borderColor = 'var(--border-color)'; }}>
                  <span>{s.icon}</span> {s.text}
                </button>
              ))}
            </div>
            <div style={{ marginTop: 24, padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', width: '100%' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                🧠 Focus reminder: Take a 3-minute break every 10 minutes of study!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ═══ STUDY PLANNER TAB ═══ */}
      {activeTab === 'planner' && (
        <div className="animate-fade-in">
          <h3 style={S.sectionTitle}>📋 Study Planner</h3>
          <div style={S.card}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <input value={newTask} onChange={e => setNewTask(e.target.value)} placeholder="Add a task..."
                className="input-field" style={{ flex: 1 }}
                onKeyDown={e => e.key === 'Enter' && addTask()} />
              <button onClick={addTask} className="btn-primary" style={{ padding: '12px 24px' }}>Add</button>
            </div>
            {tasks.length === 0 && <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>No tasks yet. Add one above!</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tasks.map(t => (
                <div key={t.id} style={{ ...S.taskRow, opacity: t.done ? 0.6 : 1 }}>
                  <button onClick={() => toggleTask(t.id)}
                    style={{ ...S.checkbox, background: t.done ? 'var(--accent-primary)' : 'transparent', color: t.done ? '#fff' : 'transparent' }}>
                    {t.done ? '✓' : ''}
                  </button>
                  <span style={{ flex: 1, textDecoration: t.done ? 'line-through' : 'none', fontSize: '0.92rem' }}>{t.text}</span>
                  <button onClick={() => deleteTask(t.id)} style={S.deleteBtn}>×</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══ MEMORY MATCH GAME ═══ */
function MemoryMatchGame({ onBack, onComplete }) {
  const emojis = ['🐶', '🐱', '🐸', '🦊', '🐼', '🐨', '🦁', '🐯'];
  const [cards, setCards] = useState(() => {
    const deck = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
    return deck.map((e, i) => ({ id: i, emoji: e, flipped: false, matched: false }));
  });
  const [selected, setSelected] = useState([]);
  const [moves, setMoves] = useState(0);
  const [done, setDone] = useState(false);

  const handleFlip = (id) => {
    if (selected.length >= 2 || cards[id].flipped || cards[id].matched) return;
    const next = cards.map(c => c.id === id ? { ...c, flipped: true } : c);
    setCards(next);
    const newSel = [...selected, id];
    setSelected(newSel);
    if (newSel.length === 2) {
      setMoves(m => m + 1);
      if (next[newSel[0]].emoji === next[newSel[1]].emoji) {
        setTimeout(() => {
          const matched = next.map(c => newSel.includes(c.id) ? { ...c, matched: true } : c);
          setCards(matched);
          setSelected([]);
          if (matched.every(c => c.matched)) { setDone(true); onComplete(); }
        }, 500);
      } else {
        setTimeout(() => {
          setCards(p => p.map(c => newSel.includes(c.id) ? { ...c, flipped: false } : c));
          setSelected([]);
        }, 800);
      }
    }
  };

  return (
    <div className="animate-fade-in">
      <button onClick={onBack} style={S.backBtn}>← Back to Games</button>
      <h3 style={S.sectionTitle}>🃏 Memory Match</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: 12 }}>Moves: {moves}</p>
      {done && <div style={S.gameWin}>🎉 You matched all pairs in {moves} moves! +20 points!</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, maxWidth: 400, margin: '0 auto' }}>
        {cards.map(c => (
          <button key={c.id} onClick={() => handleFlip(c.id)}
            style={{ ...S.memCard, background: c.flipped || c.matched ? 'var(--bg-card)' : 'var(--accent-primary)', color: c.flipped || c.matched ? 'inherit' : 'transparent' }}>
            {c.flipped || c.matched ? c.emoji : '?'}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ═══ PATTERN GAME ═══ */
function PatternGame({ onBack, onComplete }) {
  const shapes = ['🔴', '🔵', '🟢', '🟡', '🟣', '🟠'];
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [pattern, setPattern] = useState(() => {
    const p = []; for (let i = 0; i < 3; i++) p.push(shapes[Math.floor(Math.random() * shapes.length)]); return p;
  });
  const answer = pattern[round % pattern.length];
  const options = [answer, ...shapes.filter(s => s !== answer).slice(0, 3)].sort(() => Math.random() - 0.5);
  const [done, setDone] = useState(false);

  const handleAnswer = (opt) => {
    if (opt === answer) {
      const ns = score + 1;
      setScore(ns);
      if (ns >= 5) { setDone(true); onComplete(); }
      else setRound(r => r + 1);
    }
  };

  return (
    <div className="animate-fade-in">
      <button onClick={onBack} style={S.backBtn}>← Back to Games</button>
      <h3 style={S.sectionTitle}>🔷 Pattern Recognition</h3>
      {done ? <div style={S.gameWin}>🎉 Excellent! 5/5 correct! +20 points!</div> : (
        <>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Score: {score}/5 — What comes next?</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 20, fontSize: 36 }}>
            {pattern.map((s, i) => <span key={i}>{s}</span>)}
            <span style={{ color: 'var(--text-muted)' }}>?</span>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            {options.map((o, i) => (
              <button key={i} onClick={() => handleAnswer(o)} style={S.patternBtn}>{o}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ═══ REACTION GAME ═══ */
function ReactionGame({ onBack, onComplete }) {
  const [targets, setTargets] = useState([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const intervalRef = useRef(null);
  const timerRef2 = useRef(null);

  const start = () => {
    setStarted(true); setScore(0); setTimeLeft(15);
    spawnTarget();
    timerRef2.current = setInterval(() => {
      setTimeLeft(p => { if (p <= 1) { clearInterval(timerRef2.current); clearTimeout(intervalRef.current); setDone(true); onComplete(); return 0; } return p - 1; });
    }, 1000);
  };

  const spawnTarget = () => {
    const x = 10 + Math.random() * 80, y = 10 + Math.random() * 80;
    const colors = ['#5A9FC9', '#7BB87F', '#f59e0b', '#e05297', '#8b5cf6'];
    setTargets([{ x, y, color: colors[Math.floor(Math.random() * colors.length)], id: Date.now() }]);
    intervalRef.current = setTimeout(spawnTarget, 1200);
  };

  const hitTarget = () => { setScore(s => s + 1); setTargets([]); };

  useEffect(() => () => { clearInterval(timerRef2.current); clearTimeout(intervalRef.current); }, []);

  return (
    <div className="animate-fade-in">
      <button onClick={onBack} style={S.backBtn}>← Back to Games</button>
      <h3 style={S.sectionTitle}>⚡ Reaction Speed</h3>
      {!started ? <button onClick={start} className="btn-primary" style={{ padding: '14px 32px' }}>Start Game (15s)</button> : (
        <>
          <p style={{ color: 'var(--text-muted)', marginBottom: 12 }}>Score: {score} | Time: {timeLeft}s</p>
          {done && <div style={S.gameWin}>🎉 You hit {score} targets! +20 points!</div>}
          <div style={{ position: 'relative', width: '100%', height: 300, background: 'var(--bg-input)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            {targets.map(t => (
              <button key={t.id} onClick={hitTarget}
                style={{ position: 'absolute', left: t.x + '%', top: t.y + '%', width: 50, height: 50, borderRadius: '50%', background: t.color, border: 'none', cursor: 'pointer', animation: 'popIn 0.3s ease', transform: 'translate(-50%,-50%)' }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ═══ FOCUS DOT GAME ═══ */
function FocusDotGame({ onBack, onComplete }) {
  const [dotPos, setDotPos] = useState({ x: 50, y: 50 });
  const [clicks, setClicks] = useState(0);
  const [done, setDone] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setDotPos({ x: 15 + Math.random() * 70, y: 15 + Math.random() * 70 });
    }, 1500);
    return () => clearInterval(intervalRef.current);
  }, []);

  const hitDot = () => {
    const nc = clicks + 1;
    setClicks(nc);
    if (nc >= 10) { setDone(true); clearInterval(intervalRef.current); onComplete(); }
  };

  return (
    <div className="animate-fade-in">
      <button onClick={onBack} style={S.backBtn}>← Back to Games</button>
      <h3 style={S.sectionTitle}>🎯 Focus Dot</h3>
      <p style={{ color: 'var(--text-muted)', marginBottom: 12 }}>Clicks: {clicks}/10</p>
      {done && <div style={S.gameWin}>🎉 Great focus! +20 points!</div>}
      <div style={{ position: 'relative', width: '100%', height: 300, background: 'var(--bg-input)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
        {!done && <button onClick={hitDot}
          style={{ position: 'absolute', left: dotPos.x + '%', top: dotPos.y + '%', width: 40, height: 40, borderRadius: '50%', background: 'var(--accent-primary)', border: 'none', cursor: 'pointer', transition: 'all 0.3s', transform: 'translate(-50%,-50%)', boxShadow: '0 0 20px var(--accent-glow)' }} />}
      </div>
    </div>
  );
}

/* ═══ COLOR MATCH GAME ═══ */
function ColorMatchGame({ onBack, onComplete }) {
  const colors = [{ name: 'Red', hex: '#ef4444' }, { name: 'Blue', hex: '#3b82f6' }, { name: 'Green', hex: '#10b981' }, { name: 'Yellow', hex: '#f59e0b' }, { name: 'Purple', hex: '#8b5cf6' }];
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const target = colors[round % colors.length];
  const options = [...colors].sort(() => Math.random() - 0.5);

  const handlePick = (c) => {
    if (c.name === target.name) {
      const ns = score + 1; setScore(ns);
      if (ns >= 8) { setDone(true); onComplete(); }
      else setRound(r => r + 1);
    }
  };

  return (
    <div className="animate-fade-in">
      <button onClick={onBack} style={S.backBtn}>← Back to Games</button>
      <h3 style={S.sectionTitle}>🎨 Color Match</h3>
      {done ? <div style={S.gameWin}>🎉 Perfect matching! +20 points!</div> : (
        <>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Score: {score}/8 — Match this color:</p>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: target.hex, margin: '0 auto 20px', boxShadow: `0 0 30px ${target.hex}50` }} />
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            {options.map(c => (
              <button key={c.name} onClick={() => handlePick(c)}
                style={{ padding: '10px 24px', background: c.hex, color: '#fff', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>{c.name}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ═══ SEQUENCE RECALL GAME ═══ */
function SequenceGame({ onBack, onComplete }) {
  const [seq, setSeq] = useState([Math.floor(Math.random() * 9) + 1, Math.floor(Math.random() * 9) + 1, Math.floor(Math.random() * 9) + 1]);
  const [phase, setPhase] = useState('show');
  const [input, setInput] = useState('');
  const [round, setRound] = useState(1);
  const [done, setDone] = useState(false);

  useEffect(() => { if (phase === 'show') { const t = setTimeout(() => setPhase('input'), 2000); return () => clearTimeout(t); } }, [phase, round]);

  const checkAnswer = () => {
    if (input === seq.join('')) {
      if (round >= 3) { setDone(true); onComplete(); }
      else { setSeq(p => [...p, Math.floor(Math.random() * 9) + 1]); setRound(r => r + 1); setInput(''); setPhase('show'); }
    } else { setInput(''); }
  };

  return (
    <div className="animate-fade-in">
      <button onClick={onBack} style={S.backBtn}>← Back to Games</button>
      <h3 style={S.sectionTitle}>🔢 Sequence Recall</h3>
      {done ? <div style={S.gameWin}>🎉 Amazing memory! +20 points!</div> : (
        <>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Round {round}/3 — Remember the sequence!</p>
          {phase === 'show' && <div style={{ fontSize: 48, textAlign: 'center', letterSpacing: 16, fontWeight: 800, color: 'var(--accent-primary)' }}>{seq.join(' ')}</div>}
          {phase === 'input' && (
            <div style={{ textAlign: 'center' }}>
              <p style={{ marginBottom: 12, fontWeight: 600 }}>Type the sequence:</p>
              <input value={input} onChange={e => setInput(e.target.value)} className="input-field" style={{ maxWidth: 200, textAlign: 'center', fontSize: '1.2rem', letterSpacing: 8, margin: '0 auto' }} />
              <button onClick={checkAnswer} className="btn-primary" style={{ marginTop: 12, padding: '10px 32px' }}>Check</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ═══ SPOT THE DIFFERENCE GAME ═══ */
function SpotDiffGame({ onBack, onComplete }) {
  const baseEmojis = ['🌳', '🏠', '☀️', '🐦', '🌸', '⛅', '🚗', '🌈'];
  const [diffIndex] = useState(() => Math.floor(Math.random() * baseEmojis.length));
  const altEmojis = ['🌲', '🏡', '🌙', '🦅', '🌺', '☁️', '🚙', '🌤️'];
  const [found, setFound] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const handleClick = (idx, isRight) => {
    if (isRight && idx === diffIndex && !found) {
      const ns = score + 1; setScore(ns);
      setFound(true);
      if (ns >= 3) { setDone(true); onComplete(); }
      else setTimeout(() => setFound(false), 500);
    }
  };

  return (
    <div className="animate-fade-in">
      <button onClick={onBack} style={S.backBtn}>← Back to Games</button>
      <h3 style={S.sectionTitle}>🔍 Spot the Difference</h3>
      {done ? <div style={S.gameWin}>🎉 Sharp eyes! +20 points!</div> : (
        <>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Find the difference! Round: {score + 1}/3</p>
          <div style={{ display: 'flex', gap: 24, justifyContent: 'center', flexWrap: 'wrap' }}>
            <div style={S.spotGrid}>{baseEmojis.map((e, i) => <span key={i} style={{ fontSize: 32, cursor: 'default' }}>{e}</span>)}</div>
            <div style={S.spotGrid}>{baseEmojis.map((e, i) => (
              <button key={i} onClick={() => handleClick(i, true)}
                style={{ fontSize: 32, background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                {i === diffIndex ? altEmojis[i] : e}
              </button>
            ))}</div>
          </div>
        </>
      )}
    </div>
  );
}

/* ═══ STYLES ═══ */
const S = {
  page: { maxWidth: 1200, margin: '0 auto', padding: 24, minHeight: '100vh' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 10 },
  logo: { fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  userName: { color: 'var(--text-secondary)', fontSize: '0.9rem' },
  logoutBtn: { background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-muted)', padding: '6px 16px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.82rem', fontFamily: 'var(--font-primary)', transition: 'all 0.3s' },
  backDashBtn: { background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', padding: '6px 12px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.8rem', fontFamily: 'var(--font-primary)', fontWeight: 600 },
  themeToggle: { width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--border-color)', background: 'var(--bg-input)', cursor: 'pointer', fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s', padding: 0 },
  streakBadge: { background: 'linear-gradient(135deg, #ff6b3520, #ff930020)', border: '1px solid #ff6b3540', padding: '6px 14px', borderRadius: 100, fontSize: '0.82rem', fontWeight: 700, color: '#ff6b35' },
  pointsBadge: { background: 'linear-gradient(135deg, #5A9FC920, #7BB87F20)', border: '1px solid #5A9FC940', padding: '6px 14px', borderRadius: 100, fontSize: '0.82rem', fontWeight: 700, color: '#5A9FC9' },

  tabs: { display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' },
  tab: { padding: '10px 20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'var(--font-primary)', fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.3s' },
  tabActive: { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)', boxShadow: '0 4px 15px var(--accent-glow)' },
  tabHighlight: { borderColor: '#f59e0b', background: 'rgba(245,158,11,0.08)', color: '#f59e0b', animation: 'assignPulse 2s ease-in-out infinite' },
  notifDot: { position: 'absolute', top: -6, right: -6, minWidth: 20, height: 20, borderRadius: 10, background: '#ef4444', color: '#fff', fontSize: '0.7rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(239,68,68,0.5)' },
  assignBanner: { background: 'linear-gradient(135deg, var(--accent-primary), #e05297)', borderRadius: 'var(--radius-lg)', padding: '20px 24px', marginBottom: 20, boxShadow: '0 8px 30px var(--accent-glow)' },
  assignCardPending: { borderColor: '#f59e0b60', boxShadow: '0 0 20px rgba(245,158,11,0.08)', borderWidth: 2 },
  assignCardDone: { borderColor: '#10b98130', opacity: 0.85 },

  welcomeBanner: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '20px 24px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  welcomeLeft: { display: 'flex', alignItems: 'center', gap: 16 },
  welcomeTitle: { fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800 },
  welcomeSub: { color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 2 },

  card: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '20px 24px', marginBottom: 16 },
  cardTitle: { fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, marginBottom: 16 },
  sectionTitle: { fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 },

  moodBtn: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '16px 20px', background: 'var(--bg-input)', border: '2px solid var(--border-color)', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'all 0.3s', fontFamily: 'var(--font-primary)', color: 'var(--text-primary)', minWidth: 90 },
  challengeRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' },
  pointsLabel: { fontSize: '0.78rem', color: 'var(--accent-primary)', fontWeight: 700 },
  smallBtn: { padding: '6px 16px', background: 'var(--accent-primary)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700, fontFamily: 'var(--font-primary)' },
  undoBtn: { padding: '6px 12px', background: 'transparent', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700, fontFamily: 'var(--font-primary)' },

  progressGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginTop: 8 },
  progressCard: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' },
  progressVal: { fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800 },
  progressLabel: { fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 },

  centerContent: { maxWidth: 500, margin: '0 auto' },
  focusCard: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-xl)', padding: '40px 32px', textAlign: 'center' },
  focusTitle: { fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, marginBottom: 8 },
  timerDisplay: { fontFamily: 'var(--font-display)', fontSize: '4rem', fontWeight: 800, color: 'var(--accent-primary)', margin: '20px 0' },
  timerBar: { height: 8, background: 'var(--bg-input)', borderRadius: 4, overflow: 'hidden' },
  timerBarFill: { height: '100%', background: 'var(--accent-gradient)', borderRadius: 4, transition: 'width 1s linear' },
  breakdownStep: { display: 'flex', gap: 8, padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', fontSize: '0.9rem' },

  gamesGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16 },
  gameCard: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '24px 16px', background: 'var(--bg-card)', border: '2px solid var(--border-color)', borderRadius: 'var(--radius-lg)', cursor: 'pointer', transition: 'all 0.3s', fontFamily: 'var(--font-primary)', color: 'var(--text-primary)', textAlign: 'center' },

  backBtn: { background: 'none', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem', fontFamily: 'var(--font-primary)', marginBottom: 16, padding: 0 },
  gameWin: { background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981', padding: '14px 20px', borderRadius: 'var(--radius-md)', fontSize: '0.95rem', fontWeight: 700, marginBottom: 16, textAlign: 'center' },
  memCard: { width: '100%', aspectRatio: '1', borderRadius: 'var(--radius-md)', border: '2px solid var(--border-color)', cursor: 'pointer', fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-primary)', transition: 'all 0.3s' },
  patternBtn: { fontSize: 36, padding: '12px 20px', background: 'var(--bg-card)', border: '2px solid var(--border-color)', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'all 0.2s' },
  spotGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, background: 'var(--bg-card)', padding: 16, borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)' },

  statsRow: { display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' },
  statBox: { flex: 1, minWidth: 120, background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 4 },
  statBig: { fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-primary)' },
  statSmall: { fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' },
  badgeGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 14 },
  badgeCard: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '20px 12px', background: 'var(--bg-card)', border: '2px solid var(--border-color)', borderRadius: 'var(--radius-lg)', textAlign: 'center', transition: 'all 0.3s' },

  companionCard: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-xl)', padding: '40px 32px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  msgBubble: { background: 'var(--bg-input)', borderRadius: 'var(--radius-lg)', padding: '20px 24px', marginTop: 16, width: '100%', textAlign: 'left' },
  suggestionBtn: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontFamily: 'var(--font-primary)', fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', transition: 'all 0.3s', textAlign: 'left', width: '100%' },

  taskRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' },
  checkbox: { width: 24, height: 24, borderRadius: 6, border: '2px solid var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700, transition: 'all 0.2s', flexShrink: 0 },
  deleteBtn: { background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 700, padding: '0 4px', lineHeight: 1 },
  badgeCloseBtn: { position: 'absolute', top: 10, right: 12, width: 28, height: 28, borderRadius: '50%', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1 },
};
