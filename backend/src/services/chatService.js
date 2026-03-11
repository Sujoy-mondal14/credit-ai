/**
 * Chat Service (RAG)
 * Answers questions about a company's risk profile using context from extracted data.
 * Connected to Google Gemini AI for detailed, intelligent answers.
 * Falls back to rule-based responses if Gemini is unavailable or rate-limited.
 */
class ChatService {

  async _getGeminiResponse(systemInstruction, prompt, retries = 1) {
    const { GoogleGenerativeAI } = require('@google/generative-ai');

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your-gemini-api-key-here') {
      throw new Error('GEMINI_API_KEY is not configured.');
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    // Optimized model sequence for reliability
    const models = [
      'gemini-1.5-flash',
      'gemini-2.0-flash',
      'gemini-1.5-pro',
      'gemini-pro'
    ];

    for (const modelName of models) {
      for (let attempt = 0; attempt <= retries; attempt++) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout

        try {
          console.log(`📡 [AI] Req: ${modelName} (att ${attempt + 1})`);
          const model = genAI.getGenerativeModel({
            model: modelName,
            systemInstruction,
          });

          // Some versions of the SDK support requestOptions
          const result = await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }]
          }, { signal: controller.signal });

          clearTimeout(timeoutId);
          const response = await result.response;

          if (!response) throw new Error('Empty response');

          const text = response.text();
          if (!text) {
            const feedback = response.promptFeedback;
            if (feedback && feedback.blockReason) {
              return `⚠️ **Neural Shield**: Content was filtered for safety (Reason: ${feedback.blockReason}).`;
            }
            throw new Error('No text returned');
          }

          return text;
        } catch (err) {
          clearTimeout(timeoutId);
          const errorMessage = err.message || '';

          if (err.name === 'AbortError') {
            console.warn(`⏳ [AI] Timeout for ${modelName}`);
            if (attempt < retries) continue;
            break; // Try next model
          }

          const isQuota = errorMessage.includes('429') || errorMessage.includes('quota') || errorMessage.includes('rate');
          const isNotFound = errorMessage.includes('404') || errorMessage.includes('not found');

          if (isQuota && attempt < retries) {
            console.log(`⏳ [AI] Quota hit, waiting...`);
            await new Promise(resolve => setTimeout(resolve, 5000));
            continue;
          }

          console.warn(`⚠️ [AI] ${modelName} failed: ${errorMessage.substring(0, 50)}...`);
          break; // Try next model
        }
      }
    }
    throw new Error('AI Engine unavailable. Core systems operating in safety mode.');
  }

  async askQuestion(question, companyData) {
    let context = this._buildContext(companyData);

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your-gemini-api-key-here') {
      try {
        // Try to get vector context for RAG
        const vectorService = require('./vectorService');
        const vectorContext = await vectorService.queryContext(question, companyData.id);
        if (vectorContext) {
          context += `\n\nAdditional Document Excerpts:\n${vectorContext}`;
        }
        return await this._aiAnswer(question, context, companyData.name);
      } catch (err) {
        console.warn('AI chat failed, using rule-based:', err.message);
      }
    }

    return this._ruleBasedAnswer(question, companyData, context);
  }

  async askGeneralQuestion(question) {
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your-gemini-api-key-here') {
      try {
        const systemPrompt = `You are CreditIntel AI Assistant — an expert AI assistant for corporate credit appraisal and financial analysis.

Your role:
- Help banks, NBFCs, and financial institutions with credit analysis
- Explain financial concepts, ratios, and risk metrics in detail
- Provide guidance on loan evaluation using the 5C framework (Character, Capacity, Capital, Collateral, Conditions)
- Discuss RBI guidelines, regulatory requirements, and compliance
- Explain industry trends, sectoral risks, and macroeconomic factors

Response guidelines:
- Give DETAILED and COMPREHENSIVE answers with proper structure
- Use bullet points, numbered lists, and markdown formatting
- Include relevant financial formulas, examples, and benchmarks when helpful
- Cite industry standards and best practices
- If the question is not related to finance or credit, politely mention your expertise area and redirect

Always be professional, thorough, and actionable in your responses.`;

        const answer = await this._getGeminiResponse(systemPrompt, question);
        return {
          answer,
          sources: ['CreditIntel AI Knowledge Base', 'Google Gemini']
        };
      } catch (err) {
        console.warn('AI general chat failed:', err.message);
      }
    }

    return {
      answer: `## Status: AI is temporarily limited
      
I hit a speed-limit or quota error with Google Gemini. While I wait for it to reset (usually in 1 minute), you can still ask me questions using my rule-based engine!

**Try asking about:**
• **Financial Analysis** — Revenue, profit margins, ratios
• **Risk Assessment** — 5C framework, risk level
• **Compliance** — RBI guidelines, regulatory requirements
• **Industry Analysis** — Sector trends
• **Company Details** — Directors, promoters, legal status

_Tip: Select a company from the dropdown to get specific rule-based financial analysis even when AI is offline._`,
      sources: ['CreditIntel AI - Local Rule Engine']
    };
  }

  async _aiAnswer(question, context, companyName) {
    const systemPrompt = `You are CreditIntel AI Assistant — an expert credit analysis AI for the CreditIntel AI platform.

You are analyzing company: ${companyName || 'Unknown'}

You have access to the following data about this company:
${context}

Response guidelines:
- Give DETAILED and COMPREHENSIVE answers using the data provided
- Structure your response with clear headings, bullet points, and sections
- Always cite specific numbers, percentages, and values from the data
- Provide analytical insights, not just raw data repetition
- Compare metrics against industry benchmarks when relevant
- Highlight potential risks or concerns
- Use markdown formatting (bold, bullet points, headers) for readability
- End with a brief professional conclusion or recommendation when applicable

Be thorough but well-organized. Your answers should demonstrate deep financial expertise.`;

    const answer = await this._getGeminiResponse(systemPrompt, question);
    return {
      answer,
      sources: ['Financial Data', 'Risk Assessment', 'Research Reports', 'Google Gemini']
    };
  }

  _ruleBasedAnswer(question, data, context) {
    const q = question.toLowerCase();
    const fd = data.financialData || {};
    const ra = data.riskAssessment || {};

    if (q.includes('risk') || q.includes('score')) {
      return {
        answer: `## Risk Assessment Summary\n\nThe company has an overall risk score of **${ra.overallScore || 'N/A'}/100** with a risk level of **${ra.riskLevel || 'N/A'}**.\n\n### Five Cs Breakdown:\n| Factor | Score | Details |\n|--------|-------|---------|\n| Character | ${ra.characterScore || 'N/A'}/100 | ${ra.characterReason || 'Assessment pending'} |\n| Capacity | ${ra.capacityScore || 'N/A'}/100 | ${ra.capacityReason || 'Assessment pending'} |\n| Capital | ${ra.capitalScore || 'N/A'}/100 | ${ra.capitalReason || 'Assessment pending'} |\n| Collateral | ${ra.collateralScore || 'N/A'}/100 | ${ra.collateralReason || 'Assessment pending'} |\n| Conditions | ${ra.conditionsScore || 'N/A'}/100 | ${ra.conditionsReason || 'Assessment pending'} |\n\n_For AI-powered detailed analysis, ensure Gemini API key is configured._`,
        sources: ['Risk Assessment']
      };
    }

    if (q.includes('revenue') || q.includes('financial') || q.includes('profit')) {
      const debtToEquity = fd.equity ? ((fd.totalLiabilities || 0) / fd.equity).toFixed(2) : 'N/A';
      const currentRatio = fd.currentLiabilities ? ((fd.currentAssets || 0) / fd.currentLiabilities).toFixed(2) : 'N/A';
      const profitMargin = fd.revenue ? ((fd.netProfit || 0) / fd.revenue * 100).toFixed(1) : 'N/A';

      return {
        answer: `## Financial Overview\n\n### Income Statement\n- **Revenue**: ₹${fd.revenue || 'N/A'} Cr\n- **Net Profit**: ₹${fd.netProfit || 'N/A'} Cr\n- **Revenue Growth**: ${fd.revenueGrowth || 'N/A'}%\n- **Profit Margin**: ${profitMargin}%\n\n### Balance Sheet\n- **Total Assets**: ₹${fd.totalAssets || 'N/A'} Cr\n- **Total Liabilities**: ₹${fd.totalLiabilities || 'N/A'} Cr\n- **Equity**: ₹${fd.equity || 'N/A'} Cr\n- **Cash Flow**: ₹${fd.cashFlow || 'N/A'} Cr\n\n### Key Ratios\n- **Debt-to-Equity Ratio**: ${debtToEquity}\n- **Current Ratio**: ${currentRatio}\n\n### Debt Structure\n- **Long-term Debt**: ₹${fd.longTermDebt || 'N/A'} Cr\n- **Short-term Debt**: ₹${fd.shortTermDebt || 'N/A'} Cr`,
        sources: ['Financial Data']
      };
    }

    if (q.includes('director') || q.includes('management') || q.includes('promoter')) {
      let shText = '';
      try {
        const sh = JSON.parse(fd.shareholding || '{}');
        if (Object.keys(sh).length > 0) {
          shText = Object.entries(sh).map(([k, v]) => `- **${k}**: ${v}`).join('\n');
        }
      } catch (e) { shText = fd.shareholding || 'Not available'; }

      return {
        answer: `## Management & Promoter Information\n\n### Board of Directors\n${fd.directors || 'Information not available'}\n\n### Shareholding Pattern\n${shText || 'Not available'}`,
        sources: ['Financial Data', 'Research Data']
      };
    }

    if (q.includes('litigation') || q.includes('legal') || q.includes('court')) {
      return {
        answer: `## Legal & Litigation Status\n\n${fd.litigationMentions || 'No litigation information available.'}`,
        sources: ['Financial Data', 'Legal Research']
      };
    }

    if (q.includes('red flag') || q.includes('concern') || q.includes('warning')) {
      let flags = [];
      try { flags = JSON.parse(ra.redFlags || '[]'); } catch (e) { }
      const flagText = flags.length > 0
        ? flags.map(f => `- **[${f.severity.toUpperCase()}]** ${f.flag}`).join('\n')
        : 'No significant red flags detected.';
      return {
        answer: `## Red Flags & Concerns\n\n${flagText}`,
        sources: ['Risk Assessment']
      };
    }

    if (q.includes('recommend') || q.includes('approve') || q.includes('decision')) {
      const score = ra.overallScore || 0;
      let rec, recColor;
      if (score >= 75) { rec = '✅ **APPROVE** — Strong financial profile with low risk.'; }
      else if (score >= 60) { rec = '⚠️ **APPROVE WITH CONDITIONS** — Enhanced monitoring recommended.'; }
      else if (score >= 45) { rec = '🟡 **REFER TO COMMITTEE** — Additional due diligence needed.'; }
      else { rec = '🔴 **DECLINE / HOLD** — Significant concerns identified.'; }
      return {
        answer: `## Loan Recommendation\n\n${rec}\n\n**Overall Risk Score**: ${score}/100 (${ra.riskLevel || 'N/A'})\n\n### Scoring Breakdown\n- Character: ${ra.characterScore || 'N/A'}/100\n- Capacity: ${ra.capacityScore || 'N/A'}/100\n- Capital: ${ra.capitalScore || 'N/A'}/100\n- Collateral: ${ra.collateralScore || 'N/A'}/100\n- Conditions: ${ra.conditionsScore || 'N/A'}/100`,
        sources: ['Risk Assessment']
      };
    }

    // Default
    return {
      answer: `## Company Overview: ${data.name || 'N/A'}\n\n- **Risk Score**: ${ra.overallScore || 'N/A'}/100 (${ra.riskLevel || 'N/A'})\n- **Revenue**: ₹${fd.revenue || 'N/A'} Cr\n- **Net Profit**: ₹${fd.netProfit || 'N/A'} Cr\n- **Equity**: ₹${fd.equity || 'N/A'} Cr\n\nYou can ask me about:\n- 📊 **Financial details** — revenue, profit, ratios\n- ⚠️ **Risk assessment** — 5C scores, risk level\n- 👥 **Directors & promoters** — management info\n- ⚖️ **Legal status** — litigation, compliance\n- 🚩 **Red flags** — concerns, warnings\n- ✅ **Recommendations** — loan approval decision`,
      sources: ['Financial Data', 'Risk Assessment']
    };
  }

  _buildContext(data) {
    const fd = data.financialData || {};
    const ra = data.riskAssessment || {};
    const rd = data.researchData || {};

    let context = `Company: ${data.name || 'N/A'}
Industry: ${data.industry || 'N/A'}

FINANCIAL DATA:
Revenue: ₹${fd.revenue || 'N/A'} Cr
Net Profit: ₹${fd.netProfit || 'N/A'} Cr
Total Assets: ₹${fd.totalAssets || 'N/A'} Cr
Total Liabilities: ₹${fd.totalLiabilities || 'N/A'} Cr
Current Assets: ₹${fd.currentAssets || 'N/A'} Cr
Current Liabilities: ₹${fd.currentLiabilities || 'N/A'} Cr
Long Term Debt: ₹${fd.longTermDebt || 'N/A'} Cr
Short Term Debt: ₹${fd.shortTermDebt || 'N/A'} Cr
Equity: ₹${fd.equity || 'N/A'} Cr
Cash Flow: ₹${fd.cashFlow || 'N/A'} Cr
Revenue Growth: ${fd.revenueGrowth || 'N/A'}%
Directors: ${fd.directors || 'N/A'}
Shareholding: ${fd.shareholding || 'N/A'}
Litigation: ${fd.litigationMentions || 'None'}

RISK ASSESSMENT:
Overall Score: ${ra.overallScore || 'N/A'}/100 (${ra.riskLevel || 'N/A'})
Character Score: ${ra.characterScore || 'N/A'}/100 — ${ra.characterReason || ''}
Capacity Score: ${ra.capacityScore || 'N/A'}/100 — ${ra.capacityReason || ''}
Capital Score: ${ra.capitalScore || 'N/A'}/100 — ${ra.capitalReason || ''}
Collateral Score: ${ra.collateralScore || 'N/A'}/100 — ${ra.collateralReason || ''}
Conditions Score: ${ra.conditionsScore || 'N/A'}/100 — ${ra.conditionsReason || ''}
Red Flags: ${ra.redFlags || 'None'}`;

    // Add research data
    if (rd.companyNews) {
      try {
        const news = JSON.parse(rd.companyNews);
        if (Array.isArray(news) && news.length > 0) {
          context += `\n\nRECENT NEWS:\n${news.map(n => `- [${n.sentiment}] ${n.title}: ${n.summary}`).join('\n')}`;
        }
      } catch (e) { }
    }
    if (rd.promoterBackground) {
      try {
        const promo = JSON.parse(rd.promoterBackground);
        context += `\n\nPROMOTER BACKGROUND:\n${promo.summary || ''}`;
        if (promo.cibilScore) context += `\nCIBIL Score: ${promo.cibilScore}`;
        if (promo.relatedPartyTransactions) context += `\nRelated Party Transactions: ${promo.relatedPartyTransactions}`;
      } catch (e) { }
    }
    if (rd.sectorTrends) {
      try {
        const trends = JSON.parse(rd.sectorTrends);
        context += `\n\nSECTOR ANALYSIS:\nOutlook: ${trends.outlook || 'N/A'}\nGrowth: ${trends.growthRate || 'N/A'}`;
        if (trends.keyDrivers) context += `\nKey Drivers: ${trends.keyDrivers.join(', ')}`;
        if (trends.risks) context += `\nSector Risks: ${trends.risks.join(', ')}`;
        if (trends.peerComparison) context += `\nPeer Comparison: ${trends.peerComparison}`;
      } catch (e) { }
    }
    if (rd.legalCases) {
      try {
        const cases = JSON.parse(rd.legalCases);
        if (Array.isArray(cases) && cases.length > 0) {
          context += `\n\nLEGAL CASES:\n${cases.map(c => `- [${c.risk} Risk] ${c.caseType}: ${c.amount} at ${c.court} — ${c.status}. ${c.details}`).join('\n')}`;
        }
      } catch (e) { }
    }

    return context;
  }
}

module.exports = new ChatService();
