const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Ensure data directory exists for file database fallback
const DATA_DIR = path.join(__dirname, '../data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const FILE_DB_PATH = path.join(DATA_DIR, 'db.json');

// Initialize in-memory database with default mock data
let mockDb = {
  users: [],
  exams: [],
  attempts: [],
  proctorLogs: []
};

// Load existing JSON database if present
if (fs.existsSync(FILE_DB_PATH)) {
  try {
    const fileData = fs.readFileSync(FILE_DB_PATH, 'utf8');
    mockDb = JSON.parse(fileData);
    console.log('Successfully loaded offline JSON database.');
  } catch (err) {
    console.error('Error reading offline JSON database, using fresh memory state.', err);
  }
}

// Function to save mock DB state back to disk
const saveMockDb = () => {
  try {
    fs.writeFileSync(FILE_DB_PATH, JSON.stringify(mockDb, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write mock database to disk:', err);
  }
};

const connectDB = async () => {
  global.useMockDb = false;
  try {
    const connStr = process.env.MONGO_URI || 'mongodb://localhost:27017/eduquest-ai';
    console.log(`Attempting to connect to MongoDB: ${connStr}`);
    
    // Set 3 seconds timeout for fast failover
    mongoose.set('strictQuery', false);
    await mongoose.connect(connStr, {
      serverSelectionTimeoutMS: 3000, 
      connectTimeoutMS: 3000
    });
    
    console.log('MongoDB successfully connected.');
  } catch (err) {
    console.warn('\n======================================================');
    console.warn('WARNING: Failed to connect to MongoDB server.');
    console.warn('Reason:', err.message);
    console.warn('SYSTEM FALLING BACK TO LOCAL FILE-BASED DATABASE (db.json)');
    console.warn('======================================================\n');
    global.useMockDb = true;
  }
};

module.exports = {
  connectDB,
  mockDb,
  saveMockDb
};
