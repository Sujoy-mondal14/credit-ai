const express = require('express');
const path = require('path');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// POST /api/documents/upload
router.post('/upload', authenticate, upload.array('files', 10), async (req, res) => {
  try {
    const { companyName, companyId, category } = req.body;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded.' });
    }

    // Create or find company
    let company;
    if (companyId) {
      company = await req.prisma.company.findUnique({ where: { id: companyId } });
      if (!company) return res.status(404).json({ error: 'Company not found.' });
    } else if (companyName) {
      // Find company by exactly matching name for the user
      company = await req.prisma.company.findFirst({
        where: {
          name: companyName,
          userId: req.user.id
        }
      });
      
      // If none found, create it
      if (!company) {
        company = await req.prisma.company.create({
          data: {
            name: companyName,
            userId: req.user.id
          }
        });
      }
    } else {
      company = await req.prisma.company.create({
        data: {
          name: 'Unnamed Company',
          userId: req.user.id
        }
      });
    }

    // Save document records
    const documents = await Promise.all(
      req.files.map(file =>
        req.prisma.document.create({
          data: {
            // Cloudinary returns the remote URL in file.path
            filename: file.path,
            originalName: file.originalname,
            fileType: file.mimetype,
            fileSize: file.size,
            category: category || 'general',
            companyId: company.id
          }
        })
      )
    );

    res.status(201).json({
      message: `${documents.length} document(s) uploaded successfully.`,
      company: { id: company.id, name: company.name },
      documents: documents.map(d => ({
        id: d.id,
        originalName: d.originalName,
        fileType: d.fileType,
        category: d.category,
        status: d.status
      }))
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Document upload failed: ' + err.message });
  }
});

// GET /api/documents/list
router.get('/list', authenticate, async (req, res) => {
  try {
    const companies = await req.prisma.company.findMany({
      where: { userId: req.user.id },
      include: {
        documents: {
          select: { id: true, originalName: true, fileType: true, category: true, status: true, createdAt: true }
        },
        riskAssessment: { select: { overallScore: true, riskLevel: true } }
      },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(companies);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch documents.' });
  }
});

// GET /api/documents/:companyId
router.get('/:companyId', authenticate, async (req, res) => {
  try {
    const company = await req.prisma.company.findUnique({
      where: { id: req.params.companyId },
      include: {
        documents: true,
        financialData: true,
        riskAssessment: true,
        researchData: true
      }
    });
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    res.json(company);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch company data.' });
  }
});

module.exports = router;
