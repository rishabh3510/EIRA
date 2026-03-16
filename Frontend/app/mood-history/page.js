'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar/page';
import styles from './MoodHistory.module.css';
import { IoArrowBack, IoCalendarOutline, IoTrendingUp, IoTrendingDown } from 'react-icons/io5';
import { FaChartLine, FaCalendarAlt } from 'react-icons/fa';

export default function MoodHistoryPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  
  const [history, setHistory] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('30');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/components/Login');
      return;
    }
    
    fetchMoodHistory();
    fetchMoodAnalytics();
  }, [isAuthenticated, selectedPeriod]);

  const fetchMoodHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch(`http://localhost:5000/api/quiz/daily/history?days=${selectedPeriod}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch mood history');
      }

      setHistory(data.data.history);
    } catch (err) {
      console.error('Error fetching mood history:', err);
      setError(err.message);
    }
  };

  const fetchMoodAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch(`http://localhost:5000/api/quiz/daily/analytics?period=${selectedPeriod}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch analytics');
      }

      setAnalytics(data.data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const getMoodEmoji = (mood) => {
    switch (mood) {
      case 'Excellent': return '😊';
      case 'Good': return '🙂';
      case 'Neutral': return '😐';
      case 'Low': return '😔';
      case 'Concerning': return '😟';
      default: return '🙂';
    }
  };

  const getTrendIcon = () => {
    if (!analytics?.trends) return null;
    
    if (analytics.trends.improving) {
      return <IoTrendingUp className={styles.trendUp} />;
    } else if (analytics.trends.declining) {
      return <IoTrendingDown className={styles.trendDown} />;
    }
    return <FaChartLine className={styles.trendStable} />;
  };

  const getTrendText = () => {
    if (!analytics?.trends) return 'Stable';
    
    if (analytics.trends.improving) return 'Improving';
    if (analytics.trends.declining) return 'Needs attention';
    return 'Stable';
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className={styles.container}>
          <div className={styles.loadingContainer}>
            <div className={styles.spinner}></div>
            <p>Loading your mood history...</p>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Navbar />
        <div className={styles.container}>
          <div className={styles.errorContainer}>
            <h2>Error Loading History</h2>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>Try Again</button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.header}>
          <button 
            className={styles.backButton}
            onClick={() => router.push('/daily-quiz')}
          >
            <IoArrowBack />
          </button>
          
          <div className={styles.headerContent}>
            <h1 className={styles.title}>
              <FaCalendarAlt />
              Mood History
            </h1>
            <p className={styles.subtitle}>Track your emotional wellness journey</p>
          </div>
        </div>

        <div className={styles.periodSelector}>
          <label>View last:</label>
          <select 
            value={selectedPeriod} 
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className={styles.periodSelect}
          >
            <option value="7">7 days</option>
            <option value="14">14 days</option>
            <option value="30">30 days</option>
            <option value="60">60 days</option>
            <option value="90">90 days</option>
          </select>
        </div>

        {analytics && (
          <div className={styles.analyticsSection}>
            <h2>Your Wellness Overview</h2>
            <div className={styles.analyticsGrid}>
              <div className={styles.analyticsCard}>
                <div className={styles.analyticsIcon}>📊</div>
                <div className={styles.analyticsContent}>
                  <h3>Average Score</h3>
                  <p className={styles.analyticsValue}>
                    {analytics.averageScore?.toFixed(1) || 'N/A'}/24
                  </p>
                </div>
              </div>
              
              <div className={styles.analyticsCard}>
                <div className={styles.analyticsIcon}>📈</div>
                <div className={styles.analyticsContent}>
                  <h3>Trend</h3>
                  <p className={styles.analyticsValue}>
                    {getTrendIcon()}
                    {getTrendText()}
                  </p>
                </div>
              </div>
              
              <div className={styles.analyticsCard}>
                <div className={styles.analyticsIcon}>📅</div>
                <div className={styles.analyticsContent}>
                  <h3>Check-ins</h3>
                  <p className={styles.analyticsValue}>
                    {analytics.totalEntries} days
                  </p>
                </div>
              </div>
            </div>

            {analytics.moodFrequency && (
              <div className={styles.moodDistribution}>
                <h3>Mood Distribution</h3>
                <div className={styles.moodBars}>
                  {Object.entries(analytics.moodFrequency).map(([mood, count]) => (
                    <div key={mood} className={styles.moodBar}>
                      <span className={styles.moodLabel}>
                        {getMoodEmoji(mood)} {mood}
                      </span>
                      <div className={styles.barContainer}>
                        <div 
                          className={styles.barFill}
                          style={{ 
                            width: `${(count / analytics.totalEntries) * 100}%`,
                            backgroundColor: getMoodColor(mood)
                          }}
                        />
                      </div>
                      <span className={styles.moodCount}>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className={styles.historySection}>
          <h2>Recent Check-ins</h2>
          {history.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📝</div>
              <h3>No mood history yet</h3>
              <p>Start taking daily quizzes to track your mood over time!</p>
              <button 
                className={styles.startButton}
                onClick={() => router.push('/daily-quiz')}
              >
                Take Today's Quiz
              </button>
            </div>
          ) : (
            <div className={styles.historyList}>
              {history.map((entry, index) => (
                <div key={index} className={styles.historyItem}>
                  <div className={styles.historyDate}>
                    <IoCalendarOutline />
                    {formatDate(entry.quizDate)}
                  </div>
                  
                  <div className={styles.historyMood}>
                    <span 
                      className={styles.moodIndicator}
                      style={{ backgroundColor: entry.moodResult.color }}
                    >
                      {getMoodEmoji(entry.moodResult.mood)}
                    </span>
                    <div className={styles.moodDetails}>
                      <h4>{entry.moodResult.mood}</h4>
                      <p>{entry.moodResult.description}</p>
                    </div>
                  </div>
                  
                  <div className={styles.historyScore}>
                    <span className={styles.scoreValue}>
                      {Math.round((entry.totalScore / 24) * 100)}%
                    </span>
                    <span className={styles.scoreLabel}>Wellness</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.actionSection}>
          <button 
            className={styles.primaryButton}
            onClick={() => router.push('/daily-quiz')}
          >
            Take Today's Quiz
          </button>
          <button 
            className={styles.secondaryButton}
            onClick={() => router.push('/')}
          >
            Back to Home
          </button>
        </div>
      </div>
    </>
  );
}

function getMoodColor(mood) {
  switch (mood) {
    case 'Excellent': return '#10B981';
    case 'Good': return '#3B82F6';
    case 'Neutral': return '#F59E0B';
    case 'Low': return '#EF4444';
    case 'Concerning': return '#DC2626';
    default: return '#6B7280';
  }
}
