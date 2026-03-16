'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './Login.module.css';
import { FcGoogle } from 'react-icons/fc';
import Link from 'next/link';
import Navbar from '../Navbar/page';
import { useAuth } from '../../contexts/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  // Load saved credentials on component mount
  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    const savedPassword = localStorage.getItem('rememberedPassword');
    
    if (savedEmail && savedPassword) {
      setEmail(savedEmail);
      setPassword(savedPassword);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email || !password) {
      alert('Please fill in all fields');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Handle Remember Me functionality
        if (rememberMe) {
          localStorage.setItem('rememberedEmail', email);
          localStorage.setItem('rememberedPassword', password);
        } else {
          localStorage.removeItem('rememberedEmail');
          localStorage.removeItem('rememberedPassword');
        }

        // Use AuthContext login function
        login(data.user, data.token);
        
        alert('Login successful!');
        console.log('User data:', data.user);
        
        // Redirect to home page using Next.js router
        router.push('/');
      } else {
        alert(data.message || 'Login failed!');
      }
    } catch (error) {
      alert('Something went wrong!');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <Navbar/>
    <div className={styles.container}>
      <div className={styles.card}>
        <h2 className={styles.title}>Welcome to EIRA</h2>
        <p className={styles.subtitle}>
          Sign in to continue your mental wellness journey
        </p>

        <h3 className={styles.formTitle}>Login</h3>
        <p className={styles.formSubtitle}>
          Enter your <strong>credentials</strong> to access your account
        </p>

        <div className={styles.socialButtons}>
          <button className={styles.google}>
            <FcGoogle size={20} />
            Google
          </button>
          <button className={styles.other}>Others</button>
        </div>

        <div className={styles.divider}>
          <span>OR CONTINUE WITH EMAIL</span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.inputGroup}>
            <label>Email Address<span>*</span></label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label>Password<span>*</span></label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className={styles.options}>
            <label className={styles.remember}>
              <input 
                type="checkbox" 
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              /> 
              remember me
            </label>
            <Link href="#" className={styles.forgot}>
              forgot password?
            </Link>
          </div>

          <button type="submit" className={styles.loginButton} disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className={styles.signupText}>
          Don’t have an account?{' '}
          <Link href="/components/Signup" className={styles.signupLink}>
            SIGN UP
          </Link>
        </p>
      </div>
    </div>
    </>
  );
}
