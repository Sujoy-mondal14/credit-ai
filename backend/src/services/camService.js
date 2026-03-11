const PDFDocument = require('pdfkit');
const cloudinary = require('cloudinary').v2;

/**
 * CAM (Credit Appraisal Memo) Service
 * Generates professional PDF credit appraisal reports using PDFKit.
 * Uploads directly to Cloudinary.
 */
class CAMService {

  async generateCAM(company, financialData, riskAssessment, researchData) {
    const filename = `CAM_${company.name.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.pdf`;

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      
      // Upload stream to Cloudinary
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'creditintel_reports', resource_type: 'raw', public_id: filename, format: 'pdf' },
        (error, result) => {
          if (error) return reject(error);
          // Return the Cloudinary URL as filename so it's saved in DB
          resolve({ filename: result.secure_url, filepath: result.secure_url });
        }
      );

      doc.pipe(stream);

      // ---- HEADER ----
      doc.rect(0, 0, 595, 120).fill('#1a1a2e');
      doc.fill('#ffffff').fontSize(24).font('Helvetica-Bold')
        .text('CREDIT APPRAISAL MEMORANDUM', 50, 35, { align: 'center' });
      doc.fontSize(12).font('Helvetica')
        .text('Cyberknot AI — Confidential', 50, 70, { align: 'center' });
      doc.fontSize(10)
        .text(`Generated: ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}`, 50, 90, { align: 'center' });

      doc.fill('#333333');
      let y = 140;

      // ---- COMPANY INFO ----
      y = this._section(doc, 'COMPANY OVERVIEW', y);
      y = this._row(doc, 'Company Name', company.name, y);
      y = this._row(doc, 'Industry', company.industry || 'N/A', y);
      y = this._row(doc, 'CIN', company.cin || 'N/A', y);
      y = this._row(doc, 'Risk Level', riskAssessment.riskLevel, y);
      y = this._row(doc, 'Overall Score', `${riskAssessment.overallScore}/100`, y);
      y += 10;

      // ---- FINANCIAL SUMMARY ----
      y = this._section(doc, 'FINANCIAL SUMMARY (All In Crores)', y);
      y = this._row(doc, 'Revenue', `${financialData.revenue || 0}`, y);
      y = this._row(doc, 'Net Profit', `${financialData.netProfit || 0}`, y);
      y = this._row(doc, 'Total Assets', `${financialData.totalAssets || 0}`, y);
      y = this._row(doc, 'Total Liabilities', `${financialData.totalLiabilities || 0}`, y);
      y = this._row(doc, 'Equity', `${financialData.equity || 0}`, y);
      y = this._row(doc, 'Revenue Growth', `${financialData.revenueGrowth || 0}%`, y);
      const de = financialData.equity > 0 ? (financialData.totalLiabilities / financialData.equity).toFixed(2) : 'N/A';
      y = this._row(doc, 'Debt-to-Equity', de, y);
      const cr = financialData.currentLiabilities > 0 ? (financialData.currentAssets / financialData.currentLiabilities).toFixed(2) : 'N/A';
      y = this._row(doc, 'Current Ratio', cr, y);
      y += 10;

      // ---- FIVE Cs ----
      if (y > 650) { doc.addPage(); y = 50; }
      y = this._section(doc, 'RISK ASSESSMENT — FIVE Cs OF CREDIT', y);
      const cs = [
        { name: 'Character', score: riskAssessment.characterScore, reason: riskAssessment.characterReason },
        { name: 'Capacity', score: riskAssessment.capacityScore, reason: riskAssessment.capacityReason },
        { name: 'Capital', score: riskAssessment.capitalScore, reason: riskAssessment.capitalReason },
        { name: 'Collateral', score: riskAssessment.collateralScore, reason: riskAssessment.collateralReason },
        { name: 'Conditions', score: riskAssessment.conditionsScore, reason: riskAssessment.conditionsReason },
      ];

      for (const c of cs) {
        if (y > 700) { doc.addPage(); y = 50; }
        doc.font('Helvetica-Bold').fontSize(11).fill('#1a1a2e')
          .text(`${c.name}: ${c.score}/100`, 50, y);
        y += 16;
        doc.font('Helvetica').fontSize(9).fill('#555555')
          .text(c.reason, 60, y, { width: 475 });
        y += doc.heightOfString(c.reason, { width: 475 }) + 8;
      }
      y += 10;

      // ---- RED FLAGS ----
      if (y > 650) { doc.addPage(); y = 50; }
      y = this._section(doc, 'RED FLAGS', y);
      let redFlags = [];
      try { redFlags = JSON.parse(riskAssessment.redFlags || '[]'); } catch(e) {}
      for (const flag of redFlags) {
        const color = flag.severity === 'high' ? '#e74c3c' : flag.severity === 'medium' ? '#f39c12' : '#27ae60';
        doc.font('Helvetica').fontSize(10).fill(color)
          .text(`● [${flag.severity.toUpperCase()}] ${flag.flag}`, 60, y);
        y += 16;
      }
      y += 10;

      // ---- DIRECTORS ----
      if (y > 650) { doc.addPage(); y = 50; }
      y = this._section(doc, 'DIRECTORS & MANAGEMENT', y);
      doc.font('Helvetica').fontSize(10).fill('#333333')
        .text(financialData.directors || 'Not available', 60, y, { width: 475 });
      y += 30;

      // ---- RECOMMENDATION ----
      if (y > 650) { doc.addPage(); y = 50; }
      y = this._section(doc, 'RECOMMENDATION', y);
      let recommendation;
      if (riskAssessment.overallScore >= 75) recommendation = 'APPROVE — Strong financial profile with acceptable risk levels.';
      else if (riskAssessment.overallScore >= 60) recommendation = 'APPROVE WITH CONDITIONS — Moderate risk; recommend enhanced monitoring and collateral requirements.';
      else if (riskAssessment.overallScore >= 45) recommendation = 'REFER TO COMMITTEE — Elevated risk requiring additional due diligence and senior management approval.';
      else recommendation = 'DECLINE / HOLD — High risk profile. Significant concerns identified. Further investigation recommended.';

      doc.font('Helvetica-Bold').fontSize(11).fill('#1a1a2e')
        .text(recommendation, 60, y, { width: 475 });

      // ---- FOOTER ----
      doc.fontSize(8).fill('#999999')
        .text('This is an AI-generated Credit Appraisal Memorandum. Please verify all information independently.', 50, 770, { align: 'center' });

      doc.end();
    });
  }

  _section(doc, title, y) {
    doc.rect(50, y, 495, 22).fill('#e8eaf6');
    doc.font('Helvetica-Bold').fontSize(11).fill('#1a1a2e')
      .text(title, 55, y + 5);
    return y + 30;
  }

  _row(doc, label, value, y) {
    doc.font('Helvetica-Bold').fontSize(10).fill('#333333')
      .text(label, 60, y, { width: 200 });
    doc.font('Helvetica').fontSize(10).fill('#555555')
      .text(String(value), 260, y, { width: 275 });
    return y + 16;
  }
}

module.exports = new CAMService();
