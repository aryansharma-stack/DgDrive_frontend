# Reusable UI Components Library

A comprehensive collection of production-ready React components built with TypeScript, Tailwind CSS, and Lucide React icons.

## Components Included

### 1. Button Component (`Button.tsx`)

A versatile button component with multiple variants, sizes, loading states, and icon support.

**Features:**
- 4 variants: primary, secondary, danger, ghost
- 3 sizes: sm, md, lg
- Loading state with spinner
- Icon support (left or right position)
- Full width option
- Proper disabled state
- Focus ring for accessibility

**Props:**
```typescript
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}
```

### 2. Card Component (`Card.tsx`)

Flexible card container with optional header and body sections.

**Features:**
- Main Card container
- CardHeader subcomponent
- CardBody subcomponent
- Professional shadows and borders
- Composable structure

**Props:**
```typescript
// All card components support standard HTML div props
interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}
```

### 3. Modal Component (`Modal.tsx`)

Dialog component with backdrop, size options, and keyboard handling.

**Features:**
- 4 size options: sm, md, lg, xl
- Backdrop overlay with click-to-close
- Escape key to close
- Auto body overflow prevention
- Optional close button
- Title support
- ModalFooter subcomponent

**Props:**
```typescript
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  closeButton?: boolean;
}
```

### 4. Table Component (`Table.tsx`)

Generic data table with pagination, loading, and custom rendering.

**Features:**
- Generic TypeScript support
- Custom column rendering
- Pagination controls
- Loading state
- Empty state message
- Striped rows option
- Hover effects
- Responsive scrolling

**Props:**
```typescript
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
}

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (value: any, row: T, index: number) => React.ReactNode;
  width?: string;
}
```

### 5. Form Components (`Form.tsx`)

Complete form control set with error handling and labels.

**Components:**
- **Form**: Wrapper component with spacing
- **FormField**: Container with label and error support
- **Input**: Standard text input with error state
- **PasswordInput**: Password input with show/hide toggle
- **Textarea**: Multi-line text input
- **Select**: Dropdown select with custom styling
- **Checkbox**: Checkbox with optional label
- **FileInput**: File upload with visual feedback

**Features:**
- Unified error styling
- Label with required indicator
- Focus ring styling
- Proper accessibility
- Consistent spacing

**Props:**
```typescript
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
  options?: Array<{ value: string; label: string }>;
}

interface FormFieldProps {
  label?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}
```

## Design System

### Colors
- **Primary**: Blue (#3B82F6) - Main actions
- **Secondary**: Gray (#D1D5DB) - Alternative actions
- **Danger**: Red (#DC2626) - Destructive actions
- **Ghost**: Transparent - Minimal actions
- **Success**: Green (#10B981) - Status indicators
- **Text**: Gray-900 (#111827) - Main text
- **Borders**: Gray-200 (#E5E7EB) - Dividers

### Typography
- Button sizes: sm (text-sm), md (text-base), lg (text-lg)
- Form labels: text-sm font-medium
- Headers: text-lg font-semibold

### Spacing
- Card padding: px-6 py-4
- Button padding: varies by size
- Form field margin: mb-4
- Gap between elements: gap-2 or gap-3

### Responsive Design
- Mobile-first approach
- Proper scaling for all screen sizes
- Overflow handling for tables
- Touch-friendly spacing

## Usage Examples

### Basic Button
```tsx
import { Button } from '@/components';

<Button>Click me</Button>
<Button variant="danger">Delete</Button>
<Button loading>Processing...</Button>
```

### Card Container
```tsx
import { Card, CardHeader, CardBody } from '@/components';

<Card>
  <CardHeader>Title</CardHeader>
  <CardBody>Content</CardBody>
</Card>
```

### Modal Dialog
```tsx
import { Modal, ModalFooter, Button } from '@/components';

<Modal isOpen={isOpen} onClose={handleClose} title="Confirm">
  <p>Are you sure?</p>
  <ModalFooter>
    <Button variant="secondary" onClick={handleClose}>Cancel</Button>
    <Button onClick={handleClose}>Confirm</Button>
  </ModalFooter>
</Modal>
```

### Data Table
```tsx
import { Table, type Column } from '@/components';

<Table
  columns={[
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
  ]}
  data={users}
  pagination={{ pageSize: 10, currentPage, total, onPageChange }}
/>
```

### Form with Validation
```tsx
import { Form, FormField, Input, Button } from '@/components';

<Form onSubmit={handleSubmit}>
  <FormField label="Email" error={errors.email} required>
    <Input type="email" error={!!errors.email} />
  </FormField>
  <Button type="submit">Submit</Button>
</Form>
```

## Accessibility

All components include:
- Semantic HTML structure
- ARIA labels where appropriate
- Keyboard navigation support
- Focus indicators
- Proper contrast ratios
- Error announcements for screen readers

## TypeScript Support

All components are fully typed with:
- Generic type support (e.g., Table<T>)
- Proper prop typing
- Exported interfaces for integration
- Strict null checking

## Dependencies

- React 18.3+
- TypeScript 5.5+
- Tailwind CSS 3.4+
- Lucide React 0.344+

## Installation

All dependencies are already included in the project. Components can be imported directly:

```tsx
import { Button, Card, Modal, Table, Form, FormField, Input } from '@/components';
```

## File Structure

```
src/components/
├── Button.tsx           # Button component with variants
├── Card.tsx             # Card container component
├── Modal.tsx            # Modal dialog component
├── Table.tsx            # Data table component
├── Form.tsx             # Form controls and containers
├── index.ts             # Barrel export file
├── README.md            # This file
└── COMPONENT_USAGE.md   # Detailed usage guide
```

## Best Practices

1. Use TypeScript for type safety
2. Compose components for complex UIs
3. Leverage Tailwind's utility classes for customization
4. Use semantic HTML elements
5. Always provide proper error messages to users
6. Test components with keyboard navigation
7. Use proper ARIA labels for accessibility

## Future Enhancements

Potential additions:
- Toast/Notification component
- Dropdown/Menu component
- Alert component
- Pagination component
- Loading skeleton component
- Stepper/Progress component
- Tooltip component
- Date picker component
- Autocomplete component

## License

Part of the project codebase.
