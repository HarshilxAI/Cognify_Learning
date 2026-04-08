const express = require('express');
const mongoose = require('mongoose');
const Assignment = require('../models/Assignment');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/assignments — Teacher creates assignment
router.post('/', auth, requireRole('Teacher'), async (req, res) => {
    try {
        const { title, description, assignedTo, dueDate, voiceInstructionAudio } = req.body;

        if (!title || !description || !assignedTo || !dueDate) {
            return res.status(400).json({ error: 'Title, description, assigned students, and due date are required.' });
        }

        // Validate assignedTo are students
        const students = await User.find({ _id: { $in: assignedTo }, role: 'Student' });
        if (students.length !== assignedTo.length) {
            return res.status(400).json({ error: 'Invalid student IDs.' });
        }

        const assignedStudents = assignedTo.map(studentId => ({ studentId, status: 'pending' }));

        const voiceData =
            typeof voiceInstructionAudio === 'string' && voiceInstructionAudio.trim().length > 0
                ? voiceInstructionAudio.trim()
                : '';

        const assignment = new Assignment({
            title,
            description,
            assignedTo: assignedStudents,
            dueDate: new Date(dueDate),
            createdBy: req.userId,
            voiceInstructionAudio: voiceData
        });

        await assignment.save();
        res.status(201).json({ assignment });
    } catch (error) {
        res.status(500).json({ error: 'Server error saving assignment.' });
    }
});

// GET /api/assignments — Teachers get all, students get their own
router.get('/', auth, async (req, res) => {
    try {
        let assignments;
        if (req.user.role === 'Teacher') {
            assignments = await Assignment.find({ createdBy: req.userId })
                .populate('assignedTo.studentId', 'name email')
                .sort({ createdAt: -1 });
        } else if (req.user.role === 'Student') {
            const studentId = new mongoose.Types.ObjectId(String(req.userId));
            const raw = await Assignment.find({
                assignedTo: { $elemMatch: { studentId } }
            })
                .populate('createdBy', 'name')
                .sort({ createdAt: -1 })
                .lean();
            // Always expose voice as a plain string so clients receive it in JSON
            assignments = raw.map((doc) => ({
                ...doc,
                voiceInstructionAudio:
                    typeof doc.voiceInstructionAudio === 'string'
                        ? doc.voiceInstructionAudio
                        : doc.voiceInstructionAudio != null
                            ? String(doc.voiceInstructionAudio)
                            : ''
            }));
        } else {
            return res.status(403).json({ error: 'Unauthorized.' });
        }
        res.json({ assignments });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error.' });
    }
});

// PUT /api/assignments/:id/submit — Student submits assignment
router.put('/:id/submit', auth, requireRole('Student'), async (req, res) => {
    try {
        const assignment = await Assignment.findOne({
            _id: req.params.id,
            'assignedTo.studentId': req.userId.toString()
        });

        if (!assignment) {
            return res.status(404).json({ error: 'Assignment not found or not assigned to you.' });
        }

        const studentAssignment = assignment.assignedTo.find(a => a.studentId.toString() === req.userId.toString());
        if (!studentAssignment) {
            return res.status(404).json({ error: 'Assignment not assigned to you.' });
        }
        if (studentAssignment.status === 'completed') {
            return res.status(400).json({ error: 'Assignment already completed.' });
        }

        studentAssignment.status = 'completed';
        studentAssignment.submittedAt = new Date();
        await assignment.save();

        res.json({ message: 'Assignment submitted successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error.' });
    }
});

// DELETE /api/assignments/:id — Teacher deletes assignment
router.delete('/:id', auth, requireRole('Teacher'), async (req, res) => {
    try {
        const assignment = await Assignment.findOneAndDelete({ _id: req.params.id, createdBy: req.userId });
        if (!assignment) return res.status(404).json({ error: 'Assignment not found or not authorized.' });
        res.json({ message: 'Assignment deleted.' });
    } catch (error) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;