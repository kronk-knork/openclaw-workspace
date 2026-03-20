/**
 * Sonya Learning Loop — Integration Module
 * 
 * This module provides the integration layer for hooking the learning loop
 * into Sonya's message processing flow.
 * 
 * Usage:
 *   const learningIntegration = require('.sonya/modules/index');
 *   
 *   // In your message handler:
 *   const result = await learningIntegration.process(userText, sonyaResponse);
 *   if (result.correction) {
 *     // Handle correction confirmation if result.needsConfirmation
 *   }
 *   
 *   // Before responding:
 *   const { modified, applied } = await learningIntegration.preRespond(topic, plannedResponse);
 */

const path = require('path');

// Load all learning loop modules
const learningLoop = require('./learning-loop');
const learnedCommands = require('./learned-commands');

/**
 * Process a user message through the learning loop
 * 
 * @param {string} userText - The raw user message
 * @param {string} sonyaLastResponse - Sonya's previous response (for context)
 * @returns {Object} Processing result
 */
async function process(userText, sonyaLastResponse = '') {
  const result = {
    isCommand: false,
    isCorrection: false,
    correction: null,
    needsConfirmation: false,
    confirmationText: '',
    applied: [],
    response: null
  };

  // Check for learned commands first
  if (userText.startsWith('!')) {
    const cmdResult = learnedCommands.handleCommand(userText);
    if (cmdResult.handled) {
      result.isCommand = true;
      result.response = cmdResult.response;
      return result;
    }
  }

  // Process through learning loop
  const loopResult = learningLoop.processMessage(userText);
  
  result.isCorrection = loopResult.isCorrection;
  result.correction = loopResult.correction;
  result.needsConfirmation = loopResult.needsConfirmation;
  result.confirmationText = loopResult.confirmation || '';
  result.applied = loopResult.applied || [];

  return result;
}

/**
 * Pre-process planned response to apply corrections
 * 
 * @param {string} topic - Current topic/domain
 * @param {string} plannedResponse - The response Sonya plans to give
 * @returns {Object} Modified response and list of applied corrections
 */
async function preRespond(topic, plannedResponse) {
  const result = learningLoop.applyCorrections(topic, plannedResponse);
  return {
    modified: result.response,
    applied: result.applied,
    hadCorrections: result.applied.length > 0
  };
}

/**
 * Generate a confirmation message for a correction
 * 
 * @param {Object} correction - The correction object
 * @returns {string} Confirmation text to send to user
 */
function generateConfirmation(correction) {
  return learningLoop.confirmCorrection(correction);
}

/**
 * Check if a planned action conflicts with learned corrections
 * 
 * @param {string} topic - Current topic
 * @param {string} action - Description of planned action
 * @returns {Object|null} Conflict info if found
 */
function checkConflict(topic, action) {
  return learningLoop.checkForConflict(topic, action);
}

/**
 * Get what Sonya has learned
 * 
 * @param {string} category - Optional category filter
 * @returns {string} Formatted summary
 */
function whatILearned(category) {
  return learningLoop.whatILearned(category);
}

/**
 * Get learning statistics
 * 
 * @returns {Object} Stats object
 */
function getStats() {
  return learningLoop.getStats();
}

/**
 * Load learned corrections into memory for session injection
 * 
 * @returns {string} Corrections formatted for injection into context
 */
function loadIntoMemory() {
  return learningLoop.loadIntoMemory();
}

/**
 * Quick check if text contains a correction signal
 * 
 * @param {string} text - User text to check
 * @returns {boolean}
 */
function isCorrectionSignal(text) {
  return learningLoop.isCorrection(text);
}

/**
 * Parse a correction from text
 * 
 * @param {string} text - User text
 * @returns {Object|null} Parsed correction or null
 */
function parseCorrection(text) {
  return learningLoop.parseCorrection(text);
}

module.exports = {
  // Main processing
  process,
  preRespond,
  
  // Corrections
  generateConfirmation,
  checkConflict,
  isCorrectionSignal,
  parseCorrection,
  
  // Queries
  whatILearned,
  getStats,
  loadIntoMemory,
  
  // Direct storage access (for advanced usage)
  corrections: require('./correction-storage'),
  commands: learnedCommands
};
