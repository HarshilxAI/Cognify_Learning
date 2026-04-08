const express = require('express');
const ReadingPractice = require('../models/ReadingPractice');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/reading-practice — Save a reading practice session
router.post('/', auth, requireRole('Student'), async (req, res) => {
    try {
        const { originalText, transcript, mistakes, accuracy, durationSeconds, difficulty } = req.body;

        if (!originalText) {
            return res.status(400).json({ error: 'Original text is required.' });
        }

        const wordCount = originalText.trim().split(/\s+/).filter(Boolean).length;

        const practice = new ReadingPractice({
            studentId: req.userId,
            originalText,
            transcript: transcript || '',
            mistakes: mistakes || [],
            accuracy: typeof accuracy === 'number' ? accuracy : 0,
            durationSeconds: durationSeconds || 0,
            difficulty: ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium',
            wordCount,
            completed: true
        });

        await practice.save();
        res.status(201).json({ practice });
    } catch (error) {
        console.error('ReadingPractice error:', error);
        res.status(500).json({ error: 'Server error saving reading practice.' });
    }
});

// GET /api/reading-practice/my — Get student's reading practice history
router.get('/my', auth, requireRole('Student'), async (req, res) => {
    try {
        const { limit = 50 } = req.query;
        const practices = await ReadingPractice.find({ studentId: req.userId })
            .sort({ createdAt: -1 })
            .limit(parseInt(limit, 10))
            .select('-originalText -transcript -mistakes'); // Exclude full text for list view
        res.json({ practices });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// GET /api/reading-practice/progress — Get aggregated progress for dashboard
router.get('/progress', auth, requireRole('Student'), async (req, res) => {
    try {
        const practices = await ReadingPractice.find({ studentId: req.userId })
            .sort({ createdAt: -1 })
            .limit(30)
            .select('accuracy durationSeconds difficulty wordCount createdAt');

        const totalSessions = practices.length;
        const sumAccuracy = practices.reduce((s, p) => s + p.accuracy, 0);
        const sumWords = practices.reduce((s, p) => s + p.wordCount, 0);
        const sumWPM = practices.reduce((s, p) => {
            const minutes = p.durationSeconds / 60 || 1 / 60;
            return s + (p.wordCount / minutes);
        }, 0);

        const avgAccuracy = totalSessions > 0 ? sumAccuracy / totalSessions : 0;
        const avgWords = totalSessions > 0 ? sumWords / totalSessions : 0;
        const avgWPM = totalSessions > 0 ? sumWPM / totalSessions : 0;

        const recentAccuracy = practices.slice(0, 7).map(p => ({
            date: p.createdAt,
            accuracy: p.accuracy,
            words: p.wordCount,
            wpm: p.durationSeconds > 0 ? Math.round(p.wordCount / (p.durationSeconds / 60)) : 0
        }));

        res.json({
            totalSessions,
            avgAccuracy,
            avgWords,
            avgWPM,
            recentSessions: recentAccuracy,
            byDifficulty: {
                easy: practices.filter(p => p.difficulty === 'easy').length,
                medium: practices.filter(p => p.difficulty === 'medium').length,
                hard: practices.filter(p => p.difficulty === 'hard').length,
            }
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// GET /api/reading-practice/progress/:studentId — Teacher/Parent views student progress
router.get('/progress/:studentId', auth, async (req, res) => {
    try {
        // Only allow Teachers and Parents
        if (!['Teacher', 'Parent'].includes(req.user.role)) {
            return res.status(403).json({ error: 'Access denied.' });
        }

        const practices = await ReadingPractice.find({ studentId: req.params.studentId })
            .sort({ createdAt: -1 })
            .limit(30)
            .select('accuracy durationSeconds difficulty wordCount createdAt');

        const totalSessions = practices.length;
        const sumAccuracy = practices.reduce((s, p) => s + p.accuracy, 0);
        const sumWords = practices.reduce((s, p) => s + p.wordCount, 0);
        const sumWPM = practices.reduce((s, p) => {
            const minutes = p.durationSeconds / 60 || 1 / 60;
            return s + (p.wordCount / minutes);
        }, 0);

        const avgAccuracy = totalSessions > 0 ? sumAccuracy / totalSessions : 0;
        const avgWords = totalSessions > 0 ? sumWords / totalSessions : 0;
        const avgWPM = totalSessions > 0 ? sumWPM / totalSessions : 0;

        const recentSessions = practices.slice(0, 10).map(p => ({
            date: p.createdAt,
            accuracy: p.accuracy,
            words: p.wordCount,
            wpm: p.durationSeconds > 0 ? Math.round(p.wordCount / (p.durationSeconds / 60)) : 0,
            difficulty: p.difficulty
        }));

        res.json({
            totalSessions,
            avgAccuracy,
            avgWords,
            avgWPM,
            recentSessions,
            byDifficulty: {
                easy: practices.filter(p => p.difficulty === 'easy').length,
                medium: practices.filter(p => p.difficulty === 'medium').length,
                hard: practices.filter(p => p.difficulty === 'hard').length,
            }
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});
// GET /api/reading-practice/progress/:id — Teacher/Parent gets aggregated progress for a specific student dashboard
router.get('/progress/:id', auth, async (req, res) => {
    try {
        if (req.user.role !== 'Teacher' && req.user.role !== 'Parent') {
            return res.status(403).json({ error: 'Access denied.' });
        }

        const practices = await ReadingPractice.find({ studentId: req.params.id })
            .sort({ createdAt: -1 })
            .limit(30)
            .select('accuracy durationSeconds difficulty wordCount createdAt');

        const totalSessions = practices.length;
        if (totalSessions === 0) {
            return res.json({ totalSessions: 0 });
        }

        const sumAccuracy = practices.reduce((acc, p) => acc + p.accuracy, 0);
        const sumWords = practices.reduce((acc, p) => acc + p.wordCount, 0);
        const sumWPM = practices.reduce((acc, p) => {
            return acc + (p.durationSeconds > 0 ? (p.wordCount / (p.durationSeconds / 60)) : 0);
        }, 0);

        const avgAccuracy = totalSessions > 0 ? sumAccuracy / totalSessions : 0;
        const avgWords = totalSessions > 0 ? sumWords / totalSessions : 0;
        const avgWPM = totalSessions > 0 ? sumWPM / totalSessions : 0;

        const recentSessions = practices.slice(0, 10).map(p => ({
            date: p.createdAt,
            accuracy: p.accuracy,
            words: p.wordCount,
            wpm: p.durationSeconds > 0 ? Math.round(p.wordCount / (p.durationSeconds / 60)) : 0,
            difficulty: p.difficulty
        }));

        res.json({
            totalSessions,
            avgAccuracy,
            avgWords,
            avgWPM,
            recentSessions,
            byDifficulty: {
                easy: practices.filter(p => p.difficulty === 'easy').length,
                medium: practices.filter(p => p.difficulty === 'medium').length,
                hard: practices.filter(p => p.difficulty === 'hard').length,
            }
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
