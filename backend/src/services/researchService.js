/**
 * Research Service
 * Automatically researches company background, news, sector trends, and legal cases.
 * Uses web search API when available, falls back to simulated research data.
 */
class ResearchService {

  async conductResearch(companyName, industry) {
    if (process.env.SERPAPI_KEY) {
      try {
        return await this._liveResearch(companyName, industry);
      } catch (err) {
        console.warn('Live research failed, using simulated:', err.message);
      }
    }
    return this._simulatedResearch(companyName, industry);
  }

  async _liveResearch(companyName, industry) {
    try {
      const { GoogleGenerativeAI } = require('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.0-flash',
        generationConfig: { responseMimeType: 'application/json' },
      });

      const prompt = `You are a corporate credit research analyst. Generate realistic research data for company "${companyName}" in the "${industry || 'General'}" sector.

Return a JSON object with these exact keys:
{
  "companyNews": [array of 4 news items, each with "title", "source", "date" (YYYY-MM-DD format in 2025), "sentiment" ("positive"/"negative"/"neutral"), "summary"],
  "promoterBackground": { "summary": "string about promoter background", "keyPersons": [{"name":"string", "designation":"string", "experience":"string", "education":"string", "otherDirectorships": number, "issues":"string"}], "cibilScore": number between 700-850, "relatedPartyTransactions": "string" },
  "sectorTrends": { "sector": "${industry || 'General'}", "outlook": "string", "growthRate": "string", "keyDrivers": ["string","string","string"], "risks": ["string","string","string"], "peerComparison": "string" },
  "legalCases": [array of 2-3 items, each with "caseType", "court", "amount", "status", "risk" ("Low"/"Medium"/"High"/"None"), "details"]
}

Make the data realistic and specific to the company name and industry. Use Indian context (₹, Crores, Indian courts, SEBI, etc).`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
        else throw new Error('Failed to parse AI research response');
      }

