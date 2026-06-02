# Reusable UI Components - Usage Guide

This document provides comprehensive examples for using all reusable UI components.

## Button Component

The Button component supports multiple variants, sizes, loading states, and icons.

### Basic Usage

```tsx
import { Button } from '@/components';
import { Plus, Save } from 'lucide-react';

function MyComponent() {
  return (
    <>
      {/* Basic button */}
      <Button>Click me</Button>

      {/* Different variants */}
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="danger">Delete</Button>
      <Button variant="ghost">Ghost</Button>

      {/* Different sizes */}
      <Button size="sm">Small</Button>
      <Button size="md">Medium</Button>
      <Button size="lg">Large</Button>

      {/* With icons */}
      <Button icon={Plus}>Add Item</Button>
      <Button icon={Save} iconPosition="right">Save</Button>

      {/* Loading state */}
      <Button loading>Processing...</Button>

      {/* Full width */}
      <Button fullWidth>Full Width Button</Button>

      {/* Disabled */}
      <Button disabled>Disabled</Button>
    </>
  );
}
```

## Card Component

Cards are containers for grouped content with optional headers and body sections.

### Basic Usage

```tsx
import { Card, CardHeader, CardBody } from '@/components';

function MyComponent() {
  return (
    <Card>
      <CardHeader>
        <h3>Card Title</h3>
      </CardHeader>
      <CardBody>
        <p>Card content goes here</p>
      </CardBody>
    </Card>
  );
}
```

### With Multiple Cards

```tsx
function Dashboard() {
  return (
    <div className="grid grid-cols-3 gap-4">
      <Card>
        <CardHeader>Users</CardHeader>
        <CardBody>
          <p className="text-3xl font-bold">1,234</p>
        </CardBody>
      </Card>
      <Card>
        <CardHeader>Revenue</CardHeader>
        <CardBody>
          <p className="text-3xl font-bold">$50,000</p>
        </CardBody>
      </Card>
      <Card>
        <CardHeader>Active Sessions</CardHeader>
        <CardBody>
          <p className="text-3xl font-bold">456</p>
        </CardBody>
      </Card>
    </div>
  );
}
```

## Modal Component

Modal dialogs for overlays with customizable sizes and close buttons.

### Basic Usage

```tsx
import { Modal, ModalFooter, Button } from '@/components';
import { useState } from 'react';

function MyComponent() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Open Modal</Button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Confirm Action"
      >
        <p>Are you sure you want to proceed?</p>
        <ModalFooter>
          <Button variant="secondary" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => setIsOpen(false)}>
            Confirm
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
```

### Different Sizes

```tsx
<Modal isOpen={isOpen} onClose={onClose} title="Small" size="sm">
  Content
</Modal>

<Modal isOpen={isOpen} onClose={onClose} title="Medium" size="md">
  Content
</Modal>

<Modal isOpen={isOpen} onClose={onClose} title="Large" size="lg">
  Content
</Modal>

<Modal isOpen={isOpen} onClose={onClose} title="Extra Large" size="xl">
  Content
</Modal>
```

## Table Component

Generic table with pagination, loading states, and custom cell rendering.

### Basic Usage

```tsx
import { Table, type Column } from '@/components';
import { useState } from 'react';

interface User {
  id: number;
  name: string;
  email: string;
  status: 'active' | 'inactive';
}

function MyComponent() {
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'Name',
      width: 'w-1/3',
    },
    {
      key: 'email',
      header: 'Email',
      width: 'w-1/3',
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span
          className={`px-2 py-1 rounded text-sm font-medium ${
            value === 'active'
              ? 'bg-green-100 text-green-800'
              : 'bg-red-100 text-red-800'
          }`}
        >
          {value}
        </span>
      ),
    },
  ];

  const data: User[] = [
    { id: 1, name: 'John Doe', email: 'john@example.com', status: 'active' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com', status: 'inactive' },
  ];

  return (
    <Table
      columns={columns}
      data={data}
      loading={loading}
      pagination={{
        pageSize: 10,
        currentPage,
        total: 25,
        onPageChange: setCurrentPage,
      }}
      emptyMessage="No users found"
      striped
      hover
    />
  );
}
```

## Form Components

A complete set of form controls with validation support.

### Input Component

```tsx
import { FormField, Input } from '@/components';
import { useState } from 'react';

function MyComponent() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  return (
    <FormField label="Email" error={error} required>
      <Input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter your email"
        error={!!error}
      />
    </FormField>
  );
}
```

### Textarea Component

