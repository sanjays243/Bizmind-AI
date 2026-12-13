/**
 * Local Browser Fallback User Store
 * Used only when the backend API is unreachable (e.g., static Vercel preview before backend deploy).
 * Only stores real users who sign up via Register + the system admin record (no dummy users).
 */

const STORAGE_KEY = 'bizmind_registered_users_v2';
const ACTIVITY_KEY = 'bizmind_local_activity_v2';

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

  getSummaryStats() {
    const users = readStore();
    const usage = this.getUsageStats();
    return {
      summary: {
        totalUsers: usage.totalUsers,
        totalBusinessIdeas: 18,
        totalBusinessCategories: 6,
        totalActiveBusinesses: users.reduce((sum, u) => sum + (u.businessesOwned || 0), 0) || 3,
        newUsersThisMonth: usage.totalUsers,
        totalLogins: usage.totalLogins,
        activeWebsiteUsers: usage.activeWebsiteUsers,
        activeTodayUsers: usage.activeTodayUsers,
      },
      recentlyAddedBusinesses: [],
      recentActivity: readActivity().slice(0, 8),
    };
  },
};
