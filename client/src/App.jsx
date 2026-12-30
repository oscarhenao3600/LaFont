import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SiteProvider } from './context/SiteContext.jsx';
import { api } from './services/api.js';
import HomePage from './pages/HomePage.jsx';
import CabinDetailPage from './pages/CabinDetailPage.jsx';
import AdminLoginPage from './pages/AdminLoginPage.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminCabins from './pages/admin/AdminCabins.jsx';
import AdminCalendar from './pages/admin/AdminCalendar.jsx';
import AdminReservations from './pages/admin/AdminReservations.jsx';
import AdminContent from './pages/admin/AdminContent.jsx';
import AdminSettings from './pages/admin/AdminSettings.jsx';

function ProtectedAdminRoute({ children }) {
  const { user, checking } = useAuth();
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50 text-sm text-sage-700">
        Verificando sesión segura...
      </div>
    );
  }
  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

function VisitTracker() {
  const location = useLocation();

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    try {
      if (sessionStorage.getItem('lafont_visit_tracked') === '1') return;
      sessionStorage.setItem('lafont_visit_tracked', '1');
    } catch {
      // continue if sessionStorage is restricted
    }

    const params = new URLSearchParams(location.search || '');
    const utmSource = params.get('utm_source') || params.get('source') || '';
    api
      .trackVisit({
        path: location.pathname || '/',
        referrer: typeof document !== 'undefined' ? document.referrer || '' : '',
        utmSource,
      })
      .catch(() => {});
  }, [location.pathname, location.search]);

  return null;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <SiteProvider>
          <BrowserRouter>
            <VisitTracker />
            <Routes>
              {/* Public Client Role */}
              <Route path="/" element={<HomePage />} />
              <Route path="/cabana/:slug" element={<CabinDetailPage />} />

              {/* Administrator Role */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedAdminRoute>
                    <AdminLayout />
                  </ProtectedAdminRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="cabanas" element={<AdminCabins />} />
                <Route path="calendario" element={<AdminCalendar />} />
                <Route path="reservas" element={<AdminReservations />} />
                <Route path="contenido" element={<AdminContent />} />
                <Route path="configuracion" element={<AdminSettings />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SiteProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
