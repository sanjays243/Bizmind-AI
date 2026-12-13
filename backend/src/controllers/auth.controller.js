const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const slugify = require('slugify');
const User = require('../models/User');
const Business = require('../models/Business');
const {
  findUserByEmail,
  registerDevUser,
  recordDevLogin,
  sanitizeUser,
} = require('../seed/devUsersStore');

const signDevTokens = (devUser) => {
  const jwtSecret = process.env.JWT_SECRET || 'bizmind_super_secret_key_change_in_production_2024';
  const refreshSecret = process.env.JWT_REFRESH_SECRET || 'bizmind_refresh_secret_change_in_production_2024';
  const accessToken = jwt.sign(
    {
      id: devUser._id,
      role: devUser.role,
      email: devUser.email,
      firstName: devUser.firstName,
      lastName: devUser.lastName,
      fullName: devUser.fullName,
    },
    jwtSecret,
    { expiresIn: '7d' }
  );
  const refreshToken = jwt.sign({ id: devUser._id }, refreshSecret, { expiresIn: '30d' });
  return { accessToken, refreshToken };
};

const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;
  user.save({ validateBeforeSave: false });

  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.refreshToken;

  res.status(statusCode).json({
    success: true,
    message,
    data: { user: userObj, accessToken, refreshToken },
  });
};

// @desc  Register user
// @route POST /api/v1/auth/register
exports.register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, phone, businessName, industry } = req.body;

    if (mongoose.connection.readyState !== 1) {
      if (!email || !password || !firstName) {
        return res.status(400).json({ success: false, message: 'First name, email, and password are required.' });
      }
      if (password.length < 8) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
      }
      if (findUserByEmail(email)) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }
      const newUser = registerDevUser({ firstName, lastName, email, password, phone, businessName, industry });
      const { accessToken, refreshToken } = signDevTokens(newUser);
      return res.status(201).json({
        success: true,
        message: 'Account created successfully. Welcome to BizMind AI!',
        data: { user: sanitizeUser(newUser), accessToken, refreshToken },
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      firstName,
      lastName: lastName || 'User',
      email,
      password,
      phone,
      lastLogin: new Date(),
      loginCount: 1,
      businessProfile: {
        businessName: businessName || '',
        industry: industry || '',
      },
    });

    // Automatically create the user's initial business record in MongoDB if businessName was provided
    if (businessName && businessName.trim()) {
      try {
        const baseSlug = slugify(businessName.trim(), { lower: true, strict: true, trim: true }) || 'business';
        const slug = `${baseSlug}-${Date.now().toString(36)}`;
        await Business.create({
          user: user._id,
          name: businessName.trim(),
          slug,
          category: industry || 'General',
          type: industry || 'General',
          industry: industry || 'General',
          status: 'draft',
          isDefault: true,
          isActive: true,
        });
      } catch (bizErr) {
        console.warn('[REGISTER] Initial business creation warning:', bizErr.message);
      }
    }

    sendTokenResponse(user, 201, res, 'Account created successfully. Welcome to BizMind AI!');
  } catch (err) {
    next(err);
  }
};

// @desc  Login user
// @route POST /api/v1/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password, portal } = req.body;
    const normalizedEmail = (email || '').trim().toLowerCase();

    const checkPortalAccess = (role) => {
      if (portal === 'user' && role === 'admin') {
        return { status: 403, message: 'Administrator accounts must sign in through the separate Admin Login portal.' };
      }
      if (portal === 'admin' && role !== 'admin') {
        return { status: 403, message: 'Access denied. Administrator credentials are required.' };
      }
      return null;
    };

    // Offline development fallback if local MongoDB is not running
    if (mongoose.connection.readyState !== 1) {
      const devUser = findUserByEmail(normalizedEmail);
      if (!devUser || devUser.password !== password) {
        return res.status(401).json({ success: false, message: 'Invalid email or password.' });
      }
      if (!devUser.isActive) {
        return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact support.' });
      }
      const portalErr = checkPortalAccess(devUser.role);
      if (portalErr) {
        return res.status(portalErr.status).json({ success: false, message: portalErr.message });
      }
      recordDevLogin(devUser);
      const { accessToken, refreshToken } = signDevTokens(devUser);
      return res.status(200).json({
        success: true,
        message: 'Login successful. Welcome back!',
        data: { user: sanitizeUser(devUser), accessToken, refreshToken },
      });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password +refreshToken');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact support.' });
    }
    const portalErr = checkPortalAccess(user.role);
    if (portalErr) {
      return res.status(portalErr.status).json({ success: false, message: portalErr.message });
    }
    user.lastLogin = Date.now();
    user.loginCount = (user.loginCount || 0) + 1;
    sendTokenResponse(user, 200, res, 'Login successful. Welcome back!');
  } catch (err) {
    next(err);
  }
};

// @desc  Get current user profile
// @route GET /api/v1/auth/me
exports.getMe = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, data: { user: req.user, businesses: [] } });
    }
    const user = await User.findById(req.user._id);
    const businesses = await Business.find({ user: req.user._id, isActive: true }).select('name type slug metrics isDefault');
    res.json({ success: true, data: { user, businesses } });
  } catch (err) {
    next(err);
  }
};

// @desc  Logout user
// @route POST /api/v1/auth/logout
exports.logout = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState === 1 && req.user?._id) {
      await User.findByIdAndUpdate(req.user._id, { refreshToken: '' });
    }
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};

// @desc  Refresh access token
// @route POST /api/v1/auth/refresh-token
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh token is required.' });
    }
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token.' });
    }
    const newAccessToken = user.generateAccessToken();
    const newRefreshToken = user.generateRefreshToken();
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });
    res.json({ success: true, data: { accessToken: newAccessToken, refreshToken: newRefreshToken } });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    }
    next(err);
  }
};