```tsx
import { FormField, Textarea } from '@/components';

function MyComponent() {
  return (
    <FormField label="Description" required>
      <Textarea
        placeholder="Enter description"
        rows={5}
      />
    </FormField>
  );
}
```

### Select Component

```tsx
import { FormField, Select } from '@/components';

function MyComponent() {
  return (
    <FormField label="Choose an option" required>
      <Select options={[
        { value: 'option1', label: 'Option 1' },
        { value: 'option2', label: 'Option 2' },
        { value: 'option3', label: 'Option 3' },
      ]} />
    </FormField>
  );
}
```

### Checkbox Component

```tsx
import { Checkbox } from '@/components';

function MyComponent() {
  return (
    <>
      <Checkbox label="I agree to the terms" />
      <Checkbox label="Subscribe to newsletter" defaultChecked />
    </>
  );
}
```

### PasswordInput Component

```tsx
import { FormField, PasswordInput } from '@/components';

function MyComponent() {
  return (
    <FormField label="Password" required>
      <PasswordInput placeholder="Enter password" />
    </FormField>
  );
}
```

### FileInput Component

```tsx
import { FormField, FileInput } from '@/components';

function MyComponent() {
  return (
    <FormField label="Upload File" required>
      <FileInput
        accept=".pdf,.doc,.docx"
        helpText="Supported formats: PDF, DOC, DOCX (max 10MB)"
      />
    </FormField>
  );
}
```

### Complete Form Example

```tsx
import { Form, FormField, Input, Textarea, Select, Checkbox, Button } from '@/components';
import { useForm } from 'react-hook-form';

interface FormData {
  name: string;
  email: string;
  category: string;
  message: string;
  subscribe: boolean;
}

function ContactForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>();

  const onSubmit = (data: FormData) => {
    console.log(data);
  };

  return (
    <Form onSubmit={handleSubmit(onSubmit)}>
      <FormField label="Name" error={errors.name?.message} required>
        <Input
          {...register('name', { required: 'Name is required' })}
          placeholder="Your name"
          error={!!errors.name}
        />
      </FormField>

      <FormField label="Email" error={errors.email?.message} required>
        <Input
          {...register('email', { required: 'Email is required' })}
          type="email"
          placeholder="your@email.com"
          error={!!errors.email}
        />
      </FormField>

      <FormField label="Category" required>
        <Select
          {...register('category', { required: 'Category is required' })}
          options={[
            { value: 'support', label: 'Support' },
            { value: 'sales', label: 'Sales' },
            { value: 'other', label: 'Other' },
          ]}
        />
      </FormField>

      <FormField label="Message" error={errors.message?.message} required>
        <Textarea
          {...register('message', { required: 'Message is required' })}
          placeholder="Your message"
          rows={5}
          error={!!errors.message}
        />
      </FormField>

      <Checkbox
        {...register('subscribe')}
        label="Subscribe to updates"
      />

      <Button type="submit" fullWidth>
        Send Message
      </Button>
    </Form>
  );
}
```

## Design Features

All components include:

- **Professional Colors**: Blue for primary actions, gray for neutrals, red for danger/destructive actions
- **No Purple**: Following design guidelines for professional appearance
- **Responsive Design**: Mobile-first approach with proper spacing and sizing
- **Proper Contrast**: WCAG-compliant text and background contrast ratios
- **Tailwind CSS**: Utility-first styling approach for consistency
- **Lucide React Icons**: Comprehensive icon support throughout
- **Full TypeScript Support**: Complete type safety and autocomplete
- **Accessibility**: Proper ARIA labels, semantic HTML, and keyboard navigation
- **Focus States**: Clear visual indicators for keyboard navigation
- **Error States**: Consistent error styling across all form components
- **Loading States**: Animated spinners for async operations
- **Disabled States**: Clear visual feedback for disabled elements

## Styling Customization

All components accept a `className` prop for additional Tailwind CSS classes:

```tsx
<Button className="text-lg" variant="primary">
  Custom Button
</Button>

<Card className="shadow-lg">
  <CardBody>Content</CardBody>
</Card>

<Modal className="rounded-xl" isOpen={isOpen} onClose={onClose}>
  Content
</Modal>
```

## Color Palette

- **Primary**: Blue (`bg-blue-600`, `hover:bg-blue-700`)
- **Secondary**: Gray (`bg-gray-200`, `hover:bg-gray-300`)
- **Danger**: Red (`bg-red-600`, `hover:bg-red-700`)
- **Success**: Green (for status indicators)
- **Neutral**: Gray for text and borders
