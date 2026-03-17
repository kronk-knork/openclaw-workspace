#!/usr/bin/env ts-node
/**
 * Create CRUD endpoint boilerplate
 * Usage: ts-node create-endpoint.ts ResourceName
 */

import * as fs from 'fs';
import * as path from 'path';

const resourceName = process.argv[2];

if (!resourceName) {
  console.error('Please provide a resource name (e.g., User, Product)');
  process.exit(1);
}

const lowerName = resourceName.toLowerCase();
const pluralName = lowerName + 's';

// Create Model
const modelContent = `import mongoose, { Schema, Document } from 'mongoose';

export interface I${resourceName} extends Document {
  // Add your fields here
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

const ${resourceName}Schema: Schema = new Schema({
  name: { type: String, required: true },
  // Add more fields here
}, {
  timestamps: true
});

export default mongoose.model<I${resourceName}>('${resourceName}', ${resourceName}Schema);
`;

// Create Controller
const controllerContent = `import { Request, Response } from 'express';
import ${resourceName} from '../models/${resourceName}';

export const ${lowerName}Controller = {
  // Get all
  getAll: async (req: Request, res: Response) => {
    try {
      const items = await ${resourceName}.find();
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch ${pluralName}' });
    }
  },

  // Get one
  getById: async (req: Request, res: Response) => {
    try {
      const item = await ${resourceName}.findById(req.params.id);
      if (!item) return res.status(404).json({ error: '${resourceName} not found' });
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch ${resourceName}' });
    }
  },

  // Create
  create: async (req: Request, res: Response) => {
    try {
      const item = new ${resourceName}(req.body);
      await item.save();
      res.status(201).json(item);
    } catch (error) {
      res.status(400).json({ error: 'Failed to create ${resourceName}' });
    }
  },

  // Update
  update: async (req: Request, res: Response) => {
    try {
      const item = await ${resourceName}.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true }
      );
      if (!item) return res.status(404).json({ error: '${resourceName} not found' });
      res.json(item);
    } catch (error) {
      res.status(400).json({ error: 'Failed to update ${resourceName}' });
    }
  },

  // Delete
  delete: async (req: Request, res: Response) => {
    try {
      const item = await ${resourceName}.findByIdAndDelete(req.params.id);
      if (!item) return res.status(404).json({ error: '${resourceName} not found' });
      res.json({ message: '${resourceName} deleted' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete ${resourceName}' });
    }
  }
};
`;

// Create Routes
const routesContent = `import { Router } from 'express';
import { ${lowerName}Controller } from '../controllers/${lowerName}Controller';

const router = Router();

router.get('/', ${lowerName}Controller.getAll);
router.get('/:id', ${lowerName}Controller.getById);
router.post('/', ${lowerName}Controller.create);
router.put('/:id', ${lowerName}Controller.update);
router.delete('/:id', ${lowerName}Controller.delete);

export default router;
`;

// Write files
const srcDir = path.join(process.cwd(), 'src');

fs.writeFileSync(path.join(srcDir, 'models', `${resourceName}.ts`), modelContent);
console.log(`✅ Created src/models/${resourceName}.ts`);

fs.writeFileSync(path.join(srcDir, 'controllers', `${lowerName}Controller.ts`), controllerContent);
console.log(`✅ Created src/controllers/${lowerName}Controller.ts`);

fs.writeFileSync(path.join(srcDir, 'routes', `${lowerName}Routes.ts`), routesContent);
console.log(`✅ Created src/routes/${lowerName}Routes.ts`);

console.log(`\n📝 Don't forget to add the route to your app.ts:`);
console.log(`   import ${lowerName}Routes from './routes/${lowerName}Routes';`);
console.log(`   app.use('/api/${pluralName}', ${lowerName}Routes);`);
