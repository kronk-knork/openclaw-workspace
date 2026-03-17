#!/usr/bin/env ts-node
/**
 * Create a new React component with TypeScript
 * Usage: ts-node create-component.ts ComponentName [path]
 */

import * as fs from 'fs';
import * as path from 'path';

const componentName = process.argv[2];
const targetPath = process.argv[3] || 'src/components';

if (!componentName) {
  console.error('Please provide a component name');
  process.exit(1);
}

const componentDir = path.join(process.cwd(), targetPath);
if (!fs.existsSync(componentDir)) {
  fs.mkdirSync(componentDir, { recursive: true });
}

const componentFile = path.join(componentDir, `${componentName}.tsx`);
const componentContent = `import React from 'react';

interface ${componentName}Props {
  // Add your props here
}

export const ${componentName}: React.FC<${componentName}Props> = (props) => {
  return (
    <div className="${componentName.toLowerCase()}">
      {/* Component content */}
    </div>
  );
};

export default ${componentName};
`;

fs.writeFileSync(componentFile, componentContent);
console.log(`✅ Created ${componentFile}`);

// Create test file
const testFile = path.join(componentDir, `${componentName}.test.tsx`);
const testContent = `import { render, screen } from '@testing-library/react';
import { ${componentName} } from './${componentName}';

describe('${componentName}', () => {
  it('renders correctly', () => {
    render(<${componentName} />);
    // Add your assertions
  });
});
`;

fs.writeFileSync(testFile, testContent);
console.log(`✅ Created ${testFile}`);
