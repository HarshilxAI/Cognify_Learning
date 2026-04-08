import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../utils/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, AreaChart, Area, Legend } from 'recharts';

export default function TeacherDashboard() {
    const { user, logout } = useAuth();
    const { darkMode, toggleDarkMode } = useTheme();
    const [activeTab, setActiveTab] = useState('students');
    const [students, setStudents] = useState([]);
    const [contents, setContents] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [chatPartners, setChatPartners] = useState([]);
    const [selectedPartner, setSelectedPartner] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [uploadForm, setUploadForm] = useState({ title: '', originalText: '', topicTag: '', difficulty: 'medium', recommendedFor: ['ADHD', 'Dyslexia', 'Typical'] });
    const [assignmentForm, setAssignmentForm] = useState({ title: '', description: '', assignedTo: [], dueDate: '', voiceInstructionAudio: '' });
    const [uploading, setUploading] = useState(false);
    const messagesEndRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const recordChunksRef = useRef([]);
    const recordStreamRef = useRef(null);
    const [isRecording, setIsRecording] = useState(false);
    const [voiceProcessing, setVoiceProcessing] = useState(false);
    /** Latest voice data URL — always sent on create (avoids React state lag missing audio in POST). */
    const voiceAudioRef = useRef('');
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [studentProgress, setStudentProgress] = useState(null);
    const [studentSessions, setStudentSessions] = useState([]);
    const [progressLoading, setProgressLoading] = useState(false);

    useEffect(() => { loadStudents(); loadContents(); loadAssignments(); loadChatPartners(); }, []);
    useEffect(() => { if (selectedPartner) loadMessages(selectedPartner._id); }, [selectedPartner]);
    useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

    const loadStudents = async () => { try { const r = await api.get('/users/students'); setStudents(r.data.students || []); } catch (e) { } };
    const loadContents = async () => { try { const r = await api.get('/content'); setContents(r.data.contents || []); } catch (e) { } };
    const loadAssignments = async () => { try { const r = await api.get('/assignments'); setAssignments(r.data.assignments || []); } catch (e) { } };
    const loadChatPartners = async () => { try { const r = await api.get('/users/parents'); setChatPartners(r.data.parents || []); } catch (e) { } };
    const loadMessages = async (id) => { try { const r = await api.get(`/chat/${id}`); setMessages(r.data.messages || []); } catch (e) { } };

    const loadStudentProgress = async (studentId) => {
        setProgressLoading(true);
        try {
            const [progressRes, sessionsRes] = await Promise.all([
                api.get(`/reading-practice/progress/${studentId}`),
                api.get(`/test-sessions/student/${studentId}`)
            ]);
            setStudentProgress(progressRes.data || null);
            setStudentSessions(sessionsRes.data?.sessions || []);
        } catch (e) {
            setStudentProgress(null);
            setStudentSessions([]);
        }
        finally { setProgressLoading(false); }
    };

    const handleStudentClick = (st) => {
        setSelectedStudent(st);
        loadStudentProgress(st._id);
    };

    const handleUpload = async (e) => {
        e.preventDefault(); setUploading(true);
        try { await api.post('/content', uploadForm); setUploadForm({ title: '', originalText: '', topicTag: '', difficulty: 'medium', recommendedFor: ['ADHD', 'Dyslexia', 'Typical'] }); await loadContents(); } catch (e) { }
        finally { setUploading(false); }
    };

    const handleCreateAssignment = async (e) => {
        e.preventDefault(); setUploading(true);
        const voiceInstructionAudio = (voiceAudioRef.current || assignmentForm.voiceInstructionAudio || '').trim();
        const payload = {
            title: assignmentForm.title,
            description: assignmentForm.description,
            assignedTo: assignmentForm.assignedTo,
            dueDate: assignmentForm.dueDate,
            voiceInstructionAudio
        };
        try {
            await api.post('/assignments', payload);
            voiceAudioRef.current = '';
            setAssignmentForm({ title: '', description: '', assignedTo: [], dueDate: '', voiceInstructionAudio: '' });
            await loadAssignments();
        } catch (e) { }
        finally { setUploading(false); }
    };

    const startVoiceRecording = async () => {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
            alert('Voice recording is not supported in this browser.');
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            recordStreamRef.current = stream;
            recordChunksRef.current = [];
            const mr = new MediaRecorder(stream);
            mr.ondataavailable = (ev) => { if (ev.data.size > 0) recordChunksRef.current.push(ev.data); };
            mr.onstop = () => {
                stream.getTracks().forEach(t => t.stop());
                recordStreamRef.current = null;
                setVoiceProcessing(true);
                const blob = new Blob(recordChunksRef.current, { type: recordChunksRef.current[0]?.type || 'audio/webm' });
                const reader = new FileReader();
                reader.onloadend = () => {
                    const url = reader.result || '';
                    voiceAudioRef.current = url;
                    setAssignmentForm(f => ({ ...f, voiceInstructionAudio: url }));
                    setVoiceProcessing(false);
                };
                reader.onerror = () => setVoiceProcessing(false);
                reader.readAsDataURL(blob);
            };
            mr.start(200);
            mediaRecorderRef.current = mr;
            setIsRecording(true);
        } catch (err) {
            alert('Could not access microphone.');
        }
    };

    const stopVoiceRecording = () => {
        const mr = mediaRecorderRef.current;
        if (mr && mr.state === 'recording') {
            try { mr.requestData(); } catch (_) { /* ignore */ }
        }
        if (mr && mr.state !== 'inactive') {
            mr.stop();
        }
        mediaRecorderRef.current = null;
        setIsRecording(false);
    };

    const onVoiceFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('audio/')) {
            alert('Please choose an audio file.');
            e.target.value = '';
            return;
        }
        setVoiceProcessing(true);
        const reader = new FileReader();
        reader.onloadend = () => {
            const url = reader.result || '';
            voiceAudioRef.current = url;
            setAssignmentForm(f => ({ ...f, voiceInstructionAudio: url }));
            setVoiceProcessing(false);
        };
        reader.onerror = () => setVoiceProcessing(false);
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const handleSend = async (e) => {
        e.preventDefault(); if (!newMessage.trim() || !selectedPartner) return;
        try { await api.post('/chat', { receiverId: selectedPartner._id, message: newMessage }); setNewMessage(''); await loadMessages(selectedPartner._id); } catch (e) { }
    };

    const handleDelete = async (id) => { try { await api.delete(`/content/${id}`); await loadContents(); } catch (e) { } };
    const handleDeleteAssignment = async (id) => { try { await api.delete(`/assignments/${id}`); await loadAssignments(); } catch (e) { } };

    const pc = { ADHD: '#fbbf24', Dyslexia: '#f87171', Typical: '#34d399' };

    // Prepare chart data from student progress
    const progressChartData = studentProgress?.recentSessions
        ?.slice().reverse().map((sess, i) => ({
            name: `#${i + 1}`,
            accuracy: sess.accuracy,
            wpm: sess.wpm || 0,
            words: sess.words,
            mistakes: Math.round((100 - sess.accuracy) * sess.words / 100),
            date: new Date(sess.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        })) || [];

    const testSummary = selectedStudent ? (() => {
        const items = studentSessions || [];
        if (!items.length) return { total: 0, avgCli: 0, avgTime: 0, avgRereads: 0 };
        const total = items.length;
        const avgCli = items.reduce((s, x) => s + ((x.calculatedCLI || 0) * 100), 0) / total;
        const avgTime = items.reduce((s, x) => s + ((x.rawBehaviorData?.totalTimeMs || 0) / 1000), 0) / total;
        const avgRereads = items.reduce((s, x) => s + (x.rawBehaviorData?.reReadingCount || 0), 0) / total;
        return { total, avgCli, avgTime, avgRereads };
    })() : { total: 0, avgCli: 0, avgTime: 0, avgRereads: 0 };

    const assignmentSummary = selectedStudent ? (() => {
        const sid = selectedStudent._id;
        let total = 0;
        let completed = 0;
        assignments.forEach(a => {
            const rec = (a.assignedTo || []).find(ass => {
                const id = typeof ass.studentId === 'object' ? ass.studentId?._id : ass.studentId;
                return id === sid;
            });
            if (rec) {
                total += 1;
                if (rec.status === 'completed') completed += 1;
            }
        });
        return { total, completed, pending: Math.max(0, total - completed) };
    })() : { total: 0, completed: 0, pending: 0 };
    const safeReadingProgress = studentProgress || {
        totalSessions: 0,
        avgAccuracy: 0,
        avgWPM: 0,
        byDifficulty: { easy: 0, medium: 0, hard: 0 }
    };

    return (
        <div style={s.page}>
            <header style={s.header}>
                <div style={s.hLeft}><span style={{ fontSize: 28 }}>🧠</span><h1 style={s.logo}>NeuroAdapt</h1><span style={s.roleTag}>Teacher</span></div>
                <div style={s.hRight}>
                    <button onClick={toggleDarkMode} style={s.themeToggle} title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
                        {darkMode ? '☀️' : '🌙'}
                    </button>
                    <span style={s.uName}>{user?.name}</span>
                    <button onClick={logout} style={s.logoutBtn}>Logout</button>
                </div>
            </header>
            <div style={s.tabs}>
                {[{ id: 'students', l: '👥 Classroom' }, { id: 'content', l: '📄 Content' }, { id: 'assignments', l: '📝 Assignments' }, { id: 'chat', l: '💬 Messages' }].map(t => (
                    <button key={t.id} onClick={() => { setActiveTab(t.id); if (t.id !== 'students') setSelectedStudent(null); }} style={{ ...s.tab, ...(activeTab === t.id ? s.tabAct : {}) }}>{t.l}</button>
                ))}
            </div>

            {activeTab === 'students' && (
                <div className="animate-fade-in">
                    <h3 style={s.secTitle}>Classroom Overview</h3>
                    {students.length === 0 && <p style={s.empty}>No students yet.</p>}

                    {selectedStudent ? (
                        /* ─── Student Progress Panel ─── */
                        <div className="animate-fade-in">
                            <button onClick={() => { setSelectedStudent(null); setStudentProgress(null); }} style={s.backBtn}>← Back to Classroom</button>
                            <div style={s.studentHeader}>
                                <div style={{ ...s.avatar, width: 48, height: 48, background: pc[selectedStudent.cognitiveProfile] || '#34d399' }}>{selectedStudent.name?.charAt(0)}</div>
                                <div>
                                    <h3 style={{ margin: 0, fontWeight: 700 }}>{selectedStudent.name}</h3>
                                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{selectedStudent.email}</span>
                                </div>
                                <span className={`badge badge-${(selectedStudent.cognitiveProfile || 'typical').toLowerCase()}`}>{selectedStudent.cognitiveProfile || 'Typical'}</span>
                            </div>

                            {progressLoading ? (
                                <div style={{ textAlign: 'center', padding: 48 }}>
                                    <div style={{ width: 40, height: 40, border: '3px solid var(--border-color)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto' }} />
                                    <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Loading progress...</p>
                                </div>
                            ) : (
                                <>
                                    <div style={s.progressStats}>
                                        <div style={s.pStat}><span style={{ fontSize: '1.5rem' }}>🧑‍🎓</span><span style={s.pStatVal}>{selectedStudent.cognitiveProfile || 'Typical'}</span><span style={s.pStatLbl}>Profile</span></div>
                                        <div style={s.pStat}><span style={{ fontSize: '1.5rem' }}>🧪</span><span style={s.pStatVal}>{testSummary.total}</span><span style={s.pStatLbl}>Diagnostic Sessions</span></div>
                                        <div style={s.pStat}><span style={{ ...s.pStatVal, color: '#8b5cf6' }}>{Math.round(testSummary.avgCli)}%</span><span style={s.pStatLbl}>Avg CLI</span></div>
                                        <div style={s.pStat}><span style={{ ...s.pStatVal, color: '#f59e0b' }}>{Math.round(testSummary.avgTime)}s</span><span style={s.pStatLbl}>Avg Reading Time</span></div>
                                        <div style={s.pStat}><span style={{ ...s.pStatVal, color: '#ef4444' }}>{Math.round(testSummary.avgRereads)}</span><span style={s.pStatLbl}>Avg Re-reads</span></div>
                                        <div style={s.pStat}><span style={{ ...s.pStatVal, color: '#10b981' }}>{assignmentSummary.completed}/{assignmentSummary.total}</span><span style={s.pStatLbl}>Assignments</span></div>
                                    </div>
                                    {/* Stats cards */}
                                    <div style={s.progressStats}>
                                        <div style={s.pStat}><span style={{ fontSize: '1.5rem' }}>📚</span><span style={s.pStatVal}>{safeReadingProgress.totalSessions}</span><span style={s.pStatLbl}>Sessions</span></div>
                                        <div style={s.pStat}><span style={{ fontSize: '1.5rem' }}>🎯</span><span style={{ ...s.pStatVal, color: safeReadingProgress.avgAccuracy >= 80 ? '#10b981' : safeReadingProgress.avgAccuracy >= 50 ? '#f59e0b' : '#ef4444' }}>{Math.round(safeReadingProgress.avgAccuracy)}%</span><span style={s.pStatLbl}>Avg Accuracy</span></div>
                                        <div style={s.pStat}><span style={{ fontSize: '1.5rem' }}>⏱️</span><span style={s.pStatVal}>{Math.round(safeReadingProgress.avgWPM)}</span><span style={s.pStatLbl}>Avg WPM</span></div>
                                        <div style={s.pStat}><span style={{ fontSize: '1.5rem' }}>📊</span><div style={{ display: 'flex', gap: 8 }}><span style={{ color: '#10b981', fontWeight: 700 }}>🟢{safeReadingProgress.byDifficulty.easy}</span><span style={{ color: '#f59e0b', fontWeight: 700 }}>🟡{safeReadingProgress.byDifficulty.medium}</span><span style={{ color: '#ef4444', fontWeight: 700 }}>🔴{safeReadingProgress.byDifficulty.hard}</span></div><span style={s.pStatLbl}>By Difficulty</span></div>
                                    </div>
                                    {/* Charts */}
                                    {(studentProgress?.totalSessions || 0) > 0 && <div style={s.chartsRow}>
                                        <div style={s.chartBox}>
                                            <h4 style={s.chartTitle}>Accuracy Over Sessions</h4>
                                            <ResponsiveContainer width="100%" height={220}>
                                                <AreaChart data={progressChartData}>
                                                    <defs><linearGradient id="teacherAccGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.4} /><stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0} /></linearGradient></defs>
                                                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 8 }} />
                                                    <Area type="monotone" dataKey="accuracy" stroke="var(--accent-primary)" strokeWidth={2} fill="url(#teacherAccGrad)" dot={{ r: 4, fill: 'var(--accent-primary)' }} name="Accuracy %" />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
                                        <div style={s.chartBox}>
                                            <h4 style={s.chartTitle}>Reading Speed (WPM)</h4>
                                            <ResponsiveContainer width="100%" height={220}>
                                                <LineChart data={progressChartData}>
                                                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                                    <YAxis tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 8 }} />
                                                    <Line type="monotone" dataKey="wpm" stroke="#10b981" strokeWidth={3} dot={{ r: 5, fill: '#10b981' }} name="WPM" />
                                                </LineChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>}
                                    {(studentProgress?.totalSessions || 0) > 0 && <div style={s.chartBox}>
                                        <h4 style={s.chartTitle}>Accuracy vs Mistakes</h4>
                                        <ResponsiveContainer width="100%" height={220}>
                                            <BarChart data={progressChartData}>
                                                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                                <YAxis tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                                                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 8 }} />
                                                <Legend wrapperStyle={{ fontSize: '0.85rem' }} />
                                                <Bar dataKey="accuracy" fill="#10b981" name="Accuracy %" radius={[6, 6, 0, 0]} />
                                                <Bar dataKey="mistakes" fill="#ef4444" name="Mistakes" radius={[6, 6, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>}
                                </>
                            )}
                        </div>
                    ) : (
                        /* ─── Student Cards Grid ─── */
                        <div style={s.sGrid}>
                            {students.map(st => (
                                <div
                                    key={st._id}
                                    style={{ ...s.sCard, cursor: 'pointer' }}
                                    onClick={() => handleStudentClick(st)}
                                    title="View this student's progress"
                                >
                                    <div style={s.sTop}>
                                        <div style={{ ...s.avatar, background: pc[st.cognitiveProfile] || '#34d399' }}>{st.name?.charAt(0)}</div>
                                        <div><h4 style={s.sName}>{st.name}</h4><span style={s.sEmail}>{st.email}</span></div>
                                    </div>
                                    <div style={s.sMeta}>
                                        <span className={`badge badge-${(st.cognitiveProfile || 'typical').toLowerCase()}`}>{st.cognitiveProfile || 'Typical'}</span>
                                        <div style={{ ...s.dot, background: st.onboardingComplete ? '#34d399' : '#fbbf24' }} /><span style={s.dotTxt}>{st.onboardingComplete ? 'Active' : 'Onboarding'}</span>
                                    </div>
                                    {st.interests?.length > 0 && <div style={s.iRow}>{st.interests.map((i, x) => <span key={x} style={s.iTag}>{i}</span>)}</div>}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'content' && (
                <div className="animate-fade-in" style={s.split}>
                    <div style={s.upPanel}>
                        <h3 style={s.secTitle}>Upload Content</h3>
                        <form onSubmit={handleUpload} style={s.form}>
                            <input className="input-field" placeholder="Title" value={uploadForm.title} onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })} required />
                            <input className="input-field" placeholder="Topic Tag" value={uploadForm.topicTag} onChange={e => setUploadForm({ ...uploadForm, topicTag: e.target.value })} required />
                            <div style={s.formRow}>
                                <label style={s.formLabel}>Difficulty</label>
                                <select
                                    className="input-field"
                                    value={uploadForm.difficulty}
                                    onChange={e => setUploadForm({ ...uploadForm, difficulty: e.target.value })}
                                >
                                    <option value="easy">Easy</option>
                                    <option value="medium">Medium</option>
                                    <option value="hard">Hard</option>
                                </select>
                            </div>
                            <div style={s.formRow}>
                                <label style={s.formLabel}>Recommended for</label>
                                <div style={s.checkboxRow}>
                                    {['ADHD', 'Dyslexia', 'Typical'].map(profile => (
                                        <label key={profile} style={s.checkboxLabel}>
                                            <input
                                                type="checkbox"
                                                checked={uploadForm.recommendedFor?.includes(profile)}
                                                onChange={e => {
                                                    const next = e.target.checked
                                                        ? [...(uploadForm.recommendedFor || []), profile]
                                                        : (uploadForm.recommendedFor || []).filter(p => p !== profile);
                                                    setUploadForm({ ...uploadForm, recommendedFor: next.length ? next : ['ADHD', 'Dyslexia', 'Typical'] });
                                                }}
                                            />
                                            {profile}
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <textarea className="input-field" placeholder="Paste study material..." value={uploadForm.originalText} onChange={e => setUploadForm({ ...uploadForm, originalText: e.target.value })} required style={{ minHeight: 180, resize: 'vertical' }} />
                            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={uploading}>{uploading ? 'Uploading...' : '📤 Upload'}</button>
                        </form>
                    </div>
                    <div style={s.cListPanel}>
                        <h3 style={s.secTitle}>Uploaded ({contents.length})</h3>
                        {contents.map(c => (
                            <div key={c._id} style={s.cCard}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <div><span style={s.cTag}>{c.topicTag} · {(c.difficulty || 'medium').charAt(0).toUpperCase() + (c.difficulty || 'medium').slice(1)}</span><h4 style={s.cTitle}>{c.title}</h4></div>
                                    <button onClick={() => handleDelete(c._id)} style={s.delBtn}>🗑️</button>
                                </div>
                                <p style={s.cPrev}>{c.originalText?.substring(0, 120)}...</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'assignments' && (
                <div className="animate-fade-in" style={s.split}>
                    <div style={s.upPanel}>
                        <h3 style={s.secTitle}>Create Assignment</h3>
                        <form onSubmit={handleCreateAssignment} style={s.form}>
                            <input className="input-field" placeholder="Assignment Title" value={assignmentForm.title} onChange={e => setAssignmentForm({ ...assignmentForm, title: e.target.value })} required />
                            <textarea className="input-field" placeholder="Assignment Description" value={assignmentForm.description} onChange={e => setAssignmentForm({ ...assignmentForm, description: e.target.value })} required style={{ minHeight: 120, resize: 'vertical' }} />
                            <div style={s.formRow}>
                                <label style={s.formLabel}>Assign to Students</label>
                                <div style={s.checkboxRow}>
                                    {students.map(student => (
                                        <label key={student._id} style={s.checkboxLabel}>
                                            <input
                                                type="checkbox"
                                                checked={assignmentForm.assignedTo?.includes(student._id)}
                                                onChange={e => {
                                                    const next = e.target.checked
                                                        ? [...(assignmentForm.assignedTo || []), student._id]
                                                        : (assignmentForm.assignedTo || []).filter(id => id !== student._id);
                                                    setAssignmentForm({ ...assignmentForm, assignedTo: next });
                                                }}
                                            />
                                            {student.name}
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <input className="input-field" type="datetime-local" placeholder="Due Date" value={assignmentForm.dueDate} onChange={e => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })} required />
                            <div style={s.formRow}>
                                <label style={s.formLabel}>Voice instructions (optional)</label>
                                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0 0 8px' }}>Record a short explanation or upload an audio file so students can listen.</p>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                                    {!isRecording ? (
                                        <button type="button" className="btn-secondary" style={{ padding: '8px 16px' }} onClick={startVoiceRecording}>🎙️ Record voice</button>
                                    ) : (
                                        <button type="button" className="btn-primary" style={{ padding: '8px 16px', background: '#ef4444' }} onClick={stopVoiceRecording}>⏹ Stop recording</button>
                                    )}
                                    <label style={{ ...s.checkboxLabel, cursor: 'pointer', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                                        <input type="file" accept="audio/*" style={{ display: 'none' }} onChange={onVoiceFileUpload} />
                                        <span style={{ fontSize: '0.85rem' }}>📁 Upload audio file</span>
                                    </label>
                                    {voiceProcessing && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Processing audio…</span>}
                                    {assignmentForm.voiceInstructionAudio && !voiceProcessing && (
                                        <>
                                            <audio controls preload="auto" key={assignmentForm.voiceInstructionAudio.slice(0, 48)} src={assignmentForm.voiceInstructionAudio} style={{ maxWidth: 220, height: 32 }} />
                                            <button type="button" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => { voiceAudioRef.current = ''; setAssignmentForm(f => ({ ...f, voiceInstructionAudio: '' })); }}>Remove audio</button>
                                        </>
                                    )}
                                </div>
                            </div>
                            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={uploading || isRecording || voiceProcessing}>{uploading ? 'Creating...' : '📤 Create Assignment'}</button>
                        </form>
                    </div>
                    <div style={s.cListPanel}>
                        <h3 style={s.secTitle}>Assignments ({assignments.length})</h3>
                        {assignments.map(a => (
                            <div key={a._id} style={s.cCard}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <div><h4 style={s.cTitle}>{a.title}</h4><p style={s.cPrev}>{a.description?.substring(0, 100)}...</p>{a.voiceInstructionAudio ? <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>🎤 Voice attached</span> : null}</div>
                                    <button onClick={() => handleDeleteAssignment(a._id)} style={s.delBtn}>🗑️</button>
                                </div>
                                <div style={{ marginTop: 12 }}>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Due: {new Date(a.dueDate).toLocaleString()}</p>
                                    <div style={{ marginTop: 8 }}>
                                        {a.assignedTo.map(ass => (
                                            <div key={ass.studentId._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0' }}>
                                                <span style={{ fontSize: '0.85rem' }}>{ass.studentId.name}</span>
                                                <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 4, background: ass.status === 'completed' ? '#34d399' : '#fbbf24', color: '#fff' }}>
                                                    {ass.status === 'completed' ? '✅ Completed' : '⏳ Pending'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'chat' && (
                <div className="animate-fade-in" style={s.chatLay}>
                    <div style={s.chatSide}>
                        <h3 style={s.secTitle}>Parents</h3>
                        {chatPartners.map(p => (
                            <button key={p._id} onClick={() => setSelectedPartner(p)} style={{ ...s.chatP, ...(selectedPartner?._id === p._id ? s.chatPAct : {}) }}>
                                <div style={{ ...s.avatar, width: 36, height: 36, fontSize: '0.85rem', background: 'var(--accent-secondary)' }}>{p.name?.charAt(0)}</div>
                                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{p.name}</span>
                            </button>
                        ))}
                    </div>
                    <div style={s.chatMain}>
                        {!selectedPartner ? (
                            <div style={s.chatEmpty}><span style={{ fontSize: 48, opacity: 0.4 }}>💬</span><p style={{ color: 'var(--text-muted)', marginTop: 12 }}>Select a parent</p></div>
                        ) : (
                            <>
                                <div style={s.chatHead}><h4>{selectedPartner.name}</h4></div>
                                <div style={s.chatMsgs}>
                                    {messages.map((m, i) => (
                                        <div key={i} style={{ ...s.msg, ...(m.senderId === user?._id ? s.msgS : s.msgR) }}>
                                            <p style={{ fontSize: '0.9rem' }}>{m.message}</p>
                                            <span style={{ fontSize: '0.68rem', opacity: 0.7 }}>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                    ))}
                                    <div ref={messagesEndRef} />
                                </div>
                                <form onSubmit={handleSend} style={s.chatIn}>
                                    <input className="input-field" placeholder="Type..." value={newMessage} onChange={e => setNewMessage(e.target.value)} style={{ flex: 1 }} />
                                    <button type="submit" className="btn-primary" style={{ padding: '12px 24px' }}>Send</button>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

const s = {
    page: { maxWidth: 1200, margin: '0 auto', padding: 24, minHeight: '100vh' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
    hLeft: { display: 'flex', alignItems: 'center', gap: 10 },
    logo: { fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
    roleTag: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', padding: '4px 12px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' },
    hRight: { display: 'flex', alignItems: 'center', gap: 12 },
    themeToggle: { width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--border-color)', background: 'var(--bg-input)', cursor: 'pointer', fontSize: '1.05rem', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s', padding: 0 },
    uName: { color: 'var(--text-secondary)', fontSize: '0.9rem' },
    logoutBtn: { background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-muted)', padding: '6px 16px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.82rem', fontFamily: 'var(--font-primary)' },
    tabs: { display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' },
    tab: { padding: '10px 20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'var(--font-primary)', fontWeight: 600, fontSize: '0.88rem', transition: 'all 0.3s' },
    tabAct: { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)' },
    secTitle: { fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, marginBottom: 16 },
    empty: { color: 'var(--text-muted)', fontSize: '0.88rem' },
    sGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 16 },
    sCard: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 20 },
    sTop: { display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 },
    avatar: { width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: '1.1rem', flexShrink: 0 },
    sName: { fontWeight: 700, fontSize: '0.98rem', marginBottom: 2 }, sEmail: { fontSize: '0.78rem', color: 'var(--text-muted)' },
    sMeta: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 },
    dot: { width: 8, height: 8, borderRadius: '50%' }, dotTxt: { fontSize: '0.78rem', color: 'var(--text-secondary)' },
    iRow: { display: 'flex', flexWrap: 'wrap', gap: 6 }, iTag: { background: 'var(--bg-input)', border: '1px solid var(--border-color)', padding: '2px 10px', borderRadius: 100, fontSize: '0.72rem', color: 'var(--text-secondary)' },
    split: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 },
    upPanel: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 24 },
    form: { display: 'flex', flexDirection: 'column', gap: 14 },
    formRow: { display: 'flex', flexDirection: 'column', gap: 6 },
    formLabel: { fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' },
    checkboxRow: { display: 'flex', gap: 16, flexWrap: 'wrap' },
    checkboxLabel: { display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer' },
    cListPanel: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 24, overflowY: 'auto', maxHeight: '70vh' },
    cCard: { border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 12 },
    cTag: { fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent-primary)', fontWeight: 700 },
    cTitle: { fontWeight: 700, fontSize: '0.92rem', marginTop: 4, marginBottom: 8 },
    cPrev: { fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 },
    delBtn: { background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1rem', padding: 4 },
    chatLay: { display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20, minHeight: 500 },
    chatSide: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 16 },
    chatP: { display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid transparent', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-primary)', color: 'var(--text-primary)', textAlign: 'left', marginBottom: 4 },
    chatPAct: { background: 'rgba(124,92,252,0.1)', borderColor: 'var(--accent-primary)' },
    chatMain: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column' },
    chatEmpty: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400 },
    chatHead: { padding: '16px 20px', borderBottom: '1px solid var(--border-color)' },
    chatMsgs: { flex: 1, padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 350 },
    msg: { maxWidth: '70%', padding: '10px 16px', borderRadius: 'var(--radius-md)' },
    msgS: { alignSelf: 'flex-end', background: 'var(--accent-primary)', color: '#fff', borderBottomRightRadius: 4 },
    msgR: { alignSelf: 'flex-start', background: 'var(--bg-input)', border: '1px solid var(--border-color)', borderBottomLeftRadius: 4 },
    chatIn: { display: 'flex', gap: 10, padding: '12px 16px', borderTop: '1px solid var(--border-color)' },
    backBtn: { background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', padding: '8px 16px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-primary)', fontWeight: 600, fontSize: '0.85rem', marginBottom: 16 },
    studentHeader: { display: 'flex', alignItems: 'center', gap: 14, padding: '16px 20px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', marginBottom: 20 },
    progressStats: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 24, marginTop: 16 },
    pStat: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 },
    pStatVal: { fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: 'var(--accent-primary)' },
    pStatLbl: { fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' },
    chartsRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 },
    chartBox: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20 },
    chartTitle: { fontSize: '0.92rem', fontWeight: 700, marginBottom: 14, fontFamily: 'var(--font-display)' },
};
