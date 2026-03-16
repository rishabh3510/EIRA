'use client';
import { useState, useEffect } from 'react';
import Navbar from '../Navbar/page';
import ChatRoom from './ChatRoom';
import styles from './Peer.module.css';
import { FaUsers, FaComments, FaHeart, FaClock, FaUserCircle, FaCommentDots, FaEye, FaCheckCircle, FaPlus, FaTimes } from 'react-icons/fa';

export default function PeerGroups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [user, setUser] = useState(null);
  const [joinLoading, setJoinLoading] = useState({});
  const [activeChatRoom, setActiveChatRoom] = useState(null);

  // Form state for creating group
  const [newGroup, setNewGroup] = useState({
    name: '',
    description: '',
    category: 'anxiety'
  });

  const categories = [
    { value: 'all', label: 'All Groups' },
    { value: 'anxiety', label: 'Anxiety' },
    { value: 'academic', label: 'Academics' },
    { value: 'general', label: 'Wellness' },
    { value: 'depression', label: 'Depression' }
  ];

  // Check if user is logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  // Fetch groups from backend
  const fetchGroups = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('Please login to view groups');
        setLoading(false);
        return;
      }

      const url = selectedCategory === 'all' 
        ? 'http://localhost:5000/api/groups'
        : `http://localhost:5000/api/groups?category=${selectedCategory}`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok) {
        setGroups(data.data || []);
        setError('');
      } else {
        setError(data.message || 'Failed to fetch groups');
      }
    } catch (err) {
      setError('Something went wrong while fetching groups');
      console.error('Fetch groups error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Create new group
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    
    if (!newGroup.name.trim()) {
      alert('Group name is required');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/groups', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newGroup)
      });

      const data = await response.json();

      if (response.ok) {
        alert('Group created successfully!');
        setShowCreateModal(false);
        setNewGroup({ name: '', description: '', category: 'anxiety' });
        fetchGroups(); // Refresh groups list
      } else {
        alert(data.message || 'Failed to create group');
      }
    } catch (err) {
      alert('Something went wrong while creating group');
      console.error('Create group error:', err);
    }
  };

  // Join group
  const handleJoinGroup = async (groupId) => {
    try {
      setJoinLoading(prev => ({ ...prev, [groupId]: true }));
      const token = localStorage.getItem('token');
      
      const response = await fetch(`http://localhost:5000/api/groups/${groupId}/join`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok) {
        alert('Successfully joined the group!');
        fetchGroups(); // Refresh to update member count
      } else {
        alert(data.message || 'Failed to join group');
      }
    } catch (err) {
      alert('Something went wrong while joining group');
      console.error('Join group error:', err);
    } finally {
      setJoinLoading(prev => ({ ...prev, [groupId]: false }));
    }
  };

  // Check if user is member of a group
  const isUserMember = (group) => {
    if (!user || !group.members) return false;
    return group.members.some(member => {
      const memberId = member.user?._id || member.user;
      const userId = user._id || user.id;
      return memberId === userId && member.isActive !== false;
    });
  };

  // Format time ago
  const timeAgo = (date) => {
    const now = new Date();
    const past = new Date(date);
    const diffInHours = Math.floor((now - past) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} days ago`;
  };

  useEffect(() => {
    fetchGroups();
  }, [selectedCategory]);

  return (
    <>
    <Navbar/>
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Peer <span>Groups</span></h1>
        <p className={styles.subtitle}>You are not alone in this. Connect with someone who understands your pain and share experience.</p>
      </div>

      {/* Stats */}
      <div className={styles.stats}>
        <div className={styles.statBox}>
          <img src="/group1.png" alt="group" />
          <h3>5,917</h3>
          <p>Active Members</p>
        </div>
        <div className={styles.statBox}>
          <img src="/image15.png" alt="" />
          <h3>12,739</h3>
          <p>Support Posts</p>
        </div>
        <div className={styles.statBox}>
        <img src="/image23.png" alt="" />
          <h3>98.2%</h3>
          <p>Positive Feedback</p>
        </div>
        <div className={styles.statBox}>
            <img src="/image24.png" alt="" />
          <h3>24/7</h3>
          <p>Moderation</p>
        </div>
      </div>

      {/* Main Content */}
      <div className={styles.main}>
        {/* Left Section - Groups */}
        <div className={styles.groupsSection}>
          <div className={styles.groupsHeader}>
            <h2>Support groups</h2>
            <button 
              className={styles.createBtn}
              onClick={() => setShowCreateModal(true)}
              disabled={!user}
            >
              <FaPlus /> Create Groups
            </button>
          </div>

          {/* Tabs */}
          <div className={styles.tabs}>
            {categories.map((category, i) => (
              <button 
                key={category.value} 
                className={`${styles.tabBtn} ${selectedCategory === category.value ? styles.activeTab : ''}`}
                onClick={() => setSelectedCategory(category.value)}
              >
                {category.label}
              </button>
            ))}
          </div>

          {/* Loading and Error States */}
          {loading && (
            <div className={styles.loading}>
              <p>Loading groups...</p>
            </div>
          )}

          {error && (
            <div className={styles.error}>
              <p>{error}</p>
              {!user && (
                <p>
                  <a href="/components/Login" style={{color: '#007bff'}}>Login here</a> to view and join groups
                </p>
              )}
            </div>
          )}

          {/* Group Cards */}
          {!loading && !error && groups.length === 0 && (
            <div className={styles.noGroups}>
              <p>No groups found. Be the first to create one!</p>
            </div>
          )}

          {!loading && !error && groups.map((group) => (
            <div key={group._id} className={styles.groupCard}>
              <div className={styles.cardTop}>
                <h3>
                  {group.name} 
                  <span className={`${styles.tag} ${styles[group.category]}`}>
                    {group.category.charAt(0).toUpperCase() + group.category.slice(1)}
                  </span>
                </h3>
                <p>{group.description || 'No description available'}</p>
              </div>
              <div className={styles.cardBottom}>
                <p style={{display:'flex',alignItems:'center',gap:'10px'}}>
                  <img src="/group1.png" alt="group" style={{width:'20px'}} /> 
                  {group.memberCount || group.members?.length || 0} members
                </p>
                <p style={{display:'flex',alignItems:'center',gap:'10px'}}>
                  <img src="/image15.png" alt="" style={{width:'20px'}} /> 
                  {group.statistics?.totalMessages || 0} posts
                </p>
                <p style={{display:'flex',alignItems:'center',gap:'10px'}}>
                  <img src="/image30.png" alt="" style={{width:'20px'}} /> 
                  {timeAgo(group.statistics?.lastActivity || group.createdAt)}
                </p>
                {user ? (
                  isUserMember(group) ? (
                    <div className={styles.memberActions}>
                      <button className={`${styles.joinBtn} ${styles.joined}`} disabled>
                        <FaCheckCircle /> Joined
                      </button>
                      <button 
                        className={styles.chatBtn}
                        onClick={() => setActiveChatRoom({ id: group._id, name: group.name })}
                      >
                        <FaComments /> Chat
                      </button>
                    </div>
                  ) : (
                    <button 
                      className={styles.joinBtn}
                      onClick={() => handleJoinGroup(group._id)}
                      disabled={joinLoading[group._id]}
                    >
                      {joinLoading[group._id] ? 'Joining...' : 'Join Group'}
                    </button>
                  )
                ) : (
                  <button className={styles.joinBtn} disabled>
                    Login to Join
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Right Section */}
        <div className={styles.rightSection}>
          {/* Recent Posts */}
          <div className={styles.recentPosts}>
            <h2>Recent Posts</h2>
            <div className={styles.postItem}>
              <h4>How I manage exam anxiety</h4>
              <p>Anonymous Student • Anxiety Support Circle</p>
              <div className={styles.postStats}>
                <FaCommentDots /> 23 <FaEye /> 45
              </div>
            </div>
            <div className={styles.postItem}>
              <h4>Finding balance in final year</h4>
              <p>Senior Student • College Life Balance</p>
              <div className={styles.postStats}>
                <FaCommentDots /> 18 <FaEye /> 32
              </div>
            </div>
            <div className={styles.postItem}>
              <h4>Morning meditation routine</h4>
              <p>Wellness Advocate • Mindfulness & Meditation</p>
              <div className={styles.postStats}>
                <FaCommentDots /> 10 <FaEye /> 20
              </div>
            </div>
          </div>

          {/* Community Guidelines */}
          <div className={styles.guidelines}>
            <h2>Community Guidelines</h2>
            <ul>
              <li>Be respectful and supportive to all members</li>
              <li>Maintain anonymity and privacy</li>
              <li>No medical advice – seek professional help</li>
              <li>Report inappropriate content immediately</li>
            </ul>
          </div>

          {/* Crisis Support */}
          <div className={styles.crisis}>
            <h2>Need Immediate Help?</h2>
            <p>If you are in crisis, don’t wait. Get immediate professional support.</p>
            <button className={styles.crisisBtn}>Crisis Support</button>
          </div>
        </div>
      </div>

      {/* Create Group Modal */}
      {showCreateModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>Create New Group</h3>
              <button 
                className={styles.closeBtn}
                onClick={() => setShowCreateModal(false)}
              >
                <FaTimes />
              </button>
            </div>
            <form onSubmit={handleCreateGroup} className={styles.modalForm}>
              <div className={styles.inputGroup}>
                <label>Group Name *</label>
                <input
                  type="text"
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({...newGroup, name: e.target.value})}
                  placeholder="Enter group name"
                  required
                  maxLength={50}
                />
              </div>
              <div className={styles.inputGroup}>
                <label>Description</label>
                <textarea
                  value={newGroup.description}
                  onChange={(e) => setNewGroup({...newGroup, description: e.target.value})}
                  placeholder="Describe your group's purpose"
                  rows={4}
                  maxLength={500}
                />
              </div>
              <div className={styles.inputGroup}>
                <label>Category *</label>
                <select
                  value={newGroup.category}
                  onChange={(e) => setNewGroup({...newGroup, category: e.target.value})}
                  required
                >
                  <option value="anxiety">Anxiety Support</option>
                  <option value="depression">Depression Support</option>
                  <option value="academic">Academic Support</option>
                  <option value="stress">Stress Management</option>
                  <option value="general">General Support</option>
                  <option value="relationships">Relationships</option>
                </select>
              </div>
              <div className={styles.modalActions}>
                <button 
                  type="button" 
                  className={styles.cancelBtn}
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.createBtn}>
                  Create Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Chat Room */}
      {activeChatRoom && (
        <ChatRoom
          groupId={activeChatRoom.id}
          groupName={activeChatRoom.name}
          onClose={() => setActiveChatRoom(null)}
        />
      )}
    </div>
    </>
  );
}
