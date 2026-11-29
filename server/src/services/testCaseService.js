const { parse } = require('csv-parse/sync');
const prisma = require('../config/db');
const { AppError } = require('../middleware/error');
const { CATEGORIES, FORMATS } = require('../validators/testCaseValidator');

async function verifyTestCaseAccess(testCaseId, user) {
  const tc = await prisma.testCase.findUnique({
    where: { id: testCaseId },
    include: { project: true },
  });

  if (!tc) {
    throw new AppError('Test case not found.', 404);
  }
  if (tc.project.userId !== user.id && user.role !== 'ADMIN') {
    throw new AppError('You do not have access to this test case.', 403);
  }
  return tc;
}

async function listTestCases(projectId, { search, category, page = 1, limit = 50 }) {
  const where = {
    projectId,
    ...(category && category !== 'ALL' ? { category } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { input: { contains: search, mode: 'insensitive' } },
            { expectedBehavior: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (Number(page) - 1) * Number(limit);

  const [items, total] = await Promise.all([
    prisma.testCase.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: Number(limit),
    }),
    prisma.testCase.count({ where }),
  ]);

  return { items, total, page: Number(page), limit: Number(limit) };
}

async function getTestCase(testCaseId, user) {
  return verifyTestCaseAccess(testCaseId, user);
}

async function createTestCase(projectId, data) {
  return prisma.testCase.create({
    data: {
      projectId,
      name: data.name,
      input: data.input,
      expectedBehavior: data.expectedBehavior,
      evaluationCriteria: data.evaluationCriteria || null,
      expectedFormat: data.expectedFormat || 'TEXT',
      category: data.category || 'ACCURACY',
      deterministicRules: data.deterministicRules || null,
    },
  });
}

async function updateTestCase(testCaseId, user, data) {
  await verifyTestCaseAccess(testCaseId, user);
  return prisma.testCase.update({
    where: { id: testCaseId },
    data,
  });
}

async function deleteTestCase(testCaseId, user) {
  await verifyTestCaseAccess(testCaseId, user);
  await prisma.testCase.delete({ where: { id: testCaseId } });
}

async function importTestCasesFromCsv(projectId, csvBuffer) {
  let records;
  try {
    records = parse(csvBuffer.toString('utf8'), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch {
    throw new AppError('Invalid CSV format. Please check headers and quotes.', 400);
  }

  if (!records.length) {
    throw new AppError('CSV file contains no rows.', 400);
  }

  const toCreate = records.map((row, idx) => {
    const name = row.name || row.Name;
    const input = row.input || row.Input;
    const expectedBehavior =
      row.expectedBehavior || row.expected_behavior || row.ExpectedBehavior;

    if (!name || !input || !expectedBehavior) {
      throw new AppError(
        `Row ${idx + 2} is missing required columns (name, input, expectedBehavior).`,
        400
      );
    }

    const rawCat = (row.category || row.Category || 'ACCURACY').toUpperCase().replace(/\s+/g, '_');
    const category = CATEGORIES.includes(rawCat) ? rawCat : 'ACCURACY';

    const rawFormat = (row.expectedFormat || row.expected_format || 'TEXT').toUpperCase();
    const expectedFormat = FORMATS.includes(rawFormat) ? rawFormat : 'TEXT';

    return {
      projectId,
      name,
      input,
      expectedBehavior,
      evaluationCriteria: row.evaluationCriteria || row.evaluation_criteria || null,
      expectedFormat,
      category,
    };
  });

  const result = await prisma.testCase.createMany({ data: toCreate });
  return { importedCount: result.count };
}

module.exports = {
  listTestCases,
  getTestCase,
  createTestCase,
  updateTestCase,
  deleteTestCase,
  importTestCasesFromCsv,
};
