const express = require('express');
const cors = require('cors');
require('dotenv').config();
const supabase = require('./config/supabase');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Main route
app.get('/', (req, res) => {
    res.json({
        application: 'BoardEase',
        message: 'Welcome to BoardEase API!',
        status: 'Running'
    });
});

// Health check
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'BoardEase backend is working!'
    });
});

// Start server
app.listen(PORT, () => {
    console.log('================================');
    console.log('       BOARDEASE API SERVER      ');
    console.log('================================');
    console.log('Server running on port' + PORT);
    console.log('URL: http://localhost:' + PORT);
});