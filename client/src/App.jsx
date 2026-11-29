import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AdminRoute } from './components/layout/AdminRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectDetailsPage } from './pages/ProjectDetailsPage';
import { PromptEditorPage } from './pages/PromptEditorPage';
import { PromptHistoryPage } from './pages/PromptHistoryPage';
import { TestCasesPage } from './pages/TestCasesPage';
import { TestCaseFormPage } from './pages/TestCaseFormPage';
import { RunEvaluationPage } from './pages/RunEvaluationPage';
import { EvaluationProgressPage } from './pages/EvaluationProgressPage';
import { EvaluationResultsPage } from './pages/EvaluationResultsPage';
import { TestResultDetailsPage } from './pages/TestResultDetailsPage';
import { PromptComparisonPage } from './pages/PromptComparisonPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
                  <Route path="/projects/:projectId/prompts/new" element={<PromptEditorPage />} />
                  <Route
                    path="/projects/:projectId/prompts/:promptId/edit"
                    element={<PromptEditorPage />}
                  />
                  <Route
                    path="/projects/:projectId/prompts/:promptId/history"
                    element={<PromptHistoryPage />}
                  />
                  <Route path="/projects/:projectId/test-cases" element={<TestCasesPage />} />
                  <Route path="/projects/:projectId/test-cases/new" element={<TestCaseFormPage />} />
                  <Route
                    path="/projects/:projectId/test-cases/:testCaseId/edit"
                    element={<TestCaseFormPage />}
                  />
                  <Route path="/projects/:projectId/evaluate" element={<RunEvaluationPage />} />
                  <Route path="/projects/:projectId/compare" element={<PromptComparisonPage />} />

                  <Route path="/runs/:runId/progress" element={<EvaluationProgressPage />} />
                  <Route path="/runs/:runId/results" element={<EvaluationResultsPage />} />
                  <Route
                    path="/runs/:runId/results/:resultId"
                    element={<TestResultDetailsPage />}
                  />

                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/settings" element={<SettingsPage />} />

                  <Route element={<AdminRoute />}>
                    <Route path="/admin" element={<AdminPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
