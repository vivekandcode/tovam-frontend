import { Navigate, Route, Routes } from 'react-router';
import { ErrorBoundary, ToastProvider } from './components/common';
import { ThemeProvider } from './lib/theme';
import { AppShell } from './components/layout/AppShell';
import { ApiLogsPage } from './features/api-logs/ApiLogsPage';
import { AssistantPage } from './features/assistant/AssistantPage';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { LoginPage } from './features/auth/LoginPage';
import { ProtectedRoute, PublicOnlyRoute } from './features/auth/ProtectedRoute';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ExpensesListPage } from './features/expenses/ExpensesListPage';
import { LlmCreatePage } from './features/llms/LlmCreatePage';
import { LlmEditPage } from './features/llms/LlmEditPage';
import { LlmsListPage } from './features/llms/LlmsListPage';
import { NotificationsPage } from './features/notifications/NotificationsPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TaskCreatePage } from './features/tasks/TaskCreatePage';
import { TaskEditPage } from './features/tasks/TaskEditPage';
import { TasksListPage } from './features/tasks/TasksListPage';

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <ToastProvider>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/tasks" element={<TasksListPage />} />
                <Route path="/tasks/new" element={<TaskCreatePage />} />
                <Route path="/tasks/:id/edit" element={<TaskEditPage />} />
                <Route path="/expenses" element={<ExpensesListPage />} />
                <Route path="/llms" element={<LlmsListPage />} />
                <Route path="/llms/new" element={<LlmCreatePage />} />
                <Route path="/llms/:id/edit" element={<LlmEditPage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/api-logs" element={<ApiLogsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/reminders" element={<Navigate to="/notifications" replace />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
        </ToastProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
