const express = require('express');
const path = require('path');
const { authenticate } = require('../middleware/auth');
const extractionService = require('../services/extractionService');
const researchService = require('../services/researchService');

const router = express.Router();

// POST /api/analysis/analyze/:companyId
router.post('/analyze/:companyId', authenticate, async (req, res) => {
  try {
    const company = await req.prisma.company.findUnique({
      where: { id: req.params.companyId },
      include: { documents: true }
    });
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    // 1. Extract text from all documents
    let allText = '';
    for (const doc of company.documents) {
      const fileUrl = doc.filename; // Cloudinary URL
      let text = '';

      if (doc.fileType === 'application/pdf') {
        text = await extractionService.extractPdfText(fileUrl);
      } else if (doc.fileType.includes('spreadsheet') || doc.fileType.includes('excel')) {
        text = await extractionService.extractExcelData(fileUrl);
      } else {
        text = `[Image file: ${doc.originalName}]`;
      }

      allText += `\n--- ${doc.originalName} ---\n${text}\n`;

      // Update document status
      await req.prisma.document.update({
        where: { id: doc.id },
        data: { status: 'processed', extractedText: text.substring(0, 5000) }
      });
    }

    // 2. Extract financial metrics
    const metrics = await extractionService.extractFinancialMetrics(allText, company.name);

    // 3. Save financial data (upsert)
    const financialData = await req.prisma.financialData.upsert({
      where: { companyId: company.id },
      update: {
        ...metrics,
        shareholding: typeof metrics.shareholding === 'object' ? JSON.stringify(metrics.shareholding) : metrics.shareholding,
        rawExtraction: allText.substring(0, 10000)
      },
      create: {
        companyId: company.id,
        ...metrics,
        shareholding: typeof metrics.shareholding === 'object' ? JSON.stringify(metrics.shareholding) : metrics.shareholding,
        rawExtraction: allText.substring(0, 10000)
      }
    });

    // 4. Store raw document text in Pinecone Vector DB
    const vectorService = require('../services/vectorService');
    await vectorService.processAndStoreDocument(allText, company.id, company.name);

    // 5. Run research agent
    const research = await researchService.conductResearch(company.name, company.industry);
    const researchData = await req.prisma.researchData.upsert({
      where: { companyId: company.id },
      update: research,
      create: { companyId: company.id, ...research }
    });

    res.json({
      message: 'Analysis complete',
      financialData,
      researchData: {
        companyNews: JSON.parse(researchData.companyNews || '[]'),
        promoterBackground: JSON.parse(researchData.promoterBackground || '{}'),
        sectorTrends: JSON.parse(researchData.sectorTrends || '{}'),
        legalCases: JSON.parse(researchData.legalCases || '[]')
      }
    });
  } catch (err) {
    console.error('Analysis error:', err);
    res.status(500).json({ error: 'Analysis failed: ' + err.message });
  }
});

// GET /api/analysis/results/:companyId
router.get('/results/:companyId', authenticate, async (req, res) => {
  try {
    const company = await req.prisma.company.findUnique({
      where: { id: req.params.companyId },
      include: { financialData: true, researchData: true, documents: true }
    });
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    res.json({
      company: { id: company.id, name: company.name, industry: company.industry },
      financialData: company.financialData,
      researchData: company.researchData ? {
        companyNews: JSON.parse(company.researchData.companyNews || '[]'),
        promoterBackground: JSON.parse(company.researchData.promoterBackground || '{}'),
        sectorTrends: JSON.parse(company.researchData.sectorTrends || '{}'),
        legalCases: JSON.parse(company.researchData.legalCases || '[]')
      } : null,
      documents: company.documents.map(d => ({
        id: d.id, originalName: d.originalName, status: d.status, category: d.category
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analysis results.' });
  }
});

module.exports = router;
