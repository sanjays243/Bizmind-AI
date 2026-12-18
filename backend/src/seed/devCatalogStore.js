/**
 * In-Memory Business Catalog & Category Store for Offline Development Mode
 * Used only when MongoDB is not connected so Admin Business & Category CRUD
 * responds immediately without Mongoose buffering timeouts.
 */

const slugify = require('slugify');

const devBusinesses = [
  {
    _id: '650000000000000000000010',
    name: 'Eco-Friendly Ghost Kitchen Network',
    slug: 'eco-friendly-ghost-kitchen-network',
    category: 'Food & Beverage',
    shortDescription: 'Delivery-only sustainable multi-brand kitchen operating from low-rent commercial hubs.',
    fullDescription: 'High-margin cloud kitchen serving multiple virtual restaurant brands from one optimized prep facility.',
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    investmentMin: 45000,
    investmentMax: 95000,
    estimatedMonthlyRevenue: 32000,
    monthlyExpensesEstimate: 21500,
    estimatedOperatingProfit: 10500,
    estimatedProfitMargin: 32.8,
    difficulty: 'Moderate',
    riskLevel: 'Medium',
    profitPotential: 'High',
    marketOpportunityScore: 88,
    status: 'published',
    isActive: true,
    isFeatured: true,
    createdAt: new Date().toISOString(),
  },
  {
    _id: '650000000000000000000011',
    name: 'B2B Micro-SaaS Billing Engine',
    slug: 'b2b-micro-saas-billing-engine',
    category: 'Technology & Software',
    shortDescription: 'Automated recurring invoicing and dunning software tailored for niche service agencies.',
    fullDescription: 'Subscription SaaS product helping local B2B service firms automate client billing and reduce churn.',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
    investmentMin: 15000,
    investmentMax: 40000,
    estimatedMonthlyRevenue: 24000,
    monthlyExpensesEstimate: 9500,
    estimatedOperatingProfit: 14500,
    estimatedProfitMargin: 60.4,
    difficulty: 'Advanced',
    riskLevel: 'Low',
    profitPotential: 'High',
    marketOpportunityScore: 92,
    status: 'published',
    isActive: true,
    isFeatured: false,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    _id: '650000000000000000000012',
    name: 'Solar Panel Maintenance Fleet',
    slug: 'solar-panel-maintenance-fleet',
    category: 'Green Energy & CleanTech',
    shortDescription: 'Scheduled cleaning, inspection, and inverter diagnostics for residential and commercial rooftops.',
    fullDescription: 'Recurring annual maintenance contracts for growing rooftop solar installations.',
    image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=800&q=80',
    investmentMin: 35000,
    investmentMax: 80000,
    estimatedMonthlyRevenue: 28000,
    monthlyExpensesEstimate: 17500,
    estimatedOperatingProfit: 10500,
    estimatedProfitMargin: 37.5,
    difficulty: 'Moderate',
    riskLevel: 'Low',
    profitPotential: 'High',
    marketOpportunityScore: 86,
    status: 'draft',
    isActive: true,
    isFeatured: false,
    createdAt: new Date(Date.now() - 172800000).toISOString(),
  },
];

const devCustomCategories = [];

const makeSlug = (text) => {
  const base = slugify(text || 'business-idea', { lower: true, strict: true, trim: true }) || 'business-idea';
  let slug = base;
  let count = 1;
  while (devBusinesses.some((b) => b.slug === slug)) {
    slug = `${base}-${count++}`;
  }
  return slug;
};

