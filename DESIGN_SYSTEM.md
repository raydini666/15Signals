# 15signals Design System

A comprehensive guide to the visual language and component patterns used across the 15signals platform.

## Brand Identity

**15signals** is a LinkedIn thought leadership platform. The design should feel:
- **Professional** - Suitable for B2B founders and consultants
- **Modern** - Clean, minimal, contemporary
- **Trustworthy** - Solid, reliable, authoritative
- **Energetic** - The red accent adds warmth and action

---

## Color Palette

### Primary Colors

| Token | HSL Value | Usage |
|-------|-----------|-------|
| `--primary` | `356 71% 53%` | Brand red - CTAs, highlights, active states |
| `--secondary` | `222 47% 11%` | Navy - navigation, headings, text |
| `--background` | `0 0% 100%` | Clean white base |
| `--foreground` | `222 47% 11%` | Primary text color |

### Semantic Colors

| Token | Usage |
|-------|-------|
| `--destructive` | Error states, delete actions |
| `--muted` | Disabled states, secondary backgrounds |
| `--accent` | Hover states, subtle highlights |
| `--border` | Card borders, dividers |

### State Colors (Inline Usage)

```tsx
// Success states
className="text-emerald-600 bg-emerald-50 border-emerald-200"

// Warning states  
className="text-amber-600 bg-amber-50 border-amber-200"

// Info states
className="text-blue-600 bg-blue-50 border-blue-200"

// Error states
className="text-red-600 bg-red-50 border-red-200"
```

---

## Typography

### Font Families

| Font | Variable | Usage |
|------|----------|-------|
| **Inter** | `font-sans` | Body text, UI elements |
| **Outfit** | `font-heading` | Headings (h1-h6) |
| **JetBrains Mono** | `font-mono` | Code, technical data |

### Text Sizes

```tsx
// Page titles
<h1 className="text-2xl font-heading font-bold">Dashboard</h1>

// Section headers
<h2 className="text-xl font-heading font-semibold">Engagement</h2>

// Card titles
<h3 className="text-lg font-semibold">Recent Activity</h3>

// Body text
<p className="text-sm text-slate-600">Description here</p>

// Captions/labels
<span className="text-xs text-slate-500">Last updated</span>
```

### Text Colors

```tsx
// Primary text
className="text-slate-900" or "text-foreground"

// Secondary text
className="text-slate-600" or "text-muted-foreground"

// Tertiary/hint text
className="text-slate-400"

// Link text
className="text-primary hover:text-primary/80"
```

---

## Spacing

### Standard Spacing Scale

| Size | Value | Usage |
|------|-------|-------|
| `gap-1` | 4px | Tight inline elements |
| `gap-2` | 8px | Related elements |
| `gap-3` | 12px | Component internal spacing |
| `gap-4` | 16px | Card content spacing |
| `gap-6` | 24px | Section spacing |
| `gap-8` | 32px | Page section breaks |

### Container Patterns

```tsx
// Page container
<div className="container mx-auto p-6">

// Card content
<CardContent className="p-6">

// Compact card
<CardContent className="p-4">

// Inline group
<div className="flex items-center gap-2">
```

---

## Components

### Button

**Variants:**
```tsx
// Primary action (brand red)
<Button>Submit</Button>

// Secondary action
<Button variant="outline">Cancel</Button>

// Subtle action
<Button variant="ghost">View more</Button>

// Danger action
<Button variant="destructive">Delete</Button>

// With icon
<Button>
  <Plus className="h-4 w-4 mr-2" />
  Add New
</Button>
```

**Sizes:**
```tsx
<Button size="sm">Small</Button>    // h-8, text-xs
<Button size="default">Default</Button>  // h-9
<Button size="lg">Large</Button>    // h-10
<Button size="icon">             // h-9 w-9
  <Settings className="h-4 w-4" />
</Button>
```

### Card

**Standard Card:**
```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Subtitle or description</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Content */}
  </CardContent>
  <CardFooter>
    <Button>Action</Button>
  </CardFooter>
</Card>
```

**Interactive Card:**
```tsx
<Card className="cursor-pointer card-hover">
  {/* Adds lift on hover */}
</Card>
```

**Colored Border Card:**
```tsx
<Card className="border-l-4 border-l-emerald-500">
  {/* Status indicator on left */}
</Card>
```

### Badge

**Variants:**
```tsx
// Default (muted)
<Badge>Default</Badge>

// Outline
<Badge variant="outline">Outline</Badge>

// Colored (inline)
<Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
  Success
</Badge>

<Badge className="bg-amber-100 text-amber-700 border-amber-200">
  Warning
</Badge>

<Badge className="bg-red-100 text-red-700 border-red-200">
  Error
</Badge>

<Badge className="bg-blue-100 text-blue-700 border-blue-200">
  Info
</Badge>
```

### Tabs

```tsx
<Tabs defaultValue="tab1">
  <TabsList>
    <TabsTrigger value="tab1">Tab 1</TabsTrigger>
    <TabsTrigger value="tab2">Tab 2</TabsTrigger>
  </TabsList>
  <TabsContent value="tab1">Content 1</TabsContent>
  <TabsContent value="tab2">Content 2</TabsContent>
</Tabs>
```

### Dialog / Sheet

