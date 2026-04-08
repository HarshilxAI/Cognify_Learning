import { useState, useRef, useEffect } from 'react';
import api from '../utils/api';

const SAMPLE_TEXTS = {
    easy: {
        ADHD: 'The dog runs fast. The cat sleeps. Birds fly high. Fish swim in water. I like to play. The sun shines warmly. Kids laugh and run. A kite flies in the sky. Clouds drift quietly. The pond reflects light. Trees grow tall. Flowers bloom bright. Bees buzz around. Ants march in lines. Grass feels soft. Rain makes puddles. Snow is cold. Wind blows gently.',
        Dyslexia: 'The sun is bright. We go to the park. Mom makes lunch. Dad reads a book. Good night. The stars appear. The moon glows softly. Trees sway gently. A bird sings. The breeze feels cool. I see a cat. The dog barks. We eat dinner. Time for bed. Sweet dreams tonight. Morning comes soon. Wake up early. Brush your teeth.',
        Typical: 'The dog runs fast. The sun is bright. Birds fly high. We go to the park. Good night. Kids play happily. The sky is blue. Flowers bloom. Leaves fall slowly. Wind whispers. Water flows down. Fish jump up. Clouds move fast. Stars twinkle bright. Moon shines white. Day turns night. Time goes by. Life is good.'
    },
    medium: {
        ADHD: 'Dogs are loyal friends. They love to play and run. Many people have dogs at home. Dogs can learn tricks. They need food and water each day. Some dogs help people by guiding them. Others race quickly in competitions. Puppies are very energetic and cute. Training takes patience. Caring for a dog feels rewarding. Dogs protect their families. They enjoy walks outside. Playing fetch is fun. Dogs wag their tails when happy. They bark to communicate. Some dogs are small. Others are very large. All dogs need love and attention.',
        Dyslexia: 'The rain fell on the roof. We stayed inside. Mom made hot chocolate. We read stories together. It was a cozy afternoon. Outside, the world smelled fresh. Puddles formed on the ground. We watched drops race down the window. Thunder rumbled softly in the distance. It felt safe and warm. The fire crackled gently. We shared blankets. Stories came alive. Time passed slowly. The storm moved away. Sunshine returned soon. Everything felt peaceful. We were grateful together.',
        Typical: 'Plants need sun and water to grow. They take in air through their leaves. Flowers bloom in spring. Trees give us shade. Nature is wonderful. Grass covers the fields. Birds nest in the trees. Rain waters the soil. Seeds sprout into new plants. Forests are full of life. Bees pollinate flowers. Roots dig deep down. Stems reach up high. Photosynthesis makes food. Oxygen is released. Carbon dioxide is absorbed. The cycle continues. Nature balances itself.'
    },
    hard: {
        ADHD: 'Electricity powers our homes and devices. It flows through wires like water through pipes. Thomas Edison invented the light bulb. Today we use solar panels to make clean energy. Saving electricity helps the planet. Engineers design smart grids to distribute power. Batteries store energy for later use. Magnetism and current are closely linked. Learning about circuits can lead to great inventions. Technology continues to evolve rapidly. Renewable energy sources are important. Wind turbines generate power. Hydroelectric dams use water. Nuclear plants split atoms. Fossil fuels are limited. Conservation matters greatly. Innovation drives progress. The future needs solutions. Science opens doors. Knowledge empowers change.',
        Dyslexia: 'The ancient Egyptians built great pyramids. They used huge stones and clever tools. The pharaohs ruled the land. They believed in life after death. Their writing was called hieroglyphics. Priests performed rituals beside the Nile. Mummification preserved the bodies. Pharaohs were buried with treasures. Archaeologists study these wonders today. The desert sun baked the earth stiff. Temples stood for centuries. Gods were worshipped daily. Art decorated the walls. History was recorded carefully. Dynasties rose and fell. Trade routes connected civilizations. Knowledge was passed down. Mysteries remain unsolved. Time reveals secrets slowly.',
        Typical: 'The human brain contains billions of neurons. These cells communicate through electrical signals. Learning strengthens the connections between neurons. Sleep helps the brain process memories. Exercise boosts brain health. Chemical messengers called neurotransmitters carry information. The cerebral cortex handles thinking and planning. Emotions come from areas deep in the brain. Scientists still uncover its many mysteries. Our brains shape who we are. Neuroplasticity allows adaptation. Synapses form new pathways. Gray matter processes information. White matter connects regions. The hippocampus stores memories. The amygdala processes emotions. The prefrontal cortex makes decisions. Research continues advancing. Understanding grows deeper. Potential seems limitless.'
    }
};

