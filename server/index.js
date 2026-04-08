const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const testSessionRoutes = require('./routes/testSessions');
const contentRoutes = require('./routes/content');
const chatRoutes = require('./routes/chat');
const adaptRoutes = require('./routes/adapt');
const readingPracticeRoutes = require('./routes/readingPractice');
const assignmentRoutes = require('./routes/assignments');

const app = express();
let mongoConnectionPromise = null;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

async function connectToMongo() {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (mongoConnectionPromise) {
        return mongoConnectionPromise;
    }

    const configuredMongoUri = process.env.MONGO_URI;

    mongoConnectionPromise = (async () => {
        if (configuredMongoUri) {
            await mongoose.connect(configuredMongoUri, { serverSelectionTimeoutMS: 5000 });
            console.log('Connected to MongoDB');
            return;
        }

        // Fallback to in-memory MongoDB when no URI is configured.
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const mongod = await MongoMemoryServer.create();
        const inMemoryUri = mongod.getUri();
        await mongoose.connect(inMemoryUri);
        console.log('Connected to in-memory MongoDB for local development');
    })();

    try {
        await mongoConnectionPromise;
    } catch (error) {
        mongoConnectionPromise = null;
        throw error;
    }
}

// Ensure DB connection exists before route handlers run.
app.use(async (req, res, next) => {
    try {
        await connectToMongo();
        next();
    } catch (error) {
        console.error('Database connection failed:', error.message);
        res.status(500).json({ message: 'Database connection failed' });
    }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/test-sessions', testSessionRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/adapt', adaptRoutes);
app.use('/api/reading-practice', readingPracticeRoutes);
app.use('/api/assignments', assignmentRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server only in local runtime.
const PORT = process.env.PORT || 5000;
async function startServer() {
    await connectToMongo();
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

if (require.main === module) {
    startServer().catch((err) => {
        console.error('Failed to start server:', err.message);
        process.exit(1);
    });
}

module.exports = app;
