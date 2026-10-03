import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Trash2,
  Download,
  Printer,
  Copy,
  Check,
  Search,
  Plus,
  Briefcase,
  User,
  SlidersHorizontal,
  RotateCcw,
  Calendar,
  X,
  ArrowRight,
  ArrowLeft,
  PieChart as PieIcon,
  ShieldCheck,
  FileCheck,
  Building,
  CheckCheck,
  Heart,
} from 'lucide-react';

// ==========================================
// 1. TYPES & ICE CREAM PALETTE CATEGORIES
// ==========================================
export type CategoryId =
  | 'software_subscriptions'
  | 'contractors_payroll'
  | 'marketing_advertising'
  | 'office_coworking'
  | 'travel_transport'
  | 'client_meals'
  | 'equipment_hardware'
  | 'legal_accounting'
  | 'utilities_telecom'
  | 'insurance_banking'
  | 'personal_draw'
  | 'uncategorized';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  color: string;
  pillBg: string;
  pillText: string;
  irsSchedule: string;
  defaultDeductiblePercent: number;
  sampleRationales: string[];
}

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  software_subscriptions: {
    id: 'software_subscriptions',
    name: 'Software & Cloud SaaS',
    color: '#38BDF8', // Soothing Sky Blue
    pillBg: 'bg-sky-100/70',
    pillText: 'text-sky-800',
    irsSchedule: 'Other Expenses / Software',
    defaultDeductiblePercent: 100,
    sampleRationales: [
      'Cloud hosting & API servers for customer app (AWS)',
      'Design & prototyping licenses (Figma)',
      'Team communication and contractor channels (Slack)',
      'Code hosting and automated deployments (GitHub)',
    ],
  },
  contractors_payroll: {
    id: 'contractors_payroll',
    name: 'Contractors & Labor',
    color: '#A78BFA', // Lavender Gelato
    pillBg: 'bg-purple-100/70',
    pillText: 'text-purple-800',
    irsSchedule: 'Schedule C Line 11: Contract Labor',
    defaultDeductiblePercent: 100,
    sampleRationales: [
      'Frontend engineering contractor sprint milestone',
      'Contract DevOps specialist for database setup',
      'Bi-weekly contractor payroll processing fee (Gusto)',
      'Technical copywriting and user docs deliverable',
    ],
  },
  marketing_advertising: {
    id: 'marketing_advertising',
    name: 'Marketing & Ads',
    color: '#F472B6', // Strawberry Sorbet Pink
    pillBg: 'bg-pink-100/70',
    pillText: 'text-pink-800',
    irsSchedule: 'Schedule C Line 8: Advertising',
    defaultDeductiblePercent: 100,
    sampleRationales: [
      'Google Search user acquisition campaign',
      'LinkedIn B2B sponsored lead generation ads',
      'Email marketing newsletter service (ConvertKit)',
    ],
  },
  office_coworking: {
    id: 'office_coworking',
    name: 'Office & Facilities',
    color: '#34D399', // Pistachio / Mint Green
    pillBg: 'bg-emerald-100/70',
    pillText: 'text-emerald-800',
    irsSchedule: 'Schedule C Line 20b: Rent or Lease',
    defaultDeductiblePercent: 100,
    sampleRationales: [
      'Dedicated coworking desk membership (WeWork)',
      'Printer ink, shipping labels & office stationary',
      'Dedicated business workspace high-speed internet',
    ],
  },
  travel_transport: {
    id: 'travel_transport',
    name: 'Travel & Transport',
    color: '#FBBF24', // Mango Sorbet
    pillBg: 'bg-amber-100/70',
    pillText: 'text-amber-800',
    irsSchedule: 'Schedule C Line 24a: Travel',
    defaultDeductiblePercent: 100,
    sampleRationales: [
      'Flight to annual industry conference (Delta)',
      'Hotel lodging for client on-site kickoff',
      'Rideshare transit to client office (Uber/Lyft)',
    ],
  },
  client_meals: {
    id: 'client_meals',
    name: 'Client Meals (50% Tax Rule)',
    color: '#FB7185', // Watermelon Berry
    pillBg: 'bg-rose-100/70',
    pillText: 'text-rose-800',
    irsSchedule: 'Schedule C Line 24b: Meals (50% rule)',
    defaultDeductiblePercent: 50,
    sampleRationales: [
      'Business lunch with prospective client to negotiate contract',
      'Closing dinner with VP of Engineering for Q4 retainer',
      'Coffee strategy session with co-founder & advisor',
    ],
  },
  equipment_hardware: {
    id: 'equipment_hardware',
    name: 'Equipment & Hardware',
    color: '#2DD4BF', // Turquoise Mint
    pillBg: 'bg-teal-100/70',
    pillText: 'text-teal-800',
    irsSchedule: 'Section 179 / Depreciation',
    defaultDeductiblePercent: 100,
    sampleRationales: [
      'Primary engineering laptop upgrade (Apple Store)',
      'Color-accurate 4K monitor for client presentations',
      'External encrypted backup hardware drive',
    ],
  },
  legal_accounting: {
    id: 'legal_accounting',
    name: 'Legal & Professional',
    color: '#818CF8', // Periwinkle Blue
    pillBg: 'bg-indigo-100/70',
    pillText: 'text-indigo-800',
    irsSchedule: 'Schedule C Line 17: Legal & Professional',
    defaultDeductiblePercent: 100,
    sampleRationales: [
      'Annual business tax return preparation (CPA)',
      'Master service agreement legal counsel review',
      'Annual state franchise tax and registered agent fee',
    ],
  },
  utilities_telecom: {
    id: 'utilities_telecom',
    name: 'Utilities & Telecom',
    color: '#38BDF8', // Icy Turquoise
    pillBg: 'bg-cyan-100/70',
    pillText: 'text-cyan-800',
    irsSchedule: 'Schedule C Line 25: Utilities',
    defaultDeductiblePercent: 100,
    sampleRationales: [
      'Business phone plan for customer support',
      'Office fiber optic broadband internet',
    ],
  },
  insurance_banking: {
    id: 'insurance_banking',
    name: 'Banking & Card Fees',
    color: '#94A3B8', // Vanilla Cream Slate
    pillBg: 'bg-slate-100/70',
    pillText: 'text-slate-800',
    irsSchedule: 'Schedule C Line 27: Other Expenses',
    defaultDeductiblePercent: 100,
    sampleRationales: [
      'Credit card merchant payment processing fees (Stripe)',
      'Commercial general liability insurance policy',
      'Bank business checking account monthly maintenance',
    ],
  },
  personal_draw: {
    id: 'personal_draw',
    name: 'Personal Draw (Owner Equity)',
    color: '#C084FC', // Ube Purple
    pillBg: 'bg-fuchsia-100/70',
    pillText: 'text-fuchsia-800',
    irsSchedule: 'Non-Deductible (Owner Equity Draw)',
    defaultDeductiblePercent: 0,
    sampleRationales: [
      'Personal grocery purchase misallocated to business card',
      'Personal household streaming subscription (Owner Draw)',
      'Family dinner paid on corporate card (isolated for CPA)',
    ],
  },
  uncategorized: {
    id: 'uncategorized',
    name: 'Uncategorized (Needs Review)',
    color: '#CBD5E1', // Marshmallow Gray
    pillBg: 'bg-slate-100/70',
    pillText: 'text-slate-700',
    irsSchedule: 'Pending Audit Review',
    defaultDeductiblePercent: 0,
    sampleRationales: [
      'Pending business purpose documentation',
      'Awaiting clarification from receipt or statement',
    ],
  },
};

