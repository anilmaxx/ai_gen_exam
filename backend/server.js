require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB } = require('./config/db');

const app = express();

// Initialize database
connectDB();

// Middlewares
app.use(express.json());

// CORS configuration - only enable for different local ports in development
if (process.env.NODE_ENV !== 'production') {
  app.use(cors({
    origin: 'http://localhost:5173', // default Vite dev port
    credentials: true
  }));
}

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/exams', require('./routes/exams'));
app.use('/api/attempts', require('./routes/attempts'));
app.use('/api/proctor', require('./routes/proctor'));

// Serve static assets in production or if build exists
const fs = require('fs');
const distPath = path.join(__dirname, '../frontend/dist');

if (process.env.NODE_ENV === 'production' || fs.existsSync(distPath)) {
  // Set static folder
  app.use(express.static(distPath));

  app.get('*', (req, res) => {
    res.sendFile(path.resolve(distPath, 'index.html'));
  });
} else {
  // Simple dev test index
  app.get('/', (req, res) => {
    res.send('Agentic AI Based Online Examination System API is running...');
  });
}

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
