/**
 * Morning Briefing Tests — Sonya
 */

const {
  generateBriefing,
  fetchWeatherData,
  readOvernightEvents,
  addOvernightEvent,
  shouldSkipBriefing,
  skipBriefing,
  setBriefingFormat,
  loadConfig,
  getGreeting
} = require('./morning-briefing');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✅ ${name}`);
    passed++;
  } catch (e) {
    console.log(`❌ ${name}: ${e.message}`);
    failed++;
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

// Test suite
console.log('🧪 Morning Briefing Tests\n');

test('loadConfig returns object', () => {
  const config = loadConfig();
  assert(typeof config === 'object', 'Config should be an object');
  assert(config.timezone === 'America/New_York', 'Should have default timezone');
});

test('getGreeting returns string', () => {
  const greeting = getGreeting();
  assert(typeof greeting === 'string', 'Greeting should be a string');
  assert(greeting.length > 0, 'Greeting should not be empty');
});

test('fetchWeatherData handles location', () => {
  const weather = fetchWeatherData('New York');
  if (weather) {
    assert(weather.temp !== undefined, 'Should have temp');
    assert(weather.condition !== undefined, 'Should have condition');
  }
});

test('generateBriefing returns string', () => {
  const briefing = generateBriefing();
  assert(typeof briefing === 'string', 'Briefing should be a string');
  assert(briefing.length > 0, 'Briefing should not be empty');
  // Check for greeting or time indicator
  const hasGreeting = briefing.includes('morning') || briefing.includes('afternoon') || 
                      briefing.includes('evening') || briefing.includes('up?');
  assert(hasGreeting, 'Briefing should include a greeting');
});

test('generateBriefing supports format parameter', () => {
  const standard = generateBriefing('standard');
  const brief = generateBriefing('brief');
  const detailed = generateBriefing('detailed');
  
  assert(typeof standard === 'string', 'Standard should be string');
  assert(typeof brief === 'string', 'Brief should be string');
  assert(typeof detailed === 'string', 'Detailed should be string');
});

test('setBriefingFormat changes format', () => {
  setBriefingFormat('brief');
  const config = loadConfig();
  assert(config.briefing_format === 'brief', 'Format should be changed');
  setBriefingFormat('standard');
});

test('readOvernightEvents returns array', () => {
  const events = readOvernightEvents();
  assert(Array.isArray(events), 'Should return array');
});

test('addOvernightEvent appends event', () => {
  const testEvent = `Test event at ${Date.now()}`;
  const result = addOvernightEvent(testEvent);
  assert(result === true, 'Should return true');
  
  const events = readOvernightEvents();
  assert(events.some(e => e.includes('Test event')), 'Should contain test event');
});

test('skipBriefing sets skip_until', () => {
  skipBriefing();
  const config = loadConfig();
  assert(config.skip_until !== null, 'skip_until should be set');
  assert(new Date(config.skip_until) > new Date(), 'skip_until should be in future');
});

test('shouldSkipBriefing detects skip', () => {
  skipBriefing();
  assert(shouldSkipBriefing() === true, 'Should detect skip');
  
  // Clear skip for other tests
  const config = loadConfig();
  config.skip_until = null;
  require('fs').writeFileSync(require('path').join(__dirname, '..', 'config.json'), JSON.stringify(config));
});

// Summary
console.log(`\n📊 Results: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
