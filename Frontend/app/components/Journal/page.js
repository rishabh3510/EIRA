"use client";
import React, { useState, useEffect } from "react";
import styles from "./Journal.module.css";
import Navbar from "../Navbar/page";
import { FiPlus, FiEdit, FiTrash2 } from "react-icons/fi";

export default function MyJournal() {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [entry, setEntry] = useState("");
  const [mood, setMood] = useState(5);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [journalEntries, setJournalEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [error, setError] = useState("");

  // API Base URL
  const API_BASE_URL = 'http://localhost:5000/api';

  // Get auth token from localStorage
  const getAuthToken = () => {
    return localStorage.getItem('token');
  };

  // API Headers with authentication
  const getAuthHeaders = () => {
    const token = getAuthToken();
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  };

  // Fetch journal entries from backend
  const fetchJournalEntries = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      
      if (!token) {
        setError("Please log in to view your journal entries");
        return;
      }

      const response = await fetch(`${API_BASE_URL}/journal`, {
        method: 'GET',
        headers: getAuthHeaders()
      });

      const data = await response.json();

      if (response.ok) {
        setJournalEntries(data.data || []);
        setError("");
      } else {
        setError(data.message || 'Failed to fetch journal entries');
      }
    } catch (error) {
      console.error('Error fetching journal entries:', error);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  // Create or update journal entry
  const saveJournalEntry = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      
      if (!token) {
        setError("Please log in to save journal entries");
        return;
      }

      if (!entry.trim()) {
        setError("Please write something in your journal entry");
        return;
      }

      const journalData = {
        title: title.trim() || undefined,
        content: entry.trim(),
        mood: parseInt(mood),
        tags: tags.length > 0 ? tags : undefined
      };

      const url = editingEntry 
        ? `${API_BASE_URL}/journal/${editingEntry._id}`
        : `${API_BASE_URL}/journal`;
      
      const method = editingEntry ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(journalData)
      });

      const data = await response.json();

      if (response.ok) {
        // Refresh journal entries
        await fetchJournalEntries();
        
        // Reset form
        setTitle("");
        setEntry("");
        setMood(5);
        setTags([]);
        setTagInput("");
        setEditingEntry(null);
        setShowForm(false);
        setError("");
        
        alert(editingEntry ? 'Journal entry updated successfully!' : 'Journal entry saved successfully!');
      } else {
        setError(data.message || 'Failed to save journal entry');
      }
    } catch (error) {
      console.error('Error saving journal entry:', error);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  // Delete journal entry
  const deleteJournalEntry = async (entryId) => {
    if (!confirm('Are you sure you want to delete this journal entry?')) {
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/journal/${entryId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });

      const data = await response.json();

      if (response.ok) {
        await fetchJournalEntries();
        alert('Journal entry deleted successfully!');
      } else {
        setError(data.message || 'Failed to delete journal entry');
      }
    } catch (error) {
      console.error('Error deleting journal entry:', error);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  // Edit journal entry
  const editJournalEntry = (entry) => {
    setEditingEntry(entry);
    setTitle(entry.title || "");
    setEntry(entry.content);
    setMood(entry.mood);
    setTags(entry.tags || []);
    setShowForm(true);
  };

  // Load journal entries on component mount
  useEffect(() => {
    fetchJournalEntries();
  }, []);

  const handleAddTag = (e) => {
    e.preventDefault();
    if (tagInput.trim()) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleNewEntry = () => {
    setEditingEntry(null);
    setTitle("");
    setEntry("");
    setMood(5);
    setTags([]);
    setTagInput("");
    setError("");
    setShowForm(true);
  };

  const handleCancel = () => {
    setEditingEntry(null);
    setTitle("");
    setEntry("");
    setMood(5);
    setTags([]);
    setTagInput("");
    setError("");
    setShowForm(false);
  };

  const handleRemoveTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };

  return (
    <>
      <Navbar />
      <div className={styles.container}>
        {/* ------- Journal Main Page ------- */}
        {!showForm && (
          <div className={styles.main}>
            <div className={styles.header}>
              <div className={styles.textSection}>
                <h1 className={styles.title}>
                  My <span>Journal</span>
                </h1>
                <p className={styles.subtitle}>
                  Reflect on your thoughts and emotions
                </p>
              </div>
              <button className={styles.newEntry} onClick={handleNewEntry} disabled={loading}>
                <FiPlus size={18} />
                <span>{loading ? 'Loading...' : 'New Entry'}</span>
              </button>
            </div>

            {/* Error Display */}
            {error && (
              <div className={styles.error}>
                <p>{error}</p>
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className={styles.loading}>
                <p>Loading your journal entries...</p>
              </div>
            )}

            {/* Journal Entries */}
            {!loading && journalEntries.length > 0 && (
              <div className={styles.entriesContainer}>
                {journalEntries.map((journalEntry) => (
                  <div key={journalEntry._id} className={styles.entryCard}>
                    <div className={styles.entryHeader}>
                      <div>
                        <h3 className={styles.entryTitle}>
                          {journalEntry.title || 'Untitled Entry'}
                        </h3>
                        <p className={styles.entryDate}>
                          {new Date(journalEntry.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      <div className={styles.entryActions}>
                        <button 
                          onClick={() => editJournalEntry(journalEntry)}
                          className={styles.editBtn}
                          title="Edit entry"
                        >
                          <FiEdit size={16} />
                        </button>
                        <button 
                          onClick={() => deleteJournalEntry(journalEntry._id)}
                          className={styles.deleteBtn}
                          title="Delete entry"
                        >
                          <FiTrash2 size={16} />
                        </button>
                      </div>
                    </div>
                    
                    <div className={styles.entryContent}>
                      <p>{journalEntry.content.substring(0, 200)}
                        {journalEntry.content.length > 200 && '...'}
                      </p>
                    </div>
                    
                    <div className={styles.entryFooter}>
                      <div className={styles.moodIndicator}>
                        Mood: {journalEntry.mood}/10
                      </div>
                      {journalEntry.tags && journalEntry.tags.length > 0 && (
                        <div className={styles.entryTags}>
                          {journalEntry.tags.map((tag, index) => (
                            <span key={index} className={styles.tag}>
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Empty State */}
            {!loading && journalEntries.length === 0 && !error && (
              <div className={styles.card}>
                <button
                  className={styles.entryButton}
                  onClick={handleNewEntry}
                >
                  Make your first entry
                </button>
                <p className={styles.text}>
                  What is on your mind? What are you thinking? How was your day?
                </p>
              </div>
            )}
          </div>
        )}

        {/* ------- Journal Form Page ------- */}
        {showForm && (
          <div className={styles.formContainer}>
            <h2 className={styles.formTitle}>
              📝 {editingEntry ? 'Edit Journal Entry' : 'New Journal Entry'}
            </h2>

            {/* Error Display */}
            {error && (
              <div className={styles.error}>
                <p>{error}</p>
              </div>
            )}

            {/* Title */}
            <input
              type="text"
              placeholder="Enter Title (Optional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={styles.input}
            />

            {/* Entry */}
            <textarea
              placeholder="What’s on your mind today? Write about your thoughts, feelings & experiences of the day."
              value={entry}
              onChange={(e) => setEntry(e.target.value)}
              className={styles.textarea}
            />

            {/* Mood */}
            <div className={styles.moodSection}>
              <label className={styles.moodLabel}>
                Mood Rating {mood}/10
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className={styles.slider}
              />
            </div>

            {/* Tags */}
            <form onSubmit={handleAddTag} className={styles.tagForm}>
              <input
                type="text"
                placeholder="Add tags (press enter)"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className={styles.inputTag}
              />
              <button type="submit" className={styles.addBtn}>
                ADD
              </button>
            </form>

            <div className={styles.tagsList}>
              {tags.map((tag, i) => (
                <span key={i} className={styles.tag}>
                  #{tag}
                  <button 
                    onClick={() => handleRemoveTag(i)}
                    className={styles.removeTag}
                    type="button"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            {/* Buttons */}
            <div className={styles.buttons}>
              <button 
                className={styles.saveBtn} 
                onClick={saveJournalEntry}
                disabled={loading}
              >
                {loading ? 'Saving...' : (editingEntry ? 'Update Entry' : 'Save Entry')}
              </button>
              <button 
                onClick={handleCancel} 
                className={styles.cancelBtn}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
