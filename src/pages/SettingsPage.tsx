import React, { useEffect, useState } from 'react';
import { MainLayout } from '../layouts/index';
import { Button, FormField, Input, PasswordInput } from '../components/index';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../utils/supabaseClient';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Lock,
  LogOutIcon,
  Shield,
  User,
} from 'lucide-react';

type SettingsTab = 'profile' | 'security' | 'notifications';

interface ProfileFormData {
  displayName: string;
  email: string;
}

interface SecurityFormData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface NotificationPreferences {
  emailNotifications: boolean;
  uploadNotifications: boolean;
  securityAlerts: boolean;
  weeklyReport: boolean;
}

const SkeletonInput: React.FC = () => (
  <div className="h-10 rounded-lg bg-slate-100 animate-pulse" />
);

const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [userLoading, setUserLoading] = useState(true);

  // Profile form
  const [profileData, setProfileData] = useState<ProfileFormData>({
    displayName: user?.displayName || '',
    email: user?.email || '',
  });

  // Security form
  const [securityData, setSecurityData] = useState<SecurityFormData>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Notification preferences
  const [notifications, setNotifications] = useState<NotificationPreferences>({
    emailNotifications: true,
    uploadNotifications: true,
    securityAlerts: true,
    weeklyReport: false,
  });

  // Simulate user data loading
  useEffect(() => {
    const timer = setTimeout(() => setUserLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setHasChanges(true);
  };

  const handleSecurityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSecurityData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleNotificationChange = (name: keyof NotificationPreferences) => {
    setNotifications((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
    setHasChanges(true);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      if (!user) return;

      const { error: supabaseError } = await supabase
        .from('users')
        .update({
          displayName: profileData.displayName,
          updatedAt: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (supabaseError) throw supabaseError;

      setSuccessMessage('Profile updated successfully');
      setHasChanges(false);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update profile';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (securityData.newPassword !== securityData.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (securityData.newPassword.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }

    setIsLoading(true);

    try {
      const { error: supabaseError } = await supabase.auth.updateUser({
        password: securityData.newPassword,
      });

      if (supabaseError) throw supabaseError;

      setSuccessMessage('Password updated successfully');
      setSecurityData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update password';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveNotifications = async () => {
    setError(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      if (!user) return;

      const { error: supabaseError } = await supabase
        .from('users')
        .update({
          metadata: { notifications },
          updatedAt: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (supabaseError) throw supabaseError;

      setSuccessMessage('Notification preferences updated');
      setHasChanges(false);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save preferences';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const navItems: {
    id: SettingsTab;
    label: string;
    icon: React.ReactNode;
    description: string;
  }[] = [
    {
      id: 'profile',
      label: 'Profile',
      icon: <User className="h-5 w-5" />,
      description: 'Personal information',
    },
    {
      id: 'security',
      label: 'Security',
      icon: <Shield className="h-5 w-5" />,
      description: 'Password and sessions',
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="h-5 w-5" />,
      description: 'Preferences',
    },
  ];

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Settings
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Manage account, security, and notification preferences
          </p>
        </div>

        {/* Alert Messages */}
        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border-l-4 border-red-600 bg-red-50 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 text-red-600" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-red-900">Error</p>
              <p className="mt-1 text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-emerald-900">Success</p>
              <p className="mt-1 text-sm text-emerald-700">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Main Content - Two Column Layout */}
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          {/* Sidebar Navigation */}
          <aside className="space-y-2">
            <nav className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm lg:sticky lg:top-24">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                    activeTab === item.id
                      ? 'bg-blue-50 text-blue-700 font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className={activeTab === item.id ? 'text-blue-600' : 'text-slate-400'}>
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-slate-500">{item.description}</p>
                  </div>
                </button>
              ))}
            </nav>
          </aside>

          {/* Content Area */}
          <main className="space-y-6">
            {/* Profile Section */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold text-slate-900">Profile Information</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Update your personal details
                    </p>
                  </div>

                  <form onSubmit={handleUpdateProfile} className="space-y-6">
                    <div className="grid gap-6 sm:grid-cols-2">
                      <FormField label="Email Address" required>
                        {userLoading ? (
                          <SkeletonInput />
                        ) : (
                          <Input
                            type="email"
                            value={profileData.email}
                            disabled
                            className="bg-slate-50"
                          />
                        )}
                      </FormField>

                      <FormField label="Display Name" required>
                        {userLoading ? (
                          <SkeletonInput />
                        ) : (
                          <Input
                            type="text"
                            name="displayName"
                            value={profileData.displayName}
                            onChange={handleProfileChange}
                            required
                          />
                        )}
                      </FormField>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2">
                      <FormField label="User Role">
                        {userLoading ? (
                          <SkeletonInput />
                        ) : (
                          <Input
                            type="text"
                            value={user?.role || 'User'}
                            disabled
                            className="bg-slate-50"
                          />
                        )}
                      </FormField>

                      <FormField label="Account Created">
                        {userLoading ? (
                          <SkeletonInput />
                        ) : (
                          <Input
                            type="text"
                            value={
                              user?.createdAt
                                ? new Date(user.createdAt).toLocaleDateString()
                                : 'N/A'
                            }
                            disabled
                            className="bg-slate-50"
                          />
                        )}
                      </FormField>
                    </div>

                    <div className="border-t border-slate-200 pt-6">
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-600">Save your changes when done</p>
                        <div className="flex gap-3">
                          <Button
                            variant="secondary"
                            onClick={() => {
                              setProfileData({
                                displayName: user?.displayName || '',
                                email: user?.email || '',
                              });
                              setHasChanges(false);
                            }}
                            disabled={isLoading || !hasChanges}
                          >
                            Reset
                          </Button>
                          <Button
                            variant="primary"
                            type="submit"
                            disabled={isLoading || !hasChanges}
                          >
                            {isLoading ? 'Saving...' : 'Save Changes'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Security Section */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                {/* Password Management */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold text-slate-900">Change Password</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Update your password to keep your account secure
                    </p>
                  </div>

                  <form onSubmit={handleUpdatePassword} className="space-y-6">
                    <FormField label="Current Password" required>
                      <PasswordInput
                        name="currentPassword"
                        value={securityData.currentPassword}
                        onChange={handleSecurityChange}
                        placeholder="Enter your current password"
                        required
                      />
                    </FormField>

                    <FormField label="New Password" required>
                      <PasswordInput
                        name="newPassword"
                        value={securityData.newPassword}
                        onChange={handleSecurityChange}
                        placeholder="Enter a new password"
                        required
                      />
                      <p className="mt-2 text-xs text-slate-600">
                        Must be at least 8 characters with uppercase, lowercase, and numbers
                      </p>
                    </FormField>

                    <FormField label="Confirm New Password" required>
                      <PasswordInput
                        name="confirmPassword"
                        value={securityData.confirmPassword}
                        onChange={handleSecurityChange}
                        placeholder="Confirm your new password"
                        required
                      />
                    </FormField>

                    <div className="border-t border-slate-200 pt-6">
                      <Button
                        variant="primary"
                        type="submit"
                        disabled={isLoading || !securityData.newPassword}
                      >
                        {isLoading ? 'Updating...' : 'Update Password'}
                      </Button>
                    </div>
                  </form>
                </div>

                {/* Session Management */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold text-slate-900">Session Management</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Manage your active sessions across devices
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div>
                        <p className="text-sm font-medium text-slate-900">Current Device</p>
                        <p className="text-xs text-slate-600">
                          {new Date().toLocaleDateString()} at{' '}
                          {new Date().toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700">
                        <Lock className="h-3 w-3" />
                        Active
                      </span>
                    </div>

                    <p className="text-sm text-slate-600">
                      You have 1 active session on this account
                    </p>

                    <Button
                      variant="secondary"
                      icon={LogOutIcon}
                      disabled={isLoading}
                    >
                      Logout All Other Devices
                    </Button>
                  </div>
                </div>

                {/* Security Information */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold text-slate-900">Security Information</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Review your account security details
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                      <div>
                        <p className="text-sm font-medium text-slate-900">Last Password Change</p>
                        <p className="text-xs text-slate-600">Never</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-900">Last Login</p>
                        <p className="text-xs text-slate-600">
                          {new Date().toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Notifications Section */}
            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                  <div className="border-b border-slate-200 p-6">
                    <h2 className="text-lg font-semibold text-slate-900">Notification Preferences</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Choose what updates you want to receive
                    </p>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {[
                      {
                        key: 'emailNotifications' as const,
                        title: 'Email Notifications',
                        description: 'Receive important updates and announcements via email',
                      },
                      {
                        key: 'uploadNotifications' as const,
                        title: 'Upload Notifications',
                        description: 'Get notified when your uploads complete',
                      },
                      {
                        key: 'securityAlerts' as const,
                        title: 'Security Alerts',
                        description: 'Get alerted about unusual account activity and security events',
                      },
                      {
                        key: 'weeklyReport' as const,
                        title: 'Weekly Report',
                        description: 'Receive weekly activity summaries and statistics',
                      },
                    ].map((pref) => (
                      <div
                        key={pref.key}
                        className="flex items-center justify-between p-6 hover:bg-slate-50 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900">{pref.title}</p>
                          <p className="text-xs text-slate-600">{pref.description}</p>
                        </div>
                        <button
                          onClick={() => handleNotificationChange(pref.key)}
                          className={`ml-4 relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors ${
                            notifications[pref.key]
                              ? 'bg-blue-600'
                              : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                              notifications[pref.key] ? 'translate-x-5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-slate-200 p-6">
                    <Button
                      variant="primary"
                      onClick={handleSaveNotifications}
                      disabled={isLoading || !hasChanges}
                    >
                      {isLoading ? 'Saving...' : 'Save Preferences'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </MainLayout>
  );
};

export default SettingsPage;
