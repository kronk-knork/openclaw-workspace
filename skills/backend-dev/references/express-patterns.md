# Express.js Patterns

## Middleware Pattern
```typescript
const middleware = (req: Request, res: Response, next: NextFunction) => {
  // Do something
  next(); // Pass to next middleware
};
```

## Async Handler Wrapper
```typescript
const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
```

## Route Organization
```typescript
// routes/index.ts
import { Router } from 'express';
import userRoutes from './userRoutes';
import postRoutes from './postRoutes';

const router = Router();

router.use('/users', userRoutes);
router.use('/posts', postRoutes);

export default router;
```

## Error Handling
```typescript
class AppError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Global error handler
app.use((err: AppError, req: Request, res: Response, next: NextFunction) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    message: err.message
  });
});
```
