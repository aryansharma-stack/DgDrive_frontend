import React, { useState } from 'react';
import { AuthLayout } from '../layouts/index';
import { FormField, Input, Button, Card } from '../components/index';
import { supabase } from '../utils/supabaseClient';

interface ForgotPasswordFormData {
  email: string;
}

interface FormError {
  field?: string;
  message: string;
}

const ForgotPasswordPage: React.FC = () => {
  const [formData, setFormData] = useState<ForgotPasswordFormData>({
    email: '',
  });
  const [errors, setErrors] = useState<FormError[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const newErrors: FormError[] = [];

    if (!formData.email) {
      newErrors.push({ field: 'email', message: 'Email is required' });
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.push({ field: 'email', message: 'Invalid email format' });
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
    setSuccessMessage(null);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        setGeneralError(error.message || 'Failed to send reset email. Please try again.');
        return;
      }

      setSuccessMessage(
        'Password reset link has been sent to your email. Please check your inbox and follow the instructions.'
      );
      setFormData({ email: '' });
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

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your email to receive a password reset link"
    >
      {successMessage && (
        <Card className="mb-4 p-4 bg-green-50 border border-green-200">
          <p className="text-sm text-green-800">{successMessage}</p>
        </Card>
      )}

      {generalError && (
        <Card className="mb-4 p-4 bg-red-50 border border-red-200">
          <p className="text-sm text-red-800">{generalError}</p>
        </Card>
      )}

      <form onSubmit={handleSubmit}>
        <FormField
          label="Email Address"
          error={getFieldError('email')}
        >
          <Input
            type="email"
            name="email"
            placeholder="Enter your registered email"
            value={formData.email}
            onChange={handleChange}
            disabled={isLoading}
            className={getFieldError('email') ? 'border-red-500' : ''}
          />
        </FormField>

        <Button
          type="submit"
          variant="primary"
          disabled={isLoading}
          className="w-full mb-4"
        >
          {isLoading ? 'Sending...' : 'Send Reset Link'}
        </Button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Remember your password?{' '}
        <a href="/login" className="text-blue-600 hover:text-blue-700 font-medium">
          Sign in here
        </a>
      </p>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
