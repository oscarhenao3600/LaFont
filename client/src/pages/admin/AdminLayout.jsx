import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Home,
  CalendarDays,
  ClipboardList,
  FileEdit,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/admin', label: 'Resumen', icon: LayoutDashboard, end: true },
  { to: '/admin/cabanas', label: 'Cabañas y Fotos', icon: Home },
  { to: '/admin/calendario', label: 'Calendario y Bloqueos', icon: CalendarDays },
  { to: '/admin/reservas', label: 'Reservas WhatsApp', icon: ClipboardList },
  { to: '/admin/contenido', label: 'Contenido Web (CMS)', icon: FileEdit },
  { to: '/admin/configuracion', label: 'WhatsApp, Redes y Ajustes', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="flex min-h-screen bg-cream-50 text-ink">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-sage-950 text-cream-100 transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-3">
            <img
              src="/images/brand/logo-white.png"
              alt="La Font"
              className="h-11 w-auto object-contain"
            />
            <div>
              <div className="font-serif text-lg font-semibold leading-none text-white">
                La Font Admin
              </div>
              <div className="mt-1 flex items-center gap-1 text-[10px] uppercase tracking-widest text-gold-400">
                <ShieldCheck className="h-3 w-3" />
                <span>CMS Seguro</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-cream-200 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-4 py-6">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-sage-500 text-white shadow-sm'
                    : 'text-cream-200/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2">
          <Link
            to="/"
            target="_blank"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium text-cream-100 transition-colors hover:bg-white/10"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Ver Sitio Público</span>
          </Link>

          <div className="flex items-center justify-between rounded-xl bg-white/5 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">{user?.name}</div>
              <div className="truncate text-[11px] text-cream-200/60">{user?.email}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              className="rounded-lg p-2 text-rose-300 transition-colors hover:bg-rose-500/20"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-sage-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl border border-sage-200 p-2 text-ink"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-serif text-xl font-semibold text-ink">La Font Ecolodge</span>
          <Link to="/" className="text-xs font-semibold text-sage-600">
            Ver web
          </Link>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
