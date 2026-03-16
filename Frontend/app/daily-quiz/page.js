'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar/page';
import QuestionCard from '../components/DailyQuiz/QuestionCard';
import ResultCard from '../components/DailyQuiz/ResultCard';
import styles from '../components/DailyQuiz/DailyQuiz.module.css';
import { IoArrowBack, IoArrowForward, IoCheckmark } from 'react-icons/io5';
import { FaCalendarDay, FaSpinner } from 'react-icons/fa';

export default function DailyQuizPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  
  const [quizState, setQuizState] = useState('loading'); // loading, quiz, result, alreadyTaken, error
  const [quiz, setQuiz] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/components/Login');
      return;
    }
    
    fetchTodaysQuiz();
  }, [isAuthenticated]);

  const fetchTodaysQuiz = async () => {
    try {
      setQuizState('loading');
      const token = localStorage.getItem('token');
      
      const response = await fetch('http://localhost:5000/api/quiz/daily/today', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch quiz');
      }

      if (data.alreadyTaken) {
        setResult(data.data);
        setQuizState('alreadyTaken');
      } else {
        setQuiz(data.data.quiz);
        setQuizState('quiz');
      }
    } catch (err) {
      console.error('Error fetching quiz:', err);
      setError(err.message);
      setQuizState('error');
    }
  };

  const handleAnswerSelect = (answer) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion]: {
        selectedOption: answer,
        questionIndex: currentQuestion
      }
    }));
  };

  const handleNext = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      const token = localStorage.getItem('token');
      
      // Convert answers object to array format expected by backend
      const answersArray = quiz.questions.map((_, index) => ({
        selectedOption: answers[index]?.selectedOption || '',
        questionIndex: index
      }));

      // Validate all questions are answered
      const unansweredQuestions = answersArray.filter(answer => !answer.selectedOption);
      if (unansweredQuestions.length > 0) {
        alert('Please answer all questions before submitting.');
        setIsSubmitting(false);
        return;
      }

      const response = await fetch('http://localhost:5000/api/quiz/daily/submit', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          answers: answersArray,
          quizDate: quiz.date
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit quiz');
      }

      setResult(data.data);
      setQuizState('result');
    } catch (err) {
      console.error('Error submitting quiz:', err);
      setError(err.message);
      alert('Failed to submit quiz: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewHistory = () => {
    router.push('/mood-history');
  };

  const handleReturnHome = () => {
    router.push('/');
  };

  const handleRetry = () => {
    fetchTodaysQuiz();
  };

  const isCurrentQuestionAnswered = () => {
    return answers[currentQuestion]?.selectedOption;
  };

  const isLastQuestion = () => {
    return currentQuestion === quiz?.questions.length - 1;
  };

  const allQuestionsAnswered = () => {
    return quiz?.questions.every((_, index) => answers[index]?.selectedOption);
  };

  const renderLoadingState = () => (
    <div className={styles.loadingContainer}>
      <div className={styles.spinner}></div>
      <p className={styles.loadingText}>Loading your daily mood quiz...</p>
    </div>
  );

  const renderErrorState = () => (
    <div className={styles.errorContainer}>
      <div className={styles.errorIcon}>⚠️</div>
      <h2 className={styles.errorTitle}>Oops! Something went wrong</h2>
      <p className={styles.errorMessage}>{error}</p>
      <button className={styles.retryButton} onClick={handleRetry}>
        Try Again
      </button>
    </div>
  );

  const renderAlreadyTakenState = () => (
    <div className={styles.alreadyTakenContainer}>
      <div className={styles.alreadyTakenIcon}>✅</div>
      <h2 className={styles.alreadyTakenTitle}>Quiz Already Completed!</h2>
      <p className={styles.alreadyTakenMessage}>
        You've already completed today's mood quiz. Here are your results:
      </p>
      <ResultCard 
        result={result}
        onViewHistory={handleViewHistory}
        onReturnHome={handleReturnHome}
      />
    </div>
  );

  const renderQuizState = () => (
    <>
      <QuestionCard
        question={quiz.questions[currentQuestion].question}
        options={quiz.questions[currentQuestion].options}
        selectedAnswer={answers[currentQuestion]?.selectedOption}
        onSelect={handleAnswerSelect}
        questionNumber={currentQuestion + 1}
        totalQuestions={quiz.questions.length}
      />
      
      <div className={styles.navigationButtons}>
        <button 
          className={styles.navButton + ' ' + styles.prevButton}
          onClick={handlePrevious}
          disabled={currentQuestion === 0}
        >
          <IoArrowBack />
          Previous
        </button>
        
        <div className={styles.questionIndicator}>
          {currentQuestion + 1} of {quiz.questions.length}
        </div>
        
        {isLastQuestion() ? (
          <button 
            className={styles.navButton + ' ' + styles.submitButton}
            onClick={handleSubmit}
            disabled={!allQuestionsAnswered() || isSubmitting}
          >
            {isSubmitting ? (
              <>
                <FaSpinner className={styles.spinIcon} />
                Submitting...
              </>
            ) : (
              <>
                <IoCheckmark />
                Submit Quiz
              </>
            )}
          </button>
        ) : (
          <button 
            className={styles.navButton + ' ' + styles.nextButton}
            onClick={handleNext}
            disabled={!isCurrentQuestionAnswered()}
          >
            Next
            <IoArrowForward />
          </button>
        )}
      </div>
    </>
  );

  const renderResultState = () => (
    <ResultCard 
      result={result}
      onViewHistory={handleViewHistory}
      onReturnHome={handleReturnHome}
    />
  );

  const renderContent = () => {
    switch (quizState) {
      case 'loading':
        return renderLoadingState();
      case 'error':
        return renderErrorState();
      case 'alreadyTaken':
        return renderAlreadyTakenState();
      case 'quiz':
        return renderQuizState();
      case 'result':
        return renderResultState();
      default:
        return renderLoadingState();
    }
  };

  const getTodayDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.quizContainer}>
          <div className={styles.header}>
            <button 
              className={styles.backButton}
              onClick={() => router.push('/components/Quiz')}
            >
              <IoArrowBack />
            </button>
            
            <h1 className={styles.headerTitle}>
              <FaCalendarDay style={{ marginRight: '15px' }} />
              Daily Mood Quiz
            </h1>
            <p className={styles.headerSubtitle}>
              Take a moment to check in with yourself
            </p>
            <p className={styles.dateInfo}>
              {getTodayDate()}
            </p>
          </div>
          
          {renderContent()}
        </div>
      </div>
    </>
  );
}
