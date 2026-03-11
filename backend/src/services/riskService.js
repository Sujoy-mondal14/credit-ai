/**
 * Risk Scoring Service
 * Implements the Five Cs of Credit scoring model with explainability.
 * Each C is scored 0-100. Overall score is weighted average.
 */
class RiskService {

  /**
   * Calculate Five Cs risk score
   */
  calculateRiskScore(financialData, researchData) {
    const character = this._scoreCharacter(financialData, researchData);
    const capacity = this._scoreCapacity(financialData);
    const capital = this._scoreCapital(financialData);
    const collateral = this._scoreCollateral(financialData);
    const conditions = this._scoreConditions(financialData, researchData);

    // Weighted scoring
    const weights = { character: 0.20, capacity: 0.25, capital: 0.20, collateral: 0.15, conditions: 0.20 };
    const overallScore = Math.round(
      character.score * weights.character +
      capacity.score * weights.capacity +
      capital.score * weights.capital +
      collateral.score * weights.collateral +
      conditions.score * weights.conditions
    );

    const riskLevel = this._getRiskLevel(overallScore);
    const redFlags = this._detectRedFlags(financialData, researchData);

    return {
      overallScore,
      riskLevel,
      characterScore: character.score,
      characterReason: character.reason,
      capacityScore: capacity.score,
      capacityReason: capacity.reason,
      capitalScore: capital.score,
      capitalReason: capital.reason,
      collateralScore: collateral.score,
      collateralReason: collateral.reason,
      conditionsScore: conditions.score,
      conditionsReason: conditions.reason,
      redFlags: JSON.stringify(redFlags)
    };
  }

  _scoreCharacter(financialData, researchData) {
    let score = 70;
    const reasons = [];

    // Check promoter background
    let promoterData = {};
    try { promoterData = JSON.parse(researchData?.promoterBackground || '{}'); } catch(e) {}

    if (promoterData.cibilScore) {
      if (promoterData.cibilScore >= 750) { score += 15; reasons.push(`Strong CIBIL score (${promoterData.cibilScore})`); }
      else if (promoterData.cibilScore >= 650) { score += 5; reasons.push(`Adequate CIBIL score (${promoterData.cibilScore})`); }
      else { score -= 15; reasons.push(`Low CIBIL score (${promoterData.cibilScore}) — Concern`); }
    }

    // Check litigation
    let legalCases = [];
    try { legalCases = JSON.parse(researchData?.legalCases || '[]'); } catch(e) {}
    const activeCases = legalCases.filter(c => c.status !== 'Disposed — Settled' && c.risk !== 'None');
    if (activeCases.length === 0) { score += 10; reasons.push('No significant active litigation'); }
    else if (activeCases.length <= 2) { reasons.push(`${activeCases.length} minor active case(s) noted`); }
    else { score -= 10; reasons.push(`${activeCases.length} active legal cases — elevated risk`); }

    if (promoterData.keyPersons && promoterData.keyPersons.length >= 2) {
      reasons.push('Experienced management team with diverse expertise');
    }

    return { score: Math.min(100, Math.max(0, score)), reason: reasons.join('. ') + '.' };
  }

  _scoreCapacity(financialData) {
    let score = 60;
    const reasons = [];

    // Debt-to-equity
    const debtToEquity = financialData.equity > 0
      ? (financialData.totalLiabilities / financialData.equity)
      : 5;

    if (debtToEquity < 1) { score += 20; reasons.push(`Healthy debt-to-equity ratio (${debtToEquity.toFixed(2)})`); }
    else if (debtToEquity < 2) { score += 10; reasons.push(`Moderate debt-to-equity ratio (${debtToEquity.toFixed(2)})`); }
    else { score -= 10; reasons.push(`High debt-to-equity ratio (${debtToEquity.toFixed(2)}) — leverage concern`); }

    // Current ratio
    const currentRatio = financialData.currentLiabilities > 0
      ? (financialData.currentAssets / financialData.currentLiabilities)
      : 0;

    if (currentRatio > 1.5) { score += 15; reasons.push(`Strong current ratio (${currentRatio.toFixed(2)}) — good liquidity`); }
    else if (currentRatio > 1) { score += 5; reasons.push(`Adequate current ratio (${currentRatio.toFixed(2)})`); }
    else { score -= 15; reasons.push(`Weak current ratio (${currentRatio.toFixed(2)}) — liquidity risk`); }

    // Revenue growth
    if (financialData.revenueGrowth > 15) { score += 10; reasons.push(`Strong revenue growth (${financialData.revenueGrowth}%)`); }
    else if (financialData.revenueGrowth > 5) { score += 5; reasons.push(`Moderate revenue growth (${financialData.revenueGrowth}%)`); }
    else if (financialData.revenueGrowth < 0) { score -= 10; reasons.push(`Revenue decline (${financialData.revenueGrowth}%) — concern`); }

    return { score: Math.min(100, Math.max(0, score)), reason: reasons.join('. ') + '.' };
  }

