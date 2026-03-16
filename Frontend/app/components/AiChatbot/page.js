"use client";
import styles from "./Ai.module.css";
import { useState, useRef, useEffect } from "react";
import { FaPaperclip, FaLink, FaMicrophone, FaPaperPlane } from "react-icons/fa";
import Navbar from "../Navbar/page";

export default function Home() {
  const [showLanguages, setShowLanguages] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const messagesEndRef = useRef(null);
  
  const languages = [
    "Hindi",
    "English",
    "Kashmiri",
    "Urdu",
    "Bengali",
    "Tamil",
    "Telugu",
    "Marathi",
    "Gujarati",
    "Punjabi",
    "more...",
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      sender: "user",
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      // Get auth token from localStorage (assuming user is logged in)
      const token = localStorage.getItem('token');
      
      const response = await fetch('http://localhost:5000/api/chatbot/test-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: inputMessage,
          language: selectedLanguage
        })
      });

      const data = await response.json();

      if (data.success) {
        const botMessage = {
          id: Date.now() + 1,
          text: data.reply || data.data.message,
          sender: "bot",
          timestamp: new Date().toISOString(),
          riskLevel: data.data?.riskLevel,
          resources: data.data?.resources
        };
        setMessages(prev => [...prev, botMessage]);
      } else {
        throw new Error(data.message || 'Failed to get response');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        id: Date.now() + 1,
        text: "I'm sorry, I'm having trouble connecting right now. Please try again later.",
        sender: "bot",
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const selectLanguage = (lang) => {
    setSelectedLanguage(lang);
    setShowLanguages(false);
  };

  return (
    <>
    <Navbar/>
    <div className={styles.container}>
      <div className={styles.main}>
        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarLogo}>EIRA</div>
          <div className={styles.sidebarSection}>
            <p className={styles.sidebarItem}>🔍 Search Chats</p>
            <p className={styles.sidebarItem}>📚 Library</p>
          </div>

          <hr className={styles.divider} />

          <div className={styles.chats}>
            <h4>Chats</h4>
            <ul>
              <li>What is Music Therapy?</li>
              <li>What are Mental health yoga poses?</li>
              <li>How can I cure myself at home..</li>
              <li>How can I manage my anxiety right now?</li>
              <li>I'm having trouble sleeping. Any advice?</li>
              <li>I feel lonely. Can you talk with me?</li>
            </ul>
          </div>
        </aside>

        {/* Chat Area */}
        <section className={styles.chatArea}>
          <div className={styles.languageSelect}>
            <span>Choose your Language</span>
            <div
              className={styles.customSelect}
              onClick={() => setShowLanguages(!showLanguages)}
            >
              <div className={styles.selectHeader}>{selectedLanguage} ▾</div>
              {showLanguages && (
                <ul className={styles.dropdown}>
                  {languages.map((lang, index) => (
                    <li key={index} onClick={() => selectLanguage(lang)}>{lang}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {messages.length === 0 ? (
            <>
              <h1 className={styles.welcome}>Welcome to</h1>
              <h1 className={styles.logoText}>
                🌿 <span className={styles.brand}>EIRA</span> Chatbot
              </h1>
            </>
          ) : (
            <div className={styles.messagesContainer}>
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`${styles.message} ${message.sender === 'user' ? styles.userMessage : styles.botMessage}`}
                >
                  <div className={styles.messageContent}>
                    <p>{message.text}</p>
                    {message.resources && message.resources.length > 0 && (
                      <div className={styles.resources}>
                        <h4>Helpful Resources:</h4>
                        {message.resources.map((resource, index) => (
                          <div key={index} className={styles.resource}>
                            <strong>{resource.name}</strong>: {resource.contact}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className={styles.timestamp}>
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
              {isLoading && (
                <div className={`${styles.message} ${styles.botMessage}`}>
                  <div className={styles.messageContent}>
                    <p className={styles.typing}>EIRA is typing...</p>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Chat Input Box */}
          <div className={styles.chatBox}>
            <input
              type="text"
              placeholder="Ask your query...."
              className={styles.input}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
            />
            <div className={styles.chatActions}>
              <button className={styles.attach}>
                <FaPaperclip /> Attach files
              </button>
              <button className={styles.resource}>
                <FaLink /> Resource links
              </button>
              <button 
                className={styles.sendButton}
                onClick={sendMessage}
                disabled={isLoading || !inputMessage.trim()}
              >
                <FaPaperPlane />
              </button>
            </div>
            <button className={styles.mic}>
              <FaMicrophone />
            </button>
          </div>
        </section>
      </div>
    </div>
    </>
  );
}
