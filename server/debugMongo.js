const mongoose = require('mongoose');
const User = require('./models/User');

mongoose.connect('mongodb://127.0.0.1:27017/neuroadapt', { useNewUrlParser: true, useUnifiedTopology: true })
    .then(async () => {
        console.log('Connected to DB');
        const parents = await User.find({ role: 'Parent' }).populate('linkedStudents');
        console.log('Parents in DB:', JSON.stringify(parents, null, 2));

        const students = await User.find({ role: 'Student' });
        console.log('Students in DB:', JSON.stringify(students, null, 2));

        process.exit(0);
    })
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
