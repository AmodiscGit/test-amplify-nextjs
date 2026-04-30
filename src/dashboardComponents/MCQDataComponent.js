'use client';

import React, { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Divider, CircularProgress, Paper, Button, Radio, RadioGroup, FormControlLabel, Chip } from '@mui/material';
import { Icon } from '@iconify/react';
import { useSelector } from 'react-redux';
import { useParentNamespaceList } from 'src/s48/Hooks/useLists';
import { parseGeminiAnalysis, getSectionByTitle } from 'src/utils/parseGeminiAnalysis';

const MCQDataComponent = ({ caseObjectId: propsId, onSelectionMade, isCreator = false, disableShuffle = false }) => {
  const [mcqData, setMcqData] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);
  const [userAnswers, setUserAnswers] = useState({});
  const [isQuizComplete, setIsQuizComplete] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);

  // Use caseObjectId from props first, fallback to Redux
  const reduxCaseId = useSelector(state => state.caseInfo?.caseObjectId);
  const caseObjectId = propsId || reduxCaseId;

  // Fetch MCQ data using the hook - no useEffect needed for fetching!
  const mcqList = useParentNamespaceList({
    parentId: caseObjectId,
    namespace: caseObjectId ? 'AMO.USER.VFP.CASE.MCQ' : null,
    stateOnly: !caseObjectId
  });

  // Fetch AIOUTPUTS for analysisData (corrections)
  const aiOutputsList = useParentNamespaceList({
    parentId: caseObjectId,
    namespace: caseObjectId ? 'AMO.USER.VFP.CASE.AIOUTPUTS' : null,
    stateOnly: !caseObjectId
  });

  const isLoading = !mcqList || mcqList.loaded === false;

  // Shuffle array utility
  const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // Shuffle answer options for a question
  const shuffleQuestionOptions = (question) => {
    // If shuffling is disabled, return question as-is (for feedback screen)
    if (disableShuffle) {
      return question;
    }

    const optionKeys = Object.keys(question.options);
    const shuffledKeys = shuffleArray(optionKeys);

    const shuffledOptions = {};
    const keyMapping = {};

    shuffledKeys.forEach((originalKey, index) => {
      const newKey = String.fromCharCode(65 + index); // A, B, C, D
      shuffledOptions[newKey] = question.options[originalKey];
      keyMapping[originalKey] = newKey;
    });

    return {
      ...question,
      options: shuffledOptions,
      correct_answer: keyMapping[question.correct_answer],
      originalCorrectAnswer: question.correct_answer
    };
  };

  // Merge corrections from analysisData with base MCQ questions
  const mergeCorrectionsFromAnalysisData = (baseQuestions) => {
    try {
      if (!aiOutputsList?.objects || aiOutputsList.loaded === false) {
        console.log('📝 No analysisData available for MCQ merge');
        return baseQuestions;
      }

      const aiOutputsArray = aiOutputsList.objects || [];
      const aiOutputsObject = aiOutputsArray.find(obj => obj.props?.some(p => p.key === 'analysisData'));
      
      if (!aiOutputsObject) {
        console.log('📝 No AIOUTPUTS object found for MCQ');
        return baseQuestions;
      }

      const analysisProp = aiOutputsObject.props?.find(p => p.key === 'analysisData');
      if (!analysisProp || !analysisProp.value) {
        console.log('📝 No analysisData property found for MCQ');
        return baseQuestions;
      }

      const analysisData = parseGeminiAnalysis(analysisProp.value);

      if (!analysisData.mcqStructure || !Array.isArray(analysisData.mcqStructure)) {
        console.log('📝 analysisData has no mcqStructure for MCQ merge');
        return baseQuestions;
      }

      // Use the mcqStructure directly as the authoritative source
      console.log(`🎯 Using ${analysisData.mcqStructure.length} MCQ from analysisData.mcqStructure`);
      return analysisData.mcqStructure;
    } catch (err) {
      console.error('⚠️ Error merging MCQ corrections from analysisData:', err);
      return baseQuestions; // Fallback to base questions
    }
  };

  // Initialize quiz with shuffled questions and options
  const initializeQuiz = (mcqArray) => {
    if (!mcqArray || mcqArray.length === 0) {
      console.warn('No MCQ data provided');
      return;
    }
    // Add originalIndex to each question BEFORE shuffling
    const withIndex = mcqArray.map((q, idx) => ({ ...q, originalIndex: idx }));
    const shuffledQuestions = disableShuffle 
      ? withIndex  // Don't shuffle questions or options on feedback screen
      : shuffleArray(withIndex).map(question => 
          shuffleQuestionOptions(question)
        );
    setQuestions(shuffledQuestions);
  };

  // Parse the MCQ data when fetched
  useEffect(() => {
    if (isLoading) {
      return;
    }

    try {
      const objectsArray = aiOutputsList?.objects || [];

      // Find object with analysisData prop (contains the full analysis including mcqStructure)
      const analysisObject = objectsArray.find(obj => {
        const props = obj.props || [];
        const hasAnalysisData = props.some(p => p.key === 'analysisData');
        return hasAnalysisData;
      });

      if (analysisObject) {
        console.log('📄 Found object with analysisData:', analysisObject.obId);
        const dataProp = analysisObject.props?.find(p => p.key === 'analysisData');
        if (dataProp && dataProp.value) {
          try {
            const parsedAnalysis = parseGeminiAnalysis(dataProp.value);
            console.log('📊 Parsed analysis:', parsedAnalysis);
            
            // Extract mcqStructure from new format
            let mcqArray = parsedAnalysis.mcqStructure || [];
            console.log(`✅ Loaded ${mcqArray.length} questions from analysisData.mcqStructure`);
            
            // Merge with any corrections from analysisData
            mcqArray = mergeCorrectionsFromAnalysisData(mcqArray);
            console.log(`✅ After merge: ${mcqArray.length} questions`);
            
            setMcqData({mcqStructure: mcqArray});
            initializeQuiz(mcqArray);
          } catch (parseErr) {
            console.error('❌ Error parsing analysis:', parseErr);
            setMcqData(null);
          }
        } else {
          console.log('❌ analysisData prop not found');
          setMcqData(null);
        }
      } else {
        console.log('❌ No object with analysisData found');
        console.log('📦 Objects available:', objectsArray.map(obj => ({
          obId: obj.obId,
          propKeys: (obj.props || []).map(p => p.key)
        })));
        setMcqData(null);
      }
    } catch (err) {
      console.error('❌ Error parsing MCQ data:', err);
      setMcqData(null);
    }
  }, [mcqList, isLoading, aiOutputsList, aiOutputsList?.loaded]);

  const currentQuestion = questions[currentQuestionIndex];
  const shuffledQuestion = currentQuestion ? shuffleQuestionOptions(currentQuestion) : null;
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(userAnswers).length;
  const correctCount = Object.entries(userAnswers).filter(([index, answer]) => {
    const q = questions[parseInt(index)];
    return q && answer === q.correct_answer;
  }).length;

  const handleAnswerSelect = (value) => {
    setSelectedAnswer(value);
  };

  const handleShowAnswer = () => {
    setShowAnswer(true);
  };

  const handleNextQuestion = () => {
    if (selectedAnswer) {
      setUserAnswers(prev => ({
        ...prev,
        [currentQuestionIndex]: selectedAnswer
      }));
    }

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer('');
      setShowAnswer(false);
    } else {
      setIsQuizComplete(true);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      setSelectedAnswer(userAnswers[currentQuestionIndex - 1] || '');
      setShowAnswer(false);
    }
  };

  const handleRestartQuiz = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswer('');
    setShowAnswer(false);
    setUserAnswers({});
    setIsQuizComplete(false);
  };

  // Don't render until questions are loaded
  if (questions.length === 0) {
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
        <Typography variant="h6">Loading quiz...</Typography>
      </Box>
    );
  }

  if (!quizStarted) {
    return (
      <Box sx={{ 
        height: '70vh',
        overflowY: 'auto',
        p: 0
      }}>
        <Box sx={{ mb: 4, textAlign: 'center' }}>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1e293b', mb: 2 }}>
            Multiple Choice Quiz
          </Typography>
          <Typography variant="body1" sx={{ color: '#64748b' }}>
            Test your surgical knowledge with detailed multiple choice questions
          </Typography>
        </Box>

        <Box sx={{ textAlign: 'center' }}>
          <Paper sx={{ p: 4, maxWidth: '600px', margin: '0 auto' }}>
            <Icon icon="mdi:clipboard-list" style={{ fontSize: '4rem', color: '#8b5cf6', marginBottom: '1rem' }} />
            <Typography variant="h5" sx={{ mb: 2 }}>
              Ready to start?
            </Typography>
            <Typography variant="body1" sx={{ mb: 3, color: '#64748b' }}>
              {questions.length} questions with detailed rationales
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Button 
                variant="contained" 
                size="large"
                onClick={() => {
                  setQuizStarted(true);
                  setCurrentQuestionIndex(0);
                  setSelectedAnswer('');
                  setShowAnswer(false);
                  setUserAnswers({});
                  setIsQuizComplete(false);
                }}
                sx={{ px: 4, py: 1.5 }}
              >
                Start Quiz
              </Button>
            </Box>
          </Paper>
        </Box>
      </Box>
    );
  }

  if (isQuizComplete) {
    // Results screen
    const score = {
      correct: correctCount,
      total: totalQuestions,
      percentage: totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0
    };
    
    return (
      <Box sx={{ 
      maxHeight: '70vh',
      overflowY: 'auto',
      p: 0
      }}>
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <Typography 
        variant="h4" 
        sx={{ 
          fontWeight: 'bold', 
          color: '#1e293b', 
          mb: 2,
          fontSize: { xs: '1.5rem', sm: '2.125rem' },
          userSelect: 'text'
        }}
        >
        Quiz Complete!
        </Typography>
        <Paper sx={{ p: 3, maxWidth: '400px', margin: '0 auto', mb: 4 }}>
        <Typography 
          variant="h3" 
          sx={{ 
          color: score.percentage >= 70 ? '#10b981' : '#ef4444', 
          mb: 1,
          fontSize: { xs: '2rem', sm: '3rem' },
          userSelect: 'text'
          }}
        >
          {score.percentage}%
        </Typography>
        <Typography 
          variant="h6" 
          sx={{ 
          mb: 1,
          fontSize: { xs: '1rem', sm: '1.25rem' }
          }}
        >
          {score.correct} out of {score.total} correct
        </Typography>
        <Typography 
          variant="body2" 
          sx={{ 
          color: '#64748b',
          fontSize: { xs: '0.9rem', sm: '1rem' }
          }}
        >
          {score.percentage >= 70 ? 'Great job!' : 'Keep studying!'}
        </Typography>
        </Paper>
      </Box>

      {/* Detailed Results */}
      <Box sx={{ maxWidth: '900px', margin: '0 auto' }}>
        <Typography 
        variant="h5" 
        sx={{ 
          mb: 3, 
          fontWeight: 'bold', 
          color: '#1e293b',
          fontSize: { xs: '1.2rem', sm: '1.5rem' },
          userSelect: 'text'
        }}
        >
        Detailed Results
        </Typography>
        
        <Box sx={{ maxHeight: '400px', overflowY: 'auto', mb: 4 }}>
        {questions.map((question, index) => {
          const userAnswer = userAnswers[index];
          const isCorrect = userAnswer === question.correct_answer;
          
          return (
          <Card key={question.id} sx={{ mb: 3, border: `2px solid ${isCorrect ? '#10b981' : '#ef4444'}` }}>
            <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Chip 
              icon={<Icon icon={isCorrect ? "mdi:check" : "mdi:close"} />}
              label={isCorrect ? "Correct" : "Incorrect"}
              color={isCorrect ? "success" : "error"}
              sx={{ mr: 2, fontSize: { xs: '0.8rem', sm: '1rem' } }}
              />
              <Typography variant="h6" sx={{ 
                fontWeight: 'bold', mb: 2
              }}>
                Question {index + 1}
              </Typography>
            </Box>
            
            <Typography 
              variant="body1" 
              sx={{ 
              mb: 2, 
              fontWeight: 'medium',
              fontSize: { xs: '0.95rem', sm: '1.1rem' }
              }}
            >
              {question.question}
            </Typography>
            
            <Box sx={{ mb: 2 }}>
              <Typography 
              variant="body2" 
              sx={{ 
                mb: 1,
                fontSize: { xs: '0.9rem', sm: '1rem' }
              }}
              >
              <strong>Your Answer:</strong> {userAnswer} - {question.options[userAnswer] || 'Not answered'}
              </Typography>
              <Typography 
              variant="body2" 
              sx={{ 
                mb: 1, 
                color: '#10b981',
                fontSize: { xs: '0.9rem', sm: '1rem' }
              }}
              >
              <strong>Correct Answer:</strong> {question.correct_answer} - {question.options[question.correct_answer]}
              </Typography>
            </Box>
            
            <Divider sx={{ my: 2 }} />
            
            <Typography
              variant="body2" 
              sx={{ 
              color: '#64748b', 
              fontStyle: 'italic',
              fontSize: { xs: '0.9rem', sm: '1rem' }
              }}
              data-field-type="mcq-rationale"
              data-item-index={index}
            >
              <strong>Rationale:</strong> {question.rationale}
            </Typography>
            </CardContent>
          </Card>
          );
        })}
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
        <Button 
          variant="contained" 
          size="large"
          onClick={() => {
            setQuizStarted(false);
            setCurrentQuestionIndex(0);
            setSelectedAnswer('');
            setShowAnswer(false);
            setUserAnswers({});
            setIsQuizComplete(false);
          }}
          sx={{ px: 4, py: 1.5, fontSize: { xs: '1rem', sm: '1.1rem' } }}
        >
          Try Again
        </Button>
        </Box>
      </Box>
      </Box>
    );
  }

  // Quiz in progress
  console.log(`🎬 MCQ RENDER: currentQuestionIndex=${currentQuestionIndex}, rationale="${currentQuestion?.rationale?.substring(0, 50)}..."`);
  return (
      <Box 
        className="mcq-scroll-container"
        sx={{
          height: { xs: '70vh', md: '90vh' },
          overflowY: 'auto',
          p: 0,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
        }}
      >
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#1e293b', userSelect: 'text' }}>
            Question {currentQuestionIndex + 1} of {questions.length}
          </Typography>
          <Chip 
            label={`${Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}% Complete`}
            color="primary"
            variant="outlined"
          />
        </Box>
      </Box>

      <Box sx={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Question */}
          <Paper sx={{ p: 4, mb: 4, border: '3px solid #1976d2' }}>
            <div data-field-type="question" data-item-index={currentQuestionIndex}>
              <Typography 
                variant="h6" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 3, 
                  lineHeight: 1.6,
                  fontSize: { xs: '1rem', sm: '1.25rem', md: '1.25rem' },
                  userSelect: 'text'
                }}
              >
                {currentQuestion.question}
              </Typography>
            </div>
            
            <RadioGroup
              value={selectedAnswer}
              onChange={(e) => handleAnswerSelect(e.target.value)}
            >
              {Object.entries(currentQuestion.options).map(([key, value]) => (
                <div
                  key={key}
                  data-field-type="answer"
                  data-item-index={currentQuestionIndex}
                  data-mcq-option={key}
                  style={{
                    width: '100%',
                    display: 'block',
                    marginBottom: '4px',
                  }}
                >
                  <FormControlLabel
                    value={key}
                    control={<Radio />}
                    label={
                      <Typography 
                        variant="body1" 
                        sx={{ 
                          py: 1, 
                          fontSize: { xs: '0.95rem', sm: '1.1rem', md: '1.1rem' }
                        }}
                      >
                        <strong>{key}.</strong> {value}
                      </Typography>
                    }
                    disabled={showAnswer}
                    sx={{
                      mb: 1,
                      p: 2,
                      border: '1px solid #e2e8f0',
                      borderRadius: 2,
                      margin: '4px 0',
                      width: '92%',
                      display: 'flex',
                      alignItems: 'flex-start',
                      backgroundColor: showAnswer && key === currentQuestion.correct_answer ? '#dcfce7' :
                         showAnswer && key === selectedAnswer && key !== currentQuestion.correct_answer ? '#fee2e2' :
                         '#ffffff',
                      '&:hover': {
                        backgroundColor: showAnswer ? 'inherit' : '#f8fafc'
                      }
                    }}
                  />
                </div>
              ))}
            </RadioGroup>
          </Paper>

          {/* Answer feedback */}
        {showAnswer && (
          <Paper sx={{ 
            p: 4, 
            mb: 4, 
            backgroundColor: selectedAnswer === currentQuestion.correct_answer ? '#f0fdf4' : '#fef2f2',
            border: `2px solid ${selectedAnswer === currentQuestion.correct_answer ? '#16a34a' : '#dc2626'}`
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Icon 
                icon={selectedAnswer === currentQuestion.correct_answer ? "mdi:check-circle" : "mdi:close-circle"} 
                style={{ 
                  fontSize: '2rem', 
                  color: selectedAnswer === currentQuestion.correct_answer ? '#16a34a' : '#dc2626',
                  marginRight: '0.5rem' 
                }} 
              />
              <Typography variant="h6" sx={{ 
                fontWeight: 'bold',
                color: selectedAnswer === currentQuestion.correct_answer ? '#16a34a' : '#dc2626',
                userSelect: 'text'
              }}>
                {selectedAnswer === currentQuestion.correct_answer ? 'Correct!' : 'Incorrect'}
              </Typography>
            </Box>
            
            <Typography variant="body1" sx={{ mb: 2 }}>
              <strong>Correct Answer:</strong> {currentQuestion.correct_answer} - {currentQuestion.options[currentQuestion.correct_answer]}
            </Typography>
            
            <Typography 
              variant="body2" 
              sx={{ color: '#374151', fontStyle: 'italic' }}
            >
              <div data-field-type="mcq-rationale" data-item-index={currentQuestionIndex}>
                <strong>Rationale:</strong> {currentQuestion.rationale}
              </div>
            </Typography>
          </Paper>
        )}

        {/* Action buttons */}
        <Box sx={{ textAlign: 'center' }}>
          {!showAnswer ? (
            <Button 
              variant="contained" 
              size="large"
              onClick={() => setShowAnswer(true)}
              disabled={!selectedAnswer}
              sx={{ px: 4, py: 1.5 }}
            >
              Submit Answer
            </Button>
          ) : (
            <Button 
              variant="contained" 
              size="large"
              onClick={handleNextQuestion}
              sx={{ px: 4, py: 1.5 }}
            >
              {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'View Results'}
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default MCQDataComponent;
