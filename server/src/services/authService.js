const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const env = require('../config/env');
const { AppError } = require('../middleware/error');

const DEFAULT_EVALUATION_WEIGHTS = {
  accuracy: 0.3,
  relevance: 0.2,
  completeness: 0.2,
  instruction: 0.15,
  format: 0.15,
};

function signToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

async function registerUser({ name, email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // Create user + default API configuration in one transaction
  const user = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'DEVELOPER',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await tx.aPIConfiguration.create({
      data: {
        userId: createdUser.id,
        provider: 'GEMINI',
        defaultModel: 'gemini-2.5-flash',
        defaultEvaluator: 'gemini-2.5-flash',
        evaluationWeights: DEFAULT_EVALUATION_WEIGHTS,
        passThreshold: 70,
      },
    });

    return createdUser;
  });

  const token = signToken(user);
  return { user, token };
}

async function loginUser({ email, password }) {
  const userRecord = await prisma.user.findUnique({ where: { email } });
  if (!userRecord) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!userRecord.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await bcrypt.compare(password, userRecord.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = {
    id: userRecord.id,
    name: userRecord.name,
    email: userRecord.email,
    role: userRecord.role,
    isActive: userRecord.isActive,
    createdAt: userRecord.createdAt,
  };

  const token = signToken(user);
  return { user, token };
}

async function updateUserProfile(userId, { name, email }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.id !== userId) {
    throw new AppError('Email is already in use by another account.', 409);
  }

  return prisma.user.update({
    where: { id: userId },
    data: { name, email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
}

module.exports = {
  registerUser,
  loginUser,
  updateUserProfile,
  changeUserPassword,
  DEFAULT_EVALUATION_WEIGHTS,
};