  _scoreCapital(financialData) {
    let score = 65;
    const reasons = [];

    // Net profit margin
    const margin = financialData.revenue > 0
      ? (financialData.netProfit / financialData.revenue) * 100
      : 0;

    if (margin > 15) { score += 20; reasons.push(`Excellent profit margin (${margin.toFixed(1)}%)`); }
    else if (margin > 8) { score += 10; reasons.push(`Healthy profit margin (${margin.toFixed(1)}%)`); }
    else if (margin > 0) { reasons.push(`Thin profit margin (${margin.toFixed(1)}%) — needs monitoring`); }
    else { score -= 20; reasons.push(`Negative margin (${margin.toFixed(1)}%) — loss-making`); }

    // Total assets vs liabilities
    const assetCoverage = financialData.totalLiabilities > 0
      ? financialData.totalAssets / financialData.totalLiabilities
      : 0;

    if (assetCoverage > 2) { score += 10; reasons.push(`Strong asset coverage (${assetCoverage.toFixed(2)}x)`); }
    else if (assetCoverage > 1.2) { score += 5; reasons.push(`Adequate asset coverage (${assetCoverage.toFixed(2)}x)`); }
    else { score -= 10; reasons.push(`Weak asset coverage (${assetCoverage.toFixed(2)}x)`); }

    // Cash flow
    if (financialData.cashFlow > 0) { score += 5; reasons.push(`Positive operating cash flow (₹${financialData.cashFlow} Cr)`); }
    else { score -= 10; reasons.push('Negative operating cash flow'); }

    return { score: Math.min(100, Math.max(0, score)), reason: reasons.join('. ') + '.' };
  }

  _scoreCollateral(financialData) {
    let score = 60;
    const reasons = [];

    // Asset base
    if (financialData.totalAssets > 1000) { score += 20; reasons.push(`Large asset base (₹${financialData.totalAssets} Cr) — strong collateral potential`); }
    else if (financialData.totalAssets > 500) { score += 10; reasons.push(`Moderate asset base (₹${financialData.totalAssets} Cr)`); }
    else { reasons.push(`Small asset base (₹${financialData.totalAssets} Cr) — limited collateral`); }

    // Equity cushion
    if (financialData.equity > financialData.totalLiabilities * 0.5) {
      score += 15; reasons.push('Substantial equity cushion provides additional security');
    } else {
      reasons.push('Limited equity cushion relative to liabilities');
    }

    return { score: Math.min(100, Math.max(0, score)), reason: reasons.join('. ') + '.' };
  }

  _scoreConditions(financialData, researchData) {
    let score = 65;
    const reasons = [];

    // Sector outlook
    let sectorData = {};
    try { sectorData = JSON.parse(researchData?.sectorTrends || '{}'); } catch(e) {}

    if (sectorData.outlook) {
      if (sectorData.outlook.toLowerCase().includes('positive')) {
        score += 15; reasons.push(`Favorable sector outlook: ${sectorData.outlook}`);
      } else if (sectorData.outlook.toLowerCase().includes('negative')) {
        score -= 10; reasons.push(`Challenging sector outlook: ${sectorData.outlook}`);
      } else {
        score += 5; reasons.push(`Neutral sector outlook: ${sectorData.outlook}`);
      }
    }

    // Company news sentiment
    let news = [];
    try { news = JSON.parse(researchData?.companyNews || '[]'); } catch(e) {}
    const positive = news.filter(n => n.sentiment === 'positive').length;
    const negative = news.filter(n => n.sentiment === 'negative').length;
    if (positive > negative) { score += 10; reasons.push('Predominantly positive recent news coverage'); }
    else if (negative > positive) { score -= 10; reasons.push('Negative news coverage noted — monitor closely'); }

    // Revenue growth indicates market conditions
    if (financialData.revenueGrowth > 10) {
      reasons.push('Revenue growth indicates favorable market conditions');
    }

    return { score: Math.min(100, Math.max(0, score)), reason: reasons.join('. ') + '.' };
  }

  _getRiskLevel(score) {
    if (score >= 80) return 'Low Risk';
    if (score >= 65) return 'Moderate Risk';
    if (score >= 50) return 'Elevated Risk';
    if (score >= 35) return 'High Risk';
    return 'Very High Risk';
  }

  _detectRedFlags(financialData, researchData) {
    const flags = [];

    const debtToEquity = financialData.equity > 0 ? financialData.totalLiabilities / financialData.equity : 99;
    if (debtToEquity > 3) flags.push({ severity: 'high', flag: 'Extremely high leverage — debt-to-equity > 3x' });

    const currentRatio = financialData.currentLiabilities > 0 ? financialData.currentAssets / financialData.currentLiabilities : 0;
    if (currentRatio < 1) flags.push({ severity: 'high', flag: 'Current ratio below 1 — potential liquidity crisis' });

    if (financialData.netProfit < 0) flags.push({ severity: 'high', flag: 'Company is currently loss-making' });

    if (financialData.revenueGrowth < -5) flags.push({ severity: 'medium', flag: `Revenue declining by ${Math.abs(financialData.revenueGrowth)}%` });

    if (financialData.cashFlow && financialData.cashFlow < 0) flags.push({ severity: 'medium', flag: 'Negative operating cash flow' });

    let legalCases = [];
    try { legalCases = JSON.parse(researchData?.legalCases || '[]'); } catch(e) {}
    const highRiskCases = legalCases.filter(c => c.risk === 'High');
    if (highRiskCases.length > 0) flags.push({ severity: 'high', flag: `${highRiskCases.length} high-risk legal case(s) pending` });

    if (flags.length === 0) flags.push({ severity: 'info', flag: 'No significant red flags detected' });

    return flags;
  }
}

module.exports = new RiskService();
