import React, { useState } from 'react';
import { Eye, EyeOff, Upload } from 'lucide-react';

interface FormFieldProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  error?: string;
  children: React.ReactNode;
  required?: boolean;
}

export const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  ({ label, error, required = false, className = '', children, ...props }, ref) => (
    <div ref={ref} className={`mb-4 flex flex-col gap-1.5 ${className}`} {...props}>
      {label && (
        <label className="text-sm font-medium text-gray-900">
          {label}
          {required && <span className="text-red-600"> *</span>}
        </label>
      )}
      {children}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
);

FormField.displayName = 'FormField';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ error = false, className = '', ...props }, ref) => (
    <input
      ref={ref}
      className={`rounded-lg border px-4 py-2 text-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0 ${
        error
          ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
          : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
      } ${className}`}
      autoComplete={props.type === 'email' ? 'email' : props.autoComplete}
      {...props}
    />
  )
);

Input.displayName = 'Input';

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ error = false, className = '', ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
      <div className="relative">
        <Input
          ref={ref}
          type={showPassword ? 'text' : 'password'}
          error={error}
          className={`pr-10 ${className}`}
          autoComplete="current-password"
          {...props}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
          tabIndex={-1}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ error = false, className = '', ...props }, ref) => (
    <textarea
      ref={ref}
      className={`rounded-lg border px-4 py-2 text-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0 resize-vertical ${
        error
          ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
          : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
      } ${className}`}
      {...props}
    />
  )
);

Textarea.displayName = 'Textarea';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
  options?: Array<{ value: string; label: string }>;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ error = false, options = [], className = '', children, ...props }, ref) => (
    <select
      ref={ref}
      className={`rounded-lg border px-4 py-2 text-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0 appearance-none bg-no-repeat bg-right ${
        error
          ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
          : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
      } ${className}`}
      style={{
        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m2 5 6 6 6-6'/%3e%3c/svg%3e")`,
        backgroundPosition: 'right 0.5rem center',
        backgroundSize: '1.5em 1.5em',
        paddingRight: '2.5rem',
      }}
      {...props}
    >
      {options.length > 0
        ? options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))
        : children}
    </select>
  )
);

Select.displayName = 'Select';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, error = false, className = '', ...props }, ref) => (
    <label className="flex items-center gap-2">
      <input
        ref={ref}
        type="checkbox"
        className={`h-4 w-4 rounded border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0 ${
          error
            ? 'border-red-300 accent-red-600 focus:ring-red-200'
            : 'border-gray-300 accent-blue-600 focus:ring-blue-200'
        } ${className}`}
        {...props}
      />
      {label && <span className="text-sm text-gray-900">{label}</span>}
    </label>
  )
);

Checkbox.displayName = 'Checkbox';

interface FileInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  helpText?: string;
}

export const FileInput = React.forwardRef<HTMLInputElement, FileInputProps>(
  ({ error = false, helpText, className = '', ...props }, ref) => {
    const [fileName, setFileName] = useState<string>('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.length) {
        setFileName(e.target.files[0].name);
      }
      props.onChange?.(e);
    };

    return (
      <div>
        <div className="flex items-center gap-2">
          <label className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors duration-200 ${
            error
              ? 'border-red-300 text-red-600 hover:bg-red-50'
              : 'border-gray-300 text-gray-700 hover:bg-gray-50'
          } ${className}`}>
            <Upload className="h-4 w-4" />
            <span>Choose file</span>
            <input
              ref={ref}
              type="file"
              className="hidden"
              onChange={handleChange}
              {...props}
            />
          </label>
          {fileName && (
            <span className="text-sm text-gray-600">{fileName}</span>
          )}
        </div>
        {helpText && (
          <p className={`mt-1 text-xs ${error ? 'text-red-600' : 'text-gray-500'}`}>
            {helpText}
          </p>
        )}
      </div>
    );
  }
);

FileInput.displayName = 'FileInput';

interface FormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  children: React.ReactNode;
}

export const Form = React.forwardRef<HTMLFormElement, FormProps>(
  ({ className = '', children, ...props }, ref) => (
    <form ref={ref} className={`space-y-4 ${className}`} {...props}>
      {children}
    </form>
  )
);

Form.displayName = 'Form';
