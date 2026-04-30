/**
 * Content Classification Configuration
 * Defines surgical content levels per Amodisc content policy 3.1 & 3.2
 */

export const CONTENT_LEVELS = {
  LEVEL_1: {
    id: 1,
    name: 'Level 1 - Educational Imagery',
    description: 'Non-invasive procedures, external examinations, medical imaging (X-rays, MRI, CT scans)',
    requiresWarning: false,
    color: 'success',
    badgeColor: 'rgb(34, 197, 94)', // green
  },
  LEVEL_2: {
    id: 2,
    name: 'Level 2 - Moderate Surgical Content',
    description: 'Minor surgical procedures with limited blood exposure, endoscopic procedures',
    requiresWarning: true,
    color: 'warning',
    badgeColor: 'rgb(234, 179, 8)', // amber
  },
  LEVEL_3: {
    id: 3,
    name: 'Level 3 - Graphic Surgical Content',
    description: 'Major surgical procedures with significant blood exposure, open surgeries, trauma cases',
    requiresWarning: true,
    color: 'error',
    badgeColor: 'rgb(239, 68, 68)', // red
  },
};

/**
 * Get content level object by ID
 * @param {number} id - Content level ID (1, 2, or 3)
 * @returns {object|null} Content level object or null if not found
 */
export const getContentLevelById = (id) => {
  return Object.values(CONTENT_LEVELS).find(level => level.id === id) || null;
};

/**
 * Check if content level requires warning display
 * @param {number} level - Content level ID
 * @returns {boolean} True if level 2 or 3
 */
export const requiresWarning = (level) => {
  const levelData = getContentLevelById(level);
  return levelData?.requiresWarning ?? false;
};

/**
 * Get warning message for a content level
 * @param {number} level - Content level ID
 * @returns {string|null} Warning message or null if no warning required
 */
export const getWarningMessage = (level) => {
  const levelData = getContentLevelById(level);
  if (!levelData?.requiresWarning) return null;

  return `This video contains ${levelData.name.toLowerCase()}: ${levelData.description}`;
};

/**
 * Get all content levels as an array
 * @returns {array} Array of content level objects
 */
export const getAllContentLevels = () => {
  return Object.values(CONTENT_LEVELS).sort((a, b) => a.id - b.id);
};
