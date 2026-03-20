/**
 * Morning Briefing Module — Sonya
 * 
 * Aggregates weather, calendar, overnight events into a concise morning briefing.
 * Designed to get the user up to speed in under 60 seconds.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Paths
const SONYA_DIR = path.join(__dirname, '..');
const CONFIG_FILE = path.join(SONYA_DIR, 'config.json');
const OVERNIGHT_LOG = path.join(SONYA_DIR, 'logs', 'overnight.md');
const BRIEFING_LOG = path.join(SONYA_DIR, 'logs', 'briefing-log.md');

/**
 * Load configuration
 */
function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  } catch (e) {
    return {
      timezone: 'America/New_York',
      briefing_time: '08:00',
      briefing_format: 'standard',
      user_location: 'New York',
      presence_modes: ['away', 'dnd', 'focus', 'deep-focus'],
      skip_until: null,
      last_briefing: null
    };
  }
}

/**
 * Save configuration
 */
function saveConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

/**
 * Fetch current weather using wttr.in
 */
function fetchWeather(location) {
  try {
    const cmd = `curl -s "wttr.in/${encodeURIComponent(location)}?format=%l:+%c+%t+(feels+like+%f),+%w+wind,+%h+humidity"`;
    const result = execSync(cmd, { timeout: 5000 }).toString().trim();
    return result || null;
  } catch (e) {
    return null;
  }
}

/**
 * Fetch weather as structured data
 */
function fetchWeatherData(location) {
  try {
    const cmd = `curl -s "wttr.in/${encodeURIComponent(location)}?format=j1"`;
    const json = execSync(cmd, { timeout: 5000 }).toString();
    const data = JSON.parse(json);
    
    const current = data.current_condition?.[0] || {};
    return {
      temp: current.temp_C ? `${current.temp_C}°C` : 'N/A',
      feelsLike: current.FeelsLikeC ? `${current.FeelsLikeC}°C` : 'N/A',
      condition: current.weatherDesc?.[0]?.value || 'Unknown',
      humidity: current.humidity || 'N/A',
      wind: current.windspeedKmph ? `${current.windspeedKmph} km/h` : 'N/A',
      emoji: getWeatherEmoji(current.weatherCode)
    };
  } catch (e) {
    return null;
  }
}

/**
 * Get weather emoji from weather code
 */
function getWeatherEmoji(code) {
  const c = parseInt(code);
  if (c === 113) return '☀️';
  if (c === 116) return '⛅';
  if (c >= 119 && c <= 122) return '☁️';
  if (c >= 176 && c <= 263) return '🌧️';
  if (c >= 266 && c <= 299) return '🌧️';
  if (c >= 300 && c <= 374) return '🌧️';
  if (c >= 500 && c <= 531) return '🌧️';
  if (c >= 600 && c <= 622) return '❄️';
  if (c >= 701 && c <= 781) return '🌫️';
  if (c >= 800 && c <= 803) return '☀️';
  if (c === 804) return '☁️';
  if (c === 905) return '💨';
  if (c >= 957) return '💨';
  return '🌡️';
}

/**
 * Read overnight events log
 */
function readOvernightEvents() {
  try {
    const content = fs.readFileSync(OVERNIGHT_LOG, 'utf8');
    const lines = content.split('\n');
    const events = [];
    
    for (const line of lines) {
      const match = line.match(/^- \[\d{2}:\d{2}\] (.+)/);
      if (match) {
        events.push(match[1]);
      }
    }
    return events;
  } catch (e) {
    return [];
  }
}

/**
 * Read briefing delivery log
 */
function readBriefingLog() {
  try {
    const content = fs.readFileSync(BRIEFING_LOG, 'utf8');
    return content;
  } catch (e) {
    return '';
  }
}

/**
 * Append to briefing log
 */
function logBriefing(status, format, notes = '') {
  const now = new Date();
  const date = now.toISOString().split('T')[0];
  const time = now.toTimeString().split(' ')[0].substring(0, 5);
  
  const entry = `| ${date} | ${time} | ${status} | ${format} | ${notes} |`;
  
  try {
    let content = fs.readFileSync(BRIEFING_LOG, 'utf8');
    content += `\n${entry}`;
    fs.writeFileSync(BRIEFING_LOG, content);
  } catch (e) {
    // Log write failed, continue
  }
}

/**
 * Check if briefing should be skipped (user said "skip")
 */
function shouldSkipBriefing() {
  const config = loadConfig();
  if (!config.skip_until) return false;
  
  const now = new Date();
  const skipUntil = new Date(config.skip_until);
  
  if (now < skipUntil) {
    return true;
  }
  
  // Clear skip if expired
  config.skip_until = null;
  saveConfig(config);
  return false;
}

/**
 * Skip briefing until next day
 */
function skipBriefing() {
  const config = loadConfig();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  
  config.skip_until = tomorrow.toISOString();
  saveConfig(config);
}

/**
 * Get greeting based on time of day
 */
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 5) return '🌙 Still up?';
  if (hour < 12) return '☀️ Good morning';
  if (hour < 17) return '🌤️ Good afternoon';
  if (hour < 21) return '🌆 Good evening';
  return '🌙 Good evening';
}

