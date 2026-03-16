"use client";
import { useState, useEffect } from "react";
import styles from "./Profile.module.css";
import Navbar from "../Navbar/page";

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get user data from localStorage
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    // Fetch fresh user profile and stats
    if (token) {
      fetchUserProfile(token);
      fetchUserStats(token);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUserProfile = async (token) => {
    try {
      const response = await fetch('http://localhost:5000/api/users/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setUser(data.data);
        localStorage.setItem('user', JSON.stringify(data.data));
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const fetchUserStats = async (token) => {
    try {
      const response = await fetch('http://localhost:5000/api/users/stats', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/components/Login';
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className={styles.page}>
          <div className={styles.loading}>Loading your profile...</div>
        </div>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Navbar />
        <div className={styles.page}>
          <div className={styles.error}>
            <h2>Please log in to view your profile</h2>
            <button onClick={() => window.location.href = '/components/Login'}>
              Go to Login
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
    <Navbar />
    <div className={styles.page}>
    <section className={styles.profilePage}>
      {/* Header Section */}
      <div className={styles.header}>
        <div className={styles.userInfo}>
          <div className={styles.avatar}>
            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <h2>{user.name || 'User'}</h2>
            <p>Email: {user.email}</p>
            <p>Phone: {user.phone || 'Not provided'}</p>
            <p>Member since: {new Date(user.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
        <button className={styles.editBtn}>Edit Profile</button>
      </div>

      {/* Stats Section */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <h4>Journal Entries</h4>
          <p>{stats?.overview?.journalEntries || 0}</p>
        </div>
        <div className={styles.statCard}>
          <h4>Quizzes Completed</h4>
          <p>{stats?.overview?.quizzesCompleted || 0}</p>
        </div>
        <div className={styles.statCard}>
          <h4>Groups Joined</h4>
          <p>{stats?.overview?.groupsJoined || 0}</p>
        </div>
        <div className={styles.statCard}>
          <h4>Login Streak</h4>
          <p>{stats?.overview?.loginStreak || 0}</p>
        </div>
      </div>

      {/* Level Progress */}
      <div className={styles.progressSection}>
        <h3>Level Progress</h3>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: "70%" }}></div>
        </div>
        <p>70% to next level</p>
      </div>

      {/* Achievements */}
      <div className={styles.achievements}>
        <h3>Achievements</h3>
        <div className={styles.achievementGrid}>
          <div className={styles.achievementCard}>
            <h4>Focus Guru</h4>
            <p>Completed 5 Mindfulness Sessions</p>
          </div>
          <div className={styles.achievementCard}>
            <h4>Well-being Warrior</h4>
            <p>Maintained a 7-day streak</p>
          </div>
          <div className={styles.achievementCard}>
            <h4>Expression Star</h4>
            <p>Wrote 10 journal entries</p>
          </div>
          <div className={styles.achievementCard}>
            <h4>Routine Keeper</h4>
            <p>Checked in daily for a week</p>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className={styles.activitySection}>
        <h3>Recent Activity</h3>
        <ul>
          <li>🧘 Completed a Mindfulness session</li>
          <li>📓 Wrote in Journal - “Gratitude”</li>
          <li>😊 Logged Mood - “Calm”</li>
          <li>🎮 Played Wellness Game - “Focus Quest”</li>
        </ul>
      </div>

      {/* Settings */}
      <div className={styles.settingsSection}>
        <h3>Settings</h3>
        <div className={styles.settingCard}>
          <h4>Notification Preferences</h4>
          <p>Manage reminders and alerts</p>
        </div>
        <div className={styles.settingCard}>
          <h4>Privacy Control</h4>
          <p>Customize data visibility</p>
        </div>
        <button className={styles.logoutBtn} onClick={handleLogout}>Log out</button>
      </div>
    </section>
    </div>
    </>
  );
}
