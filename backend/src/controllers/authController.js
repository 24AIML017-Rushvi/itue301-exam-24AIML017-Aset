import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Customer from '../models/Customer.js';
import AppError from '../utils/AppError.js';

function signAuthToken(customerDoc) {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new AppError('Server JWT configuration is missing.', 500);
  }

  const id = customerDoc._id.toString();
  return jwt.sign(
    {
      sub: id,
      id,
      email: customerDoc.email,
      name: customerDoc.name,
      role: customerDoc.role,
    },
    jwtSecret,
    { expiresIn: '24h' }
  );
}

function sanitizeCustomer(customerDoc) {
  return {
    id: customerDoc._id.toString(),
    name: customerDoc.name,
    email: customerDoc.email,
    role: customerDoc.role,
  };
}

/**
 * POST /api/v1/auth/register
 */
export async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    if (role && role !== 'customer') {
      throw new AppError('Public registration is restricted to customer accounts.', 403);
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await Customer.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newCustomer = await Customer.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'customer',
    });

    const token = signAuthToken(newCustomer);
    const safeUser = sanitizeCustomer(newCustomer);

    return res.status(201).json({
      message: 'Customer registered successfully.',
      token,
      role: safeUser.role,
      user: safeUser,
      customer: { id: safeUser.id, name: safeUser.name, email: safeUser.email },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/auth/login
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const customerDoc = await Customer.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!customerDoc) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, customerDoc.passwordHash);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signAuthToken(customerDoc);
    const safeUser = sanitizeCustomer(customerDoc);

    return res.status(200).json({
      message: 'Login successful.',
      token,
      role: safeUser.role,
      user: safeUser,
      customer: { id: safeUser.id, name: safeUser.name, email: safeUser.email },
    });
  } catch (err) {
    return next(err);
  }
}
