import React, { ReactNode } from 'react';
import TRIOOH from '../components/TRIOOH.jpg';

interface AuthLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children, title, subtitle }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <img src={TRIOOH} alt="DGDrive logo" className="mx-auto h-20 w-auto rounded-xl shadow-sm" />
          <p className="text-slate-600 mt-3">Digital Gallery Management System</p>
        </div>

        {/* Auth Card */}
        <div className="bg-white rounded-xl shadow-lg p-8 border border-slate-200">
          {/* Title and Subtitle */}
          {title && (
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">{title}</h2>
              {subtitle && <p className="text-slate-600">{subtitle}</p>}
            </div>
          )}

          {/* Form Content */}
          <div>{children}</div>

          {/* Footer Info */}
          <div className="mt-6 pt-6 border-t border-slate-200">
            <p className="text-center text-sm text-slate-600">
              By continuing, you agree to our{' '}
              <a href="#" className="text-blue-600 hover:text-blue-700 font-medium">
                Terms of Service
              </a>{' '}
              and{' '}
              <a href="#" className="text-blue-600 hover:text-blue-700 font-medium">
                Privacy Policy
              </a>
            </p>
          </div>
        </div>

        {/* Support Links */}
        <div className="mt-6 text-center text-sm text-slate-600">
          <p>
            Need help?{' '}
            <a href="#" className="text-blue-600 hover:text-blue-700 font-medium">
              Contact support
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
