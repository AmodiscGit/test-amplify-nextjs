'use client';

import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Button, Radio, RadioGroup, FormControlLabel, Card, CardContent, Divider, Chip } from '@mui/material';
import { Icon } from '@iconify/react';
import { useSelector } from 'react-redux';

const MCQComponent = ({ data, onBack }) => {
  // Try to get MCQ data from Redux store first
  const mcqFromRedux = useSelector(state => state.analysisResults.mcqSectionData);
  const mcqData = data || mcqFromRedux;
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [showAnswer, setShowAnswer] = useState(false);
  const [userAnswers, setUserAnswers] = useState({});
  const [isQuizComplete, setIsQuizComplete] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);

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

  // Initialize quiz with shuffled questions and options
  const initializeQuiz = () => {
    // Handle both formats: direct array or object with mcq property
    const mcqArray = Array.isArray(mcqData) ? mcqData : (mcqData && mcqData.mcq ? mcqData.mcq : null);
    
    if (!mcqArray || mcqArray.length === 0) {
      console.warn('No MCQ data provided');
      return;
    }
    // Add originalIndex to each question BEFORE shuffling
    const withIndex = mcqArray.map((q, idx) => ({ ...q, originalIndex: idx }));
    const shuffledQuestions = shuffleArray(withIndex).map(question => 
      shuffleQuestionOptions(question)
    );
    setQuestions(shuffledQuestions);
  };

  // Initialize on component mount or when data changes
  useEffect(() => {
    initializeQuiz();
  }, [mcqData]);

  const currentQuestion = questions[currentQuestionIndex];
  
  // Calculate score
  const calculateScore = () => {
    let correct = 0;
    questions.forEach((question) => {
      if (userAnswers[question.id] === question.correct_answer) {
        correct++;
      }
    });
    return { correct, total: questions.length, percentage: Math.round((correct / questions.length) * 100) };
  };

  const handleAnswerSelect = (answer) => {
    if (!showAnswer) {
      setSelectedAnswer(answer);
    }
  };

  const submitAnswer = () => {
    if (selectedAnswer) {
      setUserAnswers(prev => ({
        ...prev,
        [currentQuestion.id]: selectedAnswer
      }));
      setShowAnswer(true);
    }
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer('');
      setShowAnswer(false);
    } else {
      setIsQuizComplete(true);
    }
  };

  const startQuiz = () => {
    initializeQuiz(); // Re-shuffle questions and answers
    setQuizStarted(true);
    setCurrentQuestionIndex(0);
    setSelectedAnswer('');
    setShowAnswer(false);
    setUserAnswers({});
    setIsQuizComplete(false);
  };

  const restartQuiz = () => {
    initializeQuiz(); // Re-shuffle questions and answers
    setQuizStarted(false);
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
        p: 3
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
      </Box>
    );
  }

  if (isQuizComplete) {
    // Results screen
    const score = calculateScore();
    
    return (
      <Box sx={{ 
      maxHeight: '70vh',
      overflowY: 'auto',
      p: 3
      }}>
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <Typography 
        variant="h4" 
        sx={{ 
          fontWeight: 'bold', 
          color: '#1e293b', 
          mb: 2,
          fontSize: { xs: '1.5rem', sm: '2.125rem' } // Responsive font size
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
          fontSize: { xs: '2rem', sm: '3rem' }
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
          fontSize: { xs: '1.2rem', sm: '1.5rem' }
        }}
        >
        Detailed Results
        </Typography>
        
        <Box sx={{ maxHeight: '400px', overflowY: 'auto', mb: 4 }}>
        {questions.map((question, index) => {
          const userAnswer = userAnswers[question.id];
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
              <Typography 
              variant="h6" 
              sx={{ 
                fontWeight: 'bold',
                fontSize: { xs: '1rem', sm: '1.25rem' }
              }}
              >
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
              <strong>Your Answer:</strong> {userAnswer} - {question.options[userAnswer]}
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
              data-item-index={question.originalIndex}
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
          onClick={restartQuiz}
          sx={{ px: 4, py: 1.5, fontSize: { xs: '1rem', sm: '1.1rem' } }}
        >
          Try Again
        </Button>
        {onBack && (
          <Button 
            variant="outlined" 
            size="large"
            onClick={onBack}
            sx={{ px: 4, py: 1.5, fontSize: { xs: '1rem', sm: '1.1rem' } }}
          >
            Back to Analysis
          </Button>
        )}
        </Box>
      </Box>
      </Box>
    );
  }

  // Quiz in progress
  return (
    <Box 
      className="mcq-scroll-container"
      // sx={{
      //   maxHeight: { xs: '70vh', md: '70vh' },
      //   minHeight: 0, 
      //   overflowY: 'auto',
      //   p: 3
      // }}
      sx={{
    height: { xs: '70vh', md: '90vh' },  // or '70vh' for both if you prefer
    overflowY: 'auto',
    p: 3,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
  }}
    >
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#1e293b' }}>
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
            <Typography 
              variant="h6" 
              sx={{ 
                fontWeight: 'bold', 
                mb: 3, 
                lineHeight: 1.6,
                fontSize: { xs: '1rem', sm: '1.25rem', md: '1.25rem' },
              }}
            >
              {currentQuestion.question}
            </Typography>
            
            <RadioGroup
              value={selectedAnswer}
              onChange={(e) => handleAnswerSelect(e.target.value)}
            >
              {Object.entries(currentQuestion.options).map(([key, value]) => (
                <FormControlLabel
            key={key}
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
              backgroundColor: showAnswer && key === currentQuestion.correct_answer ? '#dcfce7' :
                 showAnswer && key === selectedAnswer && key !== currentQuestion.correct_answer ? '#fee2e2' :
                 '#ffffff',
              '&:hover': {
                backgroundColor: showAnswer ? 'inherit' : '#f8fafc'
              }
            }}
                />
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
                color: selectedAnswer === currentQuestion.correct_answer ? '#16a34a' : '#dc2626'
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
              data-field-type="mcq-rationale"
              data-item-index={currentQuestion.originalIndex}
            >
              <strong>Rationale:</strong> {currentQuestion.rationale}
            </Typography>
          </Paper>
        )}

        {/* Action buttons */}
        <Box sx={{ textAlign: 'center' }}>
          {!showAnswer ? (
            <Button 
              variant="contained" 
              size="large"
              onClick={submitAnswer}
              disabled={!selectedAnswer}
              sx={{ px: 4, py: 1.5 }}
            >
              Submit Answer
            </Button>
          ) : (
            <Button 
              variant="contained" 
              size="large"
              onClick={nextQuestion}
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

export default MCQComponent;