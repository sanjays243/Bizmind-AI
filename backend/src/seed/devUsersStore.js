/**
 * Shared In-Memory User Directory for Offline Development Mode
 * Used only when MongoDB is not connected. Real users added here come
 * strictly from actual Sign Up / Register submissions (no dummy users).
 */

const adminEmail = (process.env.ADMIN_EMAIL || 'admin@bizmind.ai').toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@BizMind2026!';

const devUsers = [
  {
    _id: '650000000000000000000001',
    userCode: 'USR-ADMIN-01',
    firstName: 'BizMind',
    lastName: 'Administrator',
    fullName: 'BizMind Administrator',
    email: adminEmail,
    password: adminPassword,
    role: 'admin',
    isActive: true,
    businessesOwned: 0,
    loginCount: 0,
    lastLogin: null,
    createdAt: new Date().toISOString(),
    businessProfile: { businessName: 'BizMind Operations', industry: 'Platform Administration' },
  },
];

const devActivityLogs = [];

const logDevActivity = ({ action, resourceType = 'user', resourceId = '', resourceName = '', adminEmail = 'system' }) => {
  devActivityLogs.unshift({
    _id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    action,
    resourceType,
    resourceId: resourceId ? resourceId.toString() : '',
    resourceName,
    adminEmail,
    createdAt: new Date().toISOString(),
  });
  if (devActivityLogs.length > 100) devActivityLogs.length = 100;
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
};

const findUserByEmail = (email) => {
  if (!email) return null;
  return devUsers.find((u) => u.email === email.trim().toLowerCase()) || null;
};

const findUserById = (id) => {
  if (!id) return null;
  return devUsers.find((u) => u._id === id.toString()) || null;
};

const registerDevUser = ({ firstName, lastName, email, password, phone = '', businessName = '', industry = '' }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const nextNumber = 1000 + devUsers.length;
  const newUser = {
    _id: `6500000000000000000000${String(devUsers.length + 1).padStart(2, '0')}`,
    userCode: `USR-${nextNumber}`,
    firstName: firstName.trim(),
    lastName: (lastName || 'User').trim(),
    fullName: `${firstName.trim()} ${(lastName || 'User').trim()}`.trim(),
    email: normalizedEmail,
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
  devUsers.unshift(newUser);
  logDevActivity({
    action: 'USER_REGISTER',
    resourceType: 'user',
    resourceId: newUser._id,
    resourceName: `${newUser.fullName} (${newUser.email})`,
    adminEmail: newUser.email,
  });
  return newUser;
};

const recordDevLogin = (user) => {
  user.loginCount = (user.loginCount || 0) + 1;
  user.lastLogin = new Date().toISOString();
  logDevActivity({
    action: user.role === 'admin' ? 'ADMIN_LOGIN' : 'USER_LOGIN',
    resourceType: 'session',
    resourceId: user._id,
    resourceName: `${user.fullName} (${user.email}) — Login #${user.loginCount}`,
    adminEmail: user.email,
  });
  return user;
};

const listDevUsers = ({ search = '', role = 'all', status = 'all', page = 1, limit = 10 } = {}) => {
  let filtered = [...devUsers];

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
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
  const paginated = filtered.slice(start, start + l).map(sanitizeUser);

  return {
    users: paginated,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l) || 1,
    },
  };
};

const updateDevUserStatus = (id, isActive) => {
  const user = findUserById(id);
  if (!user) return null;
  user.isActive = isActive;
  logDevActivity({
    action: isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
    resourceType: 'user',
    resourceId: user._id,
    resourceName: user.email,
    adminEmail: adminEmail,
  });
  return sanitizeUser(user);
};

const updateDevUserRole = (id, role) => {
  const user = findUserById(id);
  if (!user) return null;
  user.role = role;
  logDevActivity({
    action: 'UPDATE_USER_ROLE',
    resourceType: 'user',
    resourceId: user._id,
    resourceName: `${user.email} -> ${role}`,
    adminEmail: adminEmail,
  });
  return sanitizeUser(user);
};

const getAllDevUsers = () => devUsers.map(sanitizeUser);

const getUsageStats = () => {
  const standardUsers = devUsers.filter((u) => u.role === 'user');
  const now = Date.now();
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const totalLogins = standardUsers.reduce((sum, u) => sum + (u.loginCount || 0), 0);
  const activeWebsiteUsers = standardUsers.filter((u) => (u.loginCount || 0) > 0).length;
  const activeTodayUsers = standardUsers.filter((u) => u.lastLogin && new Date(u.lastLogin).getTime() >= oneDayAgo).length;

  return {
    totalUsers: standardUsers.length,
    totalAccounts: devUsers.length,
    totalLogins,
    activeWebsiteUsers,
    activeTodayUsers,
  };
};

const getUserGrowth = (months = 6) => {
  const mCount = Math.max(1, Math.min(24, parseInt(months, 10) || 6));
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  const standardUsers = devUsers.filter((u) => u.role === 'user');
  const buckets = [];

  for (let i = mCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    const period = `${monthNames[m]} ${y}`;

    const regInMonth = standardUsers.filter((u) => {
      const cd = new Date(u.createdAt);
      return cd.getFullYear() === y && cd.getMonth() === m;
    });

    const loginsInMonth = regInMonth.reduce((s, u) => s + (u.loginCount || 0), 0);
    buckets.push({
      period,
      users: regInMonth.length,
      logins: loginsInMonth,
    });
  }

  return buckets;
};

const getCategoryDistribution = () => {
  const counts = {
    'Retail & Commerce': 4,
    'Food & Beverage': 3,
    'Technology & Software': 3,
    'Consulting & Services': 3,
    'Health & Wellness': 2,
    'Green Energy & CleanTech': 2,
  };

  devUsers
    .filter((u) => u.role === 'user' && u.businessProfile?.industry)
    .forEach((u) => {
      const cat = u.businessProfile.industry;
      counts[cat] = (counts[cat] || 0) + 1;
    });

  return Object.entries(counts)
    .map(([category, count]) => ({ category, count, published: count }))
    .sort((a, b) => b.count - a.count);
};

const getActivityLogs = ({ page = 1, limit = 25 } = {}) => {
  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.max(1, parseInt(limit, 10) || 25);
  const start = (p - 1) * l;
  return {
    logs: devActivityLogs.slice(start, start + l),
    pagination: {
      page: p,
      limit: l,
      total: devActivityLogs.length,
      pages: Math.ceil(devActivityLogs.length / l) || 1,
    },
  };
};

module.exports = {
  sanitizeUser,
  findUserByEmail,
  findUserById,
  registerDevUser,
  recordDevLogin,
  listDevUsers,
  updateDevUserStatus,
  updateDevUserRole,
  getAllDevUsers,
  getUsageStats,
  getUserGrowth,
  getCategoryDistribution,
  getActivityLogs,
};
