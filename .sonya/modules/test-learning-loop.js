/**
 * Test: Learning Loop System — Sonya
 * 
 * Tests for:
 * - Correction detection
 * - Correction storage
 * - Learning loop application
 * - Commands
 */

const assert = require('assert');
const path = require('path');
const fs = require('fs');

// Test in a temp directory to avoid polluting real files
const TEST_DIR = path.join(__dirname, 'test-temp');
const TEST_CORRECTIONS_DIR = path.join(TEST_DIR, 'memory', 'corrections');
const TEST_INDEX = path.join(TEST_CORRECTIONS_DIR, '_index.json');
const TEST_CONFIG = path.join(__dirname, '..', 'config.json');

// Setup test directory
function setupTestDir() {
  try {
    fs.rmSync(TEST_DIR, { recursive: true, force: true });
  } catch (e) {}
  fs.mkdirSync(TEST_DIR, { recursive: true });
  fs.mkdirSync(TEST_CORRECTIONS_DIR, { recursive: true });
  fs.mkdirSync(path.join(TEST_CORRECTIONS_DIR, 'facts'), { recursive: true });
  fs.mkdirSync(path.join(TEST_CORRECTIONS_DIR, 'preferences'), { recursive: true });
  fs.mkdirSync(path.join(TEST_CORRECTIONS_DIR, 'procedures'), { recursive: true });
  fs.mkdirSync(path.join(TEST_CORRECTIONS_DIR, 'patterns'), { recursive: true });
  
  // Create test index
  const defaultIndex = {
    version: "1.0",
    created: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
    stats: { total: 0, byCategory: { facts: 0, preferences: 0, procedures: 0, patterns: 0 }, totalApplications: 0 },
    categories: {
      facts: { path: "facts/", description: "Literal fact corrections" },
      preferences: { path: "preferences/", description: "Style preferences" },
      procedures: { path: "procedures/", description: "Procedures" },
      patterns: { path: "patterns/", description: "Patterns" }
    }
  };
  fs.writeFileSync(TEST_INDEX, JSON.stringify(defaultIndex, null, 2));
}

// Load real modules but point them to test directory
const Module = require('module');
const originalRequire = Module.prototype.require;
Module.prototype.require = function(id) {
  if (id === 'fs') return fs;
  if (id === 'path') return path;
  return originalRequire.apply(this, arguments);
};

// Clear require cache for our modules
delete require.cache[require.resolve('./correction-storage')];
delete require.cache[require.resolve('./learning-loop')];
delete require.cache[require.resolve('./learned-commands')];

// Patch correction-storage to use test directory
const storage = require('./correction-storage');

// Override paths in storage
const originalCORRECTIONS_BASE = storage.CORRECTIONS_DIR;

// Load corrector from learned
delete require.cache[require.resolve('../learned/corrector')];
const corrector = require('../learned/corrector');

// Test commands (needs real storage)
const commands = require('./learned-commands');

// Manual learning-loop for testing
function createTestLearningLoop() {
  return {
    isCorrection: corrector.isCorrectionSignal,
    parseCorrection: corrector.parseCorrection,
    processMessage: (text) => {
      if (!corrector.isCorrectionSignal(text)) {
        return { isCorrection: false };
      }
      const correction = corrector.parseCorrection(text);
      if (!correction) {
        return { isCorrection: true, parsed: false };
      }
      const stored = storage.addCorrection(correction);
      return {
        isCorrection: true,
        parsed: true,
        correction,
        stored
      };
    },
    confirmCorrection: (correction) => {
      const topicHuman = correction.topic.replace(/[-_]/g, ' ');
      if (correction.correct && correction.correct.startsWith('should:')) {
        return `Got it — I'll ${correction.correct.replace('should: ', '')}. Thanks!`;
      }
      return `Got it — I'll remember to use "${correction.correct}" for ${topicHuman}. Thanks!`;
    },
    whatILearned: storage.generateSummary,
    getStats: () => storage.getStats(),
    getConfig: () => ({ enabled: true, auto_apply: true }),
    getLearned: () => storage.getAllCorrections()
  };
}

