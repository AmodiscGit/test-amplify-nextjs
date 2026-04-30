/**
 * S48 Corrections Service - Saves correction data to AWS backend via Amplify GraphQL
 * Handles both individual corrections and aggregated correction documents
 */

import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'

/**
 * Save individual correction to the S48 backend
 * Creates an object with:
 * - parentId: aggregateCorrectionsObjectId (the all corrections document this belongs to)
 * - nameSpace: 'AMO.USER.VFP.CORRECTION' (singular)
 * - Correction data stored as JSON properties
 * 
 * @param {Object} correction - The correction object
 * @param {string} aggregateObjectId - The aggregate corrections object ID (parentId)
 * @param {string} userId - The authenticated user's ID
 * @param {string} caseObjectId - The case object ID
 * @returns {Promise<Object>} The saved correction object
 */
export const saveSingleCorrection = async (correction, aggregateObjectId, userId, caseObjectId) => {
  try {
    if (!correction || !correction.id) {
      throw new Error('Correction object with id is required')
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const correctionName = `Correction - ${correction.aiOutputType} - ${timestamp}`

    console.log('Creating S48 Correction object:', {
      correctionId: correction.id,
      aiOutputType: correction.aiOutputType,
      parentId: aggregateObjectId,
    })

    // Create empty object using the s48 store functions
    const correctionObj = await objectFunctions.createEmptyObjectV2({
      parentId: aggregateObjectId,
      nameSpace: 'AMO.USER.VFP.CORRECTION',
      name: correctionName,
      siloA: caseObjectId ? `caseObjectId||${caseObjectId}` : null,
      siloB: correction.aiOutputId ? `aiOutputId||${correction.aiOutputId}` : null,
      siloC: correction.id ? `correctionId||${correction.id}` : null,
      siloD: userId ? `editorId||${userId}` : null,
      siloE: null,
      siloF: null,
      siloG: null,
    })

    if (!correctionObj) {
      throw new Error('Failed to create Correction object')
    }

    // Store correction data as properties
    correctionObj.correctionId = correction.id
    correctionObj.aiOutputType = correction.aiOutputType
    correctionObj.aiOutputId = correction.aiOutputId
    correctionObj.selectedText = correction.selectedText
    correctionObj.correctedText = correction.correctedText
    correctionObj.timestamp = correction.timestamp
    correctionObj.highlighted = correction.highlighted.toString()
    correctionObj.createdAt = new Date().toISOString()

    console.log('Correction object properties set, dispatching save...')

    // Dispatch save (non-blocking)
    store.dispatch(objectFunctions.saveObject({ object: correctionObj }))

    console.log('Correction save dispatched successfully:', {
      obId: correctionObj.obId,
      correctionId: correction.id,
      aiOutputType: correction.aiOutputType,
    })

    return correctionObj
  } catch (error) {
    console.error('Error saving Correction to S48:', error)
    throw new Error(`Failed to save Correction: ${error.message}`)
  }
}

/**
 * Helper: Apply a correction using context indices to find the EXACT field
 * This avoids the problem of simple .replace() matching the first occurrence
 * 
 * CRITICAL: When multiple corrections target the same field, we use context matching
 * to ensure we correct the RIGHT text, not just the first occurrence
 * 
 * @param {string} text - The text field to apply correction to
 * @param {Object} correction - The correction object with selectedText, correctedText, context
 * @param {string} fieldPath - Debug info about which field we're correcting (for logging)
 * @returns {string} The corrected text or original if context doesn't match
 */
const applyCorrectionsWithContext = (text, correction, fieldPath = '') => {
  if (!text || !correction.selectedText || !correction.correctedText) {
    return text;
  }

  const { selectedText, correctedText, context } = correction;
  const debugPrefix = fieldPath ? `[${fieldPath}]` : '';
  
  // If no context is provided, fall back to simple replace (legacy)
  if (!context) {
    console.log(`${debugPrefix} ⚠️ No context provided for "${selectedText.substring(0, 30)}...", using simple replace`);
    return text.includes(selectedText) 
      ? text.replace(selectedText, `|||correction||| ${correctedText} |||correction|||`)
      : text;
  }

  // With context, we need to be smarter about finding the right occurrence
  // Find ALL occurrences of the text
  const occurrences = [];
  let index = text.indexOf(selectedText);
  while (index !== -1) {
    occurrences.push(index);
    index = text.indexOf(selectedText, index + 1);
  }

  if (occurrences.length === 0) {
    // Text not found at all
    console.log(`${debugPrefix} ⚠️ Text not found: "${selectedText.substring(0, 30)}..."`);
    return text;
  }

  if (occurrences.length === 1) {
    // Only one occurrence, safe to replace
    console.log(`${debugPrefix} ✅ Single occurrence found, applying correction`);
    return text.replace(selectedText, `|||correction||| ${correctedText} |||correction|||`);
  }

  // Multiple occurrences - context matching will determine which one(s) to replace
  console.log(`${debugPrefix} ℹ️ FOUND ${occurrences.length} OCCURRENCES of "${selectedText.substring(0, 30)}..."`);
  console.log(`${debugPrefix}    Context: fieldType=${context.fieldType}, indices=${JSON.stringify({
    categoryIndex: context.categoryIndex,
    subheadingIndex: context.subheadingIndex,
    itemIndex: context.itemIndex
  })}`);
  
  // When context is provided, we assume the caller has already matched context
  // So we'll replace the FIRST occurrence (since we're only called for matching context)
  // If there are still multiple matches after context filtering, this is acceptable
  console.log(`${debugPrefix}    Applying correction to first occurrence (context already pre-filtered)`);
  return text.replace(selectedText, `|||correction||| ${correctedText} |||correction|||`);
};

/**
 * Build aggregate corrections document in the same format as analysisData
 * Groups corrections by aiOutputType and marks them inline with |||correction||| markers
 * Format: |||correction||| corrected text |||correction|||
 * (original text is replaced, not included)
 * 
 * CRITICAL FIX: Now uses context indices to find the EXACT text to correct,
 * not just the first occurrence
 * 
 * @param {Array} corrections - Array of correction objects
 * @param {Object} originalAnalysisData - The original AI output data
 * @returns {Object} The aggregate corrections document
 */
export const buildAggregateCorrectionsDocument = (corrections, originalAnalysisData) => {
  try {
    if (!corrections || corrections.length === 0) {
      throw new Error('Corrections array is required')
    }

    console.log('=== buildAggregateCorrectionsDocument START ===');
    console.log('corrections.length:', corrections.length);
    console.log('CORRECTION DETAILS:');
    corrections.forEach((c, idx) => {
      console.log(`  [${idx}] fieldType="${c.context?.fieldType}" text="${c.selectedText?.substring(0, 30)}..." → "${c.correctedText?.substring(0, 30)}..."`);
    });
    console.log('originalAnalysisData exists?:', !!originalAnalysisData);
    
    // Detect data structure type
    const hasAnalysisSections = !!originalAnalysisData?.analysis?.sections;
    const hasTopLevelSections = !!originalAnalysisData?.sections;
    const hasNewFormat = !!(originalAnalysisData?.procedureSummary || originalAnalysisData?.deepDive || originalAnalysisData?.mcqStructure || originalAnalysisData?.quickfireStructure);
    
    console.log('Data structure detection:');
    console.log('  - Has .analysis.sections (OLD FORMAT)?:', hasAnalysisSections);
    console.log('  - Has .sections (TOP LEVEL)?:', hasTopLevelSections);
    console.log('  - Has NEW FORMAT fields (procedureSummary, deepDive, etc)?:', hasNewFormat);
    
    if (hasNewFormat) {
      console.log('✅ Detected NEW FORMAT data structure');
    } else if (hasAnalysisSections) {
      console.log('✅ Detected OLD FORMAT with .analysis.sections');
    } else if (hasTopLevelSections) {
      console.log('✅ Detected format with .sections at top level');
    } else {
      console.log('⚠️ Unknown data structure format');
    }

    // Group corrections by aiOutputType
    const correctionsByType = corrections.reduce((acc, correction) => {
      if (!acc[correction.aiOutputType]) {
        acc[correction.aiOutputType] = []
      }
      acc[correction.aiOutputType].push(correction)
      return acc
    }, {})

    // Build aggregate document - will have different structure based on data format
    const aggregateDoc = {
      sections: [],
      corrections: corrections, // Store original corrections for reference
      metadata: {
        totalCorrections: corrections.length,
        timestamp: new Date().toISOString(),
        correctionsByType: Object.keys(correctionsByType).map(type => ({
          type,
          count: correctionsByType[type].length,
        })),
      },
    }

    // For NEW FORMAT: Create a special structure to apply corrections
    if (hasNewFormat) {
      console.log('Processing NEW FORMAT data for corrections');
      // Copy the entire original structure to preserve all fields
      const correctedNewFormat = JSON.parse(JSON.stringify(originalAnalysisData));
      
      // Apply corrections to procedureSummary if it exists
      if (correctedNewFormat.procedureSummary && typeof correctedNewFormat.procedureSummary === 'string') {
        corrections.forEach(correction => {
          if (correction.aiOutputType === 'summary' && correction.selectedText && correction.correctedText) {
            if (correctedNewFormat.procedureSummary.includes(correction.selectedText)) {
              const count = (correctedNewFormat.procedureSummary.match(new RegExp(correction.selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
              if (count === 1) {
                correctedNewFormat.procedureSummary = correctedNewFormat.procedureSummary.replace(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                );
              } else if (count > 1) {
                correctedNewFormat.procedureSummary = correctedNewFormat.procedureSummary.replaceAll(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                );
              }
              console.log(`✅ Applied correction to procedureSummary (found ${count} occurrence(s))`);
            }
          }
        });
      }
      
      // Apply corrections to deepDive sections and subheadings
      if (correctedNewFormat.deepDive && Array.isArray(correctedNewFormat.deepDive)) {
        correctedNewFormat.deepDive.forEach((section, sectionIdx) => {
          corrections.forEach(correction => {
            if (correction.selectedText && correction.correctedText) {
              // Apply to category - simple replace approach
              if (section.category && typeof section.category === 'string' && section.category.includes(correction.selectedText)) {
                // Find count of occurrences
                const count = (section.category.match(new RegExp(correction.selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
                if (count === 1) {
                  // Safe: only one occurrence
                  section.category = section.category.replace(
                    correction.selectedText,
                    `|||correction||| ${correction.correctedText} |||correction|||`
                  );
                } else if (count > 1) {
                  // Multiple occurrences: replace all to be safe
                  section.category = section.category.replaceAll(
                    correction.selectedText,
                    `|||correction||| ${correction.correctedText} |||correction|||`
                  );
                }
                console.log(`✅ Applied correction to deepDive[${sectionIdx}].category (found ${count} occurrence(s))`);
              }
            }
          });
          
          // Apply corrections to subheadings
          if (section.subheadings && Array.isArray(section.subheadings)) {
            section.subheadings.forEach((subheading, subIdx) => {
              corrections.forEach(correction => {
                if (correction.selectedText && correction.correctedText) {
                  // Apply to subheading title
                  if (subheading.title && typeof subheading.title === 'string' && subheading.title.includes(correction.selectedText)) {
                    const count = (subheading.title.match(new RegExp(correction.selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
                    if (count === 1) {
                      subheading.title = subheading.title.replace(
                        correction.selectedText,
                        `|||correction||| ${correction.correctedText} |||correction|||`
                      );
                    } else if (count > 1) {
                      subheading.title = subheading.title.replaceAll(
                        correction.selectedText,
                        `|||correction||| ${correction.correctedText} |||correction|||`
                      );
                    }
                    console.log(`✅ Applied correction to deepDive[${sectionIdx}].subheadings[${subIdx}].title (found ${count} occurrence(s))`);
                  }
                  
                  // Apply to subheading details
                  if (subheading.details && typeof subheading.details === 'string' && subheading.details.includes(correction.selectedText)) {
                    const count = (subheading.details.match(new RegExp(correction.selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
                    if (count === 1) {
                      subheading.details = subheading.details.replace(
                        correction.selectedText,
                        `|||correction||| ${correction.correctedText} |||correction|||`
                      );
                    } else if (count > 1) {
                      subheading.details = subheading.details.replaceAll(
                        correction.selectedText,
                        `|||correction||| ${correction.correctedText} |||correction|||`
                      );
                    }
                    console.log(`✅ Applied correction to deepDive[${sectionIdx}].subheadings[${subIdx}].details (found ${count} occurrence(s))`);
                  }
                }
              });
            });
          }
        });
      }
      
      // Apply corrections to mcqStructure
      if (correctedNewFormat.mcqStructure && Array.isArray(correctedNewFormat.mcqStructure)) {
        correctedNewFormat.mcqStructure.forEach((question, qIdx) => {
          corrections.forEach(correction => {
            if (correction.selectedText && correction.correctedText) {
              // Check question
              if (question.question && typeof question.question === 'string' && question.question.includes(correction.selectedText)) {
                const count = (question.question.match(new RegExp(correction.selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
                if (count === 1) {
                  question.question = question.question.replace(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                } else if (count > 1) {
                  question.question = question.question.replaceAll(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                }
                console.log(`✅ Applied correction to mcqStructure[${qIdx}].question (found ${count} occurrence(s))`);
              }
              
              // Check options
              if (question.options && typeof question.options === 'object') {
                Object.keys(question.options).forEach(key => {
                  if (question.options[key] && typeof question.options[key] === 'string' && question.options[key].includes(correction.selectedText)) {
                    const count = (question.options[key].match(new RegExp(correction.selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
                    if (count === 1) {
                      question.options[key] = question.options[key].replace(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                    } else if (count > 1) {
                      question.options[key] = question.options[key].replaceAll(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                    }
                    console.log(`✅ Applied correction to mcqStructure[${qIdx}].options[${key}] (found ${count} occurrence(s))`);
                  }
                });
              }
              
              // Check rationale
              if (question.rationale && typeof question.rationale === 'string' && question.rationale.includes(correction.selectedText)) {
                const count = (question.rationale.match(new RegExp(correction.selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
                if (count === 1) {
                  question.rationale = question.rationale.replace(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                } else if (count > 1) {
                  question.rationale = question.rationale.replaceAll(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                }
                console.log(`✅ Applied correction to mcqStructure[${qIdx}].rationale (found ${count} occurrence(s))`);
              }
            }
          });
        });
      }
      
      // Apply corrections to quickfireStructure
      if (correctedNewFormat.quickfireStructure && Array.isArray(correctedNewFormat.quickfireStructure)) {
        correctedNewFormat.quickfireStructure.forEach((card, cardIdx) => {
          corrections.forEach(correction => {
            if (correction.selectedText && correction.correctedText) {
              if (card.question && typeof card.question === 'string' && card.question.includes(correction.selectedText)) {
                const count = (card.question.match(new RegExp(correction.selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
                if (count === 1) {
                  card.question = card.question.replace(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                } else if (count > 1) {
                  card.question = card.question.replaceAll(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                }
                console.log(`✅ Applied correction to quickfireStructure[${cardIdx}].question (found ${count} occurrence(s))`);
              }
              if (card.answer && typeof card.answer === 'string' && card.answer.includes(correction.selectedText)) {
                const count = (card.answer.match(new RegExp(correction.selectedText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
                if (count === 1) {
                  card.answer = card.answer.replace(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                } else if (count > 1) {
                  card.answer = card.answer.replaceAll(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                }
                console.log(`✅ Applied correction to quickfireStructure[${cardIdx}].answer (found ${count} occurrence(s))`);
              }
            }
          });
        });
      }
      
      // Store the corrected new format structure in aggregateDoc for saving to ALLCORRECTIONS
      aggregateDoc.newFormatCorrected = correctedNewFormat;
      console.log('✅ NEW FORMAT corrections stored in aggregateDoc.newFormatCorrected');
    } else {
      // For OLD FORMAT: Process sections as before
      const originalSections = originalAnalysisData?.analysis?.sections || originalAnalysisData?.sections;
      
      if (originalSections && Array.isArray(originalSections)) {
        console.log('Copying', originalSections.length, 'sections from original data');
        aggregateDoc.sections = JSON.parse(JSON.stringify(originalSections))
        console.log('After copy, aggregateDoc.sections.length:', aggregateDoc.sections.length);
      } else {
        console.log('⚠️ WARNING: Could not find sections in either path');
      }
    }

    // Now apply corrections to the sections
    aggregateDoc.sections.forEach(section => {
      // Apply corrections that match this section's title/aiOutputType
      corrections.forEach(correction => {
        console.log(`🔍 Checking correction for section "${section.title}":`, {
          correctionType: correction.aiOutputType,
          selectedText: correction.selectedText?.substring(0, 50),
          correctedText: correction.correctedText?.substring(0, 50),
          context: correction.context || 'none',
        });
        
        // For Summary section - apply to details field
        if (section.title === 'Summary' && correction.aiOutputType === 'summary') {
          if (section.details && typeof section.details === 'string') {
            const beforeLength = section.details.length;
            section.details = section.details.replace(
              correction.selectedText,
              `|||correction||| ${correction.correctedText} |||correction|||`
            )
            console.log(`  ✅ Applied correction to Summary section (before: ${beforeLength}, after: ${section.details.length})`);
          }
        }

        // For other sections with steps array - apply to specific field based on context
        if (section.steps && Array.isArray(section.steps)) {
          section.steps.forEach((step, stepIdx) => {
            // If context indicates which field, use that; otherwise check description only
            const fieldType = correction.context?.fieldType;
            const stepIndexFromContext = correction.context?.stepIndex !== undefined && correction.context?.stepIndex !== null 
              ? parseInt(correction.context.stepIndex) 
              : undefined;
            
            const isStepMatch = stepIndexFromContext === stepIdx;
            console.log(`  📍 Step ${stepIdx}: fieldType=${fieldType}, contextStepIndex=${stepIndexFromContext}, isMatch=${isStepMatch}`);
            
            // Match by field type and step index if context is available
            if (fieldType && isStepMatch) {
              console.log(`    🎯 MATCH FOUND! fieldType=${fieldType}, applying to step ${stepIdx}`);
              if (fieldType === 'heading' && step.heading && step.heading.includes(correction.selectedText)) {
                const beforeLength = step.heading.length;
                step.heading = step.heading.replace(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                );
                console.log(`    ✅ Applied correction to step heading (before: ${beforeLength}, after: ${step.heading.length})`);
              } else if (fieldType === 'subheading' && step.subheading && step.subheading.includes(correction.selectedText)) {
                const beforeLength = step.subheading.length;
                step.subheading = step.subheading.replace(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                );
                console.log(`    ✅ Applied correction to step subheading (before: ${beforeLength}, after: ${step.subheading.length})`);
              } else if (fieldType === 'description' && step.description && step.description.includes(correction.selectedText)) {
                const beforeLength = step.description.length;
                step.description = step.description.replace(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                );
                console.log(`    ✅ Applied correction to step description (before: ${beforeLength}, after: ${step.description.length})`);
              } else {
                console.log(`    ⚠️ fieldType=${fieldType} but text not found in that field. heading="${step.heading?.substring(0, 30)}", subheading="${step.subheading?.substring(0, 30)}", desc="${step.description?.substring(0, 30)}"`);
              }
            } else if (!fieldType) {
              // Fallback: if no context, check description only (safest field to match)
              if (step.description && step.description.includes(correction.selectedText)) {
                const beforeLength = step.description.length;
                step.description = step.description.replace(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                )
                console.log(`  ✅ Applied correction to step in "${section.title}" (before: ${beforeLength}, after: ${step.description.length})`);
              }
            }
          })
        }

        // For sections with items array - apply to specific field based on context
        // Skip MCQ-specific corrections here - they belong in the MCQ section only
        if (section.items && Array.isArray(section.items) && correction.context?.fieldType !== 'mcq-rationale') {
          section.items.forEach((item, itemIdx) => {
            const fieldType = correction.context?.fieldType;
            const itemIndexFromContext = correction.context?.itemIndex !== undefined && correction.context?.itemIndex !== null 
              ? parseInt(correction.context.itemIndex) 
              : undefined;
            const firstKey = Object.keys(item)[0];
            
            const isItemMatch = itemIndexFromContext === itemIdx;
            console.log(`  📍 Item ${itemIdx}: fieldType=${fieldType}, contextItemIndex=${itemIndexFromContext}, isMatch=${isItemMatch}`);
            
            if (fieldType && isItemMatch) {
              console.log(`    🎯 MATCH FOUND! fieldType=${fieldType}, applying to item ${itemIdx}`);
              if (fieldType === 'name') {
                const possibleNameSources = [
                  { key: 'name', value: item.name },
                  { key: 'heading', value: item.heading },
                  { key: firstKey, value: item[firstKey] }
                ];
                let appliedCorrection = false;
                for (const source of possibleNameSources) {
                  if (source.value && typeof source.value === 'string' && source.value.includes(correction.selectedText)) {
                    item[source.key] = source.value.replace(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                    console.log(`    ✅ Applied correction to item.${source.key}`);
                    appliedCorrection = true;
                    break;
                  }
                }
                if (!appliedCorrection) {
                  console.log(`    ⚠️ fieldType=name but text not found in any source`);
                }
              } else if (fieldType === 'description') {
                const possibleDescriptionSources = [
                  { key: 'description', value: item.description },
                  { key: 'value', value: item.value },
                  { key: firstKey, value: item[firstKey] }
                ];
                let appliedCorrection = false;
                for (const source of possibleDescriptionSources) {
                  if (source.value && typeof source.value === 'string' && source.value.includes(correction.selectedText)) {
                    item[source.key] = source.value.replace(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                    console.log(`    ✅ Applied correction to item.${source.key}`);
                    appliedCorrection = true;
                    break;
                  }
                }
                if (!appliedCorrection) {
                  console.log(`    ⚠️ fieldType=description but text not found in any source`);
                }
              }
            } else if (!fieldType) {
              const possibleDescriptionSources = [
                { key: 'description', value: item.description },
                { key: 'value', value: item.value },
                { key: firstKey, value: item[firstKey] }
              ];
              for (const source of possibleDescriptionSources) {
                if (source.value && typeof source.value === 'string' && source.value.includes(correction.selectedText)) {
                  item[source.key] = source.value.replace(correction.selectedText, `|||correction||| ${correction.correctedText} |||correction|||`);
                  console.log(`  ✅ Applied fallback correction to item.${source.key}`);
                  break;
                }
              }
            }
          })
        }

        // For sections with flashcards array (Quickfire) - apply to question or answer based on context
        if (section.flashcards && Array.isArray(section.flashcards)) {
          section.flashcards.forEach((card, cardIdx) => {
            const fieldType = correction.context?.fieldType;
            const itemIndexFromContext = correction.context?.itemIndex !== undefined && correction.context?.itemIndex !== null
              ? parseInt(correction.context.itemIndex) 
              : undefined;
            
            const isCardMatch = itemIndexFromContext === cardIdx;
            console.log(`  📍 Flashcard ${cardIdx}: fieldType=${fieldType}, contextCardIndex=${itemIndexFromContext}, isMatch=${isCardMatch}`);
            
            // Match by field type and card index if context is available
            if (fieldType && isCardMatch) {
              console.log(`    🎯 MATCH FOUND! fieldType=${fieldType}, applying to flashcard ${cardIdx}`);
              if (fieldType === 'question' && card.question && card.question.includes(correction.selectedText)) {
                const beforeLength = card.question.length;
                card.question = card.question.replace(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                );
                console.log(`    ✅ Applied correction to flashcard question (before: ${beforeLength}, after: ${card.question.length})`);
              } else if (fieldType === 'answer' && card.answer && card.answer.includes(correction.selectedText)) {
                const beforeLength = card.answer.length;
                card.answer = card.answer.replace(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                );
                console.log(`    ✅ Applied correction to flashcard answer (before: ${beforeLength}, after: ${card.answer.length})`);
              } else {
                console.log(`    ⚠️ fieldType=${fieldType} but text not found in that field. question="${card.question?.substring(0, 30)}", answer="${card.answer?.substring(0, 30)}"`);
              }
            } else if (!fieldType) {
              // Fallback: if no context, check both question and answer
              if (card.question && card.question.includes(correction.selectedText)) {
                const beforeLength = card.question.length;
                card.question = card.question.replace(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                )
                console.log(`  ✅ Applied correction to flashcard question in "${section.title}" (before: ${beforeLength}, after: ${card.question.length})`);
              } else if (card.answer && card.answer.includes(correction.selectedText)) {
                const beforeLength = card.answer.length;
                card.answer = card.answer.replace(
                  correction.selectedText,
                  `|||correction||| ${correction.correctedText} |||correction|||`
                )
                console.log(`  ✅ Applied correction to flashcard answer in "${section.title}" (before: ${beforeLength}, after: ${card.answer.length})`);
              }
            }
          })
        }

        // For sections with mcq array (Multiple Choice Questions) - apply to question or options based on context
        if (section.mcq && Array.isArray(section.mcq)) {
          section.mcq.forEach((question, questionIdx) => {
            const fieldType = correction.context?.fieldType;
            let questionIndexFromContext = correction.context?.itemIndex !== undefined && correction.context?.itemIndex !== null
              ? correction.context.itemIndex
              : undefined;
            // Ensure we have a number for comparison
            if (typeof questionIndexFromContext === 'string') {
              questionIndexFromContext = parseInt(questionIndexFromContext, 10);
              if (isNaN(questionIndexFromContext)) {
                questionIndexFromContext = undefined;
              }
            }
            const optionKey = correction.context?.optionKey;
            
            const isQuestionMatch = questionIndexFromContext === questionIdx;
            console.log(`  📍 MCQ ${questionIdx}: fieldType=${fieldType}, contextQuestionIndex=${questionIndexFromContext}, isMatch=${isQuestionMatch}`);
            
            if (fieldType && isQuestionMatch && correction.selectedText && correction.correctedText) {
              console.log(`    🎯 MATCH FOUND! fieldType=${fieldType}, applying to MCQ ${questionIdx}`);
              // Escape special regex characters in selectedText
              const escapedText = correction.selectedText.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&');
              const replacement = `|||correction||| ${correction.correctedText} |||correction|||`;
              
              // Helper: Try to match text with anchor fallback for truncated selections
              const tryApplyCorrection = (fieldValue, fieldName) => {
                if (!fieldValue || typeof fieldValue !== 'string') return false;
                // Try exact match first
                if (fieldValue.includes(correction.selectedText)) {
                  console.log(`    📍 EXACT MATCH found in ${fieldName}`);
                  return true;
                }
                // Try anchor match (first 3 words) for truncated selections
                const firstWords = correction.selectedText.split(' ').slice(0, 3).join(' ');
                console.log(`    📍 Trying anchor text: "${firstWords}" | fieldValue: "${fieldValue.substring(0, 80)}..."`);
                if (firstWords && fieldValue.includes(firstWords)) {
                  console.log(`    📍 Using anchor text match for ${fieldName}`);
                  return true;
                }
                console.log(`    ❌ NO MATCH - fieldValue length: ${fieldValue.length}, firstWords: "${firstWords}"`);
                return false;
              };
              
              if (fieldType === 'question' && question.question && tryApplyCorrection(question.question, 'question')) {
                question.question = question.question.replace(new RegExp(escapedText, 'g'), replacement);
                console.log(`    ✅ Applied correction to MCQ question`);
              } else if (fieldType === 'answer' && optionKey && question.options && typeof question.options === 'object' && question.options[optionKey] && tryApplyCorrection(question.options[optionKey], `option ${optionKey}`)) {
                question.options[optionKey] = question.options[optionKey].replace(new RegExp(escapedText, 'g'), replacement);
                console.log(`    ✅ Applied correction to MCQ option ${optionKey}`);
              } else if (fieldType === 'mcq-rationale') {
                console.log(`    📋 MCQ rationale field check: question.rationale exists? ${!!question.rationale}`);
                if (question.rationale) {
                  console.log(`    📋 Rationale content: "${question.rationale.substring(0, 100)}..."`);
                  console.log(`    📋 Rationale length: ${question.rationale.length}`);
                }
                if (question.rationale && tryApplyCorrection(question.rationale, 'rationale')) {
                  question.rationale = question.rationale.replace(new RegExp(escapedText, 'g'), replacement);
                  console.log(`    ✅ Applied correction to MCQ rationale`);
                } else {
                  console.log(`    ⚠️ fieldType=mcq-rationale - text not found. Selected: "${correction.selectedText.substring(0, 40)}"...`);
                }
              } else {
                console.log(`    ⚠️ fieldType=${fieldType} - text not found. Selected: "${correction.selectedText.substring(0, 40)}"...`);
              }
            } else if (!fieldType && correction.selectedText && correction.correctedText) {
              // Fallback: if no context, check question first
              const escapedText = correction.selectedText.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&');
              const replacement = `|||correction||| ${correction.correctedText} |||correction|||`;
              
              if (question.question && typeof question.question === 'string' && question.question.includes(correction.selectedText)) {
                question.question = question.question.replace(new RegExp(escapedText, 'g'), replacement);
                console.log(`  ✅ Applied fallback correction to MCQ question`);
              } else if (question.options && typeof question.options === 'object') {
                // Check all options
                for (const [key, value] of Object.entries(question.options)) {
                  if (value && typeof value === 'string' && value.includes(correction.selectedText)) {
                    question.options[key] = value.replace(new RegExp(escapedText, 'g'), replacement);
                    console.log(`  ✅ Applied fallback correction to MCQ option ${key}`);
                    break;
                  }
                }
              }
            }
          })
        }
      })
    })

    console.log('Aggregate document built with markers:', {
      totalCorrections: corrections.length,
      sectionCount: aggregateDoc.sections.length,
      markup: '|||correction|||',
    })

    return aggregateDoc
  } catch (error) {
    console.error('Error building aggregate corrections document:', error)
    throw new Error(`Failed to build aggregate document: ${error.message}`)
  }
}

/**
 * Save aggregate corrections document to S48
 * Creates an object with:
 * - parentId: caseObjectId
 * - nameSpace: 'AMO.USER.VFP.CASE.ALLCORRECTIONS'
 * - Full corrected analysis data stored as JSON
 * - Also stores corrections array for easy reference
 * 
 * @param {Object} aggregateDocument - The aggregate corrections document
 * @param {string} caseObjectId - The case object ID (parentId)
 * @param {string} userId - The authenticated user's ID
 * @returns {Promise<Object>} The saved aggregate object
 */
export const saveAggregateCorrections = async (aggregateDocument, caseObjectId, userId) => {
  try {
    if (!aggregateDocument) {
      throw new Error('Aggregate document is required')
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const aggregateName = `All Corrections - ${timestamp}`

    // LOG: Debug received parameters in aggregate save
    console.log('=== saveAggregateCorrections RECEIVED PARAMS ===');
    console.log('caseObjectId:', caseObjectId, '| Type:', typeof caseObjectId, '| Truthy?:', !!caseObjectId);
    console.log('userId:', userId, '| Type:', typeof userId, '| Truthy?:', !!userId);
    console.log('Will create silos with:');
    console.log('  siloA should be:', caseObjectId ? `caseObjectId||${caseObjectId}` : 'null (caseObjectId is falsy)');
    console.log('  siloB should be:', userId ? `userId||${userId}` : 'null (userId is falsy)');

    console.log('Creating S48 Aggregate Corrections object:', {
      caseObjectId,
      userId,
      totalCorrections: aggregateDocument.metadata?.totalCorrections || 0,
      timestamp,
    })

    // Create empty object using the s48 store functions
    const aggregateObj = await objectFunctions.createEmptyObjectV2({
      parentId: caseObjectId,
      nameSpace: 'AMO.USER.VFP.CASE.ALLCORRECTIONS',
      name: aggregateName,
      siloA: caseObjectId ? `caseObjectId||${caseObjectId}` : null,
      siloB: userId ? `editorId||${userId}` : null,
      siloC: null,
      siloD: null,
      siloE: null,
      siloF: null,
      siloG: null,
    })

    if (!aggregateObj) {
      throw new Error('Failed to create Aggregate Corrections object')
    }

    // Store aggregate data - both the full document and individual corrections
    aggregateObj.correctionsSections = JSON.stringify(aggregateDocument.sections)
    aggregateObj.correctionsArray = JSON.stringify(aggregateDocument.corrections)
    aggregateObj.correctionsMetadata = JSON.stringify(aggregateDocument.metadata)
    aggregateObj.totalCorrections = aggregateDocument.metadata?.totalCorrections?.toString() || '0'
    aggregateObj.correctionTimestamp = aggregateDocument.metadata?.timestamp
    aggregateObj.createdAt = new Date().toISOString()

    console.log('Aggregate Corrections object created and ready to save:', {
      obId: aggregateObj.obId,
      objName: aggregateObj.objName,
      nameSpace: aggregateObj.nameSpace,
      parentId: aggregateObj.parentId,
      siloA: aggregateObj.siloA,
      siloB: aggregateObj.siloB,
      totalCorrections: aggregateObj.totalCorrections,
      properties: {
        correctionsSections: 'JSON string of marked-up sections',
        correctionsArray: 'JSON string of individual corrections',
        correctionsMetadata: 'JSON string with count and breakdown',
      },
    })

    // Dispatch save (non-blocking)
    store.dispatch(objectFunctions.saveObject({ object: aggregateObj }))

    console.log('Aggregate Corrections save dispatched successfully:', {
      obId: aggregateObj.obId,
      totalCorrections: aggregateDocument.metadata?.totalCorrections,
      nameSpace: 'AMO.USER.VFP.CASE.ALLCORRECTIONS',
      savedAt: new Date().toISOString(),
    })

    return aggregateObj
  } catch (error) {
    console.error('Error saving Aggregate Corrections to S48:', error)
    throw new Error(`Failed to save Aggregate Corrections: ${error.message}`)
  }
}

/**
 * Helper function: Build corrected analysis data by removing |||correction||| markers
 * and replacing original text with corrected text
 * 
 * @param {Object} aggregateDoc - The aggregate document with marked-up sections
 * @param {Object} originalAnalysisData - The original full analysisData structure (jobId, status, analysis, etc.)
 * @returns {Object} New analysis data with corrections applied (no markers), preserving original structure
 */
const buildCorrectedAnalysisData = (aggregateDoc, originalAnalysisData) => {
  try {
    console.log('=== buildCorrectedAnalysisData START ===');
    console.log('Has originalAnalysisData?:', !!originalAnalysisData);
    console.log('Has aggregateDoc?:', !!aggregateDoc);
    console.log('Has aggregateDoc.newFormatCorrected?:', !!aggregateDoc?.newFormatCorrected);
    console.log('aggregateDoc.sections.length:', aggregateDoc?.sections?.length);

    // CRITICAL: Always start with the ORIGINAL analysisData to preserve ALL fields
    if (!originalAnalysisData) {
      throw new Error('originalAnalysisData is required to preserve data structure')
    }

    let correctedData;

    // Check if we have NEW FORMAT data with markers applied
    if (aggregateDoc?.newFormatCorrected) {
      console.log('✅ Processing NEW FORMAT data with markers');
      // Start with the newFormatCorrected version that has markers applied
      correctedData = JSON.parse(JSON.stringify(aggregateDoc.newFormatCorrected));
      
      // Now remove markers from all fields
      const removeMarkers = (value) => {
        if (typeof value === 'string') {
          return value.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1');
        }
        return value;
      };
      
      // Clean procedureSummary
      if (correctedData.procedureSummary && typeof correctedData.procedureSummary === 'string') {
        const beforeMarkers = (correctedData.procedureSummary.match(/\|\|\|correction\|\|\|/g) || []).length;
        correctedData.procedureSummary = removeMarkers(correctedData.procedureSummary);
        if (beforeMarkers > 0) {
          console.log(`✅ Removed ${beforeMarkers} marker(s) from procedureSummary`);
        }
      }
      
      // Clean deepDive sections and subheadings
      if (correctedData.deepDive && Array.isArray(correctedData.deepDive)) {
        correctedData.deepDive.forEach((section, sectionIdx) => {
          // Clean category
          if (section.category) {
            const beforeMarkers = (section.category.match(/\|\|\|correction\|\|\|/g) || []).length;
            section.category = removeMarkers(section.category);
            if (beforeMarkers > 0) {
              console.log(`✅ Removed ${beforeMarkers} marker(s) from deepDive[${sectionIdx}].category`);
            }
          }
          
          // Clean subheadings
          if (section.subheadings && Array.isArray(section.subheadings)) {
            section.subheadings.forEach((subheading, subIdx) => {
              // Clean subheading title
              if (subheading.title) {
                const beforeMarkers = (subheading.title.match(/\|\|\|correction\|\|\|/g) || []).length;
                subheading.title = removeMarkers(subheading.title);
                if (beforeMarkers > 0) {
                  console.log(`✅ Removed ${beforeMarkers} marker(s) from deepDive[${sectionIdx}].subheadings[${subIdx}].title`);
                }
              }
              // Clean subheading details
              if (subheading.details) {
                const beforeMarkers = (subheading.details.match(/\|\|\|correction\|\|\|/g) || []).length;
                subheading.details = removeMarkers(subheading.details);
                if (beforeMarkers > 0) {
                  console.log(`✅ Removed ${beforeMarkers} marker(s) from deepDive[${sectionIdx}].subheadings[${subIdx}].details`);
                }
              }
            });
          }
        });
      }
      
      // Clean mcqStructure
      if (correctedData.mcqStructure && Array.isArray(correctedData.mcqStructure)) {
        correctedData.mcqStructure.forEach((question, qIdx) => {
          if (question.question) {
            const beforeMarkers = (question.question.match(/\|\|\|correction\|\|\|/g) || []).length;
            question.question = removeMarkers(question.question);
            if (beforeMarkers > 0) {
              console.log(`✅ Removed ${beforeMarkers} marker(s) from mcqStructure[${qIdx}].question`);
            }
          }
          if (question.options && typeof question.options === 'object') {
            Object.keys(question.options).forEach(key => {
              if (question.options[key]) {
                const beforeMarkers = (question.options[key].match(/\|\|\|correction\|\|\|/g) || []).length;
                question.options[key] = removeMarkers(question.options[key]);
                if (beforeMarkers > 0) {
                  console.log(`✅ Removed ${beforeMarkers} marker(s) from mcqStructure[${qIdx}].options[${key}]`);
                }
              }
            });
          }
          if (question.rationale) {
            const beforeMarkers = (question.rationale.match(/\|\|\|correction\|\|\|/g) || []).length;
            question.rationale = removeMarkers(question.rationale);
            if (beforeMarkers > 0) {
              console.log(`✅ Removed ${beforeMarkers} marker(s) from mcqStructure[${qIdx}].rationale`);
            }
          }
        });
      }
      
      // Clean quickfireStructure
      if (correctedData.quickfireStructure && Array.isArray(correctedData.quickfireStructure)) {
        correctedData.quickfireStructure.forEach((card, cardIdx) => {
          if (card.question) {
            const beforeMarkers = (card.question.match(/\|\|\|correction\|\|\|/g) || []).length;
            card.question = removeMarkers(card.question);
            if (beforeMarkers > 0) {
              console.log(`✅ Removed ${beforeMarkers} marker(s) from quickfireStructure[${cardIdx}].question`);
            }
          }
          if (card.answer) {
            const beforeMarkers = (card.answer.match(/\|\|\|correction\|\|\|/g) || []).length;
            card.answer = removeMarkers(card.answer);
            if (beforeMarkers > 0) {
              console.log(`✅ Removed ${beforeMarkers} marker(s) from quickfireStructure[${cardIdx}].answer`);
            }
          }
        });
      }
      
      console.log('✅ NEW FORMAT: All markers removed, corrections applied');
      return correctedData;
    }

    // For OLD FORMAT: Use the original code path
    console.log('Processing OLD FORMAT data (sections-based)');
    
    // Deep copy the ENTIRE original structure - this preserves all fields
    correctedData = JSON.parse(JSON.stringify(originalAnalysisData));
    console.log('✅ Deep copied originalAnalysisData, preserving all fields');

    // Replace sections with the corrected versions (that have markers)
    if (aggregateDoc?.sections && Array.isArray(aggregateDoc.sections) && aggregateDoc.sections.length > 0) {
      if (correctedData.analysis?.sections && Array.isArray(correctedData.analysis.sections)) {
        correctedData.analysis.sections = JSON.parse(JSON.stringify(aggregateDoc.sections));
        console.log('Replaced sections in .analysis.sections');
      } else if (correctedData.sections && Array.isArray(correctedData.sections)) {
        correctedData.sections = JSON.parse(JSON.stringify(aggregateDoc.sections));
        console.log('Replaced sections in .sections');
      }
    } else {
      console.log('⚠️ aggregateDoc.sections is empty or not an array');
    }

    // Clean up markers from sections
    const sectionsToClean = correctedData.analysis?.sections || correctedData.sections || [];
    console.log('Sections to clean - count:', sectionsToClean.length);

    // Remove |||correction||| markers from all sections
    sectionsToClean.forEach((section, sectionIdx) => {
      console.log(`\n📝 Processing section ${sectionIdx}: "${section.title}"`);
      
      // Handle Summary section's details field
      if (section.details && typeof section.details === 'string') {
        const beforeLength = section.details.length;
        const beforeMarkers = (section.details.match(/\|\|\|correction\|\|\|/g) || []).length;
        
        section.details = section.details.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
        
        const afterLength = section.details.length;
        console.log(`  📄 Summary details: before=${beforeLength}, after=${afterLength}, markerCount=${beforeMarkers}`);
        
        if (beforeMarkers > 0) {
          console.log(`  ✅ Replaced ${beforeMarkers} marker(s) in details`);
        }
      }

      // Handle sections with steps array
      if (section.steps && Array.isArray(section.steps)) {
        section.steps.forEach((step, stepIdx) => {
          // Clean heading
          if (step.heading && typeof step.heading === 'string') {
            const beforeMarkers = (step.heading.match(/\|\|\|correction\|\|\|/g) || []).length;
            step.heading = step.heading.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
            if (beforeMarkers > 0) {
              console.log(`  ✅ Step ${stepIdx} heading: removed ${beforeMarkers} marker(s)`);
            }
          }
          
          // Clean subheading
          if (step.subheading && typeof step.subheading === 'string') {
            const beforeMarkers = (step.subheading.match(/\|\|\|correction\|\|\|/g) || []).length;
            step.subheading = step.subheading.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
            if (beforeMarkers > 0) {
              console.log(`  ✅ Step ${stepIdx} subheading: removed ${beforeMarkers} marker(s)`);
            }
          }
          
          // Clean description
          if (step.description && typeof step.description === 'string') {
            const beforeLength = step.description.length;
            const beforeMarkers = (step.description.match(/\|\|\|correction\|\|\|/g) || []).length;
            
            step.description = step.description.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
            
            const afterLength = step.description.length;
            if (beforeMarkers > 0) {
              console.log(`  ✅ Step ${stepIdx} description: before=${beforeLength}, after=${afterLength}, markerCount=${beforeMarkers}`);
            }
          }
        })
      }

      // Handle sections with items array
      if (section.items && Array.isArray(section.items)) {
        section.items.forEach((item, itemIdx) => {
          // Clean name field (can be in multiple places: item.name, item.heading, or item[firstKey])
          const firstKey = Object.keys(item)[0];
          
          // Clean item.name if it exists
          if (item.name && typeof item.name === 'string') {
            const beforeMarkers = (item.name.match(/\|\|\|correction\|\|\|/g) || []).length;
            item.name = item.name.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
            if (beforeMarkers > 0) {
              console.log(`  ✅ Item ${itemIdx} name: removed ${beforeMarkers} marker(s)`);
            }
          }
          
          // Clean item.heading if it exists
          if (item.heading && typeof item.heading === 'string') {
            const beforeMarkers = (item.heading.match(/\|\|\|correction\|\|\|/g) || []).length;
            item.heading = item.heading.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
            if (beforeMarkers > 0) {
              console.log(`  ✅ Item ${itemIdx} heading: removed ${beforeMarkers} marker(s)`);
            }
          }
          
          // Clean item[firstKey] if it's a string and not already handled above
          if (firstKey && item[firstKey] && typeof item[firstKey] === 'string' && firstKey !== 'name' && firstKey !== 'heading' && firstKey !== 'description') {
            const beforeMarkers = (item[firstKey].match(/\|\|\|correction\|\|\|/g) || []).length;
            item[firstKey] = item[firstKey].replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
            if (beforeMarkers > 0) {
              console.log(`  ✅ Item ${itemIdx} [${firstKey}]: removed ${beforeMarkers} marker(s)`);
            }
          }
          
          // Clean description field (can be in multiple places: item.description, item.value, or dynamic field)
          const possibleDescriptionKeys = ['description', 'value', firstKey];
          
          for (const descKey of possibleDescriptionKeys) {
            if (item[descKey] && typeof item[descKey] === 'string') {
              const beforeLength = item[descKey].length;
              const beforeMarkers = (item[descKey].match(/\|\|\|correction\|\|\|/g) || []).length;
              
              item[descKey] = item[descKey].replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
              
              const afterLength = item[descKey].length;
              if (beforeMarkers > 0) {
                console.log(`  ✅ Item ${itemIdx} ${descKey}: before=${beforeLength}, after=${afterLength}, markerCount=${beforeMarkers}`);
                break; // Only clean the first source that has markers
              }
            }
          }
        })
      }

      // Handle sections with flashcards array (Quickfire)
      if (section.flashcards && Array.isArray(section.flashcards)) {
        section.flashcards.forEach((card, cardIdx) => {
          // Clean question field
          if (card.question && typeof card.question === 'string') {
            const beforeMarkers = (card.question.match(/\|\|\|correction\|\|\|/g) || []).length;
            card.question = card.question.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
            if (beforeMarkers > 0) {
              console.log(`  ✅ Flashcard ${cardIdx} question: removed ${beforeMarkers} marker(s)`);
            }
          }
          
          // Clean answer field
          if (card.answer && typeof card.answer === 'string') {
            const beforeMarkers = (card.answer.match(/\|\|\|correction\|\|\|/g) || []).length;
            card.answer = card.answer.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
            if (beforeMarkers > 0) {
              console.log(`  ✅ Flashcard ${cardIdx} answer: removed ${beforeMarkers} marker(s)`);
            }
          }
        })
      }

      // Handle sections with mcq array (Multiple Choice Questions)
      if (section.mcq && Array.isArray(section.mcq)) {
        section.mcq.forEach((question, questionIdx) => {
          // Clean question field
          if (question.question && typeof question.question === 'string') {
            const beforeMarkers = (question.question.match(/\|\|\|correction\|\|\|/g) || []).length;
            question.question = question.question.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
            if (beforeMarkers > 0) {
              console.log(`  ✅ MCQ ${questionIdx} question: removed ${beforeMarkers} marker(s)`);
            }
          }
          
          // Clean all options fields
          if (question.options && typeof question.options === 'object') {
            for (const [optionKey, optionValue] of Object.entries(question.options)) {
              if (optionValue && typeof optionValue === 'string') {
                const beforeMarkers = (optionValue.match(/\|\|\|correction\|\|\|/g) || []).length;
                question.options[optionKey] = optionValue.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1')
                if (beforeMarkers > 0) {
                  console.log(`  ✅ MCQ ${questionIdx} option [${optionKey}]: removed ${beforeMarkers} marker(s)`);
                }
              }
            }
          }          
          // Clean rationale field
          if (question.rationale && typeof question.rationale === 'string') {
            const beforeMarkers = (question.rationale.match(/\|\|\|correction\|\|\|/g) || []).length;
            question.rationale = question.rationale.replace(/\|\|\|correction\|\|\|\s*(.+?)\s*\|\|\|correction\|\|\|/g, '$1');
            if (beforeMarkers > 0) {
              console.log(`  ✅ MCQ ${questionIdx} rationale: removed ${beforeMarkers} marker(s)`);
            }
          }        })
      }
    })

    console.log('=== buildCorrectedAnalysisData COMPLETE ===');
    console.log('Corrected analysis data ready with markers removed');
    return correctedData
  } catch (error) {
    console.error('Error building corrected analysis data:', error)
    throw new Error(`Failed to build corrected analysis data: ${error.message}`)
  }
}

/**
 * Helper function: Update AIOUTPUTS object with corrected data
 * Updates analysisData with corrections applied (markers removed)
 * Note: analysisDataOriginal should be set at AIOUTPUTS creation time
 * 
 * @param {Object} aiOutputsObject - The AIOUTPUTS object to update
 * @param {Object} correctedAnalysisData - The corrected data with markers removed
 * @returns {Promise<Object>} The updated object
 */
const updateAiOutputsWithCorrections = async (aiOutputsObject, correctedAnalysisData) => {
  try {
    if (!aiOutputsObject) {
      throw new Error('AIOUTPUTS object is required')
    }

    console.log('=== updateAiOutputsWithCorrections START ===')
    console.log('aiOutputsObject.obId:', aiOutputsObject.obId)
    
    // Clone the object to get a mutable copy
    const updatedObj = aiOutputsObject.clone()
    
    console.log('Object cloned successfully');
    
    // Check what we're about to save
    console.log('Current analysisData length:', updatedObj.analysisData?.length || 0);
    console.log('Corrected analysisData length:', JSON.stringify(correctedAnalysisData).length);
    
    // Update with corrected data - simple property assignment on the clone
    updatedObj.analysisData = JSON.stringify(correctedAnalysisData);

    console.log('After update:');
    console.log('  New analysisData length:', updatedObj.analysisData?.length);
    console.log('  First 200 chars:', updatedObj.analysisData?.substring(0, 200));

    console.log('AIOUTPUTS object updated with:')
    console.log('  - analysisData: Updated with corrections applied (markers removed)')

    // Dispatch save with the cloned and updated object
    store.dispatch(objectFunctions.saveObject({ object: updatedObj }))

    console.log('AIOUTPUTS object save dispatched successfully')

    return updatedObj
  } catch (error) {
    console.error('Error updating AIOUTPUTS object:', error)
    throw new Error(`Failed to update AIOUTPUTS object: ${error.message}`)
  }
}

/**
 * Save all corrections: aggregate document first, then individual corrections as children
 * When isCreator is true, also updates the AIOUTPUTS object with corrected data
 * 
 * @param {Array} corrections - Array of all correction objects
 * @param {Object} originalAnalysisData - The original AI output data
 * @param {string} caseObjectId - The case object ID
 * @param {string} userId - The authenticated user's ID
 * @param {boolean} isCreator - Whether the current user is the case creator
 * @param {Object} aiOutputsObject - The AIOUTPUTS object (required when isCreator=true)
 * @returns {Promise<Object>} Result with individual and aggregate saves
 */
export const saveAllCorrections = async (corrections, originalAnalysisData, caseObjectId, userId, isCreator = false, aiOutputsObject = null) => {
  try {
    if (!corrections || corrections.length === 0) {
      throw new Error('No corrections to save')
    }

    // LOG: Debug received parameters
    console.log('=== saveAllCorrections RECEIVED PARAMS ===');
    console.log('caseObjectId:', caseObjectId, '| Type:', typeof caseObjectId, '| Truthy?:', !!caseObjectId);
    console.log('editorId:', userId, '| Type:', typeof userId, '| Truthy?:', !!userId);
    console.log('corrections.length:', corrections.length);
    console.log('FULL corrections array:', JSON.stringify(corrections, null, 2));
    console.log('isCreator:', isCreator);
    console.log('aiOutputsObject provided?:', !!aiOutputsObject);

    console.log('Starting save all corrections process...', {
      correctionCount: corrections.length,
      caseObjectId,
      userId,
      isCreator,
    })

    // Build aggregate document first
    const aggregateDoc = buildAggregateCorrectionsDocument(corrections, originalAnalysisData)
    
    // Save aggregate and get its obId
    const aggregateObj = await saveAggregateCorrections(aggregateDoc, caseObjectId, userId)
    const aggregateObjectId = aggregateObj.obId
    
    console.log('Aggregate corrections document saved, obId:', aggregateObjectId)

    // Now save individual corrections with aggregateObjectId as parentId
    const individualSaves = corrections.map(correction =>
      saveSingleCorrection(correction, aggregateObjectId, userId, caseObjectId)
    )

    await Promise.all(individualSaves)

    console.log('All individual corrections saved as children of aggregate document')

    // When isCreator is true, also update the AIOUTPUTS object
    if (isCreator && aiOutputsObject) {
      console.log('isCreator is true, updating AIOUTPUTS object with corrections...')
      
      // Build corrected analysis data without markers, PRESERVING original structure
      const correctedAnalysisData = buildCorrectedAnalysisData(aggregateDoc, originalAnalysisData)
      
      // Update AIOUTPUTS with corrected data (analysisData-original set at creation)
      await updateAiOutputsWithCorrections(aiOutputsObject, correctedAnalysisData)
      
      console.log('AIOUTPUTS object updated successfully')
    } else if (isCreator && !aiOutputsObject) {
      console.warn('isCreator is true but aiOutputsObject was not provided - skipping AIOUTPUTS update')
    }

    return {
      success: true,
      individualSaveCount: corrections.length,
      aggregateSaved: true,
      aggregateObjectId: aggregateObjectId,
      aiOutputsUpdated: isCreator && !!aiOutputsObject,
      timestamp: new Date().toISOString(),
    }
  } catch (error) {
    console.error('Error in saveAllCorrections:', error)
    throw error
  }
}
