'use client';
import styles from './Navbar.module.css';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { useState } from 'react';

export default function Navbar() {
  const pathname = usePathname();
  const { user, logout, loading } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);

  const links = [
    { name: 'Home', path: '/' },
    { name: 'Services', path: '/services' },
    { name: 'Daily Quiz', path: '/daily-quiz' },
    { name: 'Support', path: '/components/Support' },
    { name: 'Journal', path: '/components/Journal' },
    { name: 'Campus', path: '/components/Campus' },
    { name: 'About us', path: '/about' },
  ];

  const handleLogout = () => {
    logout();
    setShowDropdown(false);
    // Redirect to home page after logout
    window.location.href = '/';
  };

  return (
    <nav className={styles.navbar}>
      {/* Logo Section */}
      <div className={styles.logoSection}>
        <Image src="/Ellipse13.png" alt="EIRA Logo" width={35} height={35} />
        <span className={styles.logoText}>EIRA</span>
      </div>

      {/* Navigation Links */}
      <ul className={styles.navLinks}>
        {links.map((link) => (
          <li key={link.path}>
            <Link
              href={link.path}
              className={`${styles.navItem} ${
                (pathname === link.path || (pathname.startsWith('/wellness') && link.path === '/services'))
                  ? styles.active
                  : ''
              }`}
            >
              {link.name}
              {(pathname === link.path || (pathname.startsWith('/wellness') && link.path === '/services')) && (
                <span className={styles.dot}></span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      {/* Buttons */}
      <div className={styles.buttons}>
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : user ? (
          <div className={styles.userSection}>
            <div 
              className={styles.userDropdown}
              onMouseEnter={() => setShowDropdown(true)}
              onMouseLeave={() => setShowDropdown(false)}
            >
              <button className={styles.userName}>
                {user.name || user.email} ▼
              </button>
              {showDropdown && (
                <div className={styles.dropdownMenu}>
                  <Link href="/components/Profile" className={styles.dropdownItem}>
                    👤 Profile
                  </Link>
                  <button onClick={handleLogout} className={styles.dropdownItem}>
                    🚪 Logout
                  </button>
                </div>
              )}
            </div>
            <Link href="/components/Quiz" className={styles.getStarted}>
              Get started
            </Link>
          </div>
        ) : (
          <>
            <Link href="/components/Login" className={styles.login}>
              LOGIN
            </Link>
            <Link href="/components/Quiz" className={styles.getStarted}>
              Get started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
