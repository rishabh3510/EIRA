// Email validation
const validateEmail = (email) => {
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
};

// Password validation
const validatePassword = (password) => {
  return password && password.length >= 6;
};

// Phone number validation
const validatePhone = (phone) => {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
  return phoneRegex.test(phone);
};

// Name validation
const validateName = (name) => {
  return name && name.trim().length >= 2 && name.trim().length <= 50;
};

// URL validation
const validateURL = (url) => {
  try {
    new URL(url);
    return true;
  } catch (error) {
    return false;
  }
};

// Date validation
const validateDate = (dateString) => {
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
};

// Age validation (must be between 13 and 120)
const validateAge = (birthDate) => {
  const today = new Date();
  const birth = new Date(birthDate);
  const age = Math.floor((today - birth) / (365.25 * 24 * 60 * 60 * 1000));
  return age >= 13 && age <= 120;
};

// Sanitize input to prevent XSS
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/[<>]/g, '') // Remove < and >
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
};

// Validate mood rating (1-10)
const validateMoodRating = (mood) => {
  const moodNum = parseInt(mood);
  return !isNaN(moodNum) && moodNum >= 1 && moodNum <= 10;
};

// Validate quiz score
const validateQuizScore = (score, maxScore) => {
  const scoreNum = parseInt(score);
  return !isNaN(scoreNum) && scoreNum >= 0 && scoreNum <= maxScore;
};

// Validate file type for uploads
const validateFileType = (mimetype, allowedTypes) => {
  return allowedTypes.includes(mimetype);
};

// Validate file size
const validateFileSize = (size, maxSize) => {
  return size <= maxSize;
};

// Common validation patterns
const VALIDATION_PATTERNS = {
  email: /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
  phone: /^[\+]?[1-9][\d]{0,15}$/,
  alphanumeric: /^[a-zA-Z0-9]+$/,
  alphanumericWithSpaces: /^[a-zA-Z0-9\s]+$/,
  noSpecialChars: /^[a-zA-Z0-9\s\-_\.]+$/
};

// Validate against pattern
const validatePattern = (value, pattern) => {
  if (typeof pattern === 'string') {
    pattern = VALIDATION_PATTERNS[pattern];
  }
  return pattern.test(value);
};

// Comprehensive input validation
const validateInput = (data, rules) => {
  const errors = {};
  
  for (const field in rules) {
    const rule = rules[field];
    const value = data[field];
    
    // Required field check
    if (rule.required && (!value || value.toString().trim() === '')) {
      errors[field] = `${field} is required`;
      continue;
    }
    
    // Skip validation if field is not required and empty
    if (!rule.required && (!value || value.toString().trim() === '')) {
      continue;
    }
    
    // Type validation
    if (rule.type && typeof value !== rule.type) {
      errors[field] = `${field} must be of type ${rule.type}`;
      continue;
    }
    
    // Length validation
    if (rule.minLength && value.toString().length < rule.minLength) {
      errors[field] = `${field} must be at least ${rule.minLength} characters long`;
      continue;
    }
    
    if (rule.maxLength && value.toString().length > rule.maxLength) {
      errors[field] = `${field} cannot be more than ${rule.maxLength} characters long`;
      continue;
    }
    
    // Min/Max value validation
    if (rule.min !== undefined && parseFloat(value) < rule.min) {
      errors[field] = `${field} must be at least ${rule.min}`;
      continue;
    }
    
    if (rule.max !== undefined && parseFloat(value) > rule.max) {
      errors[field] = `${field} cannot be more than ${rule.max}`;
      continue;
    }
    
    // Pattern validation
    if (rule.pattern && !validatePattern(value, rule.pattern)) {
      errors[field] = rule.message || `${field} format is invalid`;
      continue;
    }
    
    // Custom validation function
    if (rule.validate && typeof rule.validate === 'function') {
      const customResult = rule.validate(value);
      if (customResult !== true) {
        errors[field] = customResult || `${field} is invalid`;
        continue;
      }
    }
    
    // Enum validation
    if (rule.enum && !rule.enum.includes(value)) {
      errors[field] = `${field} must be one of: ${rule.enum.join(', ')}`;
      continue;
    }
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

module.exports = {
  validateEmail,
  validatePassword,
  validatePhone,
  validateName,
  validateURL,
  validateDate,
  validateAge,
  validateMoodRating,
  validateQuizScore,
  validateFileType,
  validateFileSize,
  validatePattern,
  validateInput,
  sanitizeInput,
  VALIDATION_PATTERNS
};
