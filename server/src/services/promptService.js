const { diffLines } = require('diff');
const prisma = require('../config/db');
const { AppError } = require('../middleware/error');

async function verifyPromptAccess(promptId, user) {
  const prompt = await prisma.prompt.findUnique({
    where: { id: promptId },
    include: { project: true },
  });

  if (!prompt) {
    throw new AppError('Prompt not found.', 404);
  }
  if (prompt.project.userId !== user.id && user.role !== 'ADMIN') {
    throw new AppError('You do not have access to this prompt.', 403);
  }
  return prompt;
}

async function listProjectPrompts(projectId) {
  return prisma.prompt.findMany({
    where: { projectId },
    orderBy: { updatedAt: 'desc' },
    include: {
      versions: {
        take: 1,
        orderBy: { versionNumber: 'desc' },
      },
      _count: { select: { versions: true } },
    },
  });
}

async function createPromptWithInitialVersion(projectId, userId, data) {
  return prisma.$transaction(async (tx) => {
    const prompt = await tx.prompt.create({
      data: {
        projectId,
        name: data.name,
        description: data.description || null,
      },
    });

    const version = await tx.promptVersion.create({
      data: {
        promptId: prompt.id,
        createdById: userId,
        versionNumber: 1,
        systemPrompt: data.systemPrompt,
        userTemplate: data.userTemplate || '{{input}}',
        commitMessage: data.commitMessage || 'Initial version',
        modelConfig: data.modelConfig || { temperature: 0.7, maxOutputTokens: 1024 },
      },
    });

    return { prompt, latestVersion: version };
  });
}

async function getPromptWithVersions(promptId, user) {
  await verifyPromptAccess(promptId, user);

  return prisma.prompt.findUnique({
    where: { id: promptId },
    include: {
      project: { select: { id: true, name: true } },
      versions: {
        orderBy: { versionNumber: 'desc' },
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });
}

async function createNewPromptVersion(promptId, user, data) {
  await verifyPromptAccess(promptId, user);

  return prisma.$transaction(async (tx) => {
    const latest = await tx.promptVersion.findFirst({
      where: { promptId },
      orderBy: { versionNumber: 'desc' },
    });

    const nextVersionNumber = latest ? latest.versionNumber + 1 : 1;

    const version = await tx.promptVersion.create({
      data: {
        promptId,
        createdById: user.id,
        versionNumber: nextVersionNumber,
        systemPrompt: data.systemPrompt,
        userTemplate: data.userTemplate || '{{input}}',
        commitMessage: data.commitMessage || `Updated to v${nextVersionNumber}`,
        modelConfig: data.modelConfig || latest?.modelConfig || { temperature: 0.7, maxOutputTokens: 1024 },
      },
    });

    await tx.prompt.update({
      where: { id: promptId },
      data: { updatedAt: new Date() },
    });

    return version;
  });
}

async function restorePromptVersion(promptId, versionId, user) {
  await verifyPromptAccess(promptId, user);

  const sourceVersion = await prisma.promptVersion.findUnique({
    where: { id: versionId },
  });

  if (!sourceVersion || sourceVersion.promptId !== promptId) {
    throw new AppError('Prompt version not found.', 404);
  }

  return createNewPromptVersion(promptId, user, {
    systemPrompt: sourceVersion.systemPrompt,
    userTemplate: sourceVersion.userTemplate,
    commitMessage: `Restored from v${sourceVersion.versionNumber}`,
    modelConfig: sourceVersion.modelConfig,
  });
}

async function diffPromptVersions(promptId, v1Id, v2Id, user) {
  await verifyPromptAccess(promptId, user);

  const [v1, v2] = await Promise.all([
    prisma.promptVersion.findUnique({ where: { id: v1Id } }),
    prisma.promptVersion.findUnique({ where: { id: v2Id } }),
  ]);

  if (!v1 || !v2 || v1.promptId !== promptId || v2.promptId !== promptId) {
    throw new AppError('One or both prompt versions were not found.', 404);
  }

  const systemDiff = diffLines(v1.systemPrompt, v2.systemPrompt);
  const templateDiff = diffLines(v1.userTemplate || '', v2.userTemplate || '');

  return { v1, v2, systemDiff, templateDiff };
}

module.exports = {
  listProjectPrompts,
  createPromptWithInitialVersion,
  getPromptWithVersions,
  createNewPromptVersion,
  restorePromptVersion,
  diffPromptVersions,
};
