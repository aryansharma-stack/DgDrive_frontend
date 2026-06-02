import { Home, Users, Shield, Lock, Image, Folder, Settings } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface SidebarNavigationItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  permissions?: string[];
  description?: string;
}

export const sidebarNavigation: SidebarNavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/dashboard',
    icon: Home,
    permissions: [],
    description: 'Always visible for authenticated users.',
  },
  {
    id: 'users',
    label: 'Users',
    href: '/users',
    icon: Users,
    permissions: ['users.view'],
    description: 'Control access to the Users section.',
  },
  {
    id: 'roles',
    label: 'Roles',
    href: '/roles',
    icon: Shield,
    permissions: ['roles.view'],
    description: 'Control access to Roles management.',
  },
  {
    id: 'permissions',
    label: 'Permissions',
    href: '/permissions',
    icon: Lock,
    permissions: ['permissions.view'],
    description: 'Control access to Permissions management.',
  },
  {
    id: 'images',
    label: 'Images',
    href: '/images',
    icon: Image,
    permissions: ['images.view'],
    description: 'Control access to Images and uploads.',
  },
  {
    id: 'folders',
    label: 'Folders',
    href: '/folders',
    icon: Folder,
    permissions: ['folders.view'],
    description: 'Control access to Folders.',
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/settings',
    icon: Settings,
    permissions: [],
    description: 'Always visible for authenticated users.',
  },
];
