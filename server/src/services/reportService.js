const { Parser } = require('json2csv');
const PDFDocument = require('pdfkit');
const prisma = require('../config/db');
const { AppError } = require('../middleware/error');

async function getRunForReport(runId, user) {
  const run = await prisma.testRun.findUnique({
    where: { id: runId },
    include: {
      project: true,
      promptVersion: {
        include: { prompt: true },
      },
      testResults: {
        orderBy: { createdAt: 'asc' },
        include: {
          testCase: true,
          evaluation: true,
        },
      },
    },
  });

  if (!run) throw new AppError('Evaluation run not found.', 404);
  if (run.project.userId !== user.id && user.role !== 'ADMIN') {
    throw new AppError('You do not have access to this report.', 403);
  }

  return run;
}

async function generateRunCsv(runId, user) {
  const run = await getRunForReport(runId, user);

  const rows = run.testResults.map((r) => ({
    Project: run.project.name,
    Prompt: run.promptVersion.prompt.name,
    PromptVersion: `v${run.promptVersion.versionNumber}`,
    Model: r.modelIdentifier,
    TestCase: r.testCase.name,
    Category: r.testCase.category,
    ExecutionStatus: r.executionStatus,
    EvaluationStatus: r.evaluation?.status || 'N/A',
    OverallScore: r.evaluation?.overallScore ?? 'N/A',
    AccuracyScore: r.evaluation?.accuracyScore ?? 'N/A',
    RelevanceScore: r.evaluation?.relevanceScore ?? 'N/A',
    CompletenessScore: r.evaluation?.completenessScore ?? 'N/A',
    InstructionScore: r.evaluation?.instructionScore ?? 'N/A',
    FormatScore: r.evaluation?.formatScore ?? 'N/A',
    LatencyMs: r.executionTimeMs ?? 'N/A',
    TotalTokens: r.totalTokens ?? 'N/A',
    Explanation: r.evaluation?.explanation || r.errorMessage || '',
  }));

  const parser = new Parser();
  const csv = parser.parse(rows);
  return { csv, filename: `evalforge-run-${run.id.slice(0, 8)}.csv` };
}

async function streamRunPdf(runId, user, res) {
  const run = await getRunForReport(runId, user);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="evalforge-report-${run.id.slice(0, 8)}.pdf"`
  );

  const doc = new PDFDocument({ margin: 45, size: 'A4' });
  doc.pipe(res);

  // Header
  doc.fontSize(20).fillColor('#4f46e5').text('EvalForge Evaluation Report');
  doc.moveDown(0.3);
  doc.fontSize(10).fillColor('#475569').text(`Generated: ${new Date().toLocaleString()}`);
  doc.moveDown(1);

  // Run Metadata
  doc.fontSize(12).fillColor('#0f172a').text('Run Summary', { underline: true });
  doc.moveDown(0.4);
  doc.fontSize(10).fillColor('#1e293b');
  doc.text(`Project: ${run.project.name} (${run.project.category})`);
  doc.text(`Prompt: ${run.promptVersion.prompt.name} — Version v${run.promptVersion.versionNumber}`);
  doc.text(`Model: ${run.modelIdentifier} | Evaluator: ${run.evaluatorModel}`);
  doc.text(`Run Date: ${new Date(run.createdAt).toLocaleString()}`);
  doc.text(`Status: ${run.status}`);
  doc.text(
    `Results: ${run.passedTests} Passed / ${run.failedTests} Failed / ${run.needsReviewTests} Needs Review (Total: ${run.totalTests})`
  );
  doc.text(`Average Score: ${run.averageScore != null ? `${run.averageScore.toFixed(1)}%` : 'N/A'}`);
  doc.moveDown(1);

  // Individual Test Details
  doc.fontSize(12).fillColor('#0f172a').text('Test Case Details', { underline: true });
  doc.moveDown(0.5);

  run.testResults.forEach((r, idx) => {
    if (doc.y > 700) doc.addPage();
    const evalStatus = r.evaluation?.status || r.executionStatus;
    const score = r.evaluation?.overallScore != null ? `${r.evaluation.overallScore}%` : 'N/A';

    doc.fontSize(10.5).fillColor('#0f172a').text(`${idx + 1}. ${r.testCase.name} [${r.testCase.category}]`);
    doc.fontSize(9.5).fillColor('#334155').text(`Status: ${evalStatus} | Score: ${score} | Latency: ${r.executionTimeMs ?? 'N/A'} ms`);

    if (r.evaluation?.explanation) {
      doc.fontSize(9).fillColor('#475569').text(`Evaluator Notes: ${r.evaluation.explanation}`);
    } else if (r.errorMessage) {
      doc.fontSize(9).fillColor('#dc2626').text(`Error: ${r.errorMessage}`);
    }
    doc.moveDown(0.6);
  });

  doc.end();
}

module.exports = { generateRunCsv, streamRunPdf };