```tsx
// Modal dialog for forms/confirmations
<Dialog>
  <DialogTrigger asChild>
    <Button>Open</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>
      <DialogDescription>Description</DialogDescription>
    </DialogHeader>
    {/* Form content */}
  </DialogContent>
</Dialog>

// Sheet for side panels
<Sheet>
  <SheetTrigger asChild>
    <Button>Open</Button>
  </SheetTrigger>
  <SheetContent>
    {/* Panel content */}
  </SheetContent>
</Sheet>
```

---

## Icons

### Library: Phosphor Icons

Primary icon library with consistent weight and style.

```tsx
import { 
  Lightning,      // Actions, AI
  User,           // Profile
  Gear,           // Settings
  MagnifyingGlass, // Search
  ChatCircle,     // Comments
  Heart,          // Likes
  Share,          // Share
  ArrowRight,     // Navigation
  Check,          // Success
  X,              // Close
  CircleNotch,    // Loading (animate-spin)
} from "@phosphor-icons/react";
```

**Icon Sizes:**
```tsx
// Small (inline with text)
<Icon className="h-4 w-4" />

// Medium (buttons, cards)
<Icon className="h-5 w-5" />

// Large (empty states, features)
<Icon className="h-8 w-8" />
```

**Icon Weights:**
```tsx
// Regular (default)
<Lightning />

// Filled (active/selected states)
<Lightning weight="fill" />
```

---

## Patterns

### Loading States

```tsx
// Spinner
<CircleNotch className="h-4 w-4 animate-spin" />

// Skeleton
<Skeleton className="h-4 w-32" />
<Skeleton className="h-20 w-full" />

// Button loading
<Button disabled>
  <CircleNotch className="h-4 w-4 animate-spin mr-2" />
  Loading...
</Button>
```

### Empty States

```tsx
<div className="flex flex-col items-center justify-center py-12 text-center">
  <Icon className="h-12 w-12 text-slate-300 mb-4" />
  <h3 className="text-lg font-medium text-slate-700 mb-2">No items yet</h3>
  <p className="text-sm text-slate-500 mb-4">Get started by adding your first item.</p>
  <Button>Add Item</Button>
</div>
```

### Status Indicators

```tsx
// Online/active dot
<span className="h-2 w-2 rounded-full bg-emerald-500" />

// With pulse animation
<span className="relative flex h-3 w-3">
  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
</span>
```

### Progress Indicators

```tsx
// Linear progress
<Progress value={75} className="h-2" />

// Circular with percentage
<div className="relative h-16 w-16">
  <svg className="h-16 w-16 -rotate-90">
    <circle
      cx="32" cy="32" r="28"
      stroke="currentColor"
      strokeWidth="4"
      fill="none"
      className="text-slate-200"
    />
    <circle
      cx="32" cy="32" r="28"
      stroke="currentColor"
      strokeWidth="4"
      fill="none"
      strokeDasharray={175.93}
      strokeDashoffset={175.93 * (1 - 0.75)}
      className="text-primary"
    />
  </svg>
  <span className="absolute inset-0 flex items-center justify-center text-sm font-medium">
    75%
  </span>
</div>
```

---

## Layout

### Page Structure

```tsx
<div className="min-h-screen bg-background">
  {/* Sidebar - handled by AppSidebar component */}
  
  <main className="flex-1">
    {/* Page header */}
    <div className="border-b border-border/50 bg-background/95 backdrop-blur">
      <div className="container mx-auto px-6 py-4">
        <h1 className="text-2xl font-heading font-bold">Page Title</h1>
      </div>
    </div>
    
    {/* Page content */}
    <div className="container mx-auto p-6">
      {/* Content here */}
    </div>
  </main>
</div>
```

### Grid Layouts

```tsx
// Stats cards
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

// Two-column layout
<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

// Sidebar + content
<div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
```

---

## Animations

### Utility Classes

```tsx
// Hover lift
className="card-hover"  // translateY(-2px) + shadow on hover

// Glass effect
className="glass"  // White blur background
className="glass-subtle"  // Lighter blur

// Transitions
className="transition-all duration-200"
className="transition-colors duration-150"
```

### Framer Motion

Used for complex animations:
```tsx
import { motion, AnimatePresence } from "framer-motion";

// Fade in
<motion.div
  initial={{ opacity: 0, y: 10 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, y: -10 }}
  transition={{ duration: 0.2 }}
>
```

---

## Accessibility

### Focus States

All interactive elements have visible focus rings:
```tsx
className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
```

### Test IDs

Add `data-testid` to all interactive and meaningful elements:
```tsx
// Interactive
data-testid="button-submit"
data-testid="input-email"
data-testid="link-profile"

// Display
data-testid="text-username"
data-testid="status-payment"

// Dynamic
data-testid={`card-post-${postId}`}
```

---

## Component Checklist

When building new UI:

- [ ] Uses correct font family (heading vs body)
- [ ] Uses semantic colors from CSS variables
- [ ] Has proper spacing (gap-2, gap-4, etc.)
- [ ] Includes loading and empty states
- [ ] Has data-testid attributes
- [ ] Works on mobile (responsive)
- [ ] Has hover/focus states
- [ ] Uses Phosphor Icons consistently
