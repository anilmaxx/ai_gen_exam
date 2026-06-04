const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ExamAttempt = require('../models/ExamAttempt');

// Live in-memory alert list for active monitoring streams
global.liveProctorAlerts = global.liveProctorAlerts || [];

// @route   POST api/proctor/alert
// @desc    Post a proctoring safety alert (called by student webcam script)
// @access  Private (Student)
router.post('/alert', auth, async (req, res) => {
  const { attemptId, type, description } = req.body;

  if (!attemptId || !type || !description) {
    return res.status(400).json({ msg: 'Missing proctoring details' });
  }

  try {
    const attempt = await ExamAttempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({ msg: 'Attempt not found' });
    }

    const alertEvent = {
      timestamp: new Date(),
      type,
      description
    };

    // Update student exam attempt logs
    const logs = attempt.proctorLogs || [];
    logs.push(alertEvent);
    
    await ExamAttempt.findByIdAndUpdate(attemptId, {
      proctorLogs: logs
    });

    // Post to global feed for Faculty live dashboard stream
    const globalAlert = {
      id: 'alrt_' + Math.random().toString(36).substr(2, 9),
      studentName: req.user.name,
      studentEmail: req.user.email,
      examCode: attempt.exam.code,
      examTitle: attempt.exam.title,
      type,
      description,
      timestamp: new Date()
    };

    global.liveProctorAlerts.unshift(globalAlert); // prepend to see latest first
    
    // Keep max 100 alerts to avoid memory overflow
    if (global.liveProctorAlerts.length > 100) {
      global.liveProctorAlerts.pop();
    }

    res.json({ success: true, alert: globalAlert });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/proctor/feed
// @desc    Get live stream of proctoring events
// @access  Private (Faculty only)
router.get('/feed', auth, (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ msg: 'Access denied' });
  }
  
  // Return the lists of active proctor logs
  res.json(global.liveProctorAlerts);
});

// @route   POST api/proctor/reset
// @desc    Reset the active alerts stream
// @access  Private (Faculty only)
router.post('/reset', auth, (req, res) => {
  if (req.user.role !== 'faculty') {
    return res.status(403).json({ msg: 'Access denied' });
  }
  global.liveProctorAlerts = [];
  res.json({ msg: 'Live alerts cleared' });
});

module.exports = router;
