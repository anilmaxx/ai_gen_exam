const mongoose = require('mongoose');
const { mockDb, saveMockDb } = require('../config/db');

const QuestionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  questionText: { type: String, required: true },
  options: [{ type: String }],
  correctAnswer: { type: Number }, // Index of correct option (0-3) for MCQs
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  type: { type: String, enum: ['mcq', 'descriptive'], default: 'mcq' },
  points: { type: Number, default: 10 }
});

const ExamSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subject: { type: String, required: true },
  code: { type: String, required: true },
  duration: { type: Number, required: true }, // in minutes
  totalQuestions: { type: Number, required: true },
  creator: { type: String, default: 'System' },
  questions: [QuestionSchema],
  createdAt: { type: Date, default: Date.now }
});

const MongoExam = mongoose.model('Exam', ExamSchema);

// Preset mock exams matching Stitch UI details
const defaultExams = [
  {
    _id: 'exm_1',
    id: 'exm_1',
    code: 'CS-402',
    title: 'Algorithm Complexity',
    subject: 'Computer Science',
    duration: 45,
    totalQuestions: 5, // shortened for user gameplay/demo convenience
    creator: 'Dr. Sarah Jenkins',
    questions: [
      { id: 'q1_e', questionText: 'What is the tightest upper bound time complexity of bubble sort in the best case (already sorted)?', options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'], correctAnswer: 0, difficulty: 'easy', type: 'mcq', points: 10 },
      { id: 'q1_m', questionText: 'Which data structure is typically used to implement Breadth-First Search (BFS)?', options: ['Stack', 'Queue', 'Priority Queue', 'Binary Tree'], correctAnswer: 1, difficulty: 'medium', type: 'mcq', points: 10 },
      { id: 'q1_h', questionText: 'What is the time complexity of building a heap of n elements from an unsorted array?', options: ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'], correctAnswer: 1, difficulty: 'hard', type: 'mcq', points: 10 },
      { id: 'q2_e', questionText: 'True or False: An algorithm with O(1) time complexity always takes exactly 1 microsecond to run.', options: ['True', 'False'], correctAnswer: 1, difficulty: 'easy', type: 'mcq', points: 10 },
      { id: 'q2_m', questionText: 'Explain the difference between Dynamic Programming and Divide-and-Conquer approaches.', options: [], correctAnswer: null, difficulty: 'medium', type: 'descriptive', points: 20 },
      { id: 'q2_h', questionText: 'Solve the recurrence relation T(n) = 2T(n/2) + O(n log n). What is the time complexity bound?', options: ['O(n log n)', 'O(n log² n)', 'O(n²)', 'O(n)'], correctAnswer: 1, difficulty: 'hard', type: 'mcq', points: 10 },
      { id: 'q3_m', questionText: 'What is the worst-case space complexity of Depth-First Search (DFS) on a tree of height h?', options: ['O(1)', 'O(h)', 'O(2^h)', 'O(n)'], correctAnswer: 1, difficulty: 'medium', type: 'mcq', points: 10 }
    ],
    createdAt: new Date()
  },
  {
    _id: 'exm_2',
    id: 'exm_2',
    code: 'PHY-101',
    title: 'Quantum Mechanics I',
    subject: 'Physics',
    duration: 60,
    totalQuestions: 5,
    creator: 'Dr. Sarah Jenkins',
    questions: [
      { id: 'pq1_e', questionText: 'Who proposed the wave-particle duality theory of matter?', options: ['Albert Einstein', 'Louis de Broglie', 'Niels Bohr', 'Erwin Schrödinger'], correctAnswer: 1, difficulty: 'easy', type: 'mcq', points: 10 },
      { id: 'pq1_m', questionText: 'What is the physical interpretation of the square of the absolute value of the wave function |Ψ(x,t)|²?', options: ['Energy density', 'Probability density of finding the particle', 'Momentum distribution', 'Velocity distribution'], correctAnswer: 1, difficulty: 'medium', type: 'mcq', points: 10 },
      { id: 'pq1_h', questionText: 'For a particle in a 1D infinite square well of width L, how does the ground state energy scale with L?', options: ['Proportional to L', 'Proportional to 1/L', 'Proportional to 1/L²', 'Proportional to L²'], correctAnswer: 2, difficulty: 'hard', type: 'mcq', points: 10 },
      { id: 'pq2_m', questionText: 'Explain the physical significance of Heisenberg’s Uncertainty Principle and how it restricts simultaneous measurements.', options: [], correctAnswer: null, difficulty: 'medium', type: 'descriptive', points: 20 }
    ],
    createdAt: new Date()
  },
  {
    _id: 'exm_3',
    id: 'exm_3',
    code: 'MATH-302',
    title: 'Discrete Structures',
    subject: 'Mathematics',
    duration: 30,
    totalQuestions: 4,
    creator: 'Prof. Alan Turing',
    questions: [
      { id: 'mq1_e', questionText: 'Which of the following describes a set with no elements?', options: ['Infinite set', 'Null/Empty set', 'Universal set', 'Subset'], correctAnswer: 1, difficulty: 'easy', type: 'mcq', points: 10 },
      { id: 'mq1_m', questionText: 'In graph theory, what is the sum of the degrees of all vertices in any finite graph equal to?', options: ['Number of edges', 'Twice the number of edges', 'Number of vertices', 'Half the number of edges'], correctAnswer: 1, difficulty: 'medium', type: 'mcq', points: 10 },
      { id: 'mq1_h', questionText: 'How many different binary relations are there on a set containing n elements?', options: ['2^n', '2^(n²)', 'n²', '2^(2^n)'], correctAnswer: 1, difficulty: 'hard', type: 'mcq', points: 10 },
      { id: 'mq2_m', questionText: 'State the Pigeonhole Principle and provide a brief example of its application in mathematical proofs.', options: [], correctAnswer: null, difficulty: 'medium', type: 'descriptive', points: 20 }
    ],
    createdAt: new Date()
  }
];

// Initialize offline DB with presets if empty
if (mockDb.exams.length === 0) {
  mockDb.exams = defaultExams;
  saveMockDb();
}

// Populate Mongo if running and empty
const seedMongo = async () => {
  if (!global.useMockDb) {
    try {
      const count = await MongoExam.countDocuments();
      if (count === 0) {
        await MongoExam.create(defaultExams);
        console.log('Seeded Mongo database with default exams.');
      }
    } catch (err) {
      console.error('Failed to seed MongoDB:', err);
    }
  }
};
setTimeout(seedMongo, 5000); // give database connection a moment to complete

const Exam = {
  find: async (query = {}) => {
    if (global.useMockDb) {
      return mockDb.exams.filter(e => {
        return Object.entries(query).every(([key, val]) => e[key] === val);
      });
    }
    return MongoExam.find(query);
  },

  findOne: async (query) => {
    if (global.useMockDb) {
      return mockDb.exams.find(e => {
        return Object.entries(query).every(([key, val]) => e[key] === val);
      });
    }
    return MongoExam.findOne(query);
  },

  findById: async (id) => {
    if (global.useMockDb) {
      return mockDb.exams.find(e => e._id === id || e.id === id);
    }
    return MongoExam.findById(id);
  },

  create: async (examData) => {
    if (global.useMockDb) {
      const newExam = {
        _id: 'exm_' + Math.random().toString(36).substr(2, 9),
        id: 'exm_' + Math.random().toString(36).substr(2, 9),
        questions: [],
        ...examData,
        createdAt: new Date()
      };
      mockDb.exams.push(newExam);
      saveMockDb();
      return newExam;
    }
    return MongoExam.create(examData);
  }
};

module.exports = Exam;
