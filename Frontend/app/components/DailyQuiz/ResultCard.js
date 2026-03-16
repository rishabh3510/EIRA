'use client';
import React from 'react';
import styles from './DailyQuiz.module.css';
import { FaHeart, FaLightbulb, FaCalendarAlt, FaShare } from 'react-icons/fa';

const ResultCard = ({ result, onViewHistory, onReturnHome }) => {
  const { mood, description, tips, color } = result.moodResult || result;
  const score = result.totalScore;
  const percentage = result.percentage;

  const getMoodIcon = (moodType) => {
    switch (moodType) {
      case 'Excellent':
        return '😊';
      case 'Good':
        return '🙂';
      case 'Neutral':
        return '😐';
      case 'Low':
        return '😔';
      case 'Concerning':
        return '😟';
      default:
        return '🙂';
    }
  };

  return (
    <div className={styles.resultCard}>
      <div className={styles.resultHeader}>
        <div 
          className={styles.moodIcon}
          style={{ backgroundColor: color }}
        >
          <span className={styles.emoji}>{getMoodIcon(mood)}</span>
        </div>
        <div className={styles.resultTitle}>
          <h2>Your Mood Today</h2>
          <p className={styles.moodLabel} style={{ color: color }}>
            {mood}
          </p>
        </div>
      </div>

      <div className={styles.scoreSection}>
        <div className={styles.scoreCircle}>
          <div className={styles.scoreText}>
            <span className={styles.scoreNumber}>{percentage}%</span>
            <span className={styles.scoreLabel}>Wellness Score</span>
          </div>
        </div>
      </div>

      <div className={styles.descriptionSection}>
        <h3>
          <FaHeart className={styles.sectionIcon} />
          How You're Feeling
        </h3>
        <p className={styles.description}>{description}</p>
      </div>

      {tips && tips.length > 0 && (
        <div className={styles.tipsSection}>
          <h3>
            <FaLightbulb className={styles.sectionIcon} />
            Personalized Tips
          </h3>
          <ul className={styles.tipsList}>
            {tips.map((tip, index) => (
              <li key={index} className={styles.tipItem}>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.aiAnalysis && (
        <div className={styles.aiSection}>
          <h3>AI Insights</h3>
          {result.aiAnalysis.insights && result.aiAnalysis.insights.length > 0 && (
            <div className={styles.aiInsights}>
              <h4>Key Insights:</h4>
              <ul>
                {result.aiAnalysis.insights.map((insight, index) => (
                  <li key={index}>{insight}</li>
                ))}
              </ul>
            </div>
          )}
          
          {result.aiAnalysis.strengths && result.aiAnalysis.strengths.length > 0 && (
            <div className={styles.aiStrengths}>
              <h4>Your Strengths:</h4>
              <ul>
                {result.aiAnalysis.strengths.map((strength, index) => (
                  <li key={index}>{strength}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className={styles.actionButtons}>
        <button 
          className={styles.secondaryButton}
          onClick={onViewHistory}
        >
          <FaCalendarAlt />
          View History
        </button>
        <button 
          className={styles.primaryButton}
          onClick={onReturnHome}
        >
          Done
        </button>
      </div>

      <div className={styles.reminderText}>
        <p>Remember: You can take the daily quiz once per day. Come back tomorrow for your next check-in!</p>
      </div>
    </div>
  );
};

export default ResultCard;
