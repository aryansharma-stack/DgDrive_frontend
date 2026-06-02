# UI Components - Quick Reference

## Quick Import
```tsx
import { 
  Button, 
  Card, CardHeader, CardBody,
  Modal, ModalFooter,
  Table, type Column,
  Form, FormField, Input, PasswordInput, Textarea, Select, Checkbox, FileInput
} from '@/components';
```

## Component Overview

| Component | Purpose | Key Props |
|-----------|---------|-----------|
| **Button** | Action trigger | `variant`, `size`, `loading`, `icon` |
| **Card** | Content container | None (plus CardHeader, CardBody) |
| **Modal** | Dialog overlay | `isOpen`, `onClose`, `title`, `size` |
| **Table** | Data display | `columns`, `data`, `pagination`, `loading` |
| **Form** | Form wrapper | Standard form attributes |
| **Input** | Text input | `error`, type attributes |
| **Textarea** | Multi-line text | `error`, rows |
| **Select** | Dropdown | `error`, `options` |
| **Checkbox** | Toggle | `label`, `error` |
| **FileInput** | File upload | `accept`, `helpText` |

## Button Examples
```tsx
// Variants
<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="danger">Delete</Button>
<Button variant="ghost">Ghost</Button>

// Sizes
<Button size="sm">Small</Button>
<Button size="md">Medium</Button>
<Button size="lg">Large</Button>

// States
<Button loading>Loading...</Button>
<Button disabled>Disabled</Button>
<Button fullWidth>Full Width</Button>

// With Icons
<Button icon={Plus}>Add</Button>
<Button icon={Save} iconPosition="right">Save</Button>
```

## Modal Examples
```tsx
const [isOpen, setIsOpen] = useState(false);

<Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Confirm">
  Content here
  <ModalFooter>
    <Button variant="secondary" onClick={() => setIsOpen(false)}>Cancel</Button>
    <Button onClick={() => setIsOpen(false)}>Confirm</Button>
  </ModalFooter>
</Modal>

// Sizes: sm | md | lg | xl
<Modal size="lg" isOpen={isOpen} onClose={onClose}>...</Modal>
```

## Table Examples
```tsx
interface User { id: number; name: string; email: string; }

const columns: Column<User>[] = [
  { key: 'name', header: 'Name', width: 'w-1/3' },
  { key: 'email', header: 'Email' },
  { 
    key: 'status',
    header: 'Status',
    render: (value) => <span className="badge">{value}</span>
  }
];

const [page, setPage] = useState(1);

<Table
  columns={columns}
  data={users}
  loading={isLoading}
  pagination={{
    pageSize: 10,
    currentPage: page,
    total: 50,
    onPageChange: setPage
  }}
  striped
  hover
/>
```

## Form Examples
```tsx
<Form onSubmit={handleSubmit}>
  <FormField label="Email" error={errors.email} required>
    <Input type="email" error={!!errors.email} />
  </FormField>

  <FormField label="Password" required>
    <PasswordInput />
  </FormField>

  <FormField label="Category">
    <Select options={[
      { value: 'cat1', label: 'Category 1' },
      { value: 'cat2', label: 'Category 2' }
    ]} />
  </FormField>

  <FormField label="Message">
    <Textarea rows={5} />
  </FormField>

  <Checkbox label="I agree" />

  <FormField label="Upload">
    <FileInput accept=".pdf" helpText="Max 10MB" />
  </FormField>

  <Button type="submit" fullWidth>Submit</Button>
</Form>
```

## Card Examples
```tsx
<Card>
  <CardHeader>
    <h3>Title</h3>
  </CardHeader>
  <CardBody>
    <p>Content here</p>
  </CardBody>
</Card>

// Grid of cards
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  <Card>...</Card>
  <Card>...</Card>
  <Card>...</Card>
</div>
```

## Styling
All components accept `className` for Tailwind customization:
```tsx
<Button className="text-lg shadow-lg">Button</Button>
<Card className="rounded-xl border-2">...</Card>
<Modal className="rounded-2xl" isOpen={isOpen} onClose={onClose}>...</Modal>
```

## Color Usage
- **Primary Actions**: Blue (button primary, focus rings)
- **Secondary Actions**: Gray (secondary buttons, borders)
- **Destructive Actions**: Red (danger buttons, error states)
- **Success/Status**: Green (badges, status indicators)
- **Text**: Gray-900 (primary), Gray-600 (secondary), Gray-500 (tertiary)

## Files
- `/src/components/Button.tsx` - Button component
- `/src/components/Card.tsx` - Card component
- `/src/components/Modal.tsx` - Modal component
- `/src/components/Table.tsx` - Table component
- `/src/components/Form.tsx` - Form components
- `/src/components/index.ts` - Barrel export
- `/src/components/README.md` - Full documentation
- `/src/components/COMPONENT_USAGE.md` - Detailed usage examples

## Key Features
✓ Full TypeScript support with strict typing
✓ Tailwind CSS styling (no purple, professional colors)
✓ Lucide React icons throughout
✓ Responsive design
✓ Accessibility compliant (ARIA, keyboard nav, focus states)
✓ Error handling and validation states
✓ Loading states with spinners
✓ Empty states for tables
✓ Generic support (Table<T>)
✓ Composable components (Card + CardHeader + CardBody)
✓ Custom rendering support (Table columns)