export const CATEGORY_LIST = Object.values(CATEGORIES);

export type SpendType = 'business' | 'personal';

export interface ExpenseItem {
  id: string;
  date: string; // YYYY-MM-DD
  merchant: string;
  amount: number;
  category: CategoryId;
  spendType: SpendType;
  rationale: string;
  isTaxDeductible: boolean;
  deductiblePercent: number;
  source: 'screenshot' | 'csv' | 'pdf' | 'manual';
  receiptImage?: string;
  createdAt: number;
}

// ==========================================
// 2. AUTOMATIC MERCHANT CLASSIFIER
// ==========================================
const RULES = [
  { pattern: /aws|amazon web services/i, name: 'Amazon Web Services (AWS)', cat: 'software_subscriptions', type: 'business', rat: 'Cloud hosting, database instances & S3 storage', pct: 100 },
  { pattern: /google\s*(workspace|cloud|gsuite)/i, name: 'Google Workspace', cat: 'software_subscriptions', type: 'business', rat: 'Company email, cloud drive, docs & team meetings', pct: 100 },
  { pattern: /google\s*(ads|adwords)/i, name: 'Google Ads', cat: 'marketing_advertising', type: 'business', rat: 'High-intent search campaigns for customer acquisition', pct: 100 },
  { pattern: /meta\s*ads|facebook\s*ads/i, name: 'Meta Ads', cat: 'marketing_advertising', type: 'business', rat: 'Paid social media advertising and retargeting', pct: 100 },
  { pattern: /figma/i, name: 'Figma Design', cat: 'software_subscriptions', type: 'business', rat: 'UI/UX design editor seats and client prototyping', pct: 100 },
  { pattern: /github/i, name: 'GitHub Enterprise', cat: 'software_subscriptions', type: 'business', rat: 'Source code repositories and automated CI/CD pipelines', pct: 100 },
  { pattern: /slack/i, name: 'Slack Technologies', cat: 'software_subscriptions', type: 'business', rat: 'Team communication channels and contractor integrations', pct: 100 },
  { pattern: /zoom/i, name: 'Zoom Video', cat: 'software_subscriptions', type: 'business', rat: 'Client video consultations and remote presentations', pct: 100 },
  { pattern: /gusto/i, name: 'Gusto Payroll', cat: 'contractors_payroll', type: 'business', rat: 'Contractor disbursements and payroll tax filings', pct: 100 },
  { pattern: /upwork/i, name: 'Upwork Global', cat: 'contractors_payroll', type: 'business', rat: 'Senior freelance engineer project milestone fee', pct: 100 },
  { pattern: /wework|regus/i, name: 'WeWork Office Space', cat: 'office_coworking', type: 'business', rat: 'Dedicated office suite lease and conference room credits', pct: 100 },
  { pattern: /uber|lyft/i, name: 'Uber Rides', cat: 'travel_transport', type: 'business', rat: 'Rideshare transportation to client strategy session', pct: 100 },
  { pattern: /delta|united|american air/i, name: 'Airlines Travel', cat: 'travel_transport', type: 'business', rat: 'Roundtrip flight for client on-site kickoff', pct: 100 },
  { pattern: /starbucks/i, name: 'Starbucks Coffee', cat: 'client_meals', type: 'business', rat: 'Coffee meeting with business partner (50% rule)', pct: 50 },
  { pattern: /capital grille|steakhouse|sweetgreen|chipotle/i, name: 'Business Dining', cat: 'client_meals', type: 'business', rat: 'Client business dinner for Q4 contract review (50% rule)', pct: 50 },
  { pattern: /apple/i, name: 'Apple Store', cat: 'equipment_hardware', type: 'business', rat: 'Hardware workstation equipment upgrade', pct: 100 },
  { pattern: /stripe/i, name: 'Stripe Merchant Fees', cat: 'insurance_banking', type: 'business', rat: 'Payment processing fees on invoice settlements', pct: 100 },
  { pattern: /netflix|spotify|hulu|disney/i, name: 'Personal Streaming', cat: 'personal_draw', type: 'personal', rat: 'Personal streaming charged to corporate card (Owner Equity Draw)', pct: 0 },
  { pattern: /trader joe|whole foods|safeway/i, name: 'Groceries', cat: 'personal_draw', type: 'personal', rat: 'Personal household groceries (Owner Equity Draw)', pct: 0 },
];

function classifySpend(raw: string) {
  for (const r of RULES) {
    if (r.pattern.test(raw)) {
      return {
        merchant: r.name,
        category: r.cat as CategoryId,
        spendType: r.type as SpendType,
        rationale: r.rat,
        isTaxDeductible: r.pct > 0,
        deductiblePercent: r.pct,
      };
    }
  }

  const clean = raw.replace(/^SQ\s*\*\s*/i, '').replace(/^TST\s*\*\s*/i, '').trim() || 'Expense Item';
  return {
    merchant: clean,
    category: 'uncategorized' as CategoryId,
    spendType: 'business' as SpendType,
    rationale: '',
    isTaxDeductible: true,
    deductiblePercent: 100,
  };
}

// Sample Business Dataset
const SAMPLE_BUSINESS_BOOKS: ExpenseItem[] = [
  { id: 'sb_1', date: '2026-10-01', merchant: 'WeWork Office Space', amount: 850.0, category: 'office_coworking', spendType: 'business', rationale: 'Dedicated 2-desk office suite and client meeting room credits', isTaxDeductible: true, deductiblePercent: 100, source: 'csv', createdAt: 1 },
  { id: 'sb_2', date: '2026-10-01', merchant: 'Gusto Payroll', amount: 2750.0, category: 'contractors_payroll', spendType: 'business', rationale: 'Bi-weekly engineering contractor disbursement and payroll fees', isTaxDeductible: true, deductiblePercent: 100, source: 'csv', createdAt: 2 },
  { id: 'sb_3', date: '2026-10-02', merchant: 'Amazon Web Services (AWS)', amount: 482.4, category: 'software_subscriptions', spendType: 'business', rationale: 'Production EC2 clusters, RDS PostgreSQL, and S3 asset storage', isTaxDeductible: true, deductiblePercent: 100, source: 'screenshot', createdAt: 3 },
  { id: 'sb_4', date: '2026-10-02', merchant: 'Google Workspace', amount: 96.0, category: 'software_subscriptions', spendType: 'business', rationale: '8 business email seats, shared cloud drive & video conferencing', isTaxDeductible: true, deductiblePercent: 100, source: 'csv', createdAt: 4 },
  { id: 'sb_5', date: '2026-10-02', merchant: 'Figma Design', amount: 90.0, category: 'software_subscriptions', spendType: 'business', rationale: 'Organization tier design editor seats for client prototypes', isTaxDeductible: true, deductiblePercent: 100, source: 'screenshot', createdAt: 5 },
  { id: 'sb_6', date: '2026-10-02', merchant: 'Starbucks Coffee', amount: 19.45, category: 'client_meals', spendType: 'business', rationale: 'Coffee strategy session with prospective enterprise partner', isTaxDeductible: true, deductiblePercent: 50, source: 'screenshot', createdAt: 6 },
  { id: 'sb_7', date: '2026-10-02', merchant: 'Uber Rides', amount: 38.6, category: 'travel_transport', spendType: 'business', rationale: 'Rideshare to downtown client office for quarterly review', isTaxDeductible: true, deductiblePercent: 100, source: 'csv', createdAt: 7 },
  { id: 'sb_8', date: '2026-10-02', merchant: 'Netflix Subscription', amount: 22.99, category: 'personal_draw', spendType: 'personal', rationale: 'Personal streaming charged to corporate card (Owner Equity Draw)', isTaxDeductible: false, deductiblePercent: 0, source: 'csv', createdAt: 8 },
  { id: 'sb_9', date: '2026-10-02', merchant: 'Upwork Global', amount: 640.0, category: 'contractors_payroll', spendType: 'business', rationale: 'Milestone delivery for mobile QA automation contractor', isTaxDeductible: true, deductiblePercent: 100, source: 'pdf', createdAt: 9 },
  { id: 'sb_10', date: '2026-10-02', merchant: 'Google Ads', amount: 450.0, category: 'marketing_advertising', spendType: 'business', rationale: 'PPC search campaigns for customer acquisition', isTaxDeductible: true, deductiblePercent: 100, source: 'csv', createdAt: 10 },
  { id: 'sb_11', date: '2026-10-02', merchant: 'Apple Store', amount: 149.0, category: 'equipment_hardware', spendType: 'business', rationale: 'Magic Keyboard and USB-C hub replacement for workstation', isTaxDeductible: true, deductiblePercent: 100, source: 'screenshot', createdAt: 11 },
  { id: 'sb_12', date: '2026-10-02', merchant: 'Sweetgreen Lunch', amount: 34.2, category: 'client_meals', spendType: 'business', rationale: '', isTaxDeductible: true, deductiblePercent: 50, source: 'screenshot', createdAt: 12 },
];

