'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Paper, Button } from '@mui/material';
import { Icon } from '@iconify/react';
import { useSelector } from 'react-redux';
import { useParentNamespaceList } from 'src/s48/Hooks/useLists';
import { parseGeminiAnalysis, getSectionByTitle } from 'src/utils/parseGeminiAnalysis';

const QuickfireComponent = ({ onBack, caseObjectId: propsId }) => {
  // Use caseObjectId from props first, fallback to Redux
  const reduxCaseId = useSelector(state => state.caseInfo?.caseObjectId);
  const caseObjectId = propsId || reduxCaseId;

  // Fetch quickfire data using the hook - no useEffect needed for fetching!
  const quickfireList = useParentNamespaceList({
    parentId: caseObjectId,
    namespace: caseObjectId ? 'AMO.USER.VFP.CASE.QUICKFIRE' : null,
    stateOnly: !caseObjectId
  });

  // Also fetch AI outputs to get corrected flashcards from analysisData
  const aiOutputsList = useParentNamespaceList({
    parentId: caseObjectId,
    namespace: caseObjectId ? 'AMO.USER.VFP.CASE.AIOUTPUTS' : null,
    stateOnly: !caseObjectId
  });

  const isLoading = !quickfireList || quickfireList.loaded === false;
  const isAiOutputsLoading = !aiOutputsList || aiOutputsList.loaded === false;
  // Configurable timer duration (in seconds)
  const QUESTION_TIME = 5;
  
  const [flashcards, setFlashcards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(QUESTION_TIME);
  const [isActive, setIsActive] = useState(false);
  const timerRef = useRef(null);

  /**
   * Helper: Merge corrected flashcards from analysisData into loaded flashcards
   * This implements the "single source of truth" pattern:
   * - Load flashcards from flashcardsData as baseline
   * - Override with corrected text from analysisData if corrections exist
   * - Only merges question/answer fields that have been corrected
   */
  const mergeCorrectionsFromAnalysisData = (baseFlashcards) => {
    try {
      if (!aiOutputsList?.objects || isAiOutputsLoading) {
        console.log('📝 No analysisData available for merge');
        return baseFlashcards;
      }

      const aiOutputsArray = aiOutputsList.objects || [];
      const aiOutputsObject = aiOutputsArray.find(obj => obj.props?.some(p => p.key === 'analysisData'));
      
      if (!aiOutputsObject) {
        console.log('📝 No AIOUTPUTS object found');
        return baseFlashcards;
      }

      const analysisProp = aiOutputsObject.props?.find(p => p.key === 'analysisData');
      if (!analysisProp || !analysisProp.value) {
        console.log('📝 No analysisData property found');
        return baseFlashcards;
      }

      let analysisData = analysisProp.value;
      if (typeof analysisData === 'string') {
        analysisData = JSON.parse(analysisData);
      }

      if (!analysisData.sections || !Array.isArray(analysisData.sections)) {
        console.log('📝 analysisData has no sections');
        return baseFlashcards;
      }

      // Find Quickfire Flashcards section
      const quickfireSection = analysisData.sections.find(s => 
        s.title === 'Quickfire Flashcards' || s.title === 'quickfire'
      );

      if (!quickfireSection || !quickfireSection.flashcards || !Array.isArray(quickfireSection.flashcards)) {
        console.log('📝 No flashcards found in analysisData');
        return baseFlashcards;
      }

      // Merge corrected flashcards
      const mergedFlashcards = baseFlashcards.map((baseCard, idx) => {
        const correctedCard = quickfireSection.flashcards[idx];
        
        if (!correctedCard) {
          return baseCard; // No correction for this card
        }

        // Check if question or answer were corrected
        const merged = { ...baseCard };
        
        // If corrected version has question/answer, use it
        if (correctedCard.question && correctedCard.question !== baseCard.question) {
          console.log(`🔄 Card ${idx}: Using corrected question`);
          merged.question = correctedCard.question;
        }
        
        if (correctedCard.answer && correctedCard.answer !== baseCard.answer) {
          console.log(`🔄 Card ${idx}: Using corrected answer`);
          merged.answer = correctedCard.answer;
        }
        
        return merged;
      });

      console.log(`🎯 Merged ${mergedFlashcards.length} flashcards with corrections from analysisData`);
      return mergedFlashcards;
    } catch (err) {
      console.error('⚠️ Error merging corrections from analysisData:', err);
      return baseFlashcards; // Fallback to base flashcards
    }
  };

  // Load flashcards data from analysisData
  useEffect(() => {
    if (isAiOutputsLoading || !aiOutputsList?.objects) {
      return;
    }

    try {
      const objectsArray = aiOutputsList.objects || [];
      
      // Find the object with analysisData
      const analysisObject = objectsArray.find(obj => {
        return obj.props?.some(p => p.key === 'analysisData');
      });

      if (analysisObject) {
        console.log('📄 Found object with analysisData:', analysisObject.obId);
        const dataProp = analysisObject.props?.find(p => p.key === 'analysisData');
        if (dataProp && dataProp.value) {
          try {
            const parsedAnalysis = parseGeminiAnalysis(dataProp.value);
            console.log('📊 Parsed analysis:', parsedAnalysis);
            
            // Extract quickfireStructure from new format
            let flashcardsArray = parsedAnalysis.quickfireStructure || [];
            console.log(`✅ Loaded ${flashcardsArray.length} flashcards from analysisData.quickfireStructure`);
            
            setFlashcards(flashcardsArray);
          } catch (parseErr) {
            console.error('❌ Error parsing analysis:', parseErr);
            setFlashcards([]);
          }
        } else {
          console.log('❌ analysisData prop not found');
          setFlashcards([]);
        }
      } else {
        console.log('❌ No object with analysisData found');
        console.log('📦 Objects available:', objectsArray.map(obj => ({
          obId: obj.obId,
          propKeys: (obj.props || []).map(p => p.key)
        })));
        setFlashcards([]);
      }
    } catch (err) {
      console.error('❌ Error parsing quickfire data:', err);
      setFlashcards([]);
    }
  }, [aiOutputsList, isAiOutputsLoading]);

  // Timer logic
  useEffect(() => {
    if (isActive && timeRemaining > 0) {
      timerRef.current = setTimeout(() => {
        setTimeRemaining(time => time - 0.1);
      }, 100);
    } else if (timeRemaining <= 0 && !showAnswer) {
      setShowAnswer(true);
      setTimeRemaining(0);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isActive, timeRemaining, showAnswer]);

  // Start the quiz
  const startQuiz = () => {
    setIsActive(true);
    setCurrentIndex(0);
    setShowAnswer(false);
    setTimeRemaining(QUESTION_TIME);
  };

  // Go to next question
  const nextQuestion = () => {
    if (currentIndex < flashcards.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setShowAnswer(false);
      setTimeRemaining(QUESTION_TIME);
    } else {
      // Quiz complete
      setIsActive(false);
    }
  };

  // Reveal answer (either by timer or user click)
  const revealAnswer = () => {
    if (!showAnswer) {
      setShowAnswer(true);
      setTimeRemaining(0);
    }
  };

  // Reset quiz
  const resetQuiz = () => {
    setCurrentIndex(0);
    setShowAnswer(false);
    setTimeRemaining(QUESTION_TIME);
    setIsActive(false);
  };
  const progress = ((QUESTION_TIME - timeRemaining) / QUESTION_TIME) * 100;
  const strokeDasharray = 2 * Math.PI * 45; // radius = 45
  const strokeDashoffset = strokeDasharray * (1 - progress / 100);

  const currentCard = flashcards[currentIndex];

  if (flashcards.length === 0) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '60vh',
        flexDirection: 'column',
        gap: 2
      }}>
        <Icon icon="mdi:loading" className="animate-spin" style={{ fontSize: '3rem' }} />
        <Typography variant="h6">Loading flashcards...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      maxHeight: '70vh',
      overflowY: 'auto',
      p: 0
    }}>
      {/* Header */}
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1e293b', mb: 2, userSelect: 'text' }}>
          Quickfire Quiz
        </Typography>
        <Typography variant="body1" sx={{ color: '#64748b' }}>
          Test your knowledge with rapid-fire questions!
        </Typography>
      </Box>

      {!isActive ? (
        // Start screen
        <Box sx={{ textAlign: 'center' }}>
          <Paper sx={{ p: 4, maxWidth: '600px', margin: '0 auto' }}>
            <Typography variant="h5" sx={{ mb: 2, userSelect: 'text' }}>
              Ready to start?
            </Typography>
            <Typography variant="body1" sx={{ mb: 3, color: '#64748b' }}>
              {flashcards.length} questions • {QUESTION_TIME} seconds each
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Button 
                variant="contained" 
                size="large"
                onClick={startQuiz}
                sx={{ px: 4, py: 1.5 }}
              >
                Start Quiz
              </Button>
              {onBack && (
                <Button 
                  variant="outlined" 
                  size="large"
                  onClick={onBack}
                  sx={{ px: 4, py: 1.5 }}
                >
                  Back
                </Button>
              )}
            </Box>
          </Paper>
        </Box>
      ) : currentIndex >= flashcards.length ? (
        // Quiz complete screen
        <Box sx={{ textAlign: 'center' }}>
          <Paper sx={{ p: 4, maxWidth: '600px', margin: '0 auto' }}>
            <Icon icon="mdi:check-circle" style={{ fontSize: '4rem', color: '#10b981', marginBottom: '1rem' }} />
            <Typography variant="h5" sx={{ mb: 2, userSelect: 'text' }}>
              Quiz Complete!
            </Typography>
            <Typography variant="body1" sx={{ mb: 3, color: '#64748b' }}>
              You've completed all {flashcards.length} questions.
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Button 
                variant="contained" 
                size="large"
                onClick={resetQuiz}
                sx={{ px: 4, py: 1.5 }}
              >
                Try Again
              </Button>
              {onBack && (
                <Button 
                  variant="outlined" 
                  size="large"
                  onClick={onBack}
                  sx={{ px: 4, py: 1.5 }}
                >
                  Back to Analysis
                </Button>
              )}
            </Box>
          </Paper>
        </Box>
      ) : (
        // Quiz active
        <Box sx={{ maxWidth: '75vw', margin: '0 auto' }}>
          {/* Progress and Timer */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="body1" sx={{ color: '#64748b' }}>
              Question {currentIndex + 1} of {flashcards.length}
            </Typography>
            
            {/* Circular Timer */}
            <Box sx={{ position: 'relative', display: 'inline-flex' }}>
              <svg width="100" height="100" style={{ transform: 'rotate(-90deg)' }}>
                {/* Background circle */}
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  stroke="#e5e7eb"
                  strokeWidth="8"
                  fill="none"
                />
                {/* Progress circle */}
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  stroke={showAnswer ? "#6b7280" : "#1976d2"}
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 0.1s linear' }}
                />
              </svg>
              <Box sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', userSelect: 'text' }}>
                  {Math.ceil(timeRemaining)}
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Question/Answer Card */}
                <Paper 
                elevation={8}
                onClick={revealAnswer}
                sx={{ 
                  height: '30vh',
                  width: { xs: '75vw', md: '50vw' },
                  minWidth: { xs: '75vw', md: '50vw' },
                  maxWidth: { xs: '75vw', md: '50vw' },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  p: 4,
                  border: showAnswer ? 'none' : '3px solid #1976d2',
                  backgroundColor: showAnswer ? '#10b981' : '#ffffff',
                  transition: 'all 0.6s ease-in-out',
                  transform: showAnswer ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transformStyle: 'preserve-3d',
                  boxSizing: 'border-box',
                  position: 'relative',
                  overflow: 'hidden',
                  margin: '0 auto',
                  cursor: showAnswer ? 'default' : 'pointer',
                  '&:hover': {
                  boxShadow: showAnswer ? 8 : 12
                  }
                }}
                >
                <Box sx={{ 
                  width: '100%', 
                  height: '100%', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  overflow: 'auto',
                  transform: showAnswer ? 'rotateY(180deg)' : 'rotateY(0deg)'
                }} data-field-type="item" data-item-index={currentIndex}>
                  <Typography 
                  variant="h5" 
                  sx={{ 
                    textAlign: 'center',
                    color: showAnswer ? 'white' : 'black',
                    fontWeight: 'medium',
                    lineHeight: 1.6,
                    userSelect: 'text',
                    width: '100%',
                    maxHeight: '100%',
                    overflow: 'auto'
                  }}
                  data-field-type={showAnswer ? 'answer' : 'question'}
                  data-item-index={currentIndex}
                  >
                  {showAnswer ? currentCard?.answer : currentCard?.question}
                  </Typography>
                </Box>
                </Paper>

                {/* Next Button */}
          {showAnswer && (
            <Box sx={{ textAlign: 'center', mt: 3 }}>
              <Button 
                variant="contained" 
                size="large"
                onClick={nextQuestion}
                sx={{ px: 4, py: 1.5 }}
              >
                {currentIndex < flashcards.length - 1 ? 'Next Question' : 'Finish Quiz'}
              </Button>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
};

export default QuickfireComponent;