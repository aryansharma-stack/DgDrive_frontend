import React, { useState, useEffect } from 'react';
import { AuthLayout } from '../layouts/index';
import { FormField, PasswordInput, Button, Card } from '../components/index';
import { supabase } from '../utils/supabaseClient';

interface ResetPasswordFormData {
  password: string;
  confirmPassword: string;
}

interface FormError {
  field?: string;
  message: string;
}

const ResetPasswordPage: React.FC = () => {
  const [formData, setFormData] = useState<ResetPasswordFormData>({
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FormError[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isTokenValid, setIsTokenValid] = useState(false);

  // Verify token from URL on component mount
  useEffect(() => {
    const verifyToken = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error || !data.session) {
          setGeneralError(
            'Invalid or expired reset link. Please request a new password reset.'
          );
          return;
        }

        setIsTokenValid(true);
      } catch {
        setGeneralError('Failed to verify reset token. Please try again.');
      }
    };

    verifyToken();
  }, []);

  const validateForm = (): boolean => {
    const newErrors: FormError[] = [];

    if (!formData.password) {
      newErrors.push({ field: 'password', message: 'Password is required' });
    } else if (formData.password.length < 8) {
      newErrors.push({ field: 'password', message: 'Password must be at least 8 characters' });
    } else if (!/(?=.*[a-z])/.test(formData.password)) {
      newErrors.push({ field: 'password', message: 'Password must contain lowercase letters' });
    } else if (!/(?=.*[A-Z])/.test(formData.password)) {
      newErrors.push({ field: 'password', message: 'Password must contain uppercase letters' });
    } else if (!/(?=.*\d)/.test(formData.password)) {
      newErrors.push({ field: 'password', message: 'Password must contain numbers' });
    }

    if (!formData.confirmPassword) {
      newErrors.push({ field: 'confirmPassword', message: 'Please confirm your password' });
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.push({ field: 'confirmPassword', message: 'Passwords do not match' });
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setErrors((prev) => prev.filter((error) => error.field !== name));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: formData.password,
      });

      if (error) {
        setGeneralError(error.message || 'Failed to reset password. Please try again.');
        return;
      }

      setSuccessMessage('Password reset successfully! Redirecting to login...');
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      setGeneralError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const getFieldError = (fieldName: string): string | undefined => {
    return errors.find((error) => error.field === fieldName)?.message;
  };

  if (!isTokenValid && !generalError) {
    return (
      <AuthLayout title="Reset Password">
        <div className="text-center">
          <p className="text-slate-600">Verifying reset link...</p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Create a new password for your account"
    >
      {successMessage && (
        <Card className="mb-4 p-4 bg-green-50 border border-green-200">
          <p className="text-sm text-green-800">{successMessage}</p>
        </Card>
      )}

      {generalError && !successMessage && (
        <Card className="mb-4 p-4 bg-red-50 border border-red-200">
          <p className="text-sm text-red-800">{generalError}</p>
          <a href="/forgot-password" className="text-sm text-blue-600 hover:text-blue-700 font-medium mt-2 inline-block">
            Request a new reset link
          </a>
        </Card>
      )}

      {isTokenValid && !generalError && (
        <form onSubmit={handleSubmit}>
          <FormField
            label="New Password"
            error={getFieldError('password')}
          >
            <PasswordInput
              name="password"
              placeholder="Enter new password"
              value={formData.password}
              onChange={handleChange}
              disabled={isLoading}
              className={getFieldError('password') ? 'border-red-500' : ''}
            />
            <p className="mt-2 text-xs text-slate-600">
              Must be at least 8 characters with uppercase, lowercase, and numbers
            </p>
          </FormField>

          <FormField
            label="Confirm Password"
            error={getFieldError('confirmPassword')}
          >
            <PasswordInput
              name="confirmPassword"
              placeholder="Confirm new password"
              value={formData.confirmPassword}
              onChange={handleChange}
              disabled={isLoading}
              className={getFieldError('confirmPassword') ? 'border-red-500' : ''}
            />
          </FormField>

          <Button
            type="submit"
            variant="primary"
            disabled={isLoading}
            className="w-full mb-4"
          >
            {isLoading ? 'Resetting...' : 'Reset Password'}
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-slate-600">
        <a href="/login" className="text-blue-600 hover:text-blue-700 font-medium">
          Back to login
        </a>
      </p>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
