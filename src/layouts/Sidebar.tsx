import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth, usePermissions } from '../hooks/useAuth';
import { useAppDispatch } from '../redux/hooks';
import { logout } from '../redux/slices/authSlice';
import { Button } from '../components/index';
import { sidebarNavigation } from '../config/sidebarConfig';
import TRIOOH from '../components/TRIOOH.jpg';
import {
  LogOut,
  Menu,
} from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen = true }) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAuth();
  const { hasAnyPermission, isSuperAdmin } = usePermissions();
  const [isExpanded, setIsExpanded] = useState(isOpen);

  const navigationLinks = sidebarNavigation.filter((item) => {
    if (!item.permissions || item.permissions.length === 0) return true;
    return isSuperAdmin() || hasAnyPermission(item.permissions);
  });

  const handleLogout = async () => {
    try {
      await dispatch(logout()).unwrap();
      navigate('/login');
    } catch (err) {
      console.error('Logout failed:', err);
      navigate('/login');
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <aside
      className={`fixed left-0 top-0 h-full bg-slate-900 text-white transition-transform duration-300 z-40 flex flex-col justify-between ${
        isExpanded ? 'w-64' : 'w-20'
      } ${!isOpen ? '-translate-x-full' : ''} md:translate-x-0`}
    >
      <div>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <div className={`overflow-hidden transition-all ${isExpanded ? 'w-full' : 'w-0'}`}>
            <img src={TRIOOH} alt="DGDrive logo" className="h-10 w-auto object-contain" />
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 hover:bg-slate-800 rounded-lg flex-shrink-0"
            aria-label="Toggle sidebar"
          >
            <Menu size={20} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-4 overflow-y-auto">
          <ul className="space-y-2">
            {navigationLinks.map((link) => {
              const IconComponent = link.icon;
              return (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    {IconComponent && (
                      <IconComponent size={20} className="flex-shrink-0" />
                    )}
                    <span className={`overflow-hidden transition-all ${isExpanded ? 'opacity-100 w-auto' : 'opacity-0 w-0'}`}>
                      {link.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* User Profile Section */}
      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center justify-between gap-3">
          {user && (
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center flex-shrink-0">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.displayName} className="w-full h-full rounded-full" />
                ) : (
                  <span className="text-white font-semibold">
                    {user.displayName.substring(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              {isExpanded && (
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-semibold truncate">{user.displayName}</p>
                  <p className="text-xs text-slate-400 truncate">{user.email}</p>
                </div>
              )}
            </div>
          )}

          <Button
            onClick={handleLogout}
            variant="secondary"
            className="flex h-11 w-11 items-center justify-center rounded-full p-0"
            aria-label="Logout"
          >
            <LogOut size={18} />
          </Button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
