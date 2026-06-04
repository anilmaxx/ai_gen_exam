const mongoose = require('mongoose');
const { mockDb, saveMockDb } = require('../config/db');

const AttemptQuestionSchema = new mongoose.Schema({
  questionId: { type: String, required: true },
  questionText: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
  type: { type: String, enum: ['mcq', 'descriptive'] },
  selectedOption: { type: Number }, // MCQ answer selected (0-3)
  textResponse: { type: String }, // Descriptive answer text
  isCorrect: { type: Boolean },
  scoreEarned: { type: Number, default: 0 },
  feedback: { type: String } // NLP Evaluator comments
});

const ProctorEventSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  type: { type: String, required: true }, // TAB_SWITCH, LOOKING_AWAY, MULTIPLE_FACES, NO_FACE
  description: { type: String, required: true }
});

const ExamAttemptSchema = new mongoose.Schema({
  student: {
    id: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true }
  },
  exam: {
    id: { type: String, required: true },
    title: { type: String, required: true },
    code: { type: String, required: true }
  },
  questionsAnswered: [AttemptQuestionSchema],
  proctorLogs: [ProctorEventSchema],
  currentDifficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  score: { type: Number, default: 0 },
  totalScore: { type: Number, default: 0 },
  status: { type: String, enum: ['started', 'submitted'], default: 'started' },
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date }
});

const MongoExamAttempt = mongoose.model('ExamAttempt', ExamAttemptSchema);

const ExamAttempt = {
  find: async (query = {}) => {
    if (global.useMockDb) {
      return mockDb.attempts.filter(a => {
        return Object.entries(query).every(([key, val]) => {
          // Allow deep checking for student.id, exam.id
          if (key.includes('.')) {
            const [parent, child] = key.split('.');
            return a[parent] && a[parent][child] === val;
          }
          return a[key] === val;
        });
      });
    }
    return MongoExamAttempt.find(query);
  },

  findOne: async (query) => {
    if (global.useMockDb) {
      return mockDb.attempts.find(a => {
        return Object.entries(query).every(([key, val]) => {
          if (key.includes('.')) {
            const [parent, child] = key.split('.');
            return a[parent] && a[parent][child] === val;
          }
          return a[key] === val;
        });
      });
    }
    return MongoExamAttempt.findOne(query);
  },

  findById: async (id) => {
    if (global.useMockDb) {
      return mockDb.attempts.find(a => a._id === id || a.id === id);
    }
    return MongoExamAttempt.findById(id);
  },

  create: async (attemptData) => {
    if (global.useMockDb) {
      const newAttempt = {
        _id: 'att_' + Math.random().toString(36).substr(2, 9),
        id: 'att_' + Math.random().toString(36).substr(2, 9),
        questionsAnswered: [],
        proctorLogs: [],
        currentDifficulty: 'medium',
        score: 0,
        totalScore: 0,
        status: 'started',
        startTime: new Date(),
        ...attemptData
      };
      mockDb.attempts.push(newAttempt);
      saveMockDb();
      return newAttempt;
    }
    return MongoExamAttempt.create(attemptData);
  },

  findByIdAndUpdate: async (id, updateData) => {
    if (global.useMockDb) {
      const idx = mockDb.attempts.findIndex(a => a._id === id || a.id === id);
      if (idx !== -1) {
        // Deep merger simulation
        mockDb.attempts[idx] = {
          ...mockDb.attempts[idx],
          ...updateData,
          // Merge arrays if provided
          questionsAnswered: updateData.questionsAnswered || mockDb.attempts[idx].questionsAnswered,
          proctorLogs: updateData.proctorLogs || mockDb.attempts[idx].proctorLogs
        };
        saveMockDb();
        return mockDb.attempts[idx];
      }
      return null;
    }
    return MongoExamAttempt.findByIdAndUpdate(id, updateData, { new: true });
  }
};

module.exports = ExamAttempt;