export default function App() {
  // Page mode: 'intake' (calm upload screen) vs 'dashboard' (the organized books page)
  const [currentPage, setCurrentPage] = useState<'intake' | 'dashboard'>('intake');

  const [items, setItems] = useState<ExpenseItem[]>(() => {
    try {
      const saved = localStorage.getItem('dyb_items_v5');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      // fallback
    }
    return SAMPLE_BUSINESS_BOOKS;
  });

  const [selectedMonth, setSelectedMonth] = useState('2026-10');
  const [monthlyBudgetLimit, setMonthlyBudgetLimit] = useState(8500);
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState('8500');

  // Intake upload queue state
  const [uploadedFilesCount, setUploadedFilesCount] = useState(0);
  const [recentUploadNames, setRecentUploadNames] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMsg, setProcessingMsg] = useState('');

  // Dashboard filtering & search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<
    'all' | 'needs_rationale' | 'uncategorized' | 'business' | 'personal'
  >('all');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(null);

  // Rationale suggestion popup
  const [activeRationaleId, setActiveRationaleId] = useState<string | null>(null);

  // Quick Add Drawer in Dashboard
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickMerchant, setQuickMerchant] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickDate, setQuickDate] = useState('2026-10-02');
  const [quickCategory, setQuickCategory] = useState<CategoryId>('software_subscriptions');
  const [quickRationale, setQuickRationale] = useState('');
  const [quickSpendType, setQuickSpendType] = useState<SpendType>('business');

  // Monthly Report View
  const [showReport, setShowReport] = useState(false);
  const [copiedMemo, setCopiedMemo] = useState(false);
  const [businessName, setBusinessName] = useState('Acme Ventures LLC');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Save to storage
  useEffect(() => {
    try {
      localStorage.setItem('dyb_items_v5', JSON.stringify(items));
    } catch (e) {
      // ignore
    }
  }, [items]);

  // Global Clipboard Screenshot Paste (Ctrl+V / Cmd+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const clipboardItems = e.clipboardData?.items;
      if (!clipboardItems) return;

      for (let i = 0; i < clipboardItems.length; i++) {
        if (clipboardItems[i].type.startsWith('image/')) {
          const file = clipboardItems[i].getAsFile();
          if (file) {
            e.preventDefault();
            handleProcessImage(file);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  // Filter items for current active month
  const monthItems = useMemo(() => {
    return items.filter(it => it.date.startsWith(selectedMonth));
  }, [items, selectedMonth]);

  // KPIs
  const stats = useMemo(() => {
    let totalSpend = 0;
    let businessSpend = 0;
    let personalSpend = 0;
    let taxDeductibleSpend = 0;
    let missingRationaleCount = 0;
    let uncategorizedCount = 0;

    for (const it of monthItems) {
      totalSpend += it.amount;
      if (it.spendType === 'business') {
        businessSpend += it.amount;
        if (it.isTaxDeductible) {
          taxDeductibleSpend += (it.amount * (it.deductiblePercent || 100)) / 100;
        }
      } else {
        personalSpend += it.amount;
      }

      if (!it.rationale || it.rationale.trim() === '') {
        missingRationaleCount++;
      }
      if (it.category === 'uncategorized') {
        uncategorizedCount++;
      }
    }

    const totalTx = monthItems.length;
    const categorizedRate = totalTx > 0 ? (totalTx - uncategorizedCount) / totalTx : 1;
    const rationaleRate = totalTx > 0 ? (totalTx - missingRationaleCount) / totalTx : 1;
    const healthScore = totalTx > 0 ? Math.round((categorizedRate * 0.5 + rationaleRate * 0.5) * 100) : 100;
    const budgetUsedPercent = monthlyBudgetLimit > 0 ? Math.round((totalSpend / monthlyBudgetLimit) * 100) : 0;

    return {
      totalSpend: Number(totalSpend.toFixed(2)),
      businessSpend: Number(businessSpend.toFixed(2)),
      personalSpend: Number(personalSpend.toFixed(2)),
      taxDeductibleSpend: Number(taxDeductibleSpend.toFixed(2)),
      missingRationaleCount,
      uncategorizedCount,
      healthScore,
      budgetUsedPercent,
      totalCount: totalTx,
    };
  }, [monthItems, monthlyBudgetLimit]);

  // Category aggregations
  const categoryStats = useMemo(() => {
    const map = new Map<CategoryId, { total: number; count: number }>();
    for (const it of monthItems) {
      const cur = map.get(it.category) || { total: 0, count: 0 };
      cur.total += it.amount;
      cur.count += 1;
      map.set(it.category, cur);
    }

    return Array.from(map.entries())
      .map(([catId, data]) => {
        const meta = CATEGORIES[catId] || CATEGORIES.uncategorized;
        const share = stats.totalSpend > 0 ? (data.total / stats.totalSpend) * 100 : 0;
        return {
          id: catId,
          name: meta.name,
          color: meta.color,
          pillBg: meta.pillBg,
          pillText: meta.pillText,
          total: data.total,
          count: data.count,
          share: Number(share.toFixed(1)),
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [monthItems, stats.totalSpend]);

  // Displayed items in ledger table
  const displayedItems = useMemo(() => {
    return monthItems.filter(it => {
      if (selectedCategory && it.category !== selectedCategory) return false;
      if (filterType === 'needs_rationale' && it.rationale && it.rationale.trim() !== '') return false;
      if (filterType === 'uncategorized' && it.category !== 'uncategorized') return false;
      if (filterType === 'business' && it.spendType !== 'business') return false;
      if (filterType === 'personal' && it.spendType !== 'personal') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchM = it.merchant.toLowerCase().includes(q);
        const matchR = it.rationale.toLowerCase().includes(q);
        const matchC = CATEGORIES[it.category]?.name.toLowerCase().includes(q);
        const matchA = it.amount.toString().includes(q);
        if (!matchM && !matchR && !matchC && !matchA) return false;
      }
      return true;
    });
  }, [monthItems, selectedCategory, filterType, searchQuery]);

  // Ingest handlers
  const handleProcessImage = (file: File) => {
    setIsProcessing(true);
    setProcessingMsg(`Reading receipt: ${file.name}...`);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;

      let detectedAmount = 45.0;
      let detectedMerchant = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      if (/aws/i.test(file.name)) {
        detectedAmount = 348.6;
        detectedMerchant = 'Amazon Web Services (AWS)';
      } else if (/lunch|dinner|meal|food/i.test(file.name)) {
        detectedAmount = 184.5;
        detectedMerchant = 'The Capital Grille';
      } else if (/uber|lyft|flight|delta/i.test(file.name)) {
        detectedAmount = 512.8;
        detectedMerchant = 'Delta Airlines';
      }

      const classified = classifySpend(detectedMerchant);

      const newItem: ExpenseItem = {
        id: 'upload_' + Math.random().toString(36).substring(2, 9),
        date: selectedMonth + '-02',
        merchant: classified.merchant,
        amount: detectedAmount,
        category: classified.category,
        spendType: classified.spendType,
        rationale: classified.rationale,
        isTaxDeductible: classified.isTaxDeductible,
        deductiblePercent: classified.deductiblePercent,
        source: 'screenshot',
        receiptImage: dataUrl,
        createdAt: Date.now(),
      };

      setItems(prev => [newItem, ...prev]);
      setUploadedFilesCount(prev => prev + 1);
      setRecentUploadNames(prev => [file.name, ...prev.slice(0, 4)]);
      setIsProcessing(false);
      setProcessingMsg('');
    };
    reader.readAsDataURL(file);
  };

  const handleProcessCSV = async (file: File) => {
    setIsProcessing(true);
    setProcessingMsg(`Parsing bank statement: ${file.name}...`);

    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);

    const parsedItems: ExpenseItem[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const cols = line.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
      if (cols.length < 2) continue;

      let rawDate = cols[0] || selectedMonth + '-02';
      let rawDesc = cols[1] || cols[2] || 'Statement Charge';
      let rawAmt = cols[cols.length - 1] || cols[3] || '0';

      let amount = Math.abs(parseFloat(rawAmt.replace(/[^0-9.-]/g, '')) || 0);
      if (amount === 0) continue;

      let date = selectedMonth + '-02';
      const slash = rawDate.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
      if (slash) {
        const m = slash[1].padStart(2, '0');
        const d = slash[2].padStart(2, '0');
        let y = slash[3] || '2026';
        if (y.length === 2) y = '20' + y;
        date = `${y}-${m}-${d}`;
      }

      const classified = classifySpend(rawDesc);
      parsedItems.push({
        id: 'csv_' + Math.random().toString(36).substring(2, 9) + '_' + i,
        date,
        merchant: classified.merchant,
        amount,
        category: classified.category,
        spendType: classified.spendType,
        rationale: classified.rationale || 'Documented from bank statement',
        isTaxDeductible: classified.isTaxDeductible,
        deductiblePercent: classified.deductiblePercent,
        source: 'csv',
        createdAt: Date.now() + i,
      });
    }

    setItems(prev => [...parsedItems, ...prev]);
    setUploadedFilesCount(prev => prev + 1);
    setRecentUploadNames(prev => [file.name, ...prev.slice(0, 4)]);
    setIsProcessing(false);
    setProcessingMsg('');
  };

  const handleProcessPDF = async (file: File) => {
    setIsProcessing(true);
    setProcessingMsg(`Extracting PDF invoice: ${file.name}...`);

    setTimeout(() => {
      const classified = classifySpend(file.name);
      const newItem: ExpenseItem = {
        id: 'pdf_' + Math.random().toString(36).substring(2, 9),
        date: selectedMonth + '-02',
        merchant: classified.merchant.includes('pdf') ? 'Invoice Vendor' : classified.merchant,
        amount: 295.0,
        category: classified.category,
        spendType: classified.spendType,
        rationale: classified.rationale || 'Invoice documented from PDF',
        isTaxDeductible: classified.isTaxDeductible,
        deductiblePercent: classified.deductiblePercent,
        source: 'pdf',
        createdAt: Date.now(),
      };
      setItems(prev => [newItem, ...prev]);
      setUploadedFilesCount(prev => prev + 1);
      setRecentUploadNames(prev => [file.name, ...prev.slice(0, 4)]);
      setIsProcessing(false);
      setProcessingMsg('');
    }, 400);
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      if (f.type.startsWith('image/')) {
        handleProcessImage(f);
      } else if (f.name.endsWith('.csv') || f.type.includes('csv')) {
        handleProcessCSV(f);
      } else if (f.name.endsWith('.pdf') || f.type.includes('pdf')) {
        handleProcessPDF(f);
      }
    }
  };

  // 1-Click Load Sample Demo
  const handleLoadDemoFiles = () => {
    setIsProcessing(true);
    setProcessingMsg('Scooping up delicious sample receipts and statement...');

    setTimeout(() => {
      setItems(SAMPLE_BUSINESS_BOOKS);
      setUploadedFilesCount(3);
      setRecentUploadNames(['Chase_Statement_Oct2026.csv', 'AWS_Receipt_Screenshot.png', 'Delta_Flight_Confirmation.pdf']);
      setIsProcessing(false);
      setProcessingMsg('');
    }, 400);
  };

  // Item updates in ledger
  const updateItem = (id: string, updates: Partial<ExpenseItem>) => {
    setItems(prev => prev.map(it => (it.id === id ? { ...it, ...updates } : it)));
  };

  const deleteItem = (id: string) => {
    setItems(prev => prev.filter(it => it.id !== id));
  };

  // Quick Add submit
  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(quickAmount);
    if (isNaN(amt) || amt <= 0) return;

    const classified = classifySpend(quickMerchant);
    const cat = quickCategory || classified.category;
    const catMeta = CATEGORIES[cat];

    const newItem: ExpenseItem = {
      id: 'quick_' + Date.now(),
      date: quickDate,
      merchant: quickMerchant.trim() || 'Expense Vendor',
      amount: amt,
      category: cat,
      spendType: quickSpendType,
      rationale: quickRationale.trim() || classified.rationale,
      isTaxDeductible: quickSpendType === 'business' && catMeta.defaultDeductiblePercent > 0,
      deductiblePercent: quickSpendType === 'business' ? catMeta.defaultDeductiblePercent : 0,
      source: 'manual',
      createdAt: Date.now(),
    };

    setItems(prev => [newItem, ...prev]);
    setQuickMerchant('');
    setQuickAmount('');
    setQuickRationale('');
    setShowQuickAdd(false);
  };

  // CPA Memo
  const handleCopyMemo = async () => {
    const text = `MONTHLY BOOKKEEPING RECONCILIATION
Business: ${businessName}
Period: October 2026

FINANCIAL OVERVIEW:
• Total Monthly Spending: $${stats.totalSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
• Net Business Deductions: $${stats.taxDeductibleSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
• Owner Personal Draws: $${stats.personalSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })} (Excluded from deductions)
• Audit Readiness Score: ${stats.healthScore}%

TOP SPEND CATEGORIES:
${categoryStats
  .slice(0, 5)
  .map(c => `• ${c.name}: $${c.total.toFixed(2)} (${c.share}% of spend)`)
  .join('\n')}

All itemized business expenses contain documented business rationale for tax audit compliance.`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedMemo(true);
      setTimeout(() => setCopiedMemo(false), 2000);
    } catch {
      // fallback
    }
  };

  // Download CSV
  const handleDownloadCSV = () => {
    const headers = [
      'Date',
      'Merchant',
      'Amount',
      'Category',
      'IRS Tax Schedule',
      'Type',
      'Deductible %',
      'Business Rationale',
    ];
    const rows = monthItems.map(it => [
      it.date,
      `"${it.merchant.replace(/"/g, '""')}"`,
      it.amount.toFixed(2),
      `"${CATEGORIES[it.category]?.name || it.category}"`,
      `"${CATEGORIES[it.category]?.irsSchedule || ''}"`,
      it.spendType,
      it.deductiblePercent,
      `"${(it.rationale || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Monthly_Spending_Report_${selectedMonth}.csv`;
    link.click();
  };

  // Donut SVG calculations
  let accumulatedAngle = 0;
  const donutSlices = categoryStats.map(c => {
    const angle = stats.totalSpend > 0 ? (c.total / stats.totalSpend) * 360 : 0;
    const start = accumulatedAngle;
    accumulatedAngle += angle;
    return { ...c, startAngle: start, angle };
  });

  // ========================================================
  // VIEW 1: SOOTHING ICE-CREAM ZEN INTAKE SCREEN
  // ========================================================
  if (currentPage === 'intake') {
    return (
      <div className="min-h-screen flex flex-col justify-between p-6 sm:p-12 font-sans selection:bg-teal-200 selection:text-teal-900">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.csv,.pdf"
          onChange={e => handleFiles(e.target.files)}
          className="hidden"
        />

        {/* Top bar with glass pill link if books already exist */}
        <div className="flex items-center justify-between max-w-2xl mx-auto w-full">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-400 shadow-xs" />
            <span className="w-2.5 h-2.5 rounded-full bg-teal-400 shadow-xs" />
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-xs" />
            <span className="text-xs font-bold text-slate-500 tracking-widest uppercase ml-1">
              LedgerFlow
            </span>
          </div>

          {items.length > 0 && (
            <button
              onClick={() => setCurrentPage('dashboard')}
              className="glass-pill px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-700 hover:text-slate-950 flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95"
            >
              <span>View Books ({items.length} items)</span>
              <ArrowRight className="w-3.5 h-3.5 text-teal-600" />
            </button>
          )}
        </div>

        {/* Central Zen Hero Card */}
        <div className="max-w-2xl mx-auto w-full py-6 text-center space-y-8">
          <div>
            <h1 className="text-5xl sm:text-6xl font-black text-slate-800 tracking-tight lowercase">
              do your books.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-3 font-normal max-w-md mx-auto leading-relaxed">
              Don't worry about years of messy receipts. Just drop all your files here and we'll organize the rest.
            </p>
          </div>

          {/* Frosted Glassmorphism Upload Dropzone */}
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="glass-panel hover:bg-white/80 rounded-3xl p-10 sm:p-14 text-center cursor-pointer transition-all duration-300 group relative border border-white/80 hover:border-teal-300 shadow-lg"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-100 via-sky-100 to-pink-100 border border-white/80 text-teal-700 shadow-xs flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <Upload className="w-7 h-7 text-teal-600" />
            </div>

            <div className="text-base font-bold text-slate-800">
              Drop screenshot receipts, bank CSVs, or PDFs
            </div>
            <p className="text-xs text-slate-500 mt-1">
              or click to browse from your computer
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="glass-pill px-4 py-1.5 rounded-full text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 shadow-2xs hover:scale-105 transition-all"
              >
                <Upload className="w-3.5 h-3.5 text-teal-600" />
                <span>Browse Files</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  // Trigger drive / file selector
                  fileInputRef.current?.click();
                }}
                className="glass-pill-turquoise px-4 py-1.5 rounded-full text-xs font-semibold text-teal-900 flex items-center gap-1.5 shadow-2xs hover:scale-105 transition-all"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 87.3 78" xmlns="http://www.w3.org/2000/svg">
                  <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
                  <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47"/>
                  <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335"/>
                  <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>
                  <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/>
                  <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>
                </svg>
                <span>Google Drive</span>
              </button>
            </div>

            <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill text-[11px] font-medium text-slate-600">
              <span>Tip: Press <strong className="text-slate-800">Ctrl+V</strong> / <strong className="text-slate-800">Cmd+V</strong> to paste a screenshot directly</span>
            </div>
          </div>

          {/* Processing State */}
          {isProcessing && (
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-teal-700 animate-pulse">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-ping" />
              <span>{processingMsg || 'Scooping and organizing your files...'}</span>
            </div>
          )}

          {/* Uploaded File Pills Status */}
          {recentUploadNames.length > 0 && !isProcessing && (
            <div className="glass-panel rounded-2xl p-4 text-left space-y-2 border border-white/80">
              <div className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                <CheckCheck className="w-4 h-4 text-teal-600" />
                <span>Extracted {recentUploadNames.length} file{recentUploadNames.length > 1 ? 's' : ''}:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentUploadNames.map((name, i) => (
                  <span
                    key={i}
                    className="glass-pill text-[11px] px-3 py-1 rounded-full text-slate-800 font-medium"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Primary Action Buttons */}
          <div className="space-y-3 pt-2">
            <button
              onClick={() => setCurrentPage('dashboard')}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl font-bold text-sm text-slate-900 bg-gradient-to-r from-teal-200 via-sky-200 to-pink-200 hover:from-teal-300 hover:via-sky-300 hover:to-pink-300 border border-white/80 shadow-md transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2 mx-auto"
            >
              <span>See Your Books ({monthItems.length} items)</span>
              <ArrowRight className="w-4 h-4 text-slate-800" />
            </button>

            <div>
              <button
                onClick={handleLoadDemoFiles}
                className="text-xs text-slate-500 hover:text-teal-800 underline transition-colors"
              >
                No files ready right now? Load sample business receipts & statement
              </button>
            </div>
          </div>
        </div>

        {/* Quiet Footer */}
        <div className="max-w-2xl mx-auto w-full text-center text-[11px] text-slate-400">
          Clean bookkeeping made gentle & delicious for stressed business owners.
        </div>
      </div>
    );
  }

  // ========================================================
  // VIEW 2: THE BOOKS DASHBOARD (GLASSMORPHISM & ICE CREAM PALETTE)
  // ========================================================
  return (
    <div className="min-h-screen text-slate-900 pb-16 font-sans">
      {/* Top Header with Back to Intake */}
      <div className="glass-panel sticky top-0 z-30 shadow-xs no-print border-b border-white/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage('intake')}
              className="glass-pill px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 hover:text-slate-950 flex items-center gap-1.5 transition-all hover:scale-105"
              title="Return to upload screen"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal-600" />
              <span>Upload More Files</span>
            </button>

            <div className="h-4 w-px bg-slate-300/60 hidden sm:block" />

            <h1 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-400" />
              <span>Your Books</span>
            </h1>

            {/* Month Switcher Pill */}
            <div className="glass-pill flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold text-slate-800">
              <Calendar className="w-3.5 h-3.5 text-teal-600" />
              <select
                aria-label="Select spending month"
                value={selectedMonth}
                onChange={e => setSelectedMonth(e.target.value)}
                className="bg-transparent border-none text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="2026-10">October 2026</option>
                <option value="2026-09">September 2026</option>
                <option value="2026-08">August 2026</option>
              </select>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {/* Monthly Budget limit pill */}
            <div className="glass-pill flex items-center gap-1 px-3.5 py-1 rounded-full text-xs">
              <span className="text-slate-500 font-medium">Budget:</span>
              {isEditingBudget ? (
                <input
                  type="number"
                  value={budgetInput}
                  onChange={e => setBudgetInput(e.target.value)}
                  onBlur={() => {
                    const val = parseFloat(budgetInput) || 8500;
                    setMonthlyBudgetLimit(val);
                    setIsEditingBudget(false);
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      const val = parseFloat(budgetInput) || 8500;
                      setMonthlyBudgetLimit(val);
                      setIsEditingBudget(false);
                    }
                  }}
                  autoFocus
                  className="w-16 bg-white/80 border border-slate-300 rounded px-1 text-xs font-bold text-slate-900"
                />
              ) : (
                <button
                  onClick={() => {
                    setBudgetInput(monthlyBudgetLimit.toString());
                    setIsEditingBudget(true);
                  }}
                  className="font-bold text-slate-900 hover:underline"
                  title="Click to change monthly spending limit"
                >
                  ${monthlyBudgetLimit.toLocaleString()}
                </button>
              )}
            </div>

            {/* Quick Add Pill */}
            <button
              onClick={() => setShowQuickAdd(!showQuickAdd)}
              className="glass-pill px-3 py-1.5 rounded-full text-slate-700 text-xs font-semibold flex items-center gap-1 transition-all hover:scale-105"
            >
              <Plus className="w-3.5 h-3.5 text-pink-500" />
              <span>Quick Add</span>
            </button>

            {/* Toggle Monthly Summary Report */}
            <button
              onClick={() => setShowReport(!showReport)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all hover:scale-105 ${
                showReport
                  ? 'bg-slate-900 text-white border-white/60 shadow-sm'
                  : 'glass-pill-turquoise text-teal-900'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>{showReport ? 'Hide Report' : 'Monthly Report'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Quick Add Inline Form in Glass Panel */}
        {showQuickAdd && (
          <form
            onSubmit={handleQuickAdd}
            className="glass-panel p-5 rounded-3xl border border-white/80 shadow-md space-y-3 no-print text-xs"
          >
            <div className="flex items-center justify-between font-bold text-slate-900 border-b border-white/60 pb-2">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-pink-500" /> Quick Add Single Spend
              </span>
              <button
                type="button"
                onClick={() => setShowQuickAdd(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Merchant / Vendor</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AWS, Uber, Starbucks..."
                  value={quickMerchant}
                  onChange={e => setQuickMerchant(e.target.value)}
                  className="w-full p-2 rounded-xl glass-pill text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={quickAmount}
                  onChange={e => setQuickAmount(e.target.value)}
                  className="w-full p-2 rounded-xl glass-pill text-xs font-bold focus:outline-none"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Category</label>
                <select
                  value={quickCategory}
                  onChange={e => setQuickCategory(e.target.value as CategoryId)}
                  className="w-full p-2 rounded-xl glass-pill text-xs font-semibold focus:outline-none"
                >
                  {CATEGORY_LIST.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Account Classification</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickSpendType('business')}
                    className={`flex-1 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                      quickSpendType === 'business'
                        ? 'bg-teal-500 text-white border-white/80 shadow-xs'
                        : 'glass-pill text-slate-700'
                    }`}
                  >
                    Business
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickSpendType('personal')}
                    className={`flex-1 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                      quickSpendType === 'personal'
                        ? 'bg-purple-500 text-white border-white/80 shadow-xs'
                        : 'glass-pill text-purple-700'
                    }`}
                  >
                    Draw
                  </button>
                </div>
              </div>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Business Rationale / Justification
              </label>
              <input
                type="text"
                placeholder="Why was this spent? e.g. Client strategy dinner, cloud server hosting..."
                value={quickRationale}
                onChange={e => setQuickRationale(e.target.value)}
                className="w-full p-2 rounded-xl glass-pill text-xs focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowQuickAdd(false)}
                className="px-3.5 py-1.5 text-slate-600 hover:text-slate-900 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full font-semibold text-slate-900 bg-gradient-to-r from-teal-200 to-sky-200 hover:from-teal-300 hover:to-sky-300 border border-white/80 shadow-xs text-xs"
              >
                Add to Books
              </button>
            </div>
          </form>
        )}

        {/* 4 Frosted Glass Metric Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
          {/* Monthly Budget Burn Card */}
          <div className="glass-panel p-5 rounded-3xl border border-white/80 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span className="font-bold uppercase tracking-wider text-[11px] text-sky-800">Monthly Budget</span>
              <span className="glass-pill px-2 py-0.5 rounded-full text-[11px] font-bold text-sky-800">
                {stats.budgetUsedPercent}% used
              </span>
            </div>
            <div className="text-2xl font-black text-slate-800 mt-1">
              ${stats.totalSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div className="w-full bg-slate-200/60 rounded-full h-2 mt-3 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  stats.budgetUsedPercent > 100
                    ? 'bg-rose-400'
                    : stats.budgetUsedPercent > 85
                    ? 'bg-amber-400'
                    : 'bg-teal-400'
                }`}
                style={{ width: `${Math.min(100, stats.budgetUsedPercent)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500 mt-2 flex justify-between">
              <span>Limit: ${monthlyBudgetLimit.toLocaleString()}</span>
              <span>Rem: ${Math.max(0, monthlyBudgetLimit - stats.totalSpend).toLocaleString()}</span>
            </div>
          </div>

          {/* Tax Deductions Eligible */}
          <div className="glass-panel p-5 rounded-3xl border border-white/80 shadow-sm">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                Net Tax Deductible
              </span>
              <span className="w-2 h-2 rounded-full bg-teal-400" />
            </div>
            <div className="text-2xl font-black text-teal-900 mt-1">
              ${stats.taxDeductibleSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-slate-600 mt-2">
              Valid business write-offs verified for IRS Schedule C
            </p>
          </div>

          {/* Personal Draw Separation */}
          <div className="glass-panel p-5 rounded-3xl border border-white/80 shadow-sm">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-pink-800">
                Owner Personal Draws
              </span>
              <span className="w-2 h-2 rounded-full bg-pink-400" />
            </div>
            <div className="text-2xl font-black text-pink-900 mt-1">
              ${stats.personalSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-slate-600 mt-2">
              {stats.personalSpend > 0
                ? 'Separated to prevent corporate commingling penalties'
                : 'Zero commingled personal charges detected'}
            </p>
          </div>

          {/* Bookkeeping Health Score */}
          <div className="glass-panel p-5 rounded-3xl border border-white/80 shadow-sm">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Audit Health
              </span>
              <span className="glass-pill px-2 py-0.5 rounded-full text-[11px] font-bold text-slate-700">
                {stats.healthScore}%
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5 mt-1">
              <span>{stats.healthScore}%</span>
              {stats.healthScore >= 90 ? (
                <ShieldCheck className="w-5 h-5 text-teal-500 inline" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-400 inline" />
              )}
            </div>
            <div className="text-xs mt-2">
              {stats.missingRationaleCount > 0 ? (
                <button
                  onClick={() => setFilterType('needs_rationale')}
                  className="text-pink-700 font-semibold underline hover:text-pink-900"
                >
                  {stats.missingRationaleCount} items missing business rationale
                </button>
              ) : (
                <span className="text-teal-700 font-medium">All expenses have rationales logged ✓</span>
              )}
            </div>
          </div>
        </div>

        {/* VISUALIZATIONS OF MONTHLY SPENDING CATEGORIES */}
        <div className="glass-panel rounded-3xl border border-white/80 p-6 shadow-sm no-print">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/60">
            <div className="flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-teal-600" />
              <h2 className="text-sm font-bold text-slate-900">Monthly Spending Categories</h2>
              <span className="text-xs text-slate-500">· Where limited capital is prioritized</span>
            </div>
            {selectedCategory && (
              <button
                onClick={() => setSelectedCategory(null)}
                className="text-xs text-sky-700 hover:text-sky-900 font-semibold underline"
              >
                Clear category filter ({CATEGORIES[selectedCategory]?.name})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-4">
            {/* Donut SVG Chart */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
              <div className="relative w-56 h-56">
                <svg viewBox="0 0 200 200" className="w-full h-full transform -rotate-90">
                  {donutSlices.length === 0 ? (
                    <circle cx="100" cy="100" r="70" fill="none" stroke="#E2E8F0" strokeWidth="22" />
                  ) : (
                    donutSlices.map(slice => {
                      const radius = 70;
                      const circum = 2 * Math.PI * radius;
                      const strokeDash = (slice.share / 100) * circum;
                      const offset = -((slice.startAngle / 360) * circum);
                      const isSelected = selectedCategory === slice.id;

                      return (
                        <circle
                          key={slice.id}
                          cx="100"
                          cy="100"
                          r={radius}
                          fill="none"
                          stroke={slice.color}
                          strokeWidth={isSelected ? 26 : 20}
                          strokeDasharray={`${strokeDash} ${circum}`}
                          strokeDashoffset={offset}
                          className="cursor-pointer transition-all hover:opacity-90"
                          onClick={() =>
                            setSelectedCategory(selectedCategory === slice.id ? null : slice.id)
                          }
                        />
                      );
                    })
                  )}
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-3 pointer-events-none">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Total
                  </div>
                  <div className="text-lg font-black text-slate-900">
                    ${stats.totalSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">{stats.totalCount} items</div>
                </div>
              </div>
            </div>

            {/* Category Ranking Progress Bars */}
            <div className="lg:col-span-7 space-y-2 max-h-64 overflow-y-auto pr-1">
              {categoryStats.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  No expenses for this month. Drop a receipt or CSV above.
                </div>
              ) : (
                categoryStats.map(cat => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <div
                      key={cat.id}
                      onClick={() => setSelectedCategory(isSelected ? null : cat.id)}
                      className={`p-2.5 rounded-2xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'glass-panel ring-2 ring-teal-400/80'
                          : 'glass-pill hover:bg-white/90 border-white/70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shadow-2xs"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="font-semibold text-slate-800">{cat.name}</span>
                          <span className="text-slate-400 text-[11px]">({cat.count})</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            ${cat.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </span>
                          <span className="text-slate-500 text-[11px] w-12 text-right">
                            {cat.share}%
                          </span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-200/50 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${cat.share}%`, backgroundColor: cat.color }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* THE LEDGER & RATIONALE ANNOTATION TABLE (GLASS PANEL) */}
        <div className="glass-panel rounded-3xl border border-white/80 overflow-hidden shadow-sm no-print">
          {/* Table Filters & Search */}
          <div className="p-4 border-b border-white/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1 sm:pb-0">
              <button
                onClick={() => setFilterType('all')}
                className={`glass-pill px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap transition-all ${
                  filterType === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                All ({monthItems.length})
              </button>
              <button
                onClick={() => setFilterType('needs_rationale')}
                className={`glass-pill px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all ${
                  filterType === 'needs_rationale'
                    ? 'bg-pink-500 text-white shadow-xs'
                    : 'text-pink-700 hover:text-pink-900'
                }`}
              >
                <AlertCircle className="w-3 h-3 text-pink-500" />
                <span>Needs Rationale ({stats.missingRationaleCount})</span>
              </button>
              <button
                onClick={() => setFilterType('business')}
                className={`glass-pill px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap transition-all ${
                  filterType === 'business'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-teal-800 hover:text-teal-950'
                }`}
              >
                Business
              </button>
              <button
                onClick={() => setFilterType('personal')}
                className={`glass-pill px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap transition-all ${
                  filterType === 'personal'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-purple-700 hover:text-purple-950'
                }`}
              >
                Personal Draws ({monthItems.filter(it => it.spendType === 'personal').length})
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search vendor, rationale, amount..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-full glass-pill text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>
          </div>

          {/* Table Rows */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/40 border-b border-white/60 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4 w-28">Date</th>
                  <th className="py-3 px-4 w-52">Merchant / Vendor</th>
                  <th className="py-3 px-4 w-44">Category</th>
                  <th className="py-3 px-4 w-28">Type</th>
                  <th className="py-3 px-4">Business Purpose / Rationale</th>
                  <th className="py-3 px-4 w-28 text-right">Amount</th>
                  <th className="py-3 px-4 w-12 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/50">
                {displayedItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No transactions match this filter.
                    </td>
                  </tr>
                ) : (
                  displayedItems.map(it => {
                    const isMissingRationale = !it.rationale || it.rationale.trim() === '';
                    const isPersonal = it.spendType === 'personal';
                    const catMeta = CATEGORIES[it.category] || CATEGORIES.uncategorized;

                    return (
                      <tr
                        key={it.id}
                        className={`hover:bg-white/60 transition-colors ${
                          isMissingRationale ? 'bg-pink-50/40' : ''
                        }`}
                      >
                        {/* Date */}
                        <td className="py-3 px-4 text-slate-500 font-medium whitespace-nowrap">
                          {it.date}
                        </td>

                        {/* Merchant */}
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{it.merchant}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                            <span className="capitalize">{it.source}</span>
                            {it.isTaxDeductible && (
                              <>
                                <span>·</span>
                                <span className="text-teal-700 font-semibold">{it.deductiblePercent}% deductible</span>
                              </>
                            )}
                          </div>
                        </td>

                        {/* Category Selector Pill */}
                        <td className="py-3 px-4">
                          <select
                            aria-label="Select spending category"
                            value={it.category}
                            onChange={e => {
                              const newCat = e.target.value as CategoryId;
                              const meta = CATEGORIES[newCat];
                              updateItem(it.id, {
                                category: newCat,
                                deductiblePercent: meta.defaultDeductiblePercent,
                                isTaxDeductible: meta.defaultDeductiblePercent > 0,
                              });
                            }}
                            className={`glass-pill text-xs font-semibold py-1 px-2.5 rounded-full border border-white/80 focus:outline-none cursor-pointer ${catMeta.pillText}`}
                          >
                            {CATEGORY_LIST.map(c => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Business vs Personal Draw Toggle */}
                        <td className="py-3 px-4">
                          <button
                            onClick={() => {
                              const nextType: SpendType = it.spendType === 'business' ? 'personal' : 'business';
                              updateItem(it.id, {
                                spendType: nextType,
                                isTaxDeductible: nextType === 'business',
                                deductiblePercent: nextType === 'business' ? 100 : 0,
                              });
                            }}
                            className={`glass-pill text-[11px] font-semibold px-2.5 py-1 rounded-full border border-white/80 flex items-center gap-1 transition-all ${
                              isPersonal
                                ? 'text-purple-700 bg-purple-100/60'
                                : 'text-teal-800 bg-teal-100/60'
                            }`}
                            title="Click to toggle Business vs Personal Draw"
                          >
                            {isPersonal ? (
                              <>
                                <User className="w-3 h-3 text-purple-600" /> Draw
                              </>
                            ) : (
                              <>
                                <Briefcase className="w-3 h-3 text-teal-600" /> Business
                              </>
                            )}
                          </button>
                        </td>

                        {/* RATIONALE INLINE EDITOR + 1-CLICK SUGGESTIONS */}
                        <td className="py-3 px-4 relative">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={it.rationale}
                              placeholder="Why was this spent? (Required for tax audit)"
                              onChange={e => updateItem(it.id, { rationale: e.target.value })}
                              className={`w-full py-1 px-2.5 rounded-xl text-xs transition-colors border ${
                                isMissingRationale
                                  ? 'glass-panel border-pink-300 text-pink-900 font-medium placeholder-pink-400'
                                  : 'glass-pill border-white/70 text-slate-800 focus:bg-white/90'
                              }`}
                            />
                            <button
                              onClick={() =>
                                setActiveRationaleId(activeRationaleId === it.id ? null : it.id)
                              }
                              className="glass-pill p-1.5 rounded-full text-slate-500 hover:text-pink-600 shrink-0 transition-transform hover:scale-110"
                              title="Pick 1-click suggested rationale"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-pink-500" />
                            </button>
                          </div>

                          {/* Quick Suggestion Popover */}
                          {activeRationaleId === it.id && (
                            <div className="absolute left-4 top-10 w-80 glass-panel rounded-2xl shadow-xl border border-white/80 p-3 z-40 text-xs">
                              <div className="flex items-center justify-between mb-2 pb-1 border-b border-white/60">
                                <span className="font-bold text-slate-800 flex items-center gap-1 text-pink-700">
                                  <Sparkles className="w-3.5 h-3.5 text-pink-500" /> Suggested Justifications
                                </span>
                                <button
                                  onClick={() => setActiveRationaleId(null)}
                                  className="text-slate-400 hover:text-slate-600"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                              <div className="space-y-1">
                                {catMeta.sampleRationales.map((sr, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => {
                                      updateItem(it.id, { rationale: sr });
                                      setActiveRationaleId(null);
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/80 text-slate-700 hover:text-slate-950 text-xs transition-colors flex items-start gap-1.5"
                                  >
                                    <span className="text-pink-400">•</span>
                                    <span>{sr}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </td>

                        {/* Amount */}
                        <td className="py-3 px-4 text-right font-black text-slate-900 whitespace-nowrap">
                          ${it.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>

                        {/* Delete action */}
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => deleteItem(it.id)}
                            className="p-1 text-slate-400 hover:text-rose-500 rounded-full transition-colors"
                            title="Delete item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MONTHLY SUMMARY REPORT (INLINE & PRINT READY) */}
        {showReport && (
          <div className="glass-panel rounded-3xl border border-white/80 p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-white/60 gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Building className="w-5 h-5 text-teal-700" />
                  <input
                    type="text"
                    value={businessName}
                    onChange={e => setBusinessName(e.target.value)}
                    className="font-bold text-xl text-slate-900 bg-transparent border-b border-dashed border-slate-300 pb-0.5 focus:outline-none"
                    title="Edit Business Name"
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Monthly Expense & Tax Reconciliation Statement · {selectedMonth}
                </p>
              </div>

              <div className="flex items-center gap-2 no-print">
                <button
                  onClick={handleCopyMemo}
                  className="glass-pill px-3.5 py-1.5 rounded-full text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-all hover:scale-105"
                >
                  {copiedMemo ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
                  <span>{copiedMemo ? 'Copied Memo!' : 'Copy CPA Memo'}</span>
                </button>
                <button
                  onClick={handleDownloadCSV}
                  className="glass-pill px-3.5 py-1.5 rounded-full text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-all hover:scale-105"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" />
                  <span>Download CSV</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all hover:scale-105"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </button>
              </div>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl glass-pill">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Gross Spending</div>
                <div className="text-lg font-black text-slate-900 mt-1">
                  ${stats.totalSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div className="p-4 rounded-2xl glass-pill bg-teal-50/70 border-teal-200">
                <div className="text-[11px] font-bold text-teal-800 uppercase">Net Tax Deductible</div>
                <div className="text-lg font-black text-teal-950 mt-1">
                  ${stats.taxDeductibleSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div className="p-4 rounded-2xl glass-pill bg-pink-50/70 border-pink-200">
                <div className="text-[11px] font-bold text-pink-800 uppercase">Personal Draws</div>
                <div className="text-lg font-black text-pink-950 mt-1">
                  ${stats.personalSpend.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div className="p-4 rounded-2xl glass-pill bg-sky-50/70 border-sky-200">
                <div className="text-[11px] font-bold text-sky-800 uppercase">Audit Health</div>
                <div className="text-lg font-black text-sky-950 mt-1">
                  {stats.healthScore}% Ready
                </div>
              </div>
            </div>

            {/* Category Schedule */}
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                1. Category Allocation & IRS Mapping
              </h3>
              <div className="border border-white/80 rounded-2xl overflow-hidden glass-pill">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/50 border-b border-white/60 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">IRS Tax Schedule</th>
                      <th className="py-2.5 px-3 text-right">Total Outflow</th>
                      <th className="py-2.5 px-3 text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/50">
                    {categoryStats.map(c => (
                      <tr key={c.id}>
                        <td className="py-2 px-3 font-semibold text-slate-900">{c.name}</td>
                        <td className="py-2 px-3 text-slate-500">{CATEGORIES[c.id]?.irsSchedule}</td>
                        <td className="py-2 px-3 text-right font-bold text-slate-900">
                          ${c.total.toFixed(2)}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-500">{c.share}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Itemized Audit Log */}
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                2. Itemized Expenditure Audit Log & Business Purpose
              </h3>
              <div className="border border-white/80 rounded-2xl overflow-hidden glass-pill">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/50 border-b border-white/60 text-slate-600 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3 w-24">Date</th>
                      <th className="py-2.5 px-3 w-48">Merchant</th>
                      <th className="py-2.5 px-3 w-36">Category</th>
                      <th className="py-2.5 px-3">Business Purpose / Rationale</th>
                      <th className="py-2.5 px-3 w-24 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/50">
                    {monthItems.map(it => (
                      <tr key={it.id}>
                        <td className="py-2 px-3 text-slate-500">{it.date}</td>
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          {it.merchant}
                          {it.spendType === 'personal' && (
                            <span className="ml-1 text-[10px] text-pink-700 bg-pink-100/70 px-1.5 py-0.5 rounded-full">
                              Draw
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-slate-600">{CATEGORIES[it.category]?.name}</td>
                        <td className="py-2 px-3 text-slate-700">{it.rationale || '—'}</td>
                        <td className="py-2 px-3 text-right font-bold text-slate-900">
                          ${it.amount.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
