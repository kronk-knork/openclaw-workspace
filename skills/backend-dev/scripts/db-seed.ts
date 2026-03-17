#!/usr/bin/env ts-node
/**
 * Seed database with sample data
 * Usage: ts-node db-seed.ts
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/myapp');
    console.log('📡 Connected to MongoDB');

    // Add your seed logic here
    console.log('🌱 Seeding data...');

    console.log('✅ Seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seedData();
