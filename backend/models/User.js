const mongoose = require('mongoose');
const { mockDb, saveMockDb } = require('../config/db');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'faculty'], default: 'student' },
  createdAt: { type: Date, default: Date.now }
});

const MongoUser = mongoose.model('User', UserSchema);

// Hybrid model wrapper
const User = {
  findOne: async (query) => {
    if (global.useMockDb) {
      return mockDb.users.find(u => {
        return Object.entries(query).every(([key, val]) => u[key] === val);
      });
    }
    return MongoUser.findOne(query);
  },
  
  findById: async (id) => {
    if (global.useMockDb) {
      return mockDb.users.find(u => u._id === id || u.id === id);
    }
    return MongoUser.findById(id);
  },

  create: async (userData) => {
    if (global.useMockDb) {
      const newUser = {
        _id: 'usr_' + Math.random().toString(36).substr(2, 9),
        id: 'usr_' + Math.random().toString(36).substr(2, 9),
        ...userData,
        createdAt: new Date()
      };
      mockDb.users.push(newUser);
      saveMockDb();
      return newUser;
    }
    return MongoUser.create(userData);
  },

  find: async (query = {}) => {
    if (global.useMockDb) {
      return mockDb.users.filter(u => {
        return Object.entries(query).every(([key, val]) => u[key] === val);
      });
    }
    return MongoUser.find(query);
  }
};

module.exports = User;
