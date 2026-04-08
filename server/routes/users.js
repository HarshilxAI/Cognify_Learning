const express = require('express');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// PUT /api/users/profile — Update user profile (interests, theme, etc.)
router.put('/profile', auth, async (req, res) => {
    try {
        const { interests, themePreference, onboardingComplete, name } = req.body;
        const updates = {};

        if (interests !== undefined) updates.interests = interests;
        if (themePreference !== undefined) updates.themePreference = themePreference;
        if (onboardingComplete !== undefined) updates.onboardingComplete = onboardingComplete;
        if (name !== undefined) updates.name = name;

        const user = await User.findByIdAndUpdate(req.userId, updates, { new: true });
        res.json({ user });
    } catch (error) {
        res.status(500).json({ error: 'Server error updating profile.' });
    }
});

// PUT /api/users/cognitive-profile — Update cognitive profile (e.g. after diagnostic choice)
router.put('/cognitive-profile', auth, async (req, res) => {
    try {
        const { cognitiveProfile, onboardingComplete } = req.body;
        if (!['ADHD', 'Dyslexia', 'Typical'].includes(cognitiveProfile)) {
            return res.status(400).json({ error: 'Invalid cognitive profile.' });
        }

        const updates = { cognitiveProfile };
        if (onboardingComplete !== undefined) updates.onboardingComplete = onboardingComplete;

        const user = await User.findByIdAndUpdate(
            req.userId,
            updates,
            { new: true }
        );
        res.json({ user });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// GET /api/users/students — Teacher gets all linked students
router.get('/students', auth, requireRole('Teacher'), async (req, res) => {
    try {
        const students = await User.find({ role: 'Student' })
            .select('name email cognitiveProfile interests onboardingComplete')
            .sort({ name: 1 });
        res.json({ students });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// GET /api/users/my-students — Parent gets linked students
router.get('/my-students', auth, requireRole('Parent'), async (req, res) => {
    try {
        const parent = await User.findById(req.userId).populate('linkedStudents', 'name email cognitiveProfile interests');
        res.json({ students: parent.linkedStudents || [] });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// POST /api/users/link-student — Parent links a student by email
router.post('/link-student', auth, requireRole('Parent'), async (req, res) => {
    try {
        const { studentEmail } = req.body;
        const student = await User.findOne({ email: studentEmail.toLowerCase(), role: 'Student' });

        if (!student) {
            return res.status(404).json({ error: 'Student not found.' });
        }

        await User.findByIdAndUpdate(req.userId, {
            $addToSet: { linkedStudents: student._id }
        });

        await User.findByIdAndUpdate(student._id, {
            linkedParent: req.userId
        });

        res.json({ message: 'Student linked successfully.', student: { name: student.name, email: student.email } });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// GET /api/users/teachers — Get teachers for parent chat
router.get('/teachers', auth, async (req, res) => {
    try {
        const teachers = await User.find({ role: 'Teacher' }).select('name email');
        res.json({ teachers });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// GET /api/users/parents — Get parents for teacher chat
router.get('/parents', auth, requireRole('Teacher'), async (req, res) => {
    try {
        const parents = await User.find({ role: 'Parent' }).select('name email');
        res.json({ parents });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// GET /api/users/:id — fetch basic info for a given user
// permission: students can only see self, teachers/parents can view anyone
// IMPORTANT: This must come AFTER /teachers and /parents to avoid matching those as :id
router.get('/:id', auth, async (req, res) => {
    try {
        const targetId = req.params.id;
        const requester = req.user;

        // students may only retrieve their own record
        if (requester.role === 'Student' && requester._id.toString() !== targetId) {
            return res.status(403).json({ error: 'Access denied.' });
        }

        // teachers/parents can view student/user info, but we won't expose
        // sensitive fields such as password
        const user = await User.findById(targetId).select('name email cognitiveProfile interests');
        if (!user) return res.status(404).json({ error: 'User not found.' });

        res.json({ user });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;