function normalizeWord(w) {
    return w.toLowerCase().replace(/[^a-z0-9']/g, '');
}

function computeMistakes(originalText, transcript) {
    const expectedWords = originalText.trim().split(/\s+/).filter(Boolean);
    const saidWords = transcript.trim().split(/\s+/).filter(Boolean);
    const mistakes = [];
    let saidIdx = 0;

    for (let i = 0; i < expectedWords.length; i++) {
        const expected = expectedWords[i];
        const said = saidWords[saidIdx];
        const expectedNorm = normalizeWord(expected);
        const saidNorm = said ? normalizeWord(said) : '';

        if (!saidNorm) {
            mistakes.push({ expectedWord: expected, saidWord: '(skipped)', position: i });
            continue;
        }

        const match = expectedNorm === saidNorm
            || (expectedNorm.length > 4 && saidNorm.length > 4 && expectedNorm.slice(0, 4) === saidNorm.slice(0, 4))
            || (expectedNorm.endsWith('s') && expectedNorm.slice(0, -1) === saidNorm)
            || (saidNorm.endsWith('s') && saidNorm.slice(0, -1) === expectedNorm);

        if (!match) {
            mistakes.push({ expectedWord: expected, saidWord: said, position: i });
        }
        saidIdx++;
    }

    while (saidIdx < saidWords.length) {
        mistakes.push({ expectedWord: '(extra)', saidWord: saidWords[saidIdx], position: expectedWords.length });
        saidIdx++;
    }

    return { mistakes, wordCount: expectedWords.length };
}

export default function PracticeReadingPanel({ user }) {
    const [customText, setCustomText] = useState('');
    const [difficulty, setDifficulty] = useState('medium');
    const [isRecording, setIsRecording] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [result, setResult] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [elapsed, setElapsed] = useState(0);
    const recognitionRef = useRef(null);
    const startTimeRef = useRef(null);
    const transcriptRef = useRef('');
    const timerRef = useRef(null);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    useEffect(() => {
        return () => {
            if (recognitionRef.current) recognitionRef.current.stop();
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, []);

    // automatically fill sample text when the textarea is empty and
    // the difficulty or user changes. this ensures more lines appear
    // when the level is bumped and gives a better experience.
    useEffect(() => {
        if (!customText.trim()) {
            const profile = user?.cognitiveProfile || 'Typical';
            setCustomText(SAMPLE_TEXTS[difficulty][profile] || SAMPLE_TEXTS[difficulty].Typical);
            setResult(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [difficulty, user]);

    const startReading = () => {
        if (!customText.trim()) {
            setError('Please paste or type some text to read.');
            return;
        }
        if (!SpeechRecognition) {
            setError('Speech recognition is not supported in your browser. Try Chrome or Edge.');
            return;
        }

        setError(null);
        setResult(null);
        setTranscript('');
        transcriptRef.current = '';
        setIsRecording(true);
        setElapsed(0);
        startTimeRef.current = Date.now();

        timerRef.current = setInterval(() => {
            setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }, 1000);

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const chunk = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    transcriptRef.current += (transcriptRef.current ? ' ' : '') + chunk;
                }
            }
            setTranscript(transcriptRef.current);
        };

        recognition.onerror = (e) => {
            if (e.error !== 'no-speech') {
                setError(`Speech error: ${e.error}`);
                setIsRecording(false);
                if (timerRef.current) clearInterval(timerRef.current);
            }
        };

        recognition.onend = () => { };
        recognitionRef.current = recognition;
        recognition.start();
    };

    const stopReading = async () => {
        if (!recognitionRef.current) return;
        recognitionRef.current.stop();
        recognitionRef.current = null;
        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);

        const durationSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);
        const finalTranscript = transcriptRef.current || transcript;
        const { mistakes, wordCount } = computeMistakes(customText, finalTranscript);
        const accuracy = wordCount > 0 ? Math.round(((wordCount - mistakes.length) / wordCount) * 100) : 0;

        setResult({ transcript: finalTranscript, mistakes, accuracy, durationSeconds, wordCount });

        setSaving(true);
        try {
            await api.post('/reading-practice', {
                originalText: customText,
                transcript: finalTranscript,
                mistakes,
                accuracy,
                durationSeconds,
                difficulty
            });
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const renderTextWithMistakes = () => {
        if (!result) return null;
        const words = customText.trim().split(/\s+/);
        const mistakePositions = new Set(result.mistakes.map(m => m.position));
        return (
            <div style={styles.highlightedText} className="animate-fade-in">
                {words.map((word, i) => (
                    <span
                        key={i}
                        style={{
                            ...styles.word,
                            ...(mistakePositions.has(i) ? styles.wordMistake : styles.wordCorrect)
                        }}
                    >
                        {word}{' '}
                    </span>
                ))}
            </div>
        );
    };

    const getAccuracyColor = (acc) => {
        if (acc >= 80) return 'var(--success)';
        if (acc >= 50) return 'var(--warning)';
        return 'var(--danger)';
    };

    return (
        <div style={styles.panel} className="animate-fade-in">
            <div style={styles.panelHeader}>
                <div>
                    <h3 style={styles.sectionTitle}>
                        <span style={{ animation: 'wiggle 2s ease-in-out infinite', display: 'inline-block', marginRight: 8 }}>🎤</span>
                        Practice Reading
                    </h3>
                    <p style={styles.hint}>
                        Paste any text below, then click "Start Reading" to read it aloud. We'll track where you make mistakes and help you improve!
                    </p>
                </div>
            </div>

            <div style={styles.difficultyRow}>
                <span style={styles.label}>Difficulty:</span>
                {['easy', 'medium', 'hard'].map(d => (
                    <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        style={{ ...styles.diffBtn, ...(difficulty === d ? styles.diffBtnActive : {}) }}
                    >
                        {d === 'easy' ? '🟢 Easy' : d === 'medium' ? '🟡 Medium' : '🔴 Hard'}
                    </button>
                ))}
            </div>

            <div style={styles.sampleRow}>
                <button
                    type="button"
                    onClick={() => {
                        const profile = user?.cognitiveProfile || 'Typical';
                        setCustomText(SAMPLE_TEXTS[difficulty][profile] || SAMPLE_TEXTS[difficulty].Typical);
                        setResult(null);
                    }}
                    className="btn-secondary"
                    style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                >
                    📝 Load sample for {(user?.cognitiveProfile || 'Typical')}
                </button>
            </div>

            <textarea
                className="input-field"
                placeholder="Paste or type text here to practice reading aloud..."
                value={customText}
                onChange={e => { setCustomText(e.target.value); setResult(null); }}
                style={styles.textarea}
                disabled={isRecording}
            />

            {error && <div style={styles.errorMsg} className="animate-fade-in">{error}</div>}

            {!result ? (
                <div style={styles.buttonRow}>
                    {!isRecording ? (
                        <button onClick={startReading} className="btn-primary" disabled={!customText.trim()} style={{ padding: '14px 32px', fontSize: '1rem' }}>
                            🎤 Start Reading Aloud
                        </button>
                    ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                            <button onClick={stopReading} className="btn-primary" style={{ padding: '14px 32px', fontSize: '1rem', background: '#ef4444' }}>
                                ⏹ Stop & See Results
                            </button>
                            <div style={styles.recordingStatus}>
                                <span className="recording-dot" />
                                <span style={{ fontWeight: 700, color: 'var(--danger)', fontSize: '0.88rem' }}>Recording... {elapsed}s</span>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div style={styles.results} className="animate-slide-up">
                    <h4 style={styles.resultsTitle}>📊 Results</h4>
                    <div style={styles.statsRow}>
                        <div style={styles.stat}>
                            <span style={{ ...styles.statVal, color: getAccuracyColor(result.accuracy) }}>{result.accuracy}%</span>
                            <span style={styles.statLbl}>Accuracy</span>
                        </div>
                        <div style={styles.stat}>
                            <span style={styles.statVal}>{result.mistakes.length}</span>
                            <span style={styles.statLbl}>Mistakes</span>
                        </div>
                        <div style={styles.stat}>
                            <span style={styles.statVal}>{result.durationSeconds}s</span>
                            <span style={styles.statLbl}>Duration</span>
                        </div>
                        <div style={styles.stat}>
                            <span style={styles.statVal}>{result.wordCount}</span>
                            <span style={styles.statLbl}>Words</span>
                        </div>
                    </div>

                    {/* Accuracy bar */}
                    <div style={styles.accuracyBar}>
                        <div style={{ ...styles.accuracyFill, width: `${result.accuracy}%`, background: getAccuracyColor(result.accuracy) }} />
                    </div>

                    <div style={styles.legend}>
                        <span><span style={{ ...styles.legendSwatch, background: 'rgba(16,185,129,0.3)' }} /> Correct</span>
                        <span><span style={{ ...styles.legendSwatch, background: 'rgba(239,68,68,0.3)' }} /> Mistake</span>
                    </div>
                    {renderTextWithMistakes()}
                    {result.mistakes.length > 0 && (
                        <div style={styles.mistakesList} className="animate-fade-in">
                            <h5 style={styles.mistakesTitle}>❌ Mistakes:</h5>
                            {result.mistakes.slice(0, 10).map((m, i) => (
                                <div key={i} style={styles.mistakeItem}>
                                    Expected "<strong>{m.expectedWord}</strong>"
                                    {m.saidWord !== '(skipped)' && m.saidWord !== '(extra)' && <> — said "<strong>{m.saidWord}</strong>"</>}
                                    {m.saidWord === '(skipped)' && <span style={{ color: 'var(--warning)' }}> — skipped</span>}
                                </div>
                            ))}
                            {result.mistakes.length > 10 && (
                                <span style={styles.more}>+{result.mistakes.length - 10} more</span>
                            )}
                        </div>
                    )}
                    <button
                        onClick={() => { setResult(null); setTranscript(''); setElapsed(0); }}
                        className="btn-secondary"
                        style={{ marginTop: 16 }}
                    >
                        🔄 Practice Again
                    </button>
                </div>
            )}

            {isRecording && (
                <div style={styles.liveTranscript} className="animate-fade-in">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <span className="recording-dot" />
                        <span style={styles.liveLabel}>Live transcript:</span>
                    </div>
                    <p style={styles.liveText}>{transcript || '(say something...)'}</p>
                </div>
            )}
        </div>
    );
}

const styles = {
    panel: { background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 24 },
    panelHeader: { marginBottom: 16 },
    sectionTitle: { fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 700, marginBottom: 8 },
    hint: { color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 0, lineHeight: 1.6 },
    difficultyRow: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' },
    label: { fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 600 },
    diffBtn: { padding: '8px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-primary)', fontSize: '0.85rem', transition: 'all 0.3s' },
    diffBtnActive: { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)', boxShadow: '0 2px 10px var(--accent-glow)' },
    sampleRow: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' },
    textarea: { minHeight: 160, resize: 'vertical', marginBottom: 16, transition: 'all 0.3s' },
    errorMsg: { background: 'rgba(239,68,68,0.1)', color: '#dc2626', padding: '10px 14px', borderRadius: 'var(--radius-sm)', marginBottom: 16, fontSize: '0.88rem' },
    buttonRow: { marginBottom: 20 },
    recordingStatus: { display: 'flex', alignItems: 'center', gap: 8 },
    results: { marginTop: 20 },
    resultsTitle: { fontSize: '1.05rem', fontWeight: 700, marginBottom: 16, fontFamily: 'var(--font-display)' },
    statsRow: { display: 'flex', gap: 20, marginBottom: 16, flexWrap: 'wrap' },
    stat: { display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', minWidth: 80, textAlign: 'center' },
    statVal: { fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-primary)' },
    statLbl: { fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' },
    accuracyBar: { width: '100%', height: 8, background: 'var(--bg-input)', borderRadius: 4, marginBottom: 16, overflow: 'hidden' },
    accuracyFill: { height: '100%', borderRadius: 4, transition: 'width 1s ease' },
    legend: { display: 'flex', gap: 20, marginBottom: 12, fontSize: '0.8rem', color: 'var(--text-secondary)' },
    legendSwatch: { display: 'inline-block', width: 16, height: 16, borderRadius: 4, marginRight: 6, verticalAlign: 'middle' },
    highlightedText: { lineHeight: 2.2, fontSize: '1rem', marginBottom: 16, padding: 16, background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' },
    word: { padding: '2px 1px', borderRadius: 3 },
    wordCorrect: { background: 'rgba(16,185,129,0.25)' },
    wordMistake: { background: 'rgba(239,68,68,0.25)', borderBottom: '2px solid var(--danger)' },
    mistakesList: { marginTop: 16, padding: 16, background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' },
    mistakesTitle: { fontSize: '0.9rem', fontWeight: 700, marginBottom: 12 },
    mistakeItem: { fontSize: '0.88rem', marginBottom: 8, color: 'var(--text-secondary)', padding: '6px 0', borderBottom: '1px solid var(--border-color)' },
    more: { fontSize: '0.82rem', color: 'var(--text-muted)', fontStyle: 'italic' },
    liveTranscript: { marginTop: 20, padding: 16, background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '2px dashed var(--accent-primary)' },
    liveLabel: { fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-primary)' },
    liveText: { fontSize: '0.92rem', color: 'var(--text-primary)', margin: 0, fontStyle: 'italic' },
};
