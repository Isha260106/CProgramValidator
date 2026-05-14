const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('MongoDB connection error:', err));

// Basic sanity check route
app.get('/health', (req, res) => {
    res.json({ status: 'Server is running', timestamp: new Date() });
});

// Import compiler routes (to be created)
const analyzeRoutes = require('./routes/analyze');
app.use('/api', analyzeRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
