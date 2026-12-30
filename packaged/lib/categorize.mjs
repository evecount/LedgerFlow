import { isCategoryId } from './categories.mjs';

const RULES = [
  { pattern: /\b(salary|payroll|giro salary|pay credit|direct deposit)\b/i, category: 'income' },
  { pattern: /\b(ntuc|fairprice|cold storage|sheng siong|giant hyper|don don donki|donki|little farms|redmart)\b/i, category: 'groceries' },
  { pattern: /\b(trader joe|whole foods|safeway|tesco|sainsbury|aldi|lidl|costco)\b/i, category: 'groceries' },
  { pattern: /\b(grabfood|foodpanda|deliveroo|oddle|starbucks|coffee|cafe|toast box|ya kun|mcdonald|kfc|subway|chipotle|sweetgreen)\b/i, category: 'dining' },
  { pattern: /\b(grab(?!food)|gojek|uber|lyft|comfort delgro|citycab|smrt|transit|mrt|ez-link|simplygo|tfl)\b/i, category: 'transport' },
  { pattern: /\b(singapore airlines|scoot|jetstar|airasia|cathay|emirates|delta|united|hotel|airbnb|booking\.com|agoda|expedia)\b/i, category: 'travel' },
  { pattern: /\b(shopee|lazada|amazon(?! web)|qoo10|taobao|uniqlo|zara|ikea|courts|challenger)\b/i, category: 'shopping' },
  { pattern: /\b(sp group|sp services|city energy|utilities|electric|water bill|town council|conservancy)\b/i, category: 'housing' },
  { pattern: /\b(singtel|starhub|m1 limited|circles\.life|simba|verizon|broadband)\b/i, category: 'telecom' },
  { pattern: /\b(aws|amazon web services|google workspace|google cloud|github|figma|slack|zoom|notion|dropbox|microsoft 365|adobe|openai)\b/i, category: 'software' },
  { pattern: /\b(netflix|spotify|disney\+|youtube premium|apple music|viu)\b/i, category: 'entertainment' },
  { pattern: /\b(guardian|watsons|unity pharmacy|clinic|hospital|dental|gym|fitness first|anytime fitness|activesg)\b/i, category: 'health' },
  { pattern: /\b(coursera|udemy|tuition|university|popular bookstore)\b/i, category: 'education' },
  { pattern: /\b(aia|prudential|great eastern|income insurance|ntuc income|manulife|insurance)\b/i, category: 'insurance' },
  { pattern: /\b(stripe|bank fee|service charge|annual fee|fx fee|interest charge|late fee|atm fee)\b/i, category: 'fees' },
  { pattern: /\b(paynow|fast transfer|giro|fund transfer|wise\.com)\b/i, category: 'transfers' },
];

export function cleanMerchant(raw) {
  return String(raw || '')
    .replace(/^SQ\s*\*\s*/i, '')
    .replace(/^TST\s*\*\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim() || 'Transaction';
}

export function categoriseTransaction(description, direction) {
  const text = String(description || '');
  if (direction === 'in') {
    return { merchant: cleanMerchant(text), category: 'income' };
  }

  for (const rule of RULES) {
    if (rule.pattern.test(text)) {
      return { merchant: cleanMerchant(text), category: rule.category };
    }
  }

  return {
    merchant: cleanMerchant(text),
    category: 'uncategorised',
  };
}

export function applyCategoryOverrides(rows, overrides = {}) {
  return rows.map((row) => {
    const next = overrides[row.id];
    if (next && isCategoryId(next)) {
      return { ...row, category: next };
    }
    return row;
  });
}
