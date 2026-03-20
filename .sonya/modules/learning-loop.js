/**
 * Learning Loop — Sonya
 * 
 * Core engine that:
 * 1. Detects corrections in user input
 * 2. Stores them persistently
 * 3. Applies them to future responses
 * 4. Provides user transparency
 */

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Load dependencies
const corrector = require('../learned/corrector');
const storage = require('./correction-storage');

// Paths
const CONFIG_PATH = path.join(__dirname, '..', 'config.json');

// Configuration defaults
const DEFAULT_CONFIG = {
  learning_loop: {
    enabled: true,
    auto_apply: true,
    confirm_before_apply: false,
    generalization_threshold: 3,
    show_learned_on_request: true,
    correction_confirmations: true
  }
};

/**
 * Load configuration
 */
function loadConfig() {
  try {
    const data = fs.readFileSync(CONFIG_PATH, 'utf8');
    const config = JSON.parse(data);
    return { ...DEFAULT_CONFIG, ...config };
  } catch (err) {
    if (err.code === 'ENOENT') {
      return DEFAULT_CONFIG;
    }
    throw err;
  }
}

/**
 * Save configuration
 */
function saveConfig(config) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf8');
}

/**
 * Get learning loop configuration
 */
function getConfig() {
  return loadConfig().learning_loop;
}

/**
 * Update learning loop configuration
 */
function updateConfig(updates) {
  const config = loadConfig();
  config.learning_loop = { ...config.learning_loop, ...updates };
  saveConfig(config);
  return config.learning_loop;
}

// ============================================
// CORRECTION DETECTION
// ============================================

/**
 * Detect if a message contains a correction
 * @param {string} text 
 * @returns {boolean}
 */
function isCorrection(text) {
  if (!getConfig().enabled) return false;
  return corrector.isCorrectionSignal(text);
}

/**
 * Parse a correction from user text
 * Returns null if no correction detected
 */
function parseCorrection(text) {
  return corrector.parseCorrection(text);
}

// ============================================
// STORAGE OPERATIONS
// ============================================

/**
 * Store a new correction
 */
function storeCorrection(correction) {
  return storage.addCorrection(correction);
}

/**
 * Process and store a correction from user text
 */
function learnFromCorrection(text) {
  const parsed = parseCorrection(text);
  if (!parsed) {
    return { success: false, message: 'No correction detected' };
  }
  return storeCorrection(parsed);
}

/**
 * Get all learned corrections
 */
function getLearned() {
  return storage.getAllCorrections();
}

/**
 * Get corrections by category
 */
function getLearnedByCategory(category) {
  return storage.getByCategory(category);
}

/**
 * Remove a learned correction
 */
function forget(correctionId) {
  return storage.removeCorrection(correctionId);
}

// ============================================
// APPLICATION LAYER
// ============================================

/**
 * Check if any corrections apply to given context/topic
 */
function checkCorrections(context) {
  const relevant = storage.findRelevant(context);
  return relevant;
}

/**
 * Get all corrections relevant to a response context
 */
function getRelevantCorrections(topic, context = '') {
  const config = getConfig();
  if (!config.enabled) return [];
  
  const allCorrections = storage.getAllCorrections();
  
  // Filter to relevant corrections
  const topicLower = topic.toLowerCase();
  const contextLower = context.toLowerCase();
  
  return allCorrections.filter(c => {
    const topicMatch = c.topic.toLowerCase().includes(topicLower);
    const contextMatch = contextLower.includes(c.topic.toLowerCase());
    return topicMatch || contextMatch;
  });
}

/**
 * Apply stored corrections to a planned response
 * Returns modified response or instruction
 */
function applyCorrections(topic, plannedResponse) {
  const config = getConfig();
  if (!config.enabled || !config.auto_apply) {
    return { applied: false, response: plannedResponse, corrections: [] };
  }
  
  const relevant = getRelevantCorrections(topic, plannedResponse);
  if (relevant.length === 0) {
    return { applied: false, response: plannedResponse, corrections: [] };
  }
  
  // Apply corrections
  let modified = plannedResponse;
  const applied = [];
  
  for (const correction of relevant) {
    // Record application
    storage.recordApplication(correction.id);
    applied.push(correction);
    
    // If correction has a should: instruction, note it
    if (correction.correct && correction.correct.startsWith('should:')) {
      // This is an instruction to follow, not a text replacement
    }
  }
  
  return {
    applied: true,
    response: modified,
    corrections: applied,
    message: applied.length === 1 
      ? `Applied 1 correction: ${applied[0].topic}`
      : `Applied ${applied.length} corrections`
  };
}

