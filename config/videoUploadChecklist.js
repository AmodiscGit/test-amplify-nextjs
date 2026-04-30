/**
 * Video Upload Consent Checklist Configuration
 * 
 * This file contains the checklist items that users must acknowledge
 * before uploading videos. All items must be checked to proceed.
 */

export const VIDEO_UPLOAD_CHECKLIST = [
  {
    id: 'consent',
    label: 'Consent obtained where required and uploader has rights to share.',
    required: true,
  },
  {
    id: 'identifiers',
    label: 'No direct identifiers included (name, date of birth, medical record numbers, NHS numbers, or documents visible on screen).',
    required: true,
  },
  {
    id: 'privacy',
    label: 'Faces and unique identifiers removed where possible (including tattoos, voice identification, and name references).',
    required: true,
  },
  {
    id: 'educational',
    label: 'Content is intended for educational purposes only; not for entertainment or sensationalism.',
    required: true,
  },
];

/**
 * Helper function to validate all checklist items
 * @param {Object} checkedItems - Object with checklist item IDs as keys and boolean values
 * @returns {boolean} - True if all required items are checked
 */
export const validateVideoUploadChecklist = (checkedItems) => {
  return VIDEO_UPLOAD_CHECKLIST.every(item => item.required ? checkedItems[item.id] : true);
};

/**
 * Get summary of checklist state
 * @param {Object} checkedItems - Object with checklist item IDs as keys and boolean values
 * @returns {Object} - Summary with checked count and required count
 */
export const getChecklistSummary = (checkedItems) => {
  const checked = Object.values(checkedItems).filter(Boolean).length;
  const total = VIDEO_UPLOAD_CHECKLIST.length;
  
  return {
    checked,
    total,
    isComplete: checked === total,
  };
};
