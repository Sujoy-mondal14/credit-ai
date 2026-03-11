const express = require('express');
const path = require('path');
const { authenticate } = require('../middleware/auth');
const camService = require('../services/camService');

const router = express.Router();

// POST /api/cam/generate/:companyId
router.post('/generate/:companyId', authenticate, async (req, res) => {
  try {
    const company = await req.prisma.company.findUnique({
      where: { id: req.params.companyId },
      include: { financialData: true, riskAssessment: true, researchData: true }
    });
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    if (!company.financialData || !company.riskAssessment) {
      return res.status(400).json({ error: 'Run analysis and risk scoring first.' });
    }

    const { filename } = await camService.generateCAM(
      company, company.financialData, company.riskAssessment, company.researchData
    );

    const report = await req.prisma.cAMReport.create({
      data: { companyId: company.id, filename }
    });

    res.json({
      message: 'CAM report generated successfully',
      report: { id: report.id, filename: report.filename, generatedAt: report.generatedAt }
    });
  } catch (err) {
    console.error('CAM generation error:', err);
    res.status(500).json({ error: 'CAM generation failed.' });
  }
});

// GET /api/cam/download/:reportId
router.get('/download/:reportId', authenticate, async (req, res) => {
  try {
    const report = await req.prisma.cAMReport.findUnique({
      where: { id: req.params.reportId }
    });
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    if (report.filename.startsWith('http')) {
      res.redirect(report.filename);
    } else {
      // Fallback for older locally generated reports (if any exist)
      const filepath = path.join(__dirname, '../../reports', report.filename);
      res.download(filepath, report.filename);
    }
  } catch (err) {
    res.status(500).json({ error: 'Download failed.' });
  }
});

// GET /api/cam/list/:companyId
router.get('/list/:companyId', authenticate, async (req, res) => {
  try {
    const reports = await req.prisma.cAMReport.findMany({
      where: { companyId: req.params.companyId },
      orderBy: { generatedAt: 'desc' }
    });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reports.' });
  }
});

module.exports = router;
