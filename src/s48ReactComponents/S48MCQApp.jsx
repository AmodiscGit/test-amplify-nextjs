import React, { useEffect, useState, useMemo, useRef } from 'react';
import Quiz from '../../pages/app/mcqScreens/components/Quiz';
import Result from '../../pages/app/mcqScreens/components/Result';
import { useRouter } from "next/router";
import { useObject } from "../s48/Hooks/useObject";
import { useTheme } from '@mui/material';


const S48MCQApp = ({ obId: propObId, nextButtonColor, oncompleted,  timeBarColor='red' }) => {
  // const [questions, setQuestions] = useState([]);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState([]);
  const [incorrectAnswers, setIncorrectAnswers] = useState([]);
const theme = useTheme();
  //   useEffect(() => {
  // const rawData = JSON.parse(localStorage.getItem("loadedObject")).json ?? null
  // console.log('rawData: ',rawData)
  // setQuestions(rawData)

  //   }, []);

  const router = useRouter();
  const routeObId = router.query.obId;
  const obId = propObId ?? routeObId;
  console.log('obId: ', obId)
  const rawObject = useObject(obId);

  console.log('rawObject: ', rawObject)
const timed = rawObject?.timed ?? 'false';
const timeset = Number(rawObject?.timeset) || 60;

  const questions = useMemo(() => {
    try {
      const parsed = JSON.parse(rawObject?.json ?? '[]') || [];
      if (!Array.isArray(parsed)) return [];
      // Shuffle questions order once (Fisher-Yates) so the quiz starts with a random question
      const arr = [...parsed];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    } catch (e) {
      console.error('Failed to parse questions JSON', e);
      return [];
    }
  }, [rawObject?.json]);

  console.log('questions: ', questions)

  const handleAnswer = (isCorrect, question, selectedIndex) => {
    if (isCorrect) {
      setScore(prev => prev + 1);
      setCorrectAnswers(prev => [...prev, { ...question }]);
    } else {
      setIncorrectAnswers(prev => [
        ...prev,
        { ...question, userAnswer: selectedIndex }
      ]);
    }
  };

  const handleNext = () => {
    setStep(prev => prev + 1);
  };
  // Timer logic for timed quizzes
  const [timeLeft, setTimeLeft] = useState(timed ? Number(timeset) || 0 : 0);
  const timerRef = useRef(null);

  useEffect(() => {
    // Total-quiz timer: start once when quiz data is available and timed is enabled.
    if (!timed) return;
    if (questions.length === 0) return;
    // if timer already started, don't re-init (prevents reset on step changes)
    if (timerRef.current) return;

    setTimeLeft(Number(timeset) || 0);

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // time up: stop timer and end quiz
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          setStep(questions.length);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [timed, timeset, questions.length]);
  // Notify parent when results screen is shown (call oncompleted once)
  const [completedNotified,
    setCompletedNotified] = useState(false);
  useEffect(() => {
    if (questions.length > 0 && step >= questions.length && !completedNotified) {
      const payload = {
        score,
        total: questions.length,
        correctAnswers,
        incorrectAnswers,
        timed: Boolean(timed),
        timeLeft,
      };
      try {
        oncompleted && oncompleted(payload);
      } catch (e) {
        console.error('oncompleted handler threw', e);
      }
      setCompletedNotified(true);
    }
  }, [step, questions.length, completedNotified, oncompleted, score, correctAnswers, incorrectAnswers]);

  if (questions.length === 0) return <div>Loading...</div>;

  return (
    <div className="app-container">
      <div className="score">Score: {score}</div>
      {step < questions.length ? (
        <Quiz
          rawQuestionData={questions[step]}
          onAnswer={handleAnswer}
          step={step}
          onNext={handleNext}
            nextButtonColor={nextButtonColor}
            timed={timed}
            timeset={timeset}
            timeLeft={timeLeft}
            timeBarColorIn={timeBarColor}
        />
      ) : (
        <Result
          score={score}
          total={questions.length}
          correctAnswers={correctAnswers}
          incorrectAnswers={incorrectAnswers}
        />
      )}
    </div>
  );
};
export default S48MCQApp;