/**
 * Format calendar events (stub — would integrate with calendar)
 */
function getCalendarEvents() {
  // TODO: Integrate with calendar system
  // For now, return placeholder
  return {
    events: [],
    hasConflicts: false,
    hasGaps: false
  };
}

/**
 * Add overnight event
 */
function addOvernightEvent(event) {
  const now = new Date();
  const time = now.toTimeString().split(' ')[0].substring(0, 5);
  
  try {
    fs.appendFileSync(OVERNIGHT_LOG, `- [${time}] ${event}\n`);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Generate briefing message (standard format)
 */
function generateStandardBriefing() {
  const config = loadConfig();
  const lines = [];
  
  // Header
  lines.push(`${getGreeting()}`);
  
  // Weather
  const weather = fetchWeatherData(config.user_location);
  if (weather) {
    lines.push(`📍 ${config.user_location}: ${weather.emoji} ${weather.condition}, ${weather.temp} (feels like ${weather.feelsLike})`);
    lines.push(`   💨 Wind: ${weather.wind} · 💧 Humidity: ${weather.humidity}%`);
  } else {
    lines.push(`📍 Weather unavailable for ${config.user_location}`);
  }
  
  // Calendar
  const calendar = getCalendarEvents();
  if (calendar.events.length > 0) {
    const eventList = calendar.events.slice(0, 3).map(e => `${e.time} ${e.title}`).join(' · ');
    lines.push(`📅 Today: ${eventList}`);
  } else {
    lines.push(`📅 Today: No upcoming events`);
  }
  
  // Overnight events
  const overnight = readOvernightEvents();
  if (overnight.length > 0) {
    const eventList = overnight.map(e => `• ${e}`).join('\n   ');
    lines.push(`📬 Overnight:\n   ${eventList}`);
  }
  
  // Gentle nudge
  lines.push(`💡 Tip: Have a great day!`);
  
  return lines.join('\n');
}

/**
 * Generate briefing message (brief format)
 */
function generateBriefBriefing() {
  const config = loadConfig();
  const lines = [];
  
  lines.push(`${getGreeting()}`);
  
  const weather = fetchWeatherData(config.user_location);
  if (weather) {
    lines.push(`${weather.emoji} ${weather.temp}, ${weather.condition}`);
  }
  
  const calendar = getCalendarEvents();
  if (calendar.events.length > 0) {
    const next = calendar.events[0];
    lines.push(`📅 Next: ${next.time} ${next.title}`);
  }
  
  return lines.join(' · ');
}

/**
 * Generate briefing message (detailed format)
 */
function generateDetailedBriefing() {
  const config = loadConfig();
  const lines = [];
  
  // Extended weather
  const weather = fetchWeatherData(config.user_location);
  if (weather) {
    lines.push(`🌡️ **Weather**`);
    lines.push(`   Condition: ${weather.condition} ${weather.emoji}`);
    lines.push(`   Temperature: ${weather.temp} (feels like ${weather.feelsLike})`);
    lines.push(`   Wind: ${weather.wind}`);
    lines.push(`   Humidity: ${weather.humidity}%`);
    lines.push(``);
  }
  
  // Extended calendar
  const calendar = getCalendarEvents();
  if (calendar.events.length > 0) {
    lines.push(`📅 **Today's Schedule**`);
    for (const event of calendar.events.slice(0, 5)) {
      lines.push(`   • ${event.time} — ${event.title}`);
    }
    if (calendar.hasConflicts) {
      lines.push(`   ⚠️ You have scheduling conflicts`);
    }
    if (calendar.hasGaps) {
      lines.push(`   💡 You have free time between events`);
    }
    lines.push(``);
  }
  
  // Overnight
  const overnight = readOvernightEvents();
  if (overnight.length > 0) {
    lines.push(`📬 **Overnight Activity**`);
    for (const event of overnight) {
      lines.push(`   • ${event}`);
    }
    lines.push(``);
  }
  
  return lines.join('\n');
}

/**
 * Main briefing generator
 */
function generateBriefing(format = null) {
  const config = loadConfig();
  const briefingFormat = format || config.briefing_format || 'standard';
  
  switch (briefingFormat) {
    case 'brief':
      return generateBriefBriefing();
    case 'detailed':
      return generateDetailedBriefing();
    default:
      return generateStandardBriefing();
  }
}

/**
 * Set briefing format
 */
function setBriefingFormat(format) {
  const config = loadConfig();
  config.briefing_format = format;
  saveConfig(config);
}

/**
 * Update last briefing time
 */
function markBriefingDelivered() {
  const config = loadConfig();
  config.last_briefing = new Date().toISOString();
  saveConfig(config);
}

module.exports = {
  generateBriefing,
  generateStandardBriefing,
  generateBriefBriefing,
  generateDetailedBriefing,
  fetchWeather,
  fetchWeatherData,
  getWeatherEmoji,
  readOvernightEvents,
  addOvernightEvent,
  shouldSkipBriefing,
  skipBriefing,
  setBriefingFormat,
  markBriefingDelivered,
  logBriefing,
  loadConfig,
  getCalendarEvents,
  getGreeting
};
