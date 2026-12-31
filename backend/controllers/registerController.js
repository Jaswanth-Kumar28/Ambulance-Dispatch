// Owner: Jaydeep (252U1R9047) - User registration controller

const User = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');

// @desc    Register a new user or dispatcher
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role, dispatcherCode } = req.body;

    // Default role is "user" when omitted
    const userRole = role === undefined ? 'user' : role;

    // Registering as dispatcher requires matching DISPATCHER_CODE from .env
    if (userRole === 'dispatcher') {
      if (!process.env.DISPATCHER_CODE) {
        return next(new AppError('Dispatcher registration is not configured on the server', 500));
      }

      if (typeof dispatcherCode !== 'string' || dispatcherCode !== process.env.DISPATCHER_CODE) {
        return next(new AppError('Invalid dispatcher code', 403));
      }
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if email already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(new AppError('Email is already registered', 409));
    }

    // Password is hashed automatically by the User pre-save hook
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: userRole,
    });

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { registerUser };