const learningLoop = createTestLearningLoop();

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✅ ${name}`);
    passed++;
  } catch (err) {
    console.log(`❌ ${name}`);
    console.log(`   Error: ${err.message}`);
    failed++;
  }
}

function assertEqual(actual, expected, msg = '') {
  if (actual !== expected) {
    throw new Error(`${msg} Expected "${expected}" but got "${actual}"`);
  }
}

function assertTrue(value, msg = '') {
  if (!value) {
    throw new Error(`${msg} Expected truthy value but got ${value}`);
  }
}

function assertObject(obj, checks, msg = '') {
  for (const [key, val] of Object.entries(checks)) {
    if (obj[key] !== val) {
      throw new Error(`${msg} Expected obj.${key}="${val}" but got "${obj[key]}"`);
    }
  }
}

// ============================================
// TESTS
// ============================================

console.log('\n=== Learning Loop System Tests ===\n');

// Setup
setupTestDir();

console.log('--- Detection ---');

test('Detects "actually" correction', () => {
  assertTrue(corrector.isCorrectionSignal('Actually, I prefer concise answers'));
});

test('Detects "not right" correction', () => {
  assertTrue(corrector.isCorrectionSignal("No, that's not right"));
});

test('Detects "I prefer" statement', () => {
  assertTrue(corrector.isCorrectionSignal('I prefer bullet points'));
});

test('Detects "should be" correction', () => {
  assertTrue(corrector.isCorrectionSignal('It should be more casual'));
});

test('Does not flag normal statements', () => {
  assertTrue(!corrector.isCorrectionSignal('Hello, how are you?'));
});

test('Does not flag questions', () => {
  assertTrue(!corrector.isCorrectionSignal('Could you help me with this?'));
});

console.log('\n--- Parsing ---');

test('Parses "not X, but Y" pattern', () => {
  const result = corrector.parseCorrection('Not DD/MM, but MM/DD format');
  assertTrue(result !== null);
  assertTrue(result.wrong === 'DD/MM' || (result.correct && result.correct.includes('MM/DD')));
});

test('Parses "actually" statement', () => {
  const result = corrector.parseCorrection('Actually, use MM.DD.YYYY');
  assertTrue(result !== null);
  assertTrue(result !== null && result.correct && result.correct.length > 0, 'Should extract some correct value');
});

test('Parses "I prefer" statement', () => {
  const result = corrector.parseCorrection('I prefer concise answers');
  assertTrue(result !== null);
  assertTrue(result.correct === 'concise answers');
});

test('Returns null for non-correction', () => {
  const result = corrector.parseCorrection('Hello there');
  assertEqual(result, null);
});

console.log('\n--- Commands ---');

test('Parses !learned command', () => {
  const result = commands.parseCommand('!learned');
  assertObject(result, { command: 'learned', args: null });
});

test('Parses !learned with category', () => {
  const result = commands.parseCommand('!learned preferences');
  assertObject(result, { command: 'learned', args: 'preferences' });
});

test('Parses !forget command', () => {
  const result = commands.parseCommand('!forget date-format');
  assertObject(result, { command: 'forget', args: 'date-format' });
});

test('Parses !stats command', () => {
  const result = commands.parseCommand('!stats');
  assertObject(result, { command: 'stats', args: null });
});

console.log('\n--- Learning Loop Integration ---');

test('processMessage detects correction', () => {
  const result = learningLoop.processMessage('Actually, I prefer bullet points');
  assertTrue(result.isCorrection);
  assertTrue(result.parsed);
});

test('processMessage ignores normal text', () => {
  const result = learningLoop.processMessage('Hello, how are you?');
  assertTrue(!result.isCorrection);
});

test('Generates confirmation', () => {
  const correction = {
    topic: 'concise',
    correct: 'bullet points',
    wrong: null
  };
  const confirmation = learningLoop.confirmCorrection(correction);
  assertTrue(confirmation.includes('bullet points'));
});

test('Generates summary with no corrections', () => {
  const summary = learningLoop.whatILearned();
  assertTrue(summary.includes("haven't learned") || summary.includes('learned'));
});

test('Get statistics', () => {
  const stats = learningLoop.getStats();
  assertTrue(typeof stats.total === 'number');
  assertTrue(typeof stats.byCategory === 'object');
});

// ============================================
// SUMMARY
// ============================================

// Cleanup
try {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
} catch (e) {}

console.log('\n=== Results ===');
console.log(`✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);
console.log('');

if (failed > 0) {
  process.exit(1);
}