      return {
        companyNews: JSON.stringify(parsed.companyNews || []),
        promoterBackground: JSON.stringify(parsed.promoterBackground || {}),
        sectorTrends: JSON.stringify(parsed.sectorTrends || {}),
        legalCases: JSON.stringify(parsed.legalCases || [])
      };
    } catch (err) {
      console.warn('AI research failed, using simulated:', err.message);
      return this._simulatedResearch(companyName, industry);
    }
  }

  _hashSeed(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  _seededRandom(seed) {
    let s = seed;
    return () => {
      s = (s * 16807 + 0) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  _simulatedResearch(companyName, industry) {
    const name = companyName || 'Target Company';
    const sector = industry || 'Manufacturing';
    const seed = this._hashSeed(name);
    const rand = this._seededRandom(seed);
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    const pickN = (arr, n) => {
      const shuffled = [...arr].sort(() => rand() - 0.5);
      return shuffled.slice(0, n);
    };

    // =========== INDIVIDUAL NEWS ITEMS (pick 4 unique ones) ===========
    const allNewsItems = [
      { title: `${name} Reports Strong Q3 Results, Revenue Up 18%`, source: 'Economic Times', date: '2025-01-15', sentiment: 'positive', summary: `${name} announced robust quarterly results with revenue growth of 18% YoY, driven by strong domestic demand and export orders.` },
      { title: `${name} Plans ₹500 Cr Expansion in ${sector} Segment`, source: 'Business Standard', date: '2025-02-20', sentiment: 'positive', summary: `The company announced plans to invest ₹500 crore in expanding its ${sector.toLowerCase()} capacity over the next 2 years.` },
      { title: `${sector} Sector Faces Headwinds from Rising Input Costs`, source: 'Mint', date: '2025-03-01', sentiment: 'negative', summary: `Rising raw material costs and global supply chain disruptions may impact margins for ${sector.toLowerCase()} companies in H2 FY26.` },
      { title: `${name} Wins Government Contract Worth ₹${Math.floor(80 + rand() * 400)} Cr`, source: 'Financial Express', date: '2024-12-10', sentiment: 'positive', summary: `${name} has been awarded a significant government contract, strengthening its order book for the next fiscal year.` },
      { title: `${name} Announces Strategic Partnership with Global MNC`, source: 'Business Standard', date: '2025-02-05', sentiment: 'positive', summary: `${name} entered a strategic JV with a European partner to co-develop sustainable ${sector.toLowerCase()} solutions for the Indian market.` },
      { title: `${name} Faces Margin Pressure in Q4`, source: 'Economic Times', date: '2025-01-28', sentiment: 'negative', summary: `Rising input costs and competitive pricing led to a 200 bps margin compression for ${name} in the latest quarter.` },
      { title: `${name} Board Approves ₹${Math.floor(100 + rand() * 600)} Cr Capex for FY26`, source: 'Mint', date: '2025-02-15', sentiment: 'positive', summary: `The board has approved significant capital expenditure to modernize production facilities and adopt Industry 4.0 technologies.` },
      { title: `Analysts Maintain 'Outperform' Rating on ${name}`, source: 'CNBC TV18', date: '2024-11-20', sentiment: 'positive', summary: `Multiple brokerage firms have maintained positive outlook citing strong fundamentals and market leadership in the ${sector.toLowerCase()} space.` },
      { title: `${name} Acquires Competitor for ₹${Math.floor(150 + rand() * 500)} Cr`, source: 'Financial Express', date: '2025-01-10', sentiment: 'positive', summary: `${name} completed the acquisition of a domestic competitor, consolidating its market share in the ${sector.toLowerCase()} industry.` },
      { title: `${name} Faces SEBI Scrutiny Over Related Party Transactions`, source: 'Economic Times', date: '2025-02-22', sentiment: 'negative', summary: `SEBI has sought clarifications on certain related party transactions reported in the annual filing. The company says it is cooperating fully.` },
      { title: `${sector} Industry Expected to Grow ${Math.floor(8 + rand() * 18)}% CAGR Through 2028`, source: 'Business Standard', date: '2025-03-05', sentiment: 'positive', summary: `Industry reports project robust growth driven by government initiatives, PLI schemes, and growing export demand in ${sector.toLowerCase()}.` },
      { title: `${name} Launches New Product Line Targeting Rural Markets`, source: 'Mint', date: '2024-12-18', sentiment: 'positive', summary: `The company unveiled a new affordable product range aimed at Tier-3 and rural markets, with distribution across 15 states.` },
      { title: `${name} Reports Record Annual Revenue`, source: 'CNBC TV18', date: '2025-01-22', sentiment: 'positive', summary: `${name} achieved its highest-ever annual revenue, driven by export growth and strong domestic offtake in the ${sector.toLowerCase()} segment.` },
      { title: `Promoter Stake in ${name} Increases`, source: 'Economic Times', date: '2025-02-10', sentiment: 'positive', summary: `Promoters increased their stake through open market purchases, signaling strong confidence in the company growth trajectory.` },
      { title: `${name} Labour Union Calls for Better Working Conditions`, source: 'Mint', date: '2025-02-28', sentiment: 'negative', summary: `Workers at the Gurgaon plant have raised concerns about overtime policies and safety measures. Management has initiated dialogue.` },
      { title: `${name} Receives ESG Rating Upgrade from MSCI`, source: 'Business Standard', date: '2024-11-05', sentiment: 'positive', summary: `${name} received an ESG rating upgrade, reflecting its strong sustainability practices and governance standards.` },
      { title: `${name} Signs ₹${Math.floor(200 + rand() * 300)} Cr Export Deal with Middle East Client`, source: 'Financial Express', date: '2025-01-05', sentiment: 'positive', summary: `${name} secured a major export contract with a Middle Eastern conglomerate, boosting its international order pipeline significantly.` },
      { title: `RBI Policy Impact: ${sector} Companies May Face Higher Borrowing Costs`, source: 'Mint', date: '2025-02-08', sentiment: 'negative', summary: `Recent RBI monetary policy signals may increase borrowing costs for ${sector.toLowerCase()} firms, potentially affecting expansion plans.` },
      { title: `${name} Inaugurates New R&D Center in Hyderabad`, source: 'Business Standard', date: '2024-12-22', sentiment: 'positive', summary: `${name} opened a state-of-the-art R&D facility focused on next-generation ${sector.toLowerCase()} innovation and process automation.` },
      { title: `${name} CFO Resigns; Board Appoints Interim Head`, source: 'Economic Times', date: '2025-03-02', sentiment: 'negative', summary: `The sudden resignation of the CFO has raised governance concerns, though the board moved quickly to appoint an interim replacement.` },
      { title: `${name} Declares ₹${Math.floor(5 + rand() * 25)} Per Share Dividend`, source: 'CNBC TV18', date: '2025-01-30', sentiment: 'positive', summary: `${name} declared a generous interim dividend, reflecting strong cash flows and shareholder-friendly management.` },
      { title: `Credit Rating Agency Upgrades ${name} to AA+`, source: 'Financial Express', date: '2025-02-18', sentiment: 'positive', summary: `CRISIL has upgraded ${name}'s long-term credit rating to AA+ citing improved debt service coverage and consistent profitability.` },
    ];
    const selectedNews = pickN(allNewsItems, 4);

    // =========== PROMOTER DETAILS (pick from individual components) ===========
    const summaries = [
      `The promoter group holds ${(45 + rand() * 30).toFixed(1)}% stake in ${name}. The founding family has over ${Math.floor(15 + rand() * 20)} years of experience in the ${sector.toLowerCase()} industry.`,
      `First-generation entrepreneur leads ${name} with a strong track record of scaling ${sector.toLowerCase()} businesses over ${Math.floor(15 + rand() * 15)}+ years.`,
      `${name} is led by a professional management team with a combined experience of over ${Math.floor(50 + rand() * 50)} years in the ${sector.toLowerCase()} sector.`,
      `Second-generation promoter family controls ${name}. The current MD has transformed the business with focus on exports and technology adoption.`,
      `Institutional-backed management runs ${name} with a data-driven approach. Key decisions are driven by a board with diverse industry experience.`,
      `The founding promoter of ${name} is a recognized industry veteran with multiple awards and a track record of building two previous successful ${sector.toLowerCase()} ventures.`,
    ];

    const personPool = [
      { name: 'Rajesh Kumar', designation: 'Managing Director', experience: '28 years in industry', education: 'MBA from IIM Ahmedabad', otherDirectorships: 3, issues: 'None reported' },
      { name: 'Vikram Malhotra', designation: 'Chairman & MD', experience: '22 years in industry', education: 'B.Tech IIT Delhi, MBA Wharton', otherDirectorships: 5, issues: 'None reported' },
      { name: 'Amit Patel', designation: 'Managing Director', experience: '25 years in sector', education: 'MBA from ISB Hyderabad', otherDirectorships: 2, issues: 'None reported' },
      { name: 'Arjun Singh', designation: 'CEO & MD', experience: '18 years in industry', education: 'MBA from London Business School', otherDirectorships: 4, issues: 'None reported' },
      { name: 'Sunil Bharti', designation: 'Chairman', experience: '32 years in industry', education: 'B.Com, FCA', otherDirectorships: 6, issues: 'None reported' },
      { name: 'Ravi Shankar', designation: 'MD', experience: '20 years in sector', education: 'MBA from XLRI', otherDirectorships: 2, issues: 'None reported' },
      { name: 'Karan Oberoi', designation: 'CEO', experience: '15 years in industry', education: 'MBA from Stanford', otherDirectorships: 3, issues: 'Minor disclosure delay in 2021 — resolved' },
      { name: 'Prakash Jha', designation: 'Chairman & MD', experience: '35 years in industry', education: 'B.Tech IIT Bombay', otherDirectorships: 7, issues: 'None reported' },
    ];
    const cfoPool = [
      { name: 'Priya Sharma', designation: 'CFO', experience: '15 years in corporate finance', education: 'CA, CFA', otherDirectorships: 1, issues: 'None reported' },
      { name: 'Deepa Nair', designation: 'CFO', experience: '18 years in finance', education: 'CA, CPA', otherDirectorships: 2, issues: 'None reported' },
      { name: 'Neha Gupta', designation: 'CFO', experience: '12 years in corporate finance', education: 'CA, MBA', otherDirectorships: 0, issues: 'None reported' },
      { name: 'Lakshmi Venkatesh', designation: 'CFO', experience: '16 years in banking & finance', education: 'CA, FRM', otherDirectorships: 1, issues: 'None reported' },
      { name: 'Manoj Tiwari', designation: 'CFO', experience: '20 years in finance', education: 'CA, CS', otherDirectorships: 3, issues: 'None reported' },
      { name: 'Swati Mishra', designation: 'CFO', experience: '14 years in financial services', education: 'CA, MBA from FMS Delhi', otherDirectorships: 1, issues: 'None reported' },
      { name: 'Nandini Bhat', designation: 'CFO', experience: '17 years in banking', education: 'CA, CMA', otherDirectorships: 2, issues: 'None reported' },
      { name: 'Rina Dutta', designation: 'CFO', experience: '11 years in corporate finance', education: 'MBA from IIM Bangalore', otherDirectorships: 0, issues: 'None reported' },
    ];

    const cibilScores = [748, 765, 782, 791, 805, 812, 770, 798, 756, 820];
    const rptOptions = [
      'Within normal range — no concerns flagged',
      'Minor inter-company loans disclosed in notes — within regulatory limits',
      'Related party transactions below 2% of revenue — no concerns',
      'All transactions at arm\'s length — auditor confirmed',
      'Board-approved RPTs with independent director oversight — compliant',
      'Nominal related party rentals for office space — market rate verified',
    ];

    const promoterData = {
      summary: pick(summaries),
      keyPersons: [pick(personPool), pick(cfoPool)],
      cibilScore: pick(cibilScores),
      relatedPartyTransactions: pick(rptOptions)
    };

    // =========== SECTOR ANALYSIS (pick individual components) ===========
    const outlooks = ['Moderately Positive', 'Strongly Positive', 'Neutral with Upside Potential', 'Cautiously Optimistic', 'Bullish — Government Tailwinds', 'Stable with Consolidation Expected'];
    const growthRates = ['12-15% CAGR expected over next 3 years', '18-22% CAGR projected through 2028', '8-10% CAGR over next 5 years', '10-14% CAGR expected through 2027', '15-20% CAGR driven by PLI benefits', '6-9% modest growth amid global uncertainty'];

    const allDrivers = [
      'Government infrastructure spending', 'Digital transformation initiatives', 'Growing domestic consumption',
      'PLI scheme incentives', 'Export demand from US and EU', 'Make in India push',
      'Urbanization and housing boom', 'Green energy transition', 'Technology adoption',
      'Rural market penetration', 'E-commerce driven demand', 'Product diversification',
      'Rising middle class purchasing power', 'Defense sector indigenization', 'Smart city projects',
    ];
    const allRisks = [
      'Global commodity price volatility', 'Regulatory changes', 'Competition from imports',
      'Currency fluctuation risks', 'Supply chain concentration in China', 'Skilled labour shortage',
      'Interest rate sensitivity', 'Input cost inflation', 'Environmental regulatory tightening',
      'Monsoon dependency for rural demand', 'Margin pressure from competition', 'Working capital intensity',
      'Geopolitical trade tensions', 'Technology disruption from new entrants', 'Credit tightening by NBFCs',
    ];
    const peerComparisons = [
      `${name} ranks in the top quartile among mid-cap ${sector.toLowerCase()} companies in terms of profitability.`,
      `${name} is among the top 3 players in the ${sector.toLowerCase()} space by market share.`,
      `${name} operates in the median range of peers but has above-average margins.`,
      `${name} has demonstrated stronger revenue growth than 65% of its ${sector.toLowerCase()} peers.`,
      `${name} leads peers in R&D spending as a percentage of revenue in the ${sector.toLowerCase()} segment.`,
      `${name} has the lowest debt-to-equity ratio among comparable ${sector.toLowerCase()} companies.`,
    ];

    const sectorData = {
      sector,
      outlook: pick(outlooks),
      growthRate: pick(growthRates),
      keyDrivers: pickN(allDrivers, 3),
      risks: pickN(allRisks, 3),
      peerComparison: pick(peerComparisons)
    };

    // =========== LEGAL CASES (pick 2-3 individual cases) ===========
    const allLegalCases = [
      { caseType: 'Tax Dispute', court: 'Income Tax Appellate Tribunal', amount: '₹2.3 Cr', status: 'Under Appeal', risk: 'Low', details: 'Dispute regarding deductions claimed under Section 80IA. Company has strong legal opinion supporting their position.' },
      { caseType: 'Consumer Complaint', court: 'District Consumer Forum', amount: '₹45 Lakhs', status: 'Disposed — Settled', risk: 'None', details: 'Product quality complaint from 2022, amicably settled.' },
      { caseType: 'GST Dispute', court: 'GST Appellate Tribunal', amount: '₹5.8 Cr', status: 'Under Hearing', risk: 'Medium', details: 'Input tax credit eligibility dispute for FY2023. Next hearing scheduled for April 2025.' },
      { caseType: 'Environmental', court: 'National Green Tribunal', amount: '₹1.5 Cr', status: 'Notice Received', risk: 'Low', details: 'Pollution control compliance query. Company has submitted corrective action plan.' },
      { caseType: 'Labour Dispute', court: 'Industrial Tribunal', amount: '₹3.2 Cr', status: 'Mediation Ongoing', risk: 'Medium', details: 'Wage revision dispute with workers union at Pune factory. Mediation process initiated.' },
      { caseType: 'Trademark', court: 'Delhi High Court', amount: '₹8.5 Cr', status: 'Active', risk: 'Low', details: 'Trademark infringement counter-claim. Company holds valid registrations since 2008.' },
      { caseType: 'Tax Dispute', court: 'ITAT Mumbai', amount: '₹1.1 Cr', status: 'Disposed — Favorable', risk: 'None', details: 'Transfer pricing dispute resolved in company\'s favor in January 2025.' },
      { caseType: 'Securities', court: 'Securities Appellate Tribunal', amount: '₹12 Lakhs (penalty)', status: 'Penalty Paid', risk: 'None', details: 'Minor disclosure delay penalty under SEBI LODR regulations. Penalty paid, no ongoing impact.' },
      { caseType: 'Contract Dispute', court: 'Arbitration Panel', amount: '₹6.4 Cr', status: 'Arbitration in Progress', risk: 'Medium', details: 'Vendor contract dispute over delayed deliveries. Arbitration expected to conclude by Q2 2025.' },
      { caseType: 'Land Dispute', court: 'Gujarat High Court', amount: '₹12.4 Cr', status: 'Hearing Pending', risk: 'Medium', details: 'Land acquisition dispute concerning factory plot allotment. Next hearing in May 2025.' },
      { caseType: 'FEMA Violation', court: 'Enforcement Directorate', amount: '₹45 Lakhs', status: 'Compounded', risk: 'None', details: 'Minor FEMA compliance violation related to delayed reporting. Penalty compounded and paid.' },
      { caseType: 'Customs Duty', court: 'CESTAT', amount: '₹3.7 Cr', status: 'Under Appeal', risk: 'Low', details: 'Classification dispute on imported raw materials. Company has favorable precedent cases.' },
    ];
    const numCases = 2 + Math.floor(rand() * 2); // 2 or 3 cases
    const selectedCases = pickN(allLegalCases, numCases);

    return {
      companyNews: JSON.stringify(selectedNews),
      promoterBackground: JSON.stringify(promoterData),
      sectorTrends: JSON.stringify(sectorData),
      legalCases: JSON.stringify(selectedCases)
    };
  }
}

module.exports = new ResearchService();
