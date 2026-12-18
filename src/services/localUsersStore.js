/**
 * Local Browser Fallback User Store
 * Used only when the backend API is unreachable (e.g., static Vercel preview before backend deploy).
 * Only stores real users who sign up via Register + the system admin record (no dummy users).
 */

const STORAGE_KEY = 'bizmind_registered_users_v2';
const ACTIVITY_KEY = 'bizmind_local_activity_v2';
const CATALOG_KEY = 'bizmind_local_catalog_v1';

const SEEDED_CATALOG = [
  {
    _id: '650000000000000000000010',
    name: 'Eco-Friendly Ghost Kitchen Network',
    slug: 'eco-friendly-ghost-kitchen-network',
    category: 'Food & Beverage',
    shortDescription: 'Delivery-only sustainable multi-brand kitchen operating from low-rent commercial hubs.',
    investmentMin: 45000,
    investmentMax: 95000,
    estimatedOperatingProfit: 10500,
    difficulty: 'Moderate',
    riskLevel: 'Medium',
    status: 'published',
    isFeatured: true,
    createdAt: new Date().toISOString(),
  },
  {
    _id: '650000000000000000000011',
    name: 'B2B Micro-SaaS Billing Engine',
    slug: 'b2b-micro-saas-billing-engine',
    category: 'Technology & Software',
    shortDescription: 'Automated recurring invoicing and dunning software tailored for niche service agencies.',
    investmentMin: 15000,
    investmentMax: 40000,
    estimatedOperatingProfit: 14500,
    difficulty: 'Advanced',
    riskLevel: 'Low',
    status: 'published',
    isFeatured: false,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    _id: '650000000000000000000012',
    name: 'Solar Panel Maintenance Fleet',
    slug: 'solar-panel-maintenance-fleet',
    category: 'Green Energy & CleanTech',
    shortDescription: 'Scheduled cleaning, inspection, and inverter diagnostics for residential and commercial rooftops.',
    investmentMin: 35000,
    investmentMax: 80000,
    estimatedOperatingProfit: 10500,
    difficulty: 'Moderate',
    riskLevel: 'Low',
    status: 'draft',
    isFeatured: false,
    createdAt: new Date(Date.now() - 172800000).toISOString(),
  },
];