// ============================================
// CONFIRMATION & FEEDBACK
// ============================================

/**
 * Generate confirmation message when correction is captured
 */
function confirmCorrection(correction) {
  return corrector.generateConfirmation(correction);
}

/**
 * Generate a response about what was learned
 */
function whatILearned() {
  return storage.generateSummary();
}

/**
 * Get statistics about learning
 */
function getStats() {
  const stats = storage.getStats();
  const config = getConfig();
  return {
    ...stats,
    enabled: config.enabled,
    autoApply: config.auto_apply
  };
}

// ============================================
// GENERALIZATION (Phase 5)
// ============================================

/**
 * Check if multiple similar corrections suggest a pattern
 */
function detectPattern() {
  const corrections = storage.getAllCorrections();
  if (corrections.length < getConfig().generalization_threshold) {
    return null;
  }
  
  // Group by category
  const byCategory = {};
  corrections.forEach(c => {
    const cat = c.category || 'preferences';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(c);
  });
  
  // Look for patterns within categories
  for (const [category, items] of Object.entries(byCategory)) {
    if (items.length >= getConfig().generalization_threshold) {
      // Check if they share a common theme
      const topics = items.map(c => c.topic);
      const topicWords = {};
      
      topics.forEach(t => {
        t.toLowerCase().split(/[-_\s]/).forEach(word => {
          if (word.length > 3) {
            topicWords[word] = (topicWords[word] || 0) + 1;
          }
        });
      });
      
      // Find most common word
      let maxWord = null;
      let maxCount = 0;
      for (const [word, count] of Object.entries(topicWords)) {
        if (count > maxCount && count >= 2) {
          maxCount = count;
          maxWord = word;
        }
      }
      
      if (maxWord && maxCount >= getConfig().generalization_threshold) {
        return {
          pattern: maxWord,
          count: maxCount,
          category,
          corrections: items,
          suggestion: `You've corrected me ${maxCount} times about ${maxWord}. Should I apply this as a general rule?`
        };
      }
    }
  }
  
  return null;
}

// ============================================
// PRE-CONFIDENCE CHECK
// ============================================

/**
 * Check if a planned action contradicts a correction
 * Call before making behavior changes
 */
function checkForConflict(plannedTopic, plannedAction) {
  const relevant = getRelevantCorrections(plannedTopic);
  if (relevant.length === 0) return null;
  
  // Check if planned action contradicts any correction
  for (const correction of relevant) {
    if (correction.correct && correction.correct.startsWith('should:')) {
      const instruction = correction.correct.replace('should: ', '');
      if (plannedAction.toLowerCase().includes(instruction.toLowerCase())) {
        return null; // No conflict
      }
    }
  }
  
  return {
    conflict: true,
    correction: relevant[0],
    warning: `This might contradict your correction: "${relevant[0].topic}"`
  };
}

// ============================================
// FULL INTEGRATION
// ============================================

/**
 * Process a user message, detect and store corrections
 * @param {string} text 
 * @returns {Object} { isCorrection, correction?, confirmation? }
 */
function processMessage(text) {
  if (!isCorrection(text)) {
    return { isCorrection: false };
  }
  
  const correction = parseCorrection(text);
  if (!correction) {
    return { isCorrection: true, parsed: false };
  }
  
  const result = storeCorrection(correction);
  const confirmation = getConfig().correction_confirmations 
    ? confirmCorrection(correction) 
    : null;
  
  return {
    isCorrection: true,
    parsed: true,
    correction,
    stored: result,
    confirmation
  };
}

/**
 * Before responding, check for relevant corrections
 * @param {string} topic 
 * @param {string} response 
 * @returns {Object} { response, appliedCorrections }
 */
function preRespond(topic, response) {
  const result = applyCorrections(topic, response);
  return result;
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  // Configuration
  getConfig,
  updateConfig,
  
  // Detection
  isCorrection,
  parseCorrection,
  
  // Storage
  storeCorrection,
  learnFromCorrection,
  getLearned,
  getLearnedByCategory,
  forget,
  
  // Application
  checkCorrections,
  getRelevantCorrections,
  applyCorrections,
  
  // Feedback
  confirmCorrection,
  whatILearned,
  getStats,
  
  // Intelligence
  detectPattern,
  checkForConflict,
  
  // Integration
  processMessage,
  preRespond
};
