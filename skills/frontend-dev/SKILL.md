---
name: frontend-dev
description: Build modern React web applications with TypeScript, Tailwind CSS, and Vite. Use when creating new frontend projects, adding components, styling UI, or setting up React development environments. Supports Next.js and single-page apps.
---

# Frontend Development

Build production-ready React applications with TypeScript, Tailwind CSS, and Vite.

## Quick Start

### Create a new React + Vite + TypeScript project:

```bash
npm create vite@latest my-app -- --template react-ts
cd my-app
npm install
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Configure Tailwind:

Edit `tailwind.config.js`:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

Edit `src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### Start development:
```bash
npm run dev
```

## Component Patterns

### Functional Component with TypeScript:
```typescript
interface ButtonProps {
  label: string;
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
}

export const Button: React.FC<ButtonProps> = ({ label, onClick, variant = 'primary' }) => {
  const baseStyles = "px-4 py-2 rounded font-medium transition-colors";
  const variantStyles = variant === 'primary' 
    ? "bg-blue-600 text-white hover:bg-blue-700" 
    : "bg-gray-200 text-gray-800 hover:bg-gray-300";
  
  return (
    <button className={`${baseStyles} ${variantStyles}`} onClick={onClick}>
      {label}
    </button>
  );
};
```

### Custom Hook:
```typescript
import { useState, useEffect } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.log(error);
    }
  };

  return [storedValue, setValue] as const;
}
```

## Styling Guidelines

- Use Tailwind utility classes for rapid development
- Extract reusable patterns with `@apply` in CSS or component composition
- Follow mobile-first responsive design
- Use semantic HTML elements

## Project Structure

```
my-app/
├── src/
│   ├── components/       # Reusable UI components
│   ├── hooks/           # Custom React hooks
│   ├── pages/           # Page components (for routing)
│   ├── utils/           # Helper functions
│   ├── types/           # TypeScript type definitions
│   ├── App.tsx
│   └── main.tsx
├── public/              # Static assets
├── index.html
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

## Scripts

See `scripts/` for:
- `create-component.ts` - Generate new component boilerplate
- `build-prod.sh` - Production build with optimizations

## References

- [Tailwind Cheatsheet](references/tailwind-cheatsheet.md)
- [React Patterns](references/react-patterns.md)
- [TypeScript Best Practices](references/typescript-guide.md)

## Assets

- `assets/starter-template/` - Minimal Vite + React + Tailwind template
