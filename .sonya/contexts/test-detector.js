/**
 * Context Detector Tests
 * 25+ test cases covering various scenarios
 */

const { detectContext } = require('./detector.js');

const tests = [
  // === CASUAL ===
  {
    name: 'Simple greeting',
    input: 'Hey, how are you?',
    expected: 'casual',
    confidence: { min: 0.3 }
  },
  {
    name: 'Casual with emoji',
    input: 'Hey! 😂 That was hilarious',
    expected: 'casual',
    confidence: { min: 0.4 }
  },
  {
    name: 'Weekend plans',
    input: 'Any fun plans for the weekend? Thinking about watching a movie',
    expected: 'casual',
    confidence: { min: 0.3 }
  },
  {
    name: 'Casual contractions',
    input: "I'm gonna grab some coffee, wanna join?",
    expected: 'casual',
    confidence: { min: 0.4 }
  },

  // === PROFESSIONAL ===
  {
    name: 'Meeting request',
    input: 'Could you please send me the quarterly report by Friday?',
    expected: 'professional',
    confidence: { min: 0.35 }
  },
  {
    name: 'Project update',
    input: 'Status update: The project is on track. Client presentation scheduled for next Tuesday.',
    expected: 'professional',
    confidence: { min: 0.35 }
  },
  {
    name: 'Formal email style',
    input: 'Dear Team, I would like to schedule a meeting to discuss the budget proposal.',
    expected: 'professional',
    confidence: { min: 0.35 }
  },
  {
    name: 'Deadline focus',
    input: 'We have a critical deadline tomorrow. Please prioritize the deliverable.',
    expected: 'professional',
    confidence: { min: 0.35 }
  },

  // === TECHNICAL ===
  {
    name: 'Code snippet',
    input: "Here's the function that's causing issues:\n```\nfunction test() {\n  return error;\n}\n```",
    expected: 'technical',
    confidence: { min: 0.4 }
  },
  {
    name: 'Error message',
    input: 'Error: Cannot connect to database. Connection timeout on port 5432.',
    expected: 'technical',
    confidence: { min: 0.4 }
  },
  {
    name: 'Git command',
    input: 'git commit -m "fix: resolve memory leak in api handler"',
    expected: 'technical',
    confidence: { min: 0.35 }
  },
  {
    name: 'Docker debug',
    input: 'Docker container keeps crashing. Logs show: Exception in thread "main" java.lang.OutOfMemoryError',
    expected: 'technical',
    confidence: { min: 0.4 }
  },

  // === EMOTIONAL SUPPORT ===
  {
    name: 'Frustration venting',
    input: "I can't believe this keeps happening. I'm so frustrated and tired of these stupid errors.",
    expected: 'emotional-support',
    confidence: { min: 0.35 }
  },
  {
    name: 'Overwhelmed feelings',
    input: 'Everything is so overwhelming right now. Work is chaos and I feel like Im drowning.',
    expected: 'emotional-support',
    confidence: { min: 0.4 }
  },
  {
    name: 'Sad expression',
    input: "I feel really sad about what happened. It's been a rough week honestly.",
    expected: 'emotional-support',
    confidence: { min: 0.35 }
  },
  {
    name: 'Exasperation',
    input: 'WHY IS THIS NOT WORKING?! I hate this so much. Nothing ever works right!',
    expected: 'emotional-support',
    confidence: { min: 0.35 }
  },

  // === ERROR RECOVERY ===
  {
    name: 'Not working statement',
    input: "The app is not working properly. Clicking the button does nothing.",
    expected: 'error-recovery',
    confidence: { min: 0.35 }
  },
  {
    name: 'How to fix',
    input: 'How do I fix this issue? The server keeps crashing after deployment.',
    expected: 'error-recovery',
    confidence: { min: 0.35 }
  },
  {
    name: 'Stuck and need help',
    input: "I'm stuck on this problem. Can't figure out what's wrong with my code.",
    expected: 'error-recovery',
    confidence: { min: 0.35 }
  },
  {
    name: 'Troubleshoot request',
    input: 'Need help troubleshooting. The database connection keeps timing out.',
    expected: 'error-recovery',
    confidence: { min: 0.35 }
  },

  // === EDGE CASES ===
  {
    name: 'Mixed casual-technical',
    input: 'Hey! Running npm install but getting weird errors. Package.json looks fine to me.',
    expected: null, // Could be technical or mixed
    confidence: { min: 0.25 }
  },
  {
    name: 'Greeting + serious topic',
    input: 'Hey, quick question - the production server is down and clients are angry.',
    expected: null, // Mixed signals
    confidence: { min: 0 }
  },
  {
    name: 'Very short message',
    input: 'hi',
    expected: 'casual',
    confidence: { min: 0.2 }
  },
  {
    name: 'Single word error',
    input: 'error',
    expected: 'technical',
    confidence: { min: 0.3 }
  },
  {
    name: 'Sarcasm detection (challenging)',
    input: "Oh great, another meeting. That's exactly what I needed.",
    expected: null, // Complex - has meeting but negative sentiment
    confidence: { min: 0 }
  },
  {
    name: 'Professional but with emoji',
    input: 'Please review the attached proposal. Thanks! 👍',
    expected: null, // Mixed signals - emoji vs professional
    confidence: { min: 0 }
  }
];

// Run tests
console.log('🧪 Context Detector Tests\n' + '='.repeat(50));

let passed = 0;
let failed = 0;

for (const test of tests) {
  const result = detectContext(test.input);
  const contextMatch = test.expected === null || result.context === test.expected;
  const confidenceMatch = result.confidence >= test.confidence.min;

  const status = contextMatch && confidenceMatch ? '✅' : '❌';

  if (contextMatch && confidenceMatch) {
    passed++;
  } else {
    failed++;
  }

  console.log(`${status} ${test.name}`);
  console.log(`   Input: "${test.input.substring(0, 60)}${test.input.length > 60 ? '...' : ''}"`);
  console.log(`   Detected: ${result.context} (${result.confidence})`);
  if (test.expected) {
    console.log(`   Expected: ${test.expected}`);
  }
  if (!contextMatch) {
    console.log(`   ⚠️ Context mismatch!`);
  }
  if (!confidenceMatch) {
    console.log(`   ⚠️ Confidence too low`);
  }
  console.log('');
}

console.log('='.repeat(50));
console.log(`Results: ${passed} passed, ${failed} failed`);
console.log('');

// Quick demo
console.log('📊 Quick Demo:');
const demos = [
  'Hey, hows it going?',
  'Please send me the quarterly report.',
  'Getting an error: TypeError: undefined is not a function',
  "I'm so frustrated with this bug, I've been stuck for hours"
];

for (const demo of demos) {
  const result = detectContext(demo);
  console.log(`\n"${demo}"`);
  console.log(`  → ${result.context} (${result.confidence})`);
}
