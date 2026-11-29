const promptService = require('../services/promptService');

async function listPrompts(req, res, next) {
  try {
    const prompts = await promptService.listProjectPrompts(req.project.id);
    res.status(200).json({ success: true, data: { prompts } });
  } catch (err) {
    next(err);
  }
}

async function createPrompt(req, res, next) {
  try {
    const result = await promptService.createPromptWithInitialVersion(
      req.project.id,
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Prompt created with v1.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getPromptVersions(req, res, next) {
  try {
    const prompt = await promptService.getPromptWithVersions(req.params.promptId, req.user);
    res.status(200).json({ success: true, data: { prompt } });
  } catch (err) {
    next(err);
  }
}

async function createVersion(req, res, next) {
  try {
    const version = await promptService.createNewPromptVersion(
      req.params.promptId,
      req.user,
      req.body
    );
    res.status(201).json({
      success: true,
      message: `Saved immutable version v${version.versionNumber}.`,
      data: { version },
    });
  } catch (err) {
    next(err);
  }
}

async function restoreVersion(req, res, next) {
  try {
    const version = await promptService.restorePromptVersion(
      req.params.promptId,
      req.params.versionId,
      req.user
    );
    res.status(201).json({
      success: true,
      message: `Restored as new version v${version.versionNumber}.`,
      data: { version },
    });
  } catch (err) {
    next(err);
  }
}

async function diffVersions(req, res, next) {
  try {
    const { v1, v2 } = req.query;
    const diffResult = await promptService.diffPromptVersions(
      req.params.promptId,
      v1,
      v2,
      req.user
    );
    res.status(200).json({ success: true, data: diffResult });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPrompts,
  createPrompt,
  getPromptVersions,
  createVersion,
  restoreVersion,
  diffVersions,
};