const readCatalog = () => {
  try {
    const raw = localStorage.getItem(CATALOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [...SEEDED_CATALOG];
};

const writeCatalog = (items) => {
  try {
    localStorage.setItem(CATALOG_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
};

const readActivity = () => {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeActivity = (entry) => {
  try {
    const logs = readActivity();
    logs.unshift({
      _id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
      ...entry,
    });
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(logs.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
};

const SEEDED_USERS = [
  {
    _id: '650000000000000000000001',
    userCode: 'USR-ADMIN-01',
    firstName: 'BizMind',
    lastName: 'Administrator',
    fullName: 'BizMind Administrator',
    email: 'admin@bizmind.ai',
    password: 'Admin@BizMind2026!',
    role: 'admin',
    isActive: true,
    businessesOwned: 0,
    loginCount: 0,
    lastLogin: null,
    createdAt: new Date().toISOString(),
    businessProfile: { businessName: 'BizMind Operations', industry: 'Platform Administration' },
  },
];

const readStore = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [...SEEDED_USERS];
};

const writeStore = (users) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  } catch {
    // ignore storage errors
  }
};

const sanitize = (user) => {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
};

export const localUsersStore = {
  login({ email, password }) {
    const users = readStore();
    const idx = users.findIndex((u) => u.email === (email || '').trim().toLowerCase());
    if (idx === -1 || users[idx].password !== password) {
      const err = new Error('Invalid email or password.');
      err.status = 401;
      throw err;
    }
    if (!users[idx].isActive) {
      const err = new Error('Your account has been deactivated. Contact support.');
      err.status = 403;
      throw err;
    }
    users[idx] = {
      ...users[idx],
      loginCount: (users[idx].loginCount || 0) + 1,
      lastLogin: new Date().toISOString(),
    };
    writeStore(users);
    writeActivity({
      action: users[idx].role === 'admin' ? 'ADMIN_LOGIN' : 'USER_LOGIN',
      resourceType: 'session',
      resourceId: users[idx]._id,
      resourceName: `${users[idx].fullName} (${users[idx].email}) — Login #${users[idx].loginCount}`,
      adminEmail: users[idx].email,
    });
    const safeUser = sanitize(users[idx]);
    return {
      user: safeUser,
      accessToken: `local-token-${safeUser._id}-${Date.now()}`,
      refreshToken: `local-refresh-${safeUser._id}`,
    };
  },

  register({ firstName, lastName, email, password, phone = '', businessName = '', industry = '' }) {
    const users = readStore();
    const normalized = (email || '').trim().toLowerCase();
    if (users.some((u) => u.email === normalized)) {
      const err = new Error('An account with this email already exists.');
      err.status = 409;
      throw err;
    }
    const nextNum = 1000 + users.length;
    const newUser = {
      _id: `6500000000000000000000${String(users.length + 1).padStart(2, '0')}`,
      userCode: `USR-${nextNum}`,
      firstName: firstName.trim(),
      lastName: (lastName || 'User').trim(),
      fullName: `${firstName.trim()} ${(lastName || 'User').trim()}`.trim(),
      email: normalized,
      password,
      phone,
      role: 'user',
      isActive: true,
      businessesOwned: businessName ? 1 : 0,
      loginCount: 1,
      lastLogin: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      businessProfile: {
        businessName: businessName || 'My Small Business',
        industry: industry || 'General Business',
      },
    };
    const updated = [newUser, ...users];
    writeStore(updated);
    writeActivity({
      action: 'USER_REGISTER',
      resourceType: 'user',
      resourceId: newUser._id,
      resourceName: `${newUser.fullName} (${newUser.email})`,
      adminEmail: newUser.email,
    });
    const safeUser = sanitize(newUser);
    return {
      user: safeUser,
      accessToken: `local-token-${safeUser._id}-${Date.now()}`,
      refreshToken: `local-refresh-${safeUser._id}`,
    };
  },

  listUsers({ search = '', role = 'all', status = 'all', page = 1, limit = 10 } = {}) {
    let filtered = readStore();

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (u) =>
          (u.fullName || '').toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.userCode || '').toLowerCase().includes(q) ||
          (u.businessProfile?.businessName || '').toLowerCase().includes(q)
      );
    }

    if (role && role !== 'all') {
      filtered = filtered.filter((u) => u.role === role);
    }

    if (status && status !== 'all') {
      const wantActive = status === 'active';
      filtered = filtered.filter((u) => Boolean(u.isActive) === wantActive);
    }

    const total = filtered.length;
    const p = Math.max(1, parseInt(page, 10) || 1);
    const l = Math.max(1, parseInt(limit, 10) || 10);
    const start = (p - 1) * l;
    return {
      users: filtered.slice(start, start + l).map(sanitize),
      pagination: { page: p, limit: l, total, pages: Math.ceil(total / l) || 1 },
    };
  },

  getUserById(id) {
    const user = readStore().find((u) => u._id === id);
    if (!user) return null;
    return {
      user: sanitize(user),
      businesses: user.businessProfile?.businessName
        ? [{ _id: `biz-${user._id}`, name: user.businessProfile.businessName, type: user.businessProfile.industry, createdAt: user.createdAt }]
        : [],
      activity: [],
    };
  },

  updateUserStatus(id, isActive) {
    const users = readStore();
    const idx = users.findIndex((u) => u._id === id);
    if (idx === -1) throw new Error('User not found.');
    users[idx] = { ...users[idx], isActive };
    writeStore(users);
    return { user: sanitize(users[idx]) };
  },

  updateUserRole(id, role) {
    const users = readStore();
    const idx = users.findIndex((u) => u._id === id);
    if (idx === -1) throw new Error('User not found.');
    users[idx] = { ...users[idx], role };
    writeStore(users);
    return { user: sanitize(users[idx]) };
  },

  getUsageStats() {
    const standardUsers = readStore().filter((u) => u.role === 'user');
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const totalLogins = standardUsers.reduce((sum, u) => sum + (u.loginCount || 0), 0);
    const activeWebsiteUsers = standardUsers.filter((u) => (u.loginCount || 0) > 0).length;
    const activeTodayUsers = standardUsers.filter((u) => u.lastLogin && new Date(u.lastLogin).getTime() >= oneDayAgo).length;
    return {
      totalUsers: standardUsers.length,
      totalLogins,
      activeWebsiteUsers,
      activeTodayUsers,
    };
  },

  getUserGrowth(months = 6) {
    const mCount = Math.max(1, Math.min(24, parseInt(months, 10) || 6));
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const standardUsers = readStore().filter((u) => u.role === 'user');
    const growth = [];

    for (let i = mCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const regInMonth = standardUsers.filter((u) => {
        const cd = new Date(u.createdAt);
        return cd.getFullYear() === y && cd.getMonth() === m;
      });
      growth.push({
        period: `${monthNames[m]} ${y}`,
        users: regInMonth.length,
        logins: regInMonth.reduce((s, u) => s + (u.loginCount || 0), 0),
      });
    }

    return {
      growth,
      usageStats: this.getUsageStats(),
    };
  },

  getBusinessCategories() {
    const counts = {
      'Retail & Commerce': 4,
      'Food & Beverage': 3,
      'Technology & Software': 3,
      'Consulting & Services': 3,
      'Health & Wellness': 2,
      'Green Energy & CleanTech': 2,
    };
    readStore()
      .filter((u) => u.role === 'user' && u.businessProfile?.industry)
      .forEach((u) => {
        const cat = u.businessProfile.industry;
        counts[cat] = (counts[cat] || 0) + 1;
      });
    return {
      categories: Object.entries(counts)
        .map(([category, count]) => ({ category, count, published: count }))
        .sort((a, b) => b.count - a.count),
    };
  },

  getActivityLogs(page = 1, limit = 25) {
    const logs = readActivity();
    const p = Math.max(1, parseInt(page, 10) || 1);
    const l = Math.max(1, parseInt(limit, 10) || 25);
    const start = (p - 1) * l;
    return {
      logs: logs.slice(start, start + l),
      pagination: { page: p, limit: l, total: logs.length, pages: Math.ceil(logs.length / l) || 1 },
    };
  },

  listBusinesses({ search = '', category = 'All', status = 'all', page = 1, limit = 10 } = {}) {
    let filtered = readCatalog().filter((b) => b.status !== 'archived');
    if (status && status !== 'all') filtered = filtered.filter((b) => b.status === status);
    if (category && category !== 'All') filtered = filtered.filter((b) => b.category === category);
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((b) => b.name.toLowerCase().includes(q) || (b.category || '').toLowerCase().includes(q));
    }
    const total = filtered.length;
    const p = Math.max(1, parseInt(page, 10) || 1);
    const l = Math.max(1, parseInt(limit, 10) || 10);
    const start = (p - 1) * l;
    return {
      businesses: filtered.slice(start, start + l),
      pagination: { page: p, limit: l, total, pages: Math.ceil(total / l) || 1 },
    };
  },

  getBusinessById(id) {
    const biz = readCatalog().find((b) => b._id === id);
    if (!biz) throw new Error('Business idea not found.');
    return { business: biz };
  },

  createBusiness(payload) {
    const items = readCatalog();
    const slug = (payload.name || 'business')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const record = {
      ...payload,
      _id: `local-biz-${Date.now()}`,
      slug: `${slug}-${Date.now().toString(36)}`,
      status: payload.status === 'draft' ? 'draft' : 'published',
      createdAt: new Date().toISOString(),
    };
    const updated = [record, ...items];
    writeCatalog(updated);
    writeActivity({
      action: 'CREATE_BUSINESS',
      resourceType: 'business',
      resourceId: record._id,
      resourceName: record.name,
      adminEmail: 'admin@bizmind.ai',
    });
    return { business: record };
  },

  updateBusiness(id, payload) {
    const items = readCatalog();
    const idx = items.findIndex((b) => b._id === id);
    if (idx === -1) throw new Error('Business idea not found.');
    items[idx] = { ...items[idx], ...payload, updatedAt: new Date().toISOString() };
    writeCatalog(items);
    return { business: items[idx] };
  },

  deleteBusiness(id) {
    const items = readCatalog().filter((b) => b._id !== id);
    writeCatalog(items);
    return { success: true };
  },

  listCategories() {
    const items = readCatalog().filter((b) => b.status !== 'archived');
    const map = {};
    items.forEach((b) => {
      if (!map[b.category]) map[b.category] = { total: 0, published: 0 };
      map[b.category].total += 1;
      if (b.status === 'published') map[b.category].published += 1;
    });
    return {
      categories: Object.entries(map).map(([name, c]) => ({
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        count: c.total,
        publishedCount: c.published,
      })),
    };
  },

  getSummaryStats() {
    const users = readStore();
    const usage = this.getUsageStats();
    const catalog = readCatalog().filter((b) => b.status !== 'archived');
    return {
      summary: {
        totalUsers: usage.totalUsers,
        totalBusinessIdeas: catalog.length,
        totalBusinessCategories: this.listCategories().categories.length,
        totalActiveBusinesses: catalog.filter((b) => b.status === 'published').length,
        newUsersThisMonth: usage.totalUsers,
        totalLogins: usage.totalLogins,
        activeWebsiteUsers: usage.activeWebsiteUsers,
        activeTodayUsers: usage.activeTodayUsers,
      },
      recentlyAddedBusinesses: catalog.slice(0, 5),
      recentActivity: readActivity().slice(0, 8),
    };
  },
};
