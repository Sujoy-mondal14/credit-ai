const express = require('express');
const { authenticate } = require('../middleware/auth');
const riskService = require('../services/riskService');

const router = express.Router();

// POST /api/risk/score/:companyId
router.post('/score/:companyId', authenticate, async (req, res) => {
  try {
    const company = await req.prisma.company.findUnique({
      where: { id: req.params.companyId },
      include: { financialData: true, researchData: true }
    });
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    if (!company.financialData) return res.status(400).json({ error: 'Run analysis first before scoring.' });

    const scores = riskService.calculateRiskScore(company.financialData, company.researchData);

    const riskAssessment = await req.prisma.riskAssessment.upsert({
      where: { companyId: company.id },
      update: scores,
      create: { companyId: company.id, ...scores }
    });

    res.json({
      message: 'Risk scoring complete',
      riskAssessment: {
        ...riskAssessment,
        redFlags: JSON.parse(riskAssessment.redFlags || '[]')
      }
    });
  } catch (err) {
    console.error('Risk scoring error:', err);
    res.status(500).json({ error: 'Risk scoring failed.' });
  }
});

// GET /api/risk/score/:companyId
router.get('/score/:companyId', authenticate, async (req, res) => {
  try {
    const assessment = await req.prisma.riskAssessment.findUnique({
      where: { companyId: req.params.companyId }
    });
    if (!assessment) return res.status(404).json({ error: 'No risk assessment found. Run scoring first.' });

    res.json({
      ...assessment,
      redFlags: JSON.parse(assessment.redFlags || '[]')
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch risk score.' });
  }
});

module.exports = router;
