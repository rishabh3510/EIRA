'use client';
import React from 'react';
import styles from './DailyQuiz.module.css';

const QuestionCard = ({ 
  question, 
  options, 
  selectedAnswer, 
  onSelect, 
  questionNumber, 
  totalQuestions 
}) => {
  return (
    <div className={styles.questionCard}>
      <div className={styles.questionHeader}>
        <span className={styles.questionNumber}>
          Question {questionNumber} of {totalQuestions}
        </span>
        <div className={styles.progressBar}>
          <div 
            className={styles.progressFill}
            style={{ width: `${(questionNumber / totalQuestions) * 100}%` }}
          />
        </div>
      </div>
      
      <h3 className={styles.questionText}>{question}</h3>
      
      <div className={styles.optionsContainer}>
        {options.map((option, index) => (
          <label 
            key={index} 
            className={`${styles.optionLabel} ${
              selectedAnswer === option.text ? styles.selected : ''
            }`}
          >
            <input
              type="radio"
              name={`question-${questionNumber}`}
              value={option.text}
              checked={selectedAnswer === option.text}
              onChange={() => onSelect(option.text)}
              className={styles.radioInput}
            />
            <div className={styles.optionContent}>
              <div className={styles.radioButton}>
                {selectedAnswer === option.text && (
                  <div className={styles.radioSelected} />
                )}
              </div>
              <span className={styles.optionText}>{option.text}</span>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
};

export default QuestionCard;
