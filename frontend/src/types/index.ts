export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface Company {
  id: string;
  name: string;
  cin?: string;
  industry?: string;
  description?: string;
  documents?: Document[];
  financialData?: FinancialData;
  riskAssessment?: RiskAssessment;
  researchData?: ResearchData;
}

export interface Document {
  id: string;
  filename: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  category: string;
  status: string;
  createdAt: string;
}

export interface FinancialData {
  id: string;
  revenue: number;
  netProfit: number;
  totalAssets: number;
  totalLiabilities: number;
  currentAssets: number;
  currentLiabilities: number;
  longTermDebt: number;
  shortTermDebt: number;
  equity: number;
  cashFlow: number;
  revenueGrowth: number;
  debtToEquity?: number;
  currentRatio?: number;
  directors: string;
  shareholding: string;
  litigationMentions: string;
}

export interface RiskAssessment {
  id: string;
  overallScore: number;
  riskLevel: string;
  characterScore: number;
  characterReason: string;
  capacityScore: number;
  capacityReason: string;
  capitalScore: number;
  capitalReason: string;
  collateralScore: number;
  collateralReason: string;
  conditionsScore: number;
  conditionsReason: string;
  redFlags: RedFlag[];
}

export interface RedFlag {
  severity: 'high' | 'medium' | 'low' | 'info';
  flag: string;
}

export interface ResearchData {
  companyNews: NewsItem[];
  promoterBackground: PromoterBackground;
  sectorTrends: SectorTrends;
  legalCases: LegalCase[];
}

export interface NewsItem {
  title: string;
  source: string;
  date: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  summary: string;
}

export interface PromoterBackground {
  summary: string;
  keyPersons: { name: string; designation: string; experience: string; education: string }[];
  cibilScore: number;
}

export interface SectorTrends {
  peerComparison: string;
  sector: string;
  outlook: string;
  growthRate: string;
  keyDrivers: string[];
  risks: string[];
}

export interface LegalCase {
  caseType: string;
  court: string;
  amount: string;
  status: string;
  risk: string;
  details: string;
}

export interface CAMReport {
  id: string;
  filename: string;
  generatedAt: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: string[];
}
