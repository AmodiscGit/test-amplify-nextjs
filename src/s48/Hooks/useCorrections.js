import { useState, useCallback } from 'react';

/**
 * Hook to manage text corrections for AI outputs
 * Stores corrections with original text, corrected text, and metadata
 */
export const useCorrections = () => {
  const [corrections, setCorrections] = useState([]);

  // Add a new correction
  const addCorrection = useCallback((correction) => {
    const id = `correction-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newCorrection = {
      id,
      originalText: correction.originalText || '',
      correctedText: correction.originalText || '', // Start with original text editable
      selectedText: correction.selectedText || '', // The exact text selected
      aiOutputId: correction.aiOutputId || null,
      aiOutputType: correction.aiOutputType || null, // 'summary', 'quickfire', 'deepdive', 'mcq'
      context: correction.context || null, // Store context info about where text was from
      timestamp: new Date().toISOString(),
      highlighted: false,
    };
    setCorrections(prev => [newCorrection, ...prev]);
    return id;
  }, []);

  // Update a correction
  const updateCorrection = useCallback((id, updates) => {
    setCorrections(prev =>
      prev.map(corr =>
        corr.id === id ? { ...corr, ...updates, timestamp: new Date().toISOString() } : corr
      )
    );
  }, []);

  // Delete a correction
  const deleteCorrection = useCallback((id) => {
    setCorrections(prev => prev.filter(corr => corr.id !== id));
  }, []);

  // Toggle highlight state
  const toggleHighlight = useCallback((id) => {
    setCorrections(prev =>
      prev.map(corr =>
        corr.id === id ? { ...corr, highlighted: !corr.highlighted } : corr
      )
    );
  }, []);

  // Get all corrections
  const getAllCorrections = useCallback(() => corrections, [corrections]);

  // Get corrections by AI output type
  const getCorrectionsByType = useCallback((aiOutputType) => {
    return corrections.filter(corr => corr.aiOutputType === aiOutputType);
  }, [corrections]);

  // Clear all corrections
  const clearAllCorrections = useCallback(() => {
    setCorrections([]);
  }, []);

  // Clear corrections by type
  const clearCorrectionsByType = useCallback((aiOutputType) => {
    setCorrections(prev => prev.filter(corr => corr.aiOutputType !== aiOutputType));
  }, []);

  return {
    corrections,
    addCorrection,
    updateCorrection,
    deleteCorrection,
    toggleHighlight,
    getAllCorrections,
    getCorrectionsByType,
    clearAllCorrections,
    clearCorrectionsByType,
  };
};
