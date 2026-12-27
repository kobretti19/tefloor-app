import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import logo from '../logo';

const nav = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/invoices', label: 'Rechnungen' },
  { to: '/clients', label: 'Kunden' },
  { to: '/products', label: 'Produkte' },
  { to: '/settings', label: 'Einstellungen' },
];

export default function Layout() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function logout() {
    localStorage.removeItem('token');
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 h-12 sm:h-16 flex items-center justify-between">

          {/* Logo: скриено на мобилно, видливо на sm+ */}
          <img src={logo} alt="Tefloor" className="hidden sm:block h-11 w-auto" />

          {/* Текст наместо лого на мобилно */}
          <span className="sm:hidden text-base font-bold tracking-tight text-gray-800">Tefloor</span>

          {/* Desktop nav */}
          <nav className="hidden md:flex gap-1">
            {nav.map(n => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `px-4 py-2 rounded text-sm font-medium transition-colors ${
                    isActive ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <button onClick={logout} className="hidden md:block text-sm text-gray-500 hover:text-gray-800">
              Abmelden
            </button>
            {/* Hamburger */}
            <button
              onClick={() => setOpen(o => !o)}
              className="md:hidden flex flex-col gap-1.5 p-1.5"
              aria-label="Menü"
            >
              <span className={`block w-5 h-0.5 bg-gray-700 transition-transform ${open ? 'translate-y-2 rotate-45' : ''}`} />
              <span className={`block w-5 h-0.5 bg-gray-700 transition-opacity ${open ? 'opacity-0' : ''}`} />
              <span className={`block w-5 h-0.5 bg-gray-700 transition-transform ${open ? '-translate-y-2 -rotate-45' : ''}`} />
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden border-t border-gray-100 bg-white px-3 py-2 space-y-0.5">
            {nav.map(n => (
              <NavLink
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded text-sm font-medium ${
                    isActive ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <button onClick={logout} className="block w-full text-left px-3 py-2 text-sm text-gray-500 hover:text-gray-800">
              Abmelden
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
