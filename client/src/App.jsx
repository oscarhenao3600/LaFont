import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SiteProvider } from './context/SiteContext.jsx';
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

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <SiteProvider>
          <BrowserRouter>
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
