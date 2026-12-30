export const CATEGORIES = [
  { id: 'groceries', name: 'Groceries & household' },
  { id: 'dining', name: 'Dining & cafes' },
  { id: 'transport', name: 'Transport' },
  { id: 'travel', name: 'Travel' },
  { id: 'shopping', name: 'Shopping' },
  { id: 'housing', name: 'Housing & utilities' },
  { id: 'telecom', name: 'Phone & internet' },
  { id: 'software', name: 'Software & subscriptions' },
  { id: 'health', name: 'Health & fitness' },
  { id: 'education', name: 'Education' },
  { id: 'entertainment', name: 'Entertainment' },
  { id: 'insurance', name: 'Insurance' },
  { id: 'fees', name: 'Bank fees & charges' },
  { id: 'transfers', name: 'Transfers' },
  { id: 'income', name: 'Income' },
  { id: 'other', name: 'Other' },
  { id: 'uncategorised', name: 'Uncategorised' },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export function categoryName(id) {
  return CATEGORY_BY_ID[id]?.name || CATEGORY_BY_ID.uncategorised.name;
}

export function isCategoryId(id) {
  return Boolean(CATEGORY_BY_ID[id]);
}
