import React, { useRef, useEffect } from 'react';
import { Icon } from '@iconify/react';

/**
 * SelectableAIOutput
 * Wraps AI output components to enable text selection with visual feedback
 * Detects selected text and creates a floating menu for marking corrections
 */
const SelectableAIOutput = ({
  children,
  aiOutputType,
  aiOutputId,
  onSelectionMade,
  highlightedIds = [],
  isCreator = false
}) => {
  const containerRef = useRef(null);
  const menuRef = useRef(null);
  const menuLockedRef = useRef(false); // Prevent menu showing after button clicked
  const [menuVisible, setMenuVisible] = React.useState(false);
  const [menuPosition, setMenuPosition] = React.useState({ top: 0, left: 0 });
  const [selectedText, setSelectedText] = React.useState('');
  const [selectionContext, setSelectionContext] = React.useState(null);

  // Handle text selection - Extract metadata about where text is from
  const handleMouseUp = React.useCallback((e) => {
    // Prevent menu if we're selecting the menu itself
    if (menuRef.current && menuRef.current.contains(e.target)) {
      return;
    }

    // Don't show menu if it was just locked (button was clicked)
    if (menuLockedRef.current) {
      console.log('🔒 Menu locked, ignoring mouseup');
      return;
    }

    const selection = window.getSelection();
    const text = selection.toString().trim();

    if (text && text.length > 0) {
      setSelectedText(text);

      // Get selection bounds for positioning menu
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();

      // Extract context from selected element's data attributes
      // Walk up the tree and collect ALL data attributes, using the INNERMOST (most specific) ones
      let contextData = {
        fieldType: null,
        sectionIndex: null,
        stepIndex: null,
        itemIndex: null,
      };

      // Get the actual element containing the selected text from the range
      // This is more reliable than e.target which may be a parent container
      let startNode = range.startContainer;
      let element = startNode.nodeType === 3 ? startNode.parentElement : startNode;
      const allContexts = [];
      
      console.log('🎯 Starting DOM walk from range selection:', {
        startNodeType: startNode.nodeType,
        startNodeText: typeof startNode.textContent === 'string' ? startNode.textContent.substring(0, 50) : 'N/A',
        elementTag: element?.tagName,
        hasDataAttr: element?.hasAttribute?.('data-field-type') || false,
        elementId: element?.id,
        elementClass: element?.className,
      });
      
      // Log full ancestry chain to debug
      let tempEl = element;
      let level = 0;
      while (tempEl && level < 15) {
        console.log(`  Level ${level}: <${tempEl.tagName}> - data-field-type="${tempEl.getAttribute?.('data-field-type') || 'none'}" data-item-index="${tempEl.getAttribute?.('data-item-index') || 'none'}"`, tempEl.className);
        tempEl = tempEl.parentElement;
        level++;
      }
      
      while (element && element !== containerRef.current) {
        if (element.hasAttribute && element.hasAttribute('data-field-type')) {
          const ctx = {
            fieldType: element.getAttribute('data-field-type'),
            sectionIndex: element.getAttribute('data-section-index'),
            stepIndex: element.getAttribute('data-step-index'),
            itemIndex: element.getAttribute('data-item-index'),
            optionKey: element.getAttribute('data-mcq-option'),
          };
          console.log(`  ✓ Pushed context on ${element.tagName}:`, ctx);
          allContexts.push(ctx);
        }
        element = element.parentElement;
      }

      // Use the INNERMOST (first in array, closest to selected text) context with fieldType
      // This ensures we get "name" or "description" instead of "item" or "step"
      if (allContexts.length > 0) {
        // Strategy: Prefer specific field types (name, description, heading, subheading, step, etc)
        // over generic container types (item). If no specific type found, use innermost.
        let selectedContext = allContexts[0]; // default to innermost
        
        const specificFieldTypes = ['name', 'description', 'heading', 'subheading', 'step', 'question', 'answer', 'mcq-rationale', 'surgical-rationale'];
        const mostSpecificMatch = allContexts.find(ctx => specificFieldTypes.includes(ctx.fieldType));
        
        if (mostSpecificMatch) {
          selectedContext = mostSpecificMatch;
        }
        
        contextData = {
          fieldType: selectedContext.fieldType,
          sectionIndex: selectedContext.sectionIndex,
          stepIndex: selectedContext.stepIndex,
          itemIndex: selectedContext.itemIndex,
          optionKey: selectedContext.optionKey,
        };
        console.log('✅ Context selection summary:', {
          element: e.target.tagName,
          totalContextsFound: allContexts.length,
          selectedContext: contextData,
          allContexts: allContexts.map((c, i) => `[${i}] fieldType=${c.fieldType} (${c.itemIndex || c.stepIndex || 'none'})`).join(', '),
          selectionStrategy: mostSpecificMatch ? 'found specific fieldType' : 'using innermost',
        });
      } else {
        console.log('⚠️ No context attributes found in selected element tree');
      }

      // Store context in state
      setSelectionContext(contextData);

      setMenuPosition({
        top: rect.top - containerRect.top - 45,
        left: rect.left - containerRect.left + rect.width / 2 - 45,
      });

      setMenuVisible(true);
    } else {
      setMenuVisible(false);
    }
  }, []);

  // Handle clicking the "Mark for Correction" button
  const handleMarkCorrection = React.useCallback(() => {
    console.log('🔘 Mark Correction clicked, cleaning up...');
    if (selectedText && onSelectionMade) {
      // Lock the menu to prevent it from reappearing due to subsequent events
      menuLockedRef.current = true;
      console.log('  → Menu locked to prevent reappearing');
      
      // Clear menu IMMEDIATELY before any async operations
      console.log('  → Clearing menu state');
      setMenuVisible(false);
      setSelectedText('');
      setSelectionContext(null);
      
      // Clear the browser's selection
      try {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          sel.removeAllRanges();
          console.log('  → Browser selection cleared');
        }
      } catch (e) {
        console.error('  ⚠️ Error clearing selection:', e);
      }
      
      // Create a copy of the data before callback
      const selectionData = {
        selectedText,
        aiOutputType,
        aiOutputId,
        timestamp: new Date().toISOString(),
        context: selectionContext,
      };
      
      console.log('  → Calling onSelectionMade callback');
      // Now trigger callback
      onSelectionMade(selectionData);
      
      // Unlock after a brief delay to allow state updates to settle
      setTimeout(() => {
        menuLockedRef.current = false;
        console.log('  → Menu unlocked');
      }, 200);
      
      console.log('✅ Mark Correction complete, menu should be hidden');
    }
  }, [selectedText, aiOutputType, aiOutputId, onSelectionMade, selectionContext]);

  useEffect(() => {
    const container = containerRef.current;
    if (container) {
      container.addEventListener('mouseup', handleMouseUp);
      return () => {
        container.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [handleMouseUp]);

  return (
    <div
      ref={containerRef}
      className="s48-selectable-output"
      style={{
        position: 'relative',
        cursor: 'text',
        userSelect: 'text',
      }}
    >
      {children}

      {/* Floating Selection Menu */}
      {menuVisible && (
        <div
          ref={menuRef}
          className="s48-selection-menu"
          style={{
            position: 'absolute',
            top: `${menuPosition.top}px`,
            left: `${menuPosition.left}px`,
            zIndex: 1000,
            animation: 'fadeInScale 0.2s ease-out',
          }}
        >
          <button
            className="s48-mark-correction-btn"
            onClick={handleMarkCorrection}
            title={isCreator ? "Mark this text for correction" : "Mark this text for suggestion"}
          >
            <Icon icon="mdi:note-plus" />
            <span>{isCreator ? 'Mark Correction' : 'Mark Suggestion'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default SelectableAIOutput;
