'use client';
import { useState } from 'react';
import styles from './Signup.module.css';
import { FcGoogle } from 'react-icons/fc';
import Navbar from '../Navbar/page';
import { useAuth } from '../../contexts/AuthContext';

export default function SignupPage() {
  const { login } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    agree: false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic Frontend Validation
    if (form.password !== form.confirmPassword) {
      alert('Passwords do not match!');
      return;
    }
    if (!form.agree) {
      alert('You must agree to terms and conditions!');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Use AuthContext login function
        if (data.token) {
          login(data.user, data.token);
        }
        
        alert('Signup successful!');
        console.log('User data:', data.user);
        
        // Redirect to home page to show updated navbar
        window.location.href = '/';
      } else {
        alert(data.message || 'Signup failed!');
      }
    } catch (error) {
      alert('Something went wrong!');
      console.error(error);
    }
  };

  return (
    <>
      <Navbar />
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <h1>Welcome to EIRA</h1>
          <p>your mental wellness journey starts here</p>
        </div>

        {/* Signup Card */}
        <div className={styles.card}>
          <h2>Sign up</h2>
          <p>Enter your credentials to access your account</p>

          {/* Social Buttons */}
          <div className={styles.socialButtons}>
            <button className={styles.googleBtn}>
              <FcGoogle className={styles.googleIcon} /> Google
            </button>
            <button className={styles.otherBtn}>Others</button>
          </div>

          <div className={styles.divider}>
            <span>OR CONTINUE WITH EMAIL</span>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className={styles.form}>
            <label>Full Name*</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />

            <label>Email Address*</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />

            <label>Password*</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
            />

            <input
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Confirm your password"
              required
            />

            <label>Phone No.*</label>
            <input
              type="text"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter your Phone No."
              required
            />

            {/* Checkbox */}
            <div className={styles.checkboxContainer}>
              <input
                type="checkbox"
                name="agree"
                checked={form.agree}
                onChange={handleChange}
                required
              />
              <span>
                I agree all <a href="#">terms and conditions</a>
              </span>
            </div>

            <button type="submit" className={styles.nextBtn}>
              Next
            </button>
          </form>

          <p className={styles.loginLink}>
            Already have an account? <a href="/components/Login">Login</a>
          </p>
        </div>
      </div>
    </>
  );
}

