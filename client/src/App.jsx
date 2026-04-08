import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import HeroPage from './pages/HeroPage';
import RoleSelectPage from './pages/RoleSelectPage';
import LoginPage from './pages/LoginPage';
import OnboardingPage from './pages/OnboardingPage';
import DiagnosticPage from './pages/DiagnosticPage';
import DyslexiaDashboard from './pages/DyslexiaDashboard';
import ADHDDashboard from './pages/ADHDDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import ParentDashboard from './pages/ParentDashboard';

function StudentDashboardRedirect() {
  const { user } = useAuth();
  if (user?.cognitiveProfile === 'ADHD') return <Navigate to="/dashboard/student/adhd" />;
  return <Navigate to="/dashboard/student/dyslexia" />;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <div style={{ width: 48, height: 48, border: '3px solid var(--border-color)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
    </div>
  );

  const getDashboardRoute = () => {
    if (!user) return '/';
    if (user.role === 'Student') {
      if (!user.onboardingComplete) return '/diagnostic';
      return user.cognitiveProfile === 'ADHD' ? '/dashboard/student/adhd' : '/dashboard/student/dyslexia';
    }
    return `/dashboard/${user.role.toLowerCase()}`;
  };

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={user ? <Navigate to={getDashboardRoute()} /> : <HeroPage />} />
      <Route path="/get-started" element={user ? <Navigate to={getDashboardRoute()} /> : <RoleSelectPage />} />
      <Route path="/login" element={user ? <Navigate to={getDashboardRoute()} /> : <LoginPage />} />

      {/* Student routes */}
      <Route path="/onboarding" element={<ProtectedRoute allowedRoles={['Student']}><OnboardingPage /></ProtectedRoute>} />
      <Route path="/diagnostic" element={<ProtectedRoute allowedRoles={['Student']}><DiagnosticPage /></ProtectedRoute>} />
      <Route path="/dashboard/student" element={<ProtectedRoute allowedRoles={['Student']}><StudentDashboardRedirect /></ProtectedRoute>} />
      <Route path="/dashboard/student/dyslexia" element={<ProtectedRoute allowedRoles={['Student']}><DyslexiaDashboard /></ProtectedRoute>} />
      {/* student dashboard can also be viewed by teachers or parents when a studentId is specified */}
      <Route path="/dashboard/student/adhd" element={<ProtectedRoute allowedRoles={['Student', 'Teacher', 'Parent']}><ADHDDashboard /></ProtectedRoute>} />

      {/* Teacher routes */}
      <Route path="/dashboard/teacher" element={<ProtectedRoute allowedRoles={['Teacher']}><TeacherDashboard /></ProtectedRoute>} />

      {/* Parent routes */}
      <Route path="/dashboard/parent" element={<ProtectedRoute allowedRoles={['Parent']}><ParentDashboard /></ProtectedRoute>} />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to={getDashboardRoute()} />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <ThemeProvider>
          <AppRoutes />
        </ThemeProvider>
      </AuthProvider>
    </Router>
  );
}
