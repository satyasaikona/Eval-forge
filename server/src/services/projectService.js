const prisma = require('../config/db');

async function listUserProjects(userId) {
  const projects = await prisma.project.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: {
      _count: {
        select: {
          prompts: true,
          testCases: true,
          testRuns: true,
        },
      },
      testRuns: {
        take: 1,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          averageScore: true,
          createdAt: true,
        },
      },
    },
  });

  return projects.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    category: p.category,
    aiProvider: p.aiProvider,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    promptCount: p._count.prompts,
    testCaseCount: p._count.testCases,
    testRunCount: p._count.testRuns,
    latestRun: p.testRuns[0] || null,
  }));
}

async function getProjectDetails(projectId) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      _count: {
        select: {
          prompts: true,
          testCases: true,
          testRuns: true,
        },
      },
      prompts: {
        orderBy: { updatedAt: 'desc' },
        include: {
          versions: {
            take: 1,
            orderBy: { versionNumber: 'desc' },
            select: {
              id: true,
              versionNumber: true,
              commitMessage: true,
              createdAt: true,
            },
          },
          _count: {
            select: { versions: true },
          },
        },
      },
      testRuns: {
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          promptVersion: {
            select: {
              versionNumber: true,
              prompt: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  return project;
}

async function createProject(userId, data) {
  return prisma.project.create({
    data: {
      userId,
      name: data.name,
      description: data.description || null,
      category: data.category,
      aiProvider: data.aiProvider || 'GEMINI',
    },
  });
}

async function updateProject(projectId, data) {
  return prisma.project.update({
    where: { id: projectId },
    data,
  });
}

async function deleteProject(projectId) {
  await prisma.project.delete({
    where: { id: projectId },
  });
}

module.exports = {
  listUserProjects,
  getProjectDetails,
  createProject,
  updateProject,
  deleteProject,
};
