import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
  onClick?: () => void;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, className = '' }) => (
  <nav aria-label="Breadcrumb" className={`mb-6 text-sm text-slate-500 ${className}`}>
    <ol className="flex flex-wrap items-center gap-2">
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`} className="flex items-center gap-2">
          {index > 0 && <ChevronRight className="h-4 w-4 text-slate-400" />}
          {item.onClick ? (
            <button
              type="button"
              onClick={item.onClick}
              className="text-slate-600 hover:text-slate-900 font-medium transition-colors"
            >
              {item.label}
            </button>
          ) : item.to ? (
            <Link
              to={item.to}
              className="text-slate-600 hover:text-slate-900 font-medium transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-slate-500">{item.label}</span>
          )}
        </li>
      ))}
    </ol>
  </nav>
);

Breadcrumb.displayName = 'Breadcrumb';
