import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export interface Column<T> {
  key: keyof T | string;
  header?: string;
  label?: string;
  render?: (value: unknown, row: T, index: number) => React.ReactNode;
  width?: string;
}

interface TableAction<T> {
  label: string;
  onClick: (row: T) => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  pagination?: {
    pageSize: number;
    currentPage: number;
    total: number;
    onPageChange: (page: number) => void;
  };
  emptyMessage?: string;
  striped?: boolean;
  hover?: boolean;
  actions?: TableAction<T>[];
  className?: string;
}

export function Table<T extends Record<string, unknown>>({
  columns,
  data,
  loading = false,
  pagination,
  emptyMessage = 'No data available',
  striped = true,
  hover = true,
  actions,
  className = '',
}: TableProps<T>) {
  const displayData = useMemo(() => {
    if (!pagination) return data;

    const start = (pagination.currentPage - 1) * pagination.pageSize;
    const end = start + pagination.pageSize;
    return data.slice(start, end);
  }, [data, pagination]);

  const totalPages = pagination
    ? Math.ceil(pagination.total / pagination.pageSize)
    : 1;

  const renderCell = (column: Column<T>, row: T, rowIndex: number) => {
    if (column.render) {
      return column.render(row[column.key as keyof T], row, rowIndex);
    }
    const value = row[column.key as keyof T];
    return value !== null && value !== undefined ? String(value) : '-';
  };

  return (
    <div className={`overflow-hidden rounded-lg border border-gray-200 ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-gray-200 bg-gray-50">
            <tr>
              {columns.map((column) => (
                <th
                  key={String(column.key)}
                  className={`px-6 py-3 text-left text-sm font-semibold text-gray-900 ${column.width || ''}`}
                >
                  {column.header ?? column.label}
                </th>
              ))}
              {actions && actions.length > 0 ? (
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                  Actions
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length + (actions?.length ? 1 : 0)} className="px-6 py-8 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <svg
                      className="h-5 w-5 animate-spin text-blue-600"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    <span className="text-sm text-gray-600">Loading...</span>
                  </div>
                </td>
              </tr>
            ) : displayData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions?.length ? 1 : 0)} className="px-6 py-8 text-center">
                  <p className="text-sm text-gray-600">{emptyMessage}</p>
                </td>
              </tr>
            ) : (
              displayData.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className={`border-b border-gray-200 ${
                    striped && rowIndex % 2 !== 0 ? 'bg-gray-50' : ''
                  } ${hover ? 'hover:bg-gray-100' : ''} transition-colors duration-150`}
                >
                  {columns.map((column) => (
                    <td
                      key={String(column.key)}
                      className="px-6 py-4 text-sm text-gray-700"
                    >
                      {renderCell(column, row, rowIndex)}
                    </td>
                  ))}
                  {actions ? (
                    <td className="px-6 py-4 text-sm text-gray-700 space-x-2">
                      {actions.map((action) => (
                        <Button
                          key={action.label}
                          variant={action.variant || 'secondary'}
                          size="sm"
                          onClick={() => action.onClick(row)}
                        >
                          {action.label}
                        </Button>
                      ))}
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 bg-white px-6 py-3">
          <div className="text-sm text-gray-600">
            Page {pagination.currentPage} of {totalPages}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                pagination.onPageChange(Math.max(1, pagination.currentPage - 1))
              }
              disabled={pagination.currentPage === 1}
              className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <button
              onClick={() =>
                pagination.onPageChange(Math.min(totalPages, pagination.currentPage + 1))
              }
              disabled={pagination.currentPage === totalPages}
              className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Next page"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

Table.displayName = 'Table';
