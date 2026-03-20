/**
 * Tests for Learning Loop System (corrector.js)
 */

const {
  isCorrectionSignal,
  parseCorrection,
  extractTopic,
  addCorrection,
  getAllCorrections,
  getCorrection,
  removeCorrection,
  generateConfirmation,
  generateSummary,
  loadIntoMemory,
  CORRECTIONS_FILE
} = require('./corrector.js');

const fs = require('fs');

// Helper to reset corrections file
function resetCorrections() {
  const data = { corrections: [], version: '1.0', lastUpdated: new Date().toISOString() };
  fs.writeFileSync(CORRECTIONS_FILE, JSON.stringify(data, null, 2));
}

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
    throw new Error(`${msg} Expected "${expected}", got "${actual}"`);
  }
}

function assertTrue(value, msg = '') {
  if (!value) {
    throw new Error(`${msg} Expected truthy, got ${value}`);
  }
}

function assertFalse(value, msg = '') {
  if (value) {
    throw new Error(`${msg} Expected falsy, got ${value}`);
  }
}

// Run tests
console.log('\n=== Learning Loop System Tests ===\n');

// Phase 1: Correction Signal Detection
console.log('--- Phase 1: Correction Signal Detection ---');

test('detects "actually" correction signal', () => {
  assertTrue(isCorrectionSignal('actually, I prefer DD.MM.YYYY'));
});

test('detects "not X, but Y" pattern', () => {
  assertTrue(isCorrectionSignal('not that one, but this one'));
});

test('detects "no, that\'s not right" pattern', () => {
  assertTrue(isCorrectionSignal("no, that's not right"));
});

test('detects "I prefer" pattern', () => {
  assertTrue(isCorrectionSignal('I prefer European date format'));
});

test('detects "I would prefer" pattern', () => {
  assertTrue(isCorrectionSignal('I would prefer bullet points'));
});

test('detects "remember to" pattern', () => {
  assertTrue(isCorrectionSignal('remember to use 24-hour time'));
});

test('detects "remember that" pattern', () => {
  assertTrue(isCorrectionSignal('remember that I hate emojis'));
});

test('detects "never do" pattern', () => {
  assertTrue(isCorrectionSignal('never use Comic Sans'));
});

test('detects "always do" pattern', () => {
  assertTrue(isCorrectionSignal('always capitalize my name'));
});

test('detects "should be" pattern', () => {
  assertTrue(isCorrectionSignal('should be {should be DD/MM/YYYY}'));
});

test('does NOT detect non-correction text', () => {
  assertFalse(isCorrectionSignal('Hello, how are you today?'));
  assertFalse(isCorrectionSignal('Can you help me with this?'));
  assertFalse(isCorrectionSignal('Thanks for your help!'));
});

// Phase 2: Topic Extraction
console.log('\n--- Phase 2: Topic Extraction ---');

test('extracts date-format topic', () => {
  assertEqual(extractTopic('I prefer DD.MM.YYYY date format'), 'date-format');
});

test('extracts timezone topic', () => {
  assertEqual(extractTopic('remember my timezone is EST'), 'timezone');
});

test('extracts tone topic', () => {
  assertEqual(extractTopic('I prefer a more formal tone'), 'tone');
});

test('extracts formatting topic', () => {
  assertEqual(extractTopic('I prefer bullet points for lists'), 'formatting');
});

test('extracts greeting topic', () => {
  assertEqual(extractTopic('I prefer hello over hey'), 'greeting');
});

test('extracts vocabulary topic', () => {
  assertEqual(extractTopic('call it a dashboard, not a screen'), 'vocabulary');
});

test('extracts emoji topic', () => {
  assertEqual(extractTopic('I prefer fewer emojis'), 'emoji');
});

test('extracts detail-level topic', () => {
  assertEqual(extractTopic('I prefer more concise responses'), 'detail-level');
});

test('extracts general topic when no pattern matches', () => {
  const topic = extractTopic('actually, I like cheese');
  assertTrue(topic.startsWith('correction:') || topic === 'general', `Got: ${topic}`);
});

// Phase 3: Correction Parsing
console.log('\n--- Phase 3: Correction Parsing ---');

test('parses "not X, but Y" correction', () => {
  const result = parseCorrection('not MM/DD, but DD.MM');
  assertTrue(result !== null, 'Should parse successfully');
  assertEqual(result.wrong, 'MM/DD');
  assertEqual(result.correct, 'DD.MM');
});

test('parses "I prefer" correction', () => {
  const result = parseCorrection('I prefer 24-hour time');
  assertTrue(result !== null);
  assertEqual(result.correct, '24-hour time');
});

test('parses "remember to" correction', () => {
  const result = parseCorrection('remember to use metric units');
  assertTrue(result !== null);
  assertTrue(result.correct.startsWith('should:'));
  assertTrue(result.correct.includes('metric units'));
});

test('parses "should be" correction', () => {
  const result = parseCorrection('dates should be DD/MM/YYYY');
  assertTrue(result !== null);
  assertEqual(result.correct, 'DD/MM/YYYY');
});

test('parses "actually" correction', () => {
  const result = parseCorrection('actually, I prefer JSON format');
  assertTrue(result !== null);
  assertEqual(result.correct, 'JSON format');
});

test('returns null for non-correction text', () => {
  assertTrue(parseCorrection('Hello there') === null);
});

