const express = require('express');
const { authenticate } = require('../middleware/auth');
const chatService = require('../services/chatService');

const router = express.Router();

// POST /api/chat/ask
router.post('/ask', authenticate, async (req, res) => {
  try {
    const { question, companyId } = req.body;

    if (!question) return res.status(400).json({ error: 'Question is required.' });

    // If no companyId, answer general credit questions
    if (!companyId) {
      const result = await chatService.askGeneralQuestion(question);
      return res.json({
        question,
        answer: result.answer,
        sources: result.sources,
        companyName: null
      });
    }

    const company = await req.prisma.company.findUnique({
      where: { id: companyId },
      include: { financialData: true, riskAssessment: true, researchData: true }
    });
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const result = await chatService.askQuestion(question, company);

    res.json({
      question,
      answer: result.answer,
      sources: result.sources,
      companyName: company.name
    });
  } catch (err) {
    const fs = require('fs');
    const logMsg = `[${new Date().toISOString()}] Chat error: ${err.message}\nStack: ${err.stack}\n\n`;
    fs.appendFileSync('chat-debug.log', logMsg);
    console.error('Chat error:', err);
    res.status(500).json({ error: 'Failed to process question. ' + err.message });
  }
});

module.exports = router;
