import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/auth/ProtectedRoute';

const HomePage = lazy(() => import('./pages/HomePage'));
const CameraPage = lazy(() => import('./pages/CameraPage'));
const PalettePage = lazy(() => import('./pages/PalettePage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[40vh]">
      <div className="w-6 h-6 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route
                path="/"
                element={<Suspense fallback={<PageLoader />}><HomePage /></Suspense>}
              />
              <Route
                path="/camera"
                element={<Suspense fallback={<PageLoader />}><CameraPage /></Suspense>}
              />
              <Route
                path="/palette"
                element={<Suspense fallback={<PageLoader />}><PalettePage /></Suspense>}
              />
              {/* Protected: harus login untuk melihat History */}
              <Route
                path="/history"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <ProtectedRoute>
                      <HistoryPage />
                    </ProtectedRoute>
                  </Suspense>
                }
              />
              <Route
                path="/about"
                element={<Suspense fallback={<PageLoader />}><AboutPage /></Suspense>}
              />
              <Route
                path="/login"
                element={<Suspense fallback={<PageLoader />}><LoginPage /></Suspense>}
              />
              <Route
                path="/register"
                element={<Suspense fallback={<PageLoader />}><RegisterPage /></Suspense>}
              />
            </Route>
          </Routes>
        </HashRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
