import { Navigate, Route, Routes } from 'react-router';
import { ErrorBoundary, ToastProvider } from './components/common';
import { ThemeProvider } from './lib/theme';
import { AppShell } from './components/layout/AppShell';
import { RolesPage } from './features/admin/RolesPage';
import { UsersPage } from './features/admin/UsersPage';
import { ApiLogsPage } from './features/api-logs/ApiLogsPage';
import { AssistantPage } from './features/assistant/AssistantPage';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { LoginPage } from './features/auth/LoginPage';
import { ProtectedRoute, PublicOnlyRoute } from './features/auth/ProtectedRoute';
import { RegisterPage } from './features/auth/RegisterPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ExpensesListPage } from './features/expenses/ExpensesListPage';
import { FallbackChainPage } from './features/llms/FallbackChainPage';
import { ProviderCreatePage } from './features/llms/ProviderCreatePage';
import { ProviderEditPage } from './features/llms/ProviderEditPage';
import { ProvidersListPage } from './features/llms/ProvidersListPage';
import { NotificationsPage } from './features/notifications/NotificationsPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TaskCreatePage } from './features/tasks/TaskCreatePage';
import { TaskEditPage } from './features/tasks/TaskEditPage';
import { TasksListPage } from './features/tasks/TasksListPage';
import { TaskViewPage } from './features/tasks/TaskViewPage';

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <ToastProvider>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/tasks" element={<TasksListPage />} />
                <Route path="/tasks/new" element={<TaskCreatePage />} />
                <Route path="/tasks/:id" element={<TaskViewPage />} />
                <Route path="/tasks/:id/edit" element={<TaskEditPage />} />
                <Route path="/expenses" element={<ExpensesListPage />} />
                <Route path="/llm-providers" element={<ProvidersListPage />} />
                <Route path="/llm-providers/new" element={<ProviderCreatePage />} />
                <Route path="/llm-providers/:id/edit" element={<ProviderEditPage />} />
                <Route path="/fallback-chain" element={<FallbackChainPage />} />
                <Route path="/llms" element={<Navigate to="/llm-providers" replace />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/api-logs" element={<ApiLogsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/admin" element={<Navigate to="/admin/roles" replace />} />
                <Route path="/admin/roles" element={<RolesPage />} />
                <Route path="/admin/users" element={<UsersPage />} />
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
