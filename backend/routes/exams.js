const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Exam = require('../models/Exam');

// @route   GET api/exams
// @desc    Get all exams
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const exams = await Exam.find();
    // Return summary details (don't send entire questions list to keep load light on list view)
    const examSummaries = exams.map(e => ({
      id: e._id || e.id,
      code: e.code,
      title: e.title,
      subject: e.subject,
      duration: e.duration,
      totalQuestions: e.totalQuestions,
      creator: e.creator,
      questionsCount: e.questions ? e.questions.length : 0
    }));
    res.json(examSummaries);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/exams/:id
// @desc    Get exam by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({ msg: 'Exam not found' });
    }

    // Safety check: if user is student, we remove the correct answers so they cannot inspect JSON payload to cheat!
    const isFaculty = req.user.role === 'faculty';
    const examData = JSON.parse(JSON.stringify(exam));

    if (!isFaculty && examData.questions) {
      examData.questions = examData.questions.map(q => {
        const { correctAnswer, ...safeQuestion } = q;
        return safeQuestion;
      });
    }

    res.json(examData);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/exams
// @desc    Create a new exam manually
// @access  Private (Faculty only)
router.post('/', auth, async (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ msg: 'Access denied: Faculty role required' });
  }

  const { title, subject, code, duration, totalQuestions, questions } = req.body;

  try {
    const newExam = await Exam.create({
      title,
      subject,
      code,
      duration: parseInt(duration),
      totalQuestions: parseInt(totalQuestions) || (questions ? questions.length : 0),
      questions: questions || [],
      creator: req.user.name
    });

    res.json(newExam);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/exams/generate
// @desc    Simulate Agentic AI Based MCQ generation
// @access  Private (Faculty only)
router.post('/generate', auth, async (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ msg: 'Access denied: Faculty role required' });
  }

  const { topic, subject, code, questionCount } = req.body;
  if (!topic || !subject) {
    return res.status(400).json({ msg: 'Topic and Subject are required for AI generation' });
  }

  const count = parseInt(questionCount) || 5;

  try {
    // Simulated Agentic AI team thinking process
    // Let's create questions tailored to the requested topic!
    const generatedQuestions = [];
    const difficulties = ['easy', 'medium', 'hard'];

    for (let i = 1; i <= count; i++) {
      const diff = difficulties[(i - 1) % difficulties.length];
      
      // Let's add dynamic flavor based on the topic keywords
      let qText = '';
      let opts = [];
      let correct = 0;
      let qType = 'mcq';

      if (i === count) {
        // Last question is descriptive to showcase NLP review!
        qType = 'descriptive';
        qText = `Describe the core architectural principles of ${topic} and evaluate how it handles scaling and reliability challenges.`;
        opts = [];
        correct = null;
      } else {
        // MCQ Questions
        if (topic.toLowerCase().includes('network') || topic.toLowerCase().includes('web')) {
          const bank = [
            { q: `What protocol operates at the transport layer of the OSI model to ensure connection-oriented delivery of ${topic}?`, o: ['UDP', 'TCP', 'HTTP', 'IP'], c: 1 },
            { q: `Which of the following describes the primary latency bottleneck when scaling ${topic} services?`, o: ['CPU processing', 'Network Round-Trip Time (RTT)', 'Storage memory reads', 'Garbage collection'], c: 1 },
            { q: `What is the role of a reverse proxy in a typical ${topic} deployment?`, o: ['Encrypting client local storage', 'Load balancing and SSL termination', 'Directing hardware clock cycles', 'Managing database indexes'], c: 1 },
            { q: `Explain how DNS resolution coordinates network routing under heavy load.`, o: ['Broadcasting packet arrays', 'Caching IP mappings at hierarchical servers', 'Executing database query logs', 'Re-compiling script binaries'], c: 2 }
          ];
          const choice = bank[(i - 1) % bank.length];
          qText = choice.q;
          opts = choice.o;
          correct = choice.c;
        } else if (topic.toLowerCase().includes('data') || topic.toLowerCase().includes('sql') || topic.toLowerCase().includes('db')) {
          const bank = [
            { q: `Which normal form is concerned with removing partial functional dependencies in ${topic} design?`, o: ['First Normal Form (1NF)', 'Second Normal Form (2NF)', 'Third Normal Form (3NF)', 'Boyce-Codd Normal Form (BCNF)'], c: 1 },
            { q: `What does the 'A' in ACID properties of database transactions stand for?`, o: ['Authority', 'Atomicity', 'Algorithm', 'Aggregation'], c: 1 },
            { q: `In a B-Tree index, what is the worst-case lookup time complexity for search queries?`, o: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], c: 1 },
            { q: `What index type is most efficient for full-text search queries on descriptive text columns?`, o: ['B-Tree Index', 'Hash Index', 'Inverted Index', 'Bitmap Index'], c: 2 }
          ];
          const choice = bank[(i - 1) % bank.length];
          qText = choice.q;
          opts = choice.o;
          correct = choice.c;
        } else {
          // Generic topic-based generation
          const bank = [
            { q: `What is the fundamental concept underlying the design of a modern ${topic} system?`, o: ['Modular abstraction and layered division', 'Monolithic script execution', 'Linear instruction branching', 'Manual hardware interrupt pooling'], c: 0 },
            { q: `When evaluating the performance of a ${topic} model, which metric best accounts for false positives?`, o: ['Recall', 'Precision', 'Accuracy', 'F1-Score'], c: 1 },
            { q: `Which algorithm is best suited for parallel optimization of ${topic} operations?`, o: ['Linear Search', 'Gradient Descent with parallel splits', 'Bubble Sort', 'Depth-First Branching'], c: 1 },
            { q: `What represents the main trade-off when increasing complexity in a ${topic} architecture?`, o: ['Decreased development times', 'Higher memory footprint and latency vs precision', 'Faster execution speeds', 'Simpler debugging cycles'], c: 1 }
          ];
          const choice = bank[(i - 1) % bank.length];
          qText = choice.q;
          opts = choice.o;
          correct = choice.c;
        }
      }

      generatedQuestions.push({
        id: `ai_q_${i}_` + Math.random().toString(36).substr(2, 5),
        questionText: qText,
        options: opts,
        correctAnswer: correct,
        difficulty: diff,
        type: qType,
        points: qType === 'descriptive' ? 20 : 10
      });
    }

    // Return the generated questions list for review
    res.json({
      topic,
      subject,
      code: code || 'AI-' + Math.floor(100 + Math.random() * 900),
      questions: generatedQuestions
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
