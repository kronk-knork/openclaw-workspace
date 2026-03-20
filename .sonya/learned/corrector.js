/**
 * Learning Loop System — Sonya
 * 
 * Captures, stores, and applies user corrections persistently.
 * When Sonya makes a mistake, the user corrects her once and she remembers.
 */

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Paths
const LEARNED_DIR = path.join(__dirname);
const CORRECTIONS_FILE = path.join(LEARNED_DIR, 'corrections.json');

// Correction signal patterns — phrases that indicate a correction
const CORRECTION_SIGNALS = [
  // Direct corrections
  /actually[,\s]/i,
  /not\s+[^,]+,?\s*but\s+/i,
  /no[,\s](?:that'?s?\s+)?(?:not\s+)?(?:quite?\s+)?right/i,
  /it'?s?\s+not\s+/i,
  /should\s+be\s+/i,
  
  // Preference statements
  /I\s+(?:would\s+)?(?:prefer|preferred)\s+/i,
  /I\s+(?:like|love)\s+(?:\w+\s+)?(?:when|if|that)\s+/i,
  /I\s+hate\s+(?:\w+\s+)?(?:when|if|that)\s+/i,
  /remember\s+(?:to|that|when)\s+/i,
  /don'?t\s+(?:ever\s+)?(?:do|use|say|write)\s+/i,
  /never\s+(?:do|use|say|write)\s+/i,
  /always\s+\w+/i,
  
  // Refinements
  /better\s+(?:to|if|with)\s+/i,
  /instead\s+(?:of|that)\s+/i,
  /more\s+like\s+/i,
  
  // Error flagging
  /that'?s?\s+(?:not\s+)?(?:right|correct|accurate|exact)\s*$/i,
  /wrong\s*$/i,
  /incorrect\s*$/i,
  /you\s+(?:mis|to)?(?:understood|got|made)\s+(?:it|that)\s*$/i,
  /you\s+(?:didn'?t|didnt)\s+(?:get|understand)\s*$/i,
];

// Topic extraction patterns — map signal types to topics
const TOPIC_PATTERNS = {
  'date-format': /\b(date|time|datetime|timestamp)\b/i,
  'timezone': /\b(timezone|tz|time\s+zone)\b/i,
  'tone': /\b(tone|style|formal|casual|verbose|terse)\b/i,
  'formatting': /\b(format|layout|bullet|number|heading|markdown)\b/i,
  'greeting': /\b(hello|hi|hey|greet|salutation)\b/i,
  'farewell': /\b(bye|goodbye|see\s+you|later)\b/i,
  'vocabulary': /\b(word|term|phrase|say|call|named)\b/i,
  'punctuation': /\b(punctuation|period|comma|exclaim|question)\b/i,
  'emoji': /\b(emoji|emojis?|emoticon|face|icon)\b/i,
  'detail-level': /\b(detail|verbose|short|brief|concise|length)\b/i,
  'language': /\b(english|spanish|french|spell)\b/i,
  'units': /\b(unit|metric|imperial|celsius|fahrenheit)\b/i,
};

/**
 * Detect if text contains a correction signal
 * @param {string} text 
 * @returns {boolean}
 */
function isCorrectionSignal(text) {
  return CORRECTION_SIGNALS.some(pattern => pattern.test(text));
}

/**
 * Extract the topic from correction text
 * @param {string} text 
 * @returns {string}
 */
function extractTopic(text) {
  for (const [topic, pattern] of Object.entries(TOPIC_PATTERNS)) {
    if (pattern.test(text)) {
      return topic;
    }
  }
  // Try to extract from "not X, but Y" pattern
  const notXbutY = text.match(/not\s+([^.!?]+?)\s*,?\s*but\s+([^.!?]+)/i);
  if (notXbutY) {
    return `correction:${notXbutY[1]}`;
  }
  return 'general';
}

/**
 * Parse a correction from user text
 * @param {string} text 
 * @returns {Object|null}
 */
function parseCorrection(text) {
  if (!isCorrectionSignal(text)) {
    return null;
  }

  const topic = extractTopic(text);
  let wrong = null;
  let correct = null;
  let note = null;

  // Pattern: "not X, but Y" or "not X but Y"
  // Use [^!?]+ for correct value to allow dots (e.g., DD.MM)
  const notXbutY = text.match(/not\s+([^.!?]+?)\s*,?\s*but\s+([^!?]+)/i);
  if (notXbutY) {
    wrong = notXbutY[1].trim().replace(/[,]\s*$/, '');  // Remove trailing comma
    correct = notXbutY[2].trim();
  }

  // Pattern: "actually, X" or "actually X"
  const actually = text.match(/actually[,\s]([^.!?]+)/i);
  if (actually && !correct) {
    correct = actually[1].trim();
  }

  // Pattern: "I prefer X" or "I would prefer X"
  const prefer = text.match(/(?:I\s+(?:would\s+)?)?prefer(?:red)?\s+([^.!?]+)/i);
  if (prefer) {
    correct = prefer[1].trim();
  }

  // Pattern: "remember to X" or "remember that X"
  const rememberTo = text.match(/remember\s+to\s+([^.!?]+)/i);
  if (rememberTo) {
    correct = `should: ${rememberTo[1].trim()}`;
  }
  const rememberThat = text.match(/remember\s+that\s+([^.!?]+)/i);
  if (rememberThat && !correct) {
    correct = rememberThat[1].trim();
  }

  // Pattern: "it's not X" or "it's X, not Y"
  const itsNot = text.match(/it(?:\s+'?s)?\s+not\s+([^,!?]+)/i);
  if (itsNot) {
    wrong = itsNot[1].trim();
  }
  const notY = text.match(/,\s*not\s+([^.!?]+)/i);
  if (notY) {
    wrong = notY[1].trim();
  }

  // Pattern: "should be X" in markdown or text
  const shouldBe = text.match(/should\s+be\s+([^.!?]+)/i);
  if (shouldBe) {
    correct = shouldBe[1].trim();
  }

  // Clean up
  if (correct) {
    correct = correct.replace(/^[,\s]+/, '').replace(/[,\s]+$/, '');
  }
  if (wrong) {
    wrong = wrong.replace(/^[,\s]+/, '').replace(/[,\s]+$/, '');
  }

  // Generate note from remaining context
  if (!note) {
    note = text.substring(0, 100).replace(/\n/g, ' ').trim();
    if (note.length === 100) note += '...';
  }

  if (!correct) {
    return null; // Could not parse
  }

  return {
    id: uuidv4(),
    topic,
    wrong: wrong || null,
    correct,
    context: topic.startsWith('correction:') ? 'specific' : 'global',
    created: new Date().toISOString(),
    note
  };
}

/**
 * Load corrections from file
 * @returns {Object}
 */
function loadCorrections() {
  try {
    const data = fs.readFileSync(CORRECTIONS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return { corrections: [], version: '1.0', lastUpdated: new Date().toISOString() };
    }
    throw err;
  }
}

/**
 * Save corrections to file
 * @param {Object} data 
 */
function saveCorrections(data) {
  data.lastUpdated = new Date().toISOString();
  fs.writeFileSync(CORRECTIONS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Add a new correction
 * @param {Object} correction 
 * @returns {Object} { success, message, correction }
 */
function addCorrection(correction) {
  const data = loadCorrections();
  
  // Check for existing correction on same topic
  const existing = data.corrections.find(c => c.topic === correction.topic);
  if (existing) {
    // Update existing correction
    const updated = {
      ...correction,
      id: existing.id,
      created: existing.created,
      updated: new Date().toISOString()
    };
    data.corrections = data.corrections.map(c => 
      c.topic === correction.topic ? updated : c
    );
    saveCorrections(data);
    return {
      success: true,
      message: `Updated existing correction for "${correction.topic}"`,
      correction: updated,
      isUpdate: true
    };
  }

  // Add new correction
  data.corrections.push(correction);
  saveCorrections(data);
  
  return {
    success: true,
    message: `Stored new correction for "${correction.topic}"`,
    correction,
    isUpdate: false
  };
}

/**
 * Get all corrections
 * @returns {Array}
 */
function getAllCorrections() {
  const data = loadCorrections();
  return data.corrections;
}

/**
 * Get correction for a specific topic
 * @param {string} topic 
 * @returns {Object|null}
 */
function getCorrection(topic) {
  const data = loadCorrections();
  return data.corrections.find(c => c.topic === topic) || null;
}

/**
 * Remove a correction
 * @param {string} id 
 * @returns {Object}
 */
function removeCorrection(id) {
  const data = loadCorrections();
  const index = data.corrections.findIndex(c => c.id === id);
  if (index === -1) {
    return { success: false, message: 'Correction not found' };
  }
  const removed = data.corrections.splice(index, 1)[0];
  saveCorrections(data);
  return { success: true, message: `Removed correction for "${removed.topic}"`, correction: removed };
}

/**
 * Check if text should be modified based on stored corrections
 * @param {string} text 
 * @param {string} topic 
 * @returns {Object} { modified, newText, correction }
 */
function applyCorrections(text, topic) {
  const correction = getCorrection(topic);
  if (!correction) {
    return { modified: false, text, correction: null };
  }

  let newText = text;

  // If the correction specifies what the correct value should be
  if (correction.correct && correction.correct.startsWith('should:')) {
    // This is an instruction, not a replacement
    return { modified: true, instruction: correction.correct, correction };
  }

  return { modified: false, text, correction };
}

/**
 * Generate a confirmation response for a captured correction
 * @param {Object} correction 
 * @returns {string}
 */
function generateConfirmation(correction) {
  const topicHuman = correction.topic.replace(/[-_]/g, ' ');
  if (correction.correct.startsWith('should:')) {
    return `Got it — I'll ${correction.correct.replace('should: ', '')}. Thanks for the catch!`;
  }
  return `Got it — I'll remember to use "${correction.correct}" instead for ${topicHuman}. Thanks!`;
}

/**
 * Generate readable summary of all corrections
 * @returns {string}
 */
function generateSummary() {
  const corrections = getAllCorrections();
  if (corrections.length === 0) {
    return "I haven't learned anything yet — corrections you give me will show up here.";
  }

  let summary = `Here's what I've learned so far (${corrections.length} correction${corrections.length !== 1 ? 's' : ''}):\n\n`;
  
  corrections.forEach((c, i) => {
    const topicHuman = c.topic.replace(/[-_]/g, ' ');
    summary += `${i + 1}. **${topicHuman}**\n`;
    if (c.wrong) {
      summary += `   Was: "${c.wrong}" → Now: "${c.correct}"\n`;
    } else {
      summary += `   Learnings: "${c.correct}"\n`;
    }
    if (c.note && c.note !== topicHuman) {
      summary += `   Note: ${c.note}\n`;
    }
    summary += '\n';
  });

  return summary.trim();
}

/**
 * Load corrections into working memory format for session
 * @returns {Object}
 */
function loadIntoMemory() {
  const corrections = getAllCorrections();
  const memory = {};
  corrections.forEach(c => {
    memory[c.topic] = c;
  });
  return memory;
}

module.exports = {
  // Core detection
  isCorrectionSignal,
  parseCorrection,
  extractTopic,
  
  // Storage operations
  addCorrection,
  getAllCorrections,
  getCorrection,
  removeCorrection,
  loadCorrections,
  saveCorrections,
  
  // Application
  applyCorrections,
  generateConfirmation,
  generateSummary,
  loadIntoMemory,
  
  // Constants
  CORRECTION_SIGNALS,
  TOPIC_PATTERNS,
  CORRECTIONS_FILE
};