const buildBusinessRecord = (payload, userId) => {
  const {
    name,
    slug: customSlug,
    category,
    shortDescription = '',
    fullDescription = '',
    image,
    targetCustomers = '',
    locationGuidance = '',
    investmentMin,
    investmentMax,
    startupCostBreakdown = {},
    monthlyExpenses = {},
    revenueEstimate = {},
    profitEstimate = {},
    breakEvenEstimate = {},
    difficulty = 'Moderate',
    riskLevel = 'Medium',
    profitPotential = 'High',
    marketOpportunityScore,
    advantages = [],
    disadvantages = [],
    majorRisks = [],
    requiredSkills = [],
    requiredResources = [],
    marketingStrategy = [],
    competitorAnalysis = [],
    growthOpportunities = [],
    startupPlan = [],
    aiRecommendation,
    status,
    isFeatured,
  } = payload;

  const parsedInvMin = Number(investmentMin) || 0;
  const parsedInvMax = Number(investmentMax) || parsedInvMin;
  const monthlyRev = Number(revenueEstimate?.estimatedMonthlyRevenue) || 0;
  const monthlyExp = Number(monthlyExpenses?.total) || 0;
  const operatingProfit = Number(profitEstimate?.potentialOperatingProfit) || (monthlyRev - monthlyExp);
  const profitMargin = Number(profitEstimate?.potentialProfitMargin) || (monthlyRev > 0 ? Number(((operatingProfit / monthlyRev) * 100).toFixed(1)) : 0);

  return {
    _id: `dev-biz-${Date.now()}`,
    name,
    slug: customSlug?.trim() ? makeSlug(customSlug) : makeSlug(name),
    category,
    shortDescription,
    fullDescription,
    description: fullDescription || shortDescription || '',
    image: image || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
    targetCustomers,
    locationGuidance,
    investmentMin: parsedInvMin,
    investmentMax: parsedInvMax,
    startupCostBreakdown,
    monthlyExpenses,
    monthlyExpensesEstimate: monthlyExp,
    revenueEstimate,
    estimatedMonthlyRevenue: monthlyRev,
    profitEstimate,
    estimatedOperatingProfit: operatingProfit,
    estimatedProfitMargin: profitMargin,
    breakEvenEstimate,
    difficulty,
    riskLevel,
    profitPotential,
    marketOpportunityScore: Number(marketOpportunityScore) || 85,
    advantages: Array.isArray(advantages) ? advantages : [],
    disadvantages: Array.isArray(disadvantages) ? disadvantages : [],
    majorRisks: Array.isArray(majorRisks) ? majorRisks : [],
    risks: Array.isArray(majorRisks) ? majorRisks : [],
    requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
    requiredResources: Array.isArray(requiredResources) ? requiredResources : [],
    marketingStrategy: Array.isArray(marketingStrategy) ? marketingStrategy : [],
    competitorAnalysis: Array.isArray(competitorAnalysis) ? competitorAnalysis : [],
    growthOpportunities: Array.isArray(growthOpportunities) ? growthOpportunities : [],
    startupPlan: Array.isArray(startupPlan) ? startupPlan : [],
    aiRecommendation: aiRecommendation || {
      score: Number(marketOpportunityScore) || 85,
      summary: `Strategic investment analysis recommends ${name} as a viable enterprise opportunity.`,
      actionPlan: 'Validate local market demographic demand, finalize supplier agreements, and launch targeted marketing.',
      verdict: 'Recommended Opportunity',
    },
    status: status === 'draft' ? 'draft' : 'published',
    isActive: true,
    isFeatured: Boolean(isFeatured),
    createdBy: userId,
    updatedBy: userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
};

const listDevBusinesses = ({ search = '', category = 'All', status = 'all', includeArchived = false, sortBy = '', page = 1, limit = 10, publicOnly = false } = {}) => {
  let filtered = [...devBusinesses];

  if (publicOnly) {
    filtered = filtered.filter((b) => b.status === 'published' && b.isActive !== false);
  } else if (status && status !== 'all') {
    filtered = filtered.filter((b) => b.status === status);
  } else if (!includeArchived) {
    filtered = filtered.filter((b) => b.status !== 'archived');
  }

  if (category && category !== 'All') {
    filtered = filtered.filter((b) => b.category === category);
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q) ||
        (b.shortDescription || '').toLowerCase().includes(q)
    );
  }

  if (sortBy === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
  else if (sortBy === 'investment' || sortBy === 'invAsc') filtered.sort((a, b) => a.investmentMin - b.investmentMin);
  else if (sortBy === 'invDesc') filtered.sort((a, b) => b.investmentMax - a.investmentMax);
  else if (sortBy === 'profit' || sortBy === 'profitDesc') filtered.sort((a, b) => (b.estimatedOperatingProfit || 0) - (a.estimatedOperatingProfit || 0));
  else filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = filtered.length;
  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.max(1, parseInt(limit, 10) || 10);
  const start = (p - 1) * l;

  return {
    businesses: filtered.slice(start, start + l),
    pagination: { page: p, limit: l, total, pages: Math.ceil(total / l) || 1 },
  };
};

const findDevBusinessById = (id) => devBusinesses.find((b) => b._id === id) || null;
const findDevBusinessBySlug = (slug) => devBusinesses.find((b) => b.slug === slug && b.status === 'published' && b.isActive !== false) || null;

const createDevBusiness = (payload, userId) => {
  const record = buildBusinessRecord(payload, userId);
  devBusinesses.unshift(record);
  return record;
};

const updateDevBusiness = (id, payload, userId) => {
  const idx = devBusinesses.findIndex((b) => b._id === id);
  if (idx === -1) return null;
  const existing = devBusinesses[idx];
  const merged = {
    ...existing,
    ...payload,
    updatedBy: userId,
    updatedAt: new Date().toISOString(),
  };
  devBusinesses[idx] = merged;
  return merged;
};

const deleteDevBusiness = (id) => {
  const idx = devBusinesses.findIndex((b) => b._id === id);
  if (idx === -1) return null;
  const target = devBusinesses[idx];
  if (target.status === 'draft') {
    devBusinesses.splice(idx, 1);
    return target;
  }
  target.status = 'archived';
  target.isActive = false;
  return target;
};

const listDevCategories = () => {
  const countMap = {};
  devBusinesses
    .filter((b) => b.status !== 'archived')
    .forEach((b) => {
      if (!countMap[b.category]) countMap[b.category] = { total: 0, published: 0 };
      countMap[b.category].total += 1;
      if (b.status === 'published') countMap[b.category].published += 1;
    });

  const allNames = new Set([
    ...Object.keys(countMap),
    ...devCustomCategories.map((c) => c.name),
  ]);

  return Array.from(allNames)
    .filter(Boolean)
    .map((name) => ({
      name,
      slug: slugify(name, { lower: true, strict: true }),
      count: countMap[name]?.total || 0,
      publishedCount: countMap[name]?.published || 0,
    }))
    .sort((a, b) => b.count - a.count);
};

const createDevCategory = ({ name, description = '', createdBy }) => {
  const slug = slugify(name, { lower: true, strict: true });
  if (devCustomCategories.some((c) => c.slug === slug)) return { conflict: true };
  const cat = {
    _id: `dev-cat-${Date.now()}`,
    name: name.trim(),
    slug,
    description,
    isActive: true,
    createdBy,
    createdAt: new Date().toISOString(),
  };
  devCustomCategories.push(cat);
  return { category: cat };
};

module.exports = {
  listDevBusinesses,
  findDevBusinessById,
  findDevBusinessBySlug,
  createDevBusiness,
  updateDevBusiness,
  deleteDevBusiness,
  listDevCategories,
  createDevCategory,
};