test('parses and stores topic', () => {
  const result = parseCorrection('I prefer bullet points');
  assertTrue(result !== null);
  assertEqual(result.topic, 'formatting');
});

// Phase 4: Storage Operations
console.log('\n--- Phase 4: Storage Operations ---');

test('adds new correction', () => {
  resetCorrections();
  const correction = {
    id: 'test-1',
    topic: 'date-format',
    wrong: 'MM/DD/YYYY',
    correct: 'DD.MM.YYYY',
    context: 'global',
    created: new Date().toISOString(),
    note: 'Test correction'
  };
  const result = addCorrection(correction);
  assertTrue(result.success);
  assertFalse(result.isUpdate);
});

test('updates existing correction for same topic', () => {
  resetCorrections();
  const correction1 = {
    id: 'test-1',
    topic: 'date-format',
    wrong: 'MM/DD/YYYY',
    correct: 'DD.MM.YYYY',
    context: 'global',
    created: new Date().toISOString(),
    note: 'First correction'
  };
  addCorrection(correction1);
  
  const correction2 = {
    id: 'test-2',
    topic: 'date-format',
    wrong: 'DD.MM.YYYY',
    correct: 'YYYY-MM-DD',
    context: 'global',
    created: new Date().toISOString(),
    note: 'Second correction'
  };
  const result = addCorrection(correction2);
  assertTrue(result.success);
  assertTrue(result.isUpdate);
  assertEqual(result.correction.correct, 'YYYY-MM-DD');
});

test('retrieves all corrections', () => {
  resetCorrections();
  addCorrection({ id: '1', topic: 'a', correct: 'a', context: 'global', created: new Date().toISOString(), note: '' });
  addCorrection({ id: '2', topic: 'b', correct: 'b', context: 'global', created: new Date().toISOString(), note: '' });
  const all = getAllCorrections();
  assertEqual(all.length, 2);
});

test('retrieves correction by topic', () => {
  resetCorrections();
  addCorrection({ id: '1', topic: 'date-format', correct: 'DD.MM.YYYY', context: 'global', created: new Date().toISOString(), note: '' });
  const result = getCorrection('date-format');
  assertTrue(result !== null);
  assertEqual(result.topic, 'date-format');
});

test('returns null for non-existent topic', () => {
  resetCorrections();
  const result = getCorrection('non-existent');
  assertTrue(result === null);
});

test('removes correction by id', () => {
  resetCorrections();
  addCorrection({ id: 'to-remove', topic: 'test', correct: 'test', context: 'global', created: new Date().toISOString(), note: '' });
  const result = removeCorrection('to-remove');
  assertTrue(result.success);
  assertEqual(getCorrection('test'), null);
});

test('returns error for removing non-existent id', () => {
  resetCorrections();
  const result = removeCorrection('non-existent-id');
  assertFalse(result.success);
});

// Phase 5: Confirmation Generation
console.log('\n--- Phase 5: Confirmation Generation ---');

test('generates confirmation for value correction', () => {
  const correction = { topic: 'date-format', correct: 'DD.MM.YYYY', wrong: 'MM/DD/YYYY' };
  const confirm = generateConfirmation(correction);
  assertTrue(confirm.includes('DD.MM.YYYY'));
  assertTrue(confirm.includes('date format'));
});

test('generates confirmation for instruction correction', () => {
  const correction = { topic: 'greeting', correct: 'should: say hello in French first', wrong: null };
  const confirm = generateConfirmation(correction);
  assertTrue(confirm.includes('say hello in French first'));
});

test('generates confirmation with thanks', () => {
  const correction = { topic: 'tone', correct: 'more formal', wrong: null };
  const confirm = generateConfirmation(correction);
  assertTrue(confirm.includes('Thanks'));
});

// Phase 6: Summary Generation
console.log('\n--- Phase 6: Summary Generation ---');

test('generates empty summary when no corrections', () => {
  resetCorrections();
  const summary = generateSummary();
  assertTrue(summary.includes("haven't learned"));
});

test('generates summary with corrections', () => {
  resetCorrections();
  addCorrection({ id: '1', topic: 'date-format', wrong: 'MM/DD', correct: 'DD.MM', context: 'global', created: new Date().toISOString(), note: 'Test' });
  const summary = generateSummary();
  assertTrue(summary.includes('date format'));
  assertTrue(summary.includes('MM/DD'));
  assertTrue(summary.includes('DD.MM'));
});

// Phase 7: Memory Loading
console.log('\n--- Phase 7: Memory Loading ---');

test('loads corrections into memory format', () => {
  resetCorrections();
  addCorrection({ id: '1', topic: 'date-format', correct: 'DD.MM.YYYY', context: 'global', created: new Date().toISOString(), note: '' });
  addCorrection({ id: '2', topic: 'tone', correct: 'formal', context: 'global', created: new Date().toISOString(), note: '' });
  const memory = loadIntoMemory();
  assertTrue(memory['date-format'] !== undefined);
  assertTrue(memory['tone'] !== undefined);
  assertEqual(memory['date-format'].correct, 'DD.MM.YYYY');
});

// Cleanup
resetCorrections();

console.log('\n=== Results ===');
console.log(`Passed: ${passed}/${passed + failed}`);
console.log(`Failed: ${failed}/${passed + failed}`);
console.log('');

process.exit(failed > 0 ? 1 : 0);
