---
name: backend-dev
description: Build Node.js backend APIs with Express and MongoDB. Use when creating REST APIs, setting up database connections, implementing authentication, or building server-side logic. Supports JWT auth, CRUD operations, and middleware patterns.
---

# Backend Development

Build scalable Node.js APIs with Express and MongoDB.

## Quick Start

### Initialize a new backend project:

```bash
mkdir my-api && cd my-api
npm init -y
npm install express mongoose cors dotenv
npm install -D @types/express @types/node typescript ts-node nodemon
npx tsc --init
```

### Project Structure

```
my-api/
├── src/
│   ├── config/          # Database and app configuration
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Express middleware
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API route definitions
│   ├── utils/           # Helper functions
│   ├── types/           # TypeScript interfaces
│   └── app.ts           # Express app setup
├── .env                 # Environment variables
├── tsconfig.json
└── package.json
```

## Core Patterns

### Express App Setup (src/app.ts):
```typescript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/database';
import { userRoutes } from './routes/userRoutes';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/users', userRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

const PORT = process.env.PORT || 3000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});

export default app;
```

### MongoDB Connection (src/config/database.ts):
```typescript
import mongoose from 'mongoose';

export const connectDB = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/myapp');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};
```

### Mongoose Model (src/models/User.ts):
```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
}, {
  timestamps: true
});

export default mongoose.model<IUser>('User', UserSchema);
```

### Controller Pattern (src/controllers/userController.ts):
```typescript
import { Request, Response } from 'express';
import User from '../models/User';

export const userController = {
  getAllUsers: async (req: Request, res: Response) => {
    try {
      const users = await User.find().select('-password');
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  },

  createUser: async (req: Request, res: Response) => {
    try {
      const user = new User(req.body);
      await user.save();
      res.status(201).json(user);
    } catch (error) {
      res.status(400).json({ error: 'Failed to create user' });
    }
  }
};
```

## Authentication

### JWT Middleware (src/middleware/auth.ts):
```typescript
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

interface AuthRequest extends Request {
  user?: any;
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = decoded;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid token' });
  }
};
```

## Environment Variables (.env):
```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/myapp
JWT_SECRET=your-secret-key
NODE_ENV=development
```

## Scripts

See `scripts/` for:
- `create-endpoint.ts` - Generate CRUD endpoint boilerplate
- `db-seed.ts` - Seed database with sample data

## References

- [Express Patterns](references/express-patterns.md)
- [MongoDB Best Practices](references/mongodb-guide.md)
- [JWT Auth Guide](references/jwt-auth.md)
