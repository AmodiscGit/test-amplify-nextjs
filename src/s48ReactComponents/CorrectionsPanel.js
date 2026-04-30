import React, { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import Swal from 'sweetalert2';
import { saveAllCorrections } from 'src/services/s48CorrectionsService';

/**
 * CorrectionsPanel
 * Displays corrections as post-it style notes with inline editing
 * Shows original text and allows users to edit corrections
 */
const CorrectionsPanel = ({
  corrections = [],
  onUpdateCorrection,
  onDeleteCorrection,
  onToggleHighlight,
  onSaveComplete,
  isLoading = false,
  caseObjectId,
  userId,
  isCreator = false,
  originalAnalysisData,
  aiOutputsObject,
}) => {
  const [expandedId, setExpandedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // LOG: Debug isCreator status on render
  useEffect(() => {
    console.log('=== CorrectionsPanel isCreator Status ===');
    console.log('isCreator:', isCreator);
    console.log('userId:', userId);
    console.log('caseObjectId:', caseObjectId);
    console.log('Button should show:', isCreator ? 'CORRECTION' : 'SUGGESTION');
  }, [isCreator, userId, caseObjectId]);

  // Handle edit start
  const handleEditStart = (correction) => {
    setEditingId(correction.id);
    setEditText(correction.correctedText);
  };

  // Handle edit save
  const handleEditSave = (id) => {
    if (onUpdateCorrection && editText.trim()) {
      onUpdateCorrection(id, { correctedText: editText });
      setEditingId(null);
      setEditText('');
    }
  };

  // Handle edit cancel
  const handleEditCancel = () => {
    setEditingId(null);
    setEditText('');
  };

  // Handle save all corrections
  const handleSaveAll = async () => {
    try {
      // LOG: Debug what values we're passing to the service
      console.log('=== CorrectionsPanel.handleSaveAll START ===');
      console.log('Received props:', {
        caseObjectId,
        userId,
        caseObjectIdType: typeof caseObjectId,
        userIdType: typeof userId,
        correctionsCount: corrections.length,
        hasAnalysisData: !!originalAnalysisData,
        isCreator,
        hasAiOutputsObject: !!aiOutputsObject,
      });

      // Show confirmation with undo option
      const result = await Swal.fire({
        title: 'Save All Corrections?',
        html: `You are about to save <strong>${corrections.length}</strong> corrections.<br/>This action will create individual correction records and an aggregated corrections document.`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Yes, Save',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#10b981',
        cancelButtonColor: '#ef4444',
      });

      if (!result.isConfirmed) {
        console.log('User cancelled save');
        return;
      }

      setIsSaving(true);

      // LOG: About to call service
      console.log('Calling saveAllCorrections with:', { caseObjectId, userId, correctionsLength: corrections.length, isCreator });
      console.log('=== CORRECTIONS DEBUG ===');
      corrections.forEach((c, idx) => {
        console.log(`Correction ${idx}:`, {
          selectedText: c.selectedText?.substring(0, 50),
          correctedText: c.correctedText?.substring(0, 50),
          context: c.context,  // Log the FULL context
          hasContext: !!c.context,
        });
      });

      // Call the service to save all corrections
      const saveResult = await saveAllCorrections(
        corrections,
        originalAnalysisData,
        caseObjectId,
        userId,
        isCreator,
        aiOutputsObject
      );

      // Show success toast
      Swal.fire({
        title: 'Success!',
        html: `Saved <strong>${saveResult.individualSaveCount}</strong> corrections.<br/>Aggregate document created.${saveResult.aiOutputsUpdated ? '<br/><strong>AIOUTPUTS updated with corrections.</strong>' : ''}`,
        icon: 'success',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      });

      // Trigger callback to clear corrections
      if (onSaveComplete) {
        onSaveComplete();
      }

      setIsSaving(false);
    } catch (error) {
      console.error('Error saving corrections:', error);

      // Show error toast
      Swal.fire({
        title: 'Error!',
        text: error.message || 'Failed to save corrections',
        icon: 'error',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 4000,
      });

      setIsSaving(false);
    }
  };

  // Determine post-it color based on output type
  const getPostItColor = (aiOutputType) => {
    const colors = {
      summary: '#fef08a', // Yellow
      quickfire: '#fca5a5', // Red
      'deep-dive': '#bfdbfe', // Blue
      mcq: '#d1fae5', // Green
    };
    return colors[aiOutputType] || '#f3f4f6'; // Gray default
  };

  // Get display name for output type
  const getOutputTypeName = (type) => {
    const names = {
      summary: 'Summary',
      quickfire: 'Quickfire',
      'deep-dive': 'Deep Dive',
      mcq: 'Quiz',
    };
    return names[type] || 'Output';
  };

  // Check if there are valid corrections to save (user must have actually edited the correction text)
  const hasValidCorrections = corrections.length > 0 && corrections.some(
    correction => correction.correctedText && 
                   correction.correctedText.trim() !== '' &&
                   correction.correctedText !== correction.selectedText
  );

  return (
    <div className="s48-corrections-panel">
      <div className="s48-corrections-header">
        <h3 className="s48-corrections-title">
          <Icon icon="mdi:note-multiple" />
          {isCreator ? 'Corrections' : 'Suggestions'}
        </h3>
        <span className="s48-corrections-count">
          {corrections.length}
        </span>
      </div>

      {corrections.length === 0 ? (
        <div className="s48-corrections-empty">
          <Icon icon="mdi:cursor-text" />
          <p>Please highlight (drag) text {isCreator ? 'to make corrections' : 'to make suggestions'}</p>
        </div>
      ) : (
        <div className="s48-corrections-list">
          {corrections.map((correction) => (
            <div
              key={correction.id}
              className={`s48-correction-item ${
                expandedId === correction.id ? 'expanded' : ''
              } ${correction.highlighted ? 'highlighted' : ''}`}
              style={{
                backgroundColor: getPostItColor(correction.aiOutputType),
              }}
            >
              {/* Header */}
              <div className="s48-correction-header">
                <div className="s48-correction-meta">
                  <span className="s48-correction-type">
                    {getOutputTypeName(correction.aiOutputType)}
                  </span>
                  <span className="s48-correction-time">
                    {new Date(correction.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="s48-correction-actions">
                  <button
                    className="s48-correction-action-btn"
                    onClick={() =>
                      onToggleHighlight && onToggleHighlight(correction.id)
                    }
                    title={correction.highlighted ? 'Unhighlight' : 'Highlight'}
                  >
                    <Icon icon="mdi:content-save" />
                  </button>

                  <button
                    className="s48-correction-action-btn"
                    onClick={() =>
                      setExpandedId(
                        expandedId === correction.id ? null : correction.id
                      )
                    }
                    title="Expand/collapse"
                  >
                    <Icon
                      icon={
                        expandedId === correction.id
                          ? 'mdi:chevron-up'
                          : 'mdi:chevron-down'
                      }
                    />
                  </button>
                </div>
              </div>

              {/* Selected Text Preview - Clickable to enter edit mode and expand */}
              <div 
                className="s48-correction-selected"
                onClick={() => {
                  setExpandedId(expandedId === correction.id ? null : correction.id);
                  if (expandedId !== correction.id) {
                    handleEditStart(correction);
                  }
                }}
                style={{ cursor: 'pointer' }}
              >
                <div className="s48-correction-label">Selected:</div>
                <div className="s48-correction-text">
                  "{correction.selectedText}"
                </div>
              </div>

              {/* Expanded Content - Controlled by arrow button */}
              {expandedId === correction.id && (
                <div className="s48-correction-expanded">
                  {/* Edit Mode or View Mode */}
                  {editingId === correction.id ? (
                    <div className="s48-correction-section">
                      <div className="s48-correction-label">{isCreator ? 'Correction' : 'Suggestion'}:</div>
                      <div className="s48-correction-edit-mode">
                        <textarea
                          className="s48-correction-textarea"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          placeholder="Enter your correction..."
                          autoFocus
                        />
                        <div className="s48-correction-edit-actions">
                          <button
                            className="s48-btn-save"
                            onClick={() => handleEditSave(correction.id)}
                          >
                            Save
                          </button>
                          <button
                            className="s48-btn-cancel"
                            onClick={handleEditCancel}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="s48-correction-section">
                      <div className="s48-correction-label">{isCreator ? 'Correction' : 'Suggestion'}:</div>
                      <div className="s48-correction-corrected">
                        {correction.correctedText}
                      </div>
                    </div>
                  )}

                  {/* Delete Button */}
                  <button
                    className="s48-correction-delete-btn"
                    onClick={() =>
                      onDeleteCorrection && onDeleteCorrection(correction.id)
                    }
                    title="Delete correction"
                  >
                    <Icon icon="mdi:trash-outline" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Footer with Actions */}
      {hasValidCorrections && (
        <div className="s48-corrections-footer">
          <div className="s48-corrections-footer-info">
            <strong>{corrections.length}</strong> correction
            {corrections.length !== 1 ? 's' : ''} ready
          </div>
          <div className="s48-corrections-footer-actions">
            <button
              className="s48-corrections-save-btn"
              disabled={isSaving || isLoading}
              onClick={handleSaveAll}
              title={isCreator ? 'Save all corrections' : 'Submit all suggestions'}
            >
              {isSaving || isLoading ? (
                <>
                  <Icon icon="mdi:loading" />
                  Saving...
                </>
              ) : (
                <>
                  <Icon icon="mdi:content-save" />
                  {isCreator ? 'Submit All Corrections' : 'Submit All Suggestions'}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CorrectionsPanel;
