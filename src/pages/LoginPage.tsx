import React, { useState } from 'react';
import { AuthLayout } from '../layouts/index';
import { FormField, Input, PasswordInput, Button } from '../components/index';
import { useAppDispatch } from '../redux/hooks';
import { useNavigate } from 'react-router-dom';
import { login, fetchRolesPermissions } from '../redux/slices/authSlice';

interface LoginFormData {
  email: string;
  password: string;
}

interface LoginError {
  field?: string;
  message: string;
}

const LoginPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<LoginError[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const newErrors: LoginError[] = [];

    if (!formData.email) {
      newErrors.push({ field: 'email', message: 'Email is required' });
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.push({ field: 'email', message: 'Invalid email format' });
    }

    if (!formData.password) {
      newErrors.push({ field: 'password', message: 'Password is required' });
    } else if (formData.password.length < 6) {
      newErrors.push({ field: 'password', message: 'Password must be at least 6 characters' });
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
    // Clear error for this field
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
      const result = await dispatch(
        login({
          email: formData.email,
          password: formData.password,
        })
      ).unwrap();

      // After successful login, fetch available roles & permissions
      try {
        await dispatch(fetchRolesPermissions()).unwrap();
      } catch (err) {
        // Non-fatal: proceed even if fetching roles/permissions fails
        console.warn('Could not fetch roles & permissions after login:', err);
      }

      console.log('Login successful, redirecting to dashboard...', result);
      navigate('/dashboard');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed. Please try again.';
      console.error('Login error:', errorMessage);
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
      title="Welcome Back"
      subtitle="Sign in to your DGDrive account"
    >
      {generalError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-800">{generalError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <FormField
          label="Email Address"
          error={getFieldError('email')}
        >
          <Input
            type="email"
            name="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            disabled={isLoading}
            className={getFieldError('email') ? 'border-red-500' : ''}
          />
        </FormField>

        <FormField
          label="Password"
          error={getFieldError('password')}
        >
          <PasswordInput
            name="password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            disabled={isLoading}
            className={getFieldError('password') ? 'border-red-500' : ''}
          />
        </FormField>

        <div className="flex items-center justify-between mb-6">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="rounded border-slate-300"
            />
            <span className="text-sm text-slate-600">Remember me</span>
          </label>
          <a href="/forgot-password" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            Forgot password?
          </a>
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={isLoading}
          className="w-full mb-4"
        >
          {isLoading ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      <div className="relative mb-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-300" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-slate-600">Or</span>
        </div>
      </div>

      <p className="text-center text-sm text-slate-600">
        Don't have an account?{' '}
        <a href="/signup" className="text-blue-600 hover:text-blue-700 font-medium">
          Sign up here
        </a>
      </p>
    </AuthLayout>
  );
};

export default LoginPage;
