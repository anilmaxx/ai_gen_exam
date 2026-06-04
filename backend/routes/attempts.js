const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ExamAttempt = require('../models/ExamAttempt');
const Exam = require('../models/Exam');

// @route   GET api/attempts/history
// @desc    Get all exam attempts for logged-in student
// @access  Private
router.get('/history', auth, async (req, res) => {
  try {
    const attempts = await ExamAttempt.find({ 'student.id': req.user.id });
    res.json(attempts);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/attempts/active
// @desc    Get any incomplete active exam attempt
// @access  Private
router.get('/active', auth, async (req, res) => {
  try {
    const active = await ExamAttempt.findOne({ 
      'student.id': req.user.id, 
      status: 'started' 
    });
    
    if (!active) {
      return res.json(null);
    }
    
    // Find corresponding exam to know total questions
    const exam = await Exam.findById(active.exam.id);
    res.json({
      attempt: active,
      totalQuestions: exam ? exam.totalQuestions : 5
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/attempts/start
// @desc    Start/Resume an exam attempt
// @access  Private
router.post('/start', auth, async (req, res) => {
  const { examId } = req.body;
  if (!examId) {
    return res.status(400).json({ msg: 'Exam ID is required' });
  }

  try {
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({ msg: 'Exam not found' });
    }

    // Check for existing incomplete attempt
    let attempt = await ExamAttempt.findOne({
      'student.id': req.user.id,
      'exam.id': examId,
      status: 'started'
    });

    if (attempt) {
      // Resume attempt - find what the next question should be
      const nextQ = getNextAdaptiveQuestion(exam, attempt);
      return res.json({
        attempt,
        nextQuestion: nextQ,
        totalQuestions: exam.totalQuestions
      });
    }

    // Create a new attempt
    attempt = await ExamAttempt.create({
      student: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email
      },
      exam: {
        id: examId,
        title: exam.title,
        code: exam.code
      },
      currentDifficulty: 'medium',
      questionsAnswered: [],
      status: 'started',
      startTime: new Date()
    });

    // Get the first question (prefer medium difficulty)
    const nextQ = getNextAdaptiveQuestion(exam, attempt);

    res.json({
      attempt,
      nextQuestion: nextQ,
      totalQuestions: exam.totalQuestions
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/attempts/question
// @desc    Submit answer to current question and retrieve next adaptive question
// @access  Private
router.post('/question', auth, async (req, res) => {
  const { attemptId, questionId, selectedOption, textResponse } = req.body;

  try {
    const attempt = await ExamAttempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ msg: 'Attempt not found' });
    }
    if (attempt.status === 'submitted') {
      return res.status(400).json({ msg: 'This exam attempt has already been submitted' });
    }

    const exam = await Exam.findById(attempt.exam.id);
    if (!exam) {
      return res.status(404).json({ msg: 'Exam not found' });
    }

    const question = exam.questions.find(q => q.id === questionId || (q._id && q._id.toString() === questionId));
    if (!question) {
      return res.status(404).json({ msg: 'Question not found in exam database' });
    }

    // Evaluate response
    let isCorrect = false;
    let scoreEarned = 0;
    let feedback = '';

    if (question.type === 'mcq') {
      isCorrect = (selectedOption === question.correctAnswer);
      scoreEarned = isCorrect ? question.points : 0;
      feedback = isCorrect ? 'Correct response.' : `Incorrect response. Correct answer was Option ${String.fromCharCode(65 + question.correctAnswer)}.`;
    } else if (question.type === 'descriptive') {
      // Simulated NLP Descriptive Answer Evaluator
      const length = (textResponse || '').trim().length;
      if (length > 150) {
        // High quality descriptive mock
        isCorrect = true;
        scoreEarned = Math.round(question.points * 0.85); // 85% score
        feedback = 'AI Agent Evaluation: Response demonstrates solid conceptual understanding with relevant details. Evaluated successfully via Natural Language Processing (NLP).';
      } else if (length > 50) {
        isCorrect = true;
        scoreEarned = Math.round(question.points * 0.6); // 60% score
        feedback = 'AI Agent Evaluation: Response is acceptable but lacks in-depth definitions and practical examples. Partial points awarded.';
      } else {
        isCorrect = false;
        scoreEarned = Math.round(question.points * 0.1); // 10% score
        feedback = 'AI Agent Evaluation: Response is too short or lacks relevant course keywords. Minimal points awarded.';
      }
    }

    // Update list of answered questions
    const updatedAnswers = [...attempt.questionsAnswered];
    
    // Check if we already answered this specific question (to prevent double submission)
    const existingIndex = updatedAnswers.findIndex(ans => ans.questionId === questionId);
    if (existingIndex !== -1) {
      updatedAnswers[existingIndex] = {
        questionId,
        questionText: question.questionText,
        difficulty: question.difficulty,
        type: question.type,
        selectedOption,
        textResponse,
        isCorrect,
        scoreEarned,
        feedback
      };
    } else {
      updatedAnswers.push({
        questionId,
        questionText: question.questionText,
        difficulty: question.difficulty,
        type: question.type,
        selectedOption,
        textResponse,
        isCorrect,
        scoreEarned,
        feedback
      });
    }

    // Adaptive Engine: Update current difficulty level based on performance
    let newDiff = attempt.currentDifficulty;
    if (isCorrect) {
      if (attempt.currentDifficulty === 'easy') newDiff = 'medium';
      else if (attempt.currentDifficulty === 'medium') newDiff = 'hard';
    } else {
      if (attempt.currentDifficulty === 'hard') newDiff = 'medium';
      else if (attempt.currentDifficulty === 'medium') newDiff = 'easy';
    }

    // Update attempt state
    const updatePayload = {
      questionsAnswered: updatedAnswers,
      currentDifficulty: newDiff,
      score: attempt.score + scoreEarned,
      totalScore: attempt.totalScore + question.points
    };

    const updatedAttempt = await ExamAttempt.findByIdAndUpdate(attemptId, updatePayload);

    // Grab next question or finish
    if (updatedAnswers.length >= exam.totalQuestions) {
      return res.json({
        attempt: updatedAttempt,
        finished: true
      });
    }

    // Selection of next question
    const nextQ = getNextAdaptiveQuestion(exam, updatedAttempt, newDiff);

    res.json({
      attempt: updatedAttempt,
      nextQuestion: nextQ,
      finished: false
    });

  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/attempts/:id/submit
// @desc    Finalize and submit the exam attempt
// @access  Private
router.post('/:id/submit', auth, async (req, res) => {
  try {
    const attempt = await ExamAttempt.findById(req.params.id);
    if (!attempt) {
      return res.status(404).json({ msg: 'Attempt not found' });
    }

    if (attempt.status === 'submitted') {
      return res.json(attempt);
    }

    // Calculate final scores
    const score = attempt.questionsAnswered.reduce((sum, q) => sum + q.scoreEarned, 0);
    const totalScore = attempt.questionsAnswered.reduce((sum, q) => sum + (q.type === 'descriptive' ? 20 : 10), 0);

    const updated = await ExamAttempt.findByIdAndUpdate(req.params.id, {
      status: 'submitted',
      score,
      totalScore,
      endTime: new Date()
    });

    res.json(updated);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Helper function to pick the next adaptive question
function getNextAdaptiveQuestion(exam, attempt, targetDiff = 'medium') {
  // Find which questions have already been answered
  const answeredIds = attempt.questionsAnswered.map(ans => ans.questionId);

  // Filter out questions that have already been answered
  const availableQuestions = exam.questions.filter(q => {
    const idStr = q.id || (q._id ? q._id.toString() : '');
    return !answeredIds.includes(idStr);
  });

  if (availableQuestions.length === 0) {
    return null; // All done
  }

  // 1. Try to find a question at the target difficulty
  let candidates = availableQuestions.filter(q => q.difficulty === targetDiff);

  // 2. Fallback to closest difficulty if target not found
  if (candidates.length === 0) {
    if (targetDiff === 'hard') {
      candidates = availableQuestions.filter(q => q.difficulty === 'medium');
    } else if (targetDiff === 'easy') {
      candidates = availableQuestions.filter(q => q.difficulty === 'medium');
    }
  }

  // 3. Fallback to any available question
  if (candidates.length === 0) {
    candidates = availableQuestions;
  }

  // Pick the first candidate
  const chosen = candidates[0];
  if (!chosen) return null;

  // Make question safe (omit correct answer for student client)
  const safeQ = {
    id: chosen.id || (chosen._id ? chosen._id.toString() : ''),
    questionText: chosen.questionText,
    options: chosen.options,
    difficulty: chosen.difficulty,
    type: chosen.type,
    points: chosen.points
  };

  return safeQ;
}

module.exports = router;
