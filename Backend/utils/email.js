const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Send email function
const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: `EIRA Support <${process.env.EMAIL_USER}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    return info;
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

// Email templates
const emailTemplates = {
  welcome: (name, verificationUrl) => ({
    subject: 'Welcome to EIRA - Verify Your Email',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8fafc; padding: 20px;">
        <div style="background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #4CAF50; margin: 0; font-size: 28px;">🌿 EIRA</h1>
            <p style="color: #666; margin: 5px 0 0 0;">Your Mental Health Support Companion</p>
          </div>
          
          <h2 style="color: #333; margin-bottom: 20px;">Welcome, ${name}!</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
            Thank you for joining EIRA - your personal mental health support system. We're here to support you on your wellness journey.
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 30px;">
            To get started, please verify your email address by clicking the button below:
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="display: inline-block; padding: 15px 30px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
              Verify Email Address
            </a>
          </div>
          
          <p style="color: #777; font-size: 14px; margin-bottom: 20px;">
            If the button doesn't work, copy and paste this link into your browser:
          </p>
          <p style="word-break: break-all; color: #4CAF50; font-size: 14px; margin-bottom: 30px;">
            ${verificationUrl}
          </p>
          
          <div style="background-color: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #0369a1; margin: 0 0 10px 0; font-size: 16px;">What's Next?</h3>
            <ul style="color: #555; margin: 0; padding-left: 20px;">
              <li>Complete your profile setup</li>
              <li>Start journaling your thoughts and feelings</li>
              <li>Chat with our AI support assistant</li>
              <li>Join peer support groups</li>
              <li>Take wellness assessments</li>
            </ul>
          </div>
          
          <p style="color: #777; font-size: 14px; margin-top: 30px;">
            This verification link will expire in 24 hours. If you didn't create this account, please ignore this email.
          </p>
          
          <div style="border-top: 1px solid #eee; margin-top: 30px; padding-top: 20px; text-align: center;">
            <p style="color: #999; font-size: 12px; margin: 0;">
              © 2024 EIRA - Student Mental Health Support System
            </p>
          </div>
        </div>
      </div>
    `
  }),

  passwordReset: (name, resetUrl) => ({
    subject: 'EIRA - Password Reset Request',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8fafc; padding: 20px;">
        <div style="background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #4CAF50; margin: 0; font-size: 28px;">🌿 EIRA</h1>
          </div>
          
          <h2 style="color: #333; margin-bottom: 20px;">Password Reset Request</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
            Hi ${name},
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
            We received a request to reset your password for your EIRA account. If you made this request, click the button below to reset your password:
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="display: inline-block; padding: 15px 30px; background-color: #ef4444; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
              Reset Password
            </a>
          </div>
          
          <p style="color: #777; font-size: 14px; margin-bottom: 20px;">
            If the button doesn't work, copy and paste this link into your browser:
          </p>
          <p style="word-break: break-all; color: #ef4444; font-size: 14px; margin-bottom: 30px;">
            ${resetUrl}
          </p>
          
          <div style="background-color: #fef2f2; padding: 20px; border-radius: 8px; border-left: 4px solid #ef4444; margin: 20px 0;">
            <p style="color: #dc2626; margin: 0; font-weight: bold;">Security Notice:</p>
            <p style="color: #555; margin: 10px 0 0 0; font-size: 14px;">
              This password reset link will expire in 10 minutes for security reasons. If you didn't request this reset, please ignore this email and your password will remain unchanged.
            </p>
          </div>
          
          <div style="border-top: 1px solid #eee; margin-top: 30px; padding-top: 20px; text-align: center;">
            <p style="color: #999; font-size: 12px; margin: 0;">
              © 2024 EIRA - Student Mental Health Support System
            </p>
          </div>
        </div>
      </div>
    `
  }),

  emergencyAlert: (userName, userEmail, alertDetails) => ({
    subject: '🚨 URGENT: Mental Health Crisis Alert - EIRA',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #fef2f2; padding: 20px;">
        <div style="background-color: #ffffff; padding: 30px; border-radius: 10px; border: 2px solid #ef4444;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #ef4444; margin: 0; font-size: 24px;">🚨 CRISIS ALERT</h1>
            <p style="color: #dc2626; margin: 5px 0 0 0; font-weight: bold;">IMMEDIATE ATTENTION REQUIRED</p>
          </div>
          
          <div style="background-color: #fef2f2; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #dc2626; margin: 0 0 15px 0;">Alert Details:</h3>
            <p style="margin: 5px 0;"><strong>User:</strong> ${userName}</p>
            <p style="margin: 5px 0;"><strong>Email:</strong> ${userEmail}</p>
            <p style="margin: 5px 0;"><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            <p style="margin: 15px 0 5px 0;"><strong>Alert Reason:</strong></p>
            <p style="margin: 5px 0; color: #555;">${alertDetails}</p>
          </div>
          
          <div style="background-color: #fff7ed; padding: 20px; border-radius: 8px; border-left: 4px solid #f59e0b;">
            <h4 style="color: #d97706; margin: 0 0 10px 0;">Recommended Actions:</h4>
            <ul style="color: #555; margin: 0; padding-left: 20px;">
              <li>Contact the user immediately</li>
              <li>Assess the situation and provide appropriate support</li>
              <li>Consider involving emergency services if necessary</li>
              <li>Document the intervention in the user's file</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <p style="color: #dc2626; font-weight: bold; margin: 0;">
              This is an automated alert from the EIRA system.
            </p>
          </div>
        </div>
      </div>
    `
  }),

  appointmentReminder: (userName, appointmentDetails) => ({
    subject: 'EIRA - Appointment Reminder',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8fafc; padding: 20px;">
        <div style="background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #4CAF50; margin: 0; font-size: 28px;">🌿 EIRA</h1>
          </div>
          
          <h2 style="color: #333; margin-bottom: 20px;">Appointment Reminder</h2>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
            Hi ${userName},
          </p>
          
          <p style="color: #555; line-height: 1.6; margin-bottom: 30px;">
            This is a friendly reminder about your upcoming appointment:
          </p>
          
          <div style="background-color: #f0f9ff; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6; margin: 20px 0;">
            <h3 style="color: #1d4ed8; margin: 0 0 15px 0;">Appointment Details:</h3>
            <p style="margin: 5px 0;"><strong>Date:</strong> ${appointmentDetails.date}</p>
            <p style="margin: 5px 0;"><strong>Time:</strong> ${appointmentDetails.time}</p>
            <p style="margin: 5px 0;"><strong>Counselor:</strong> ${appointmentDetails.counselor}</p>
            <p style="margin: 5px 0;"><strong>Type:</strong> ${appointmentDetails.type}</p>
            ${appointmentDetails.location ? `<p style="margin: 5px 0;"><strong>Location:</strong> ${appointmentDetails.location}</p>` : ''}
          </div>
          
          <p style="color: #555; line-height: 1.6; margin: 20px 0;">
            Please make sure to arrive a few minutes early. If you need to reschedule or cancel, please contact us as soon as possible.
          </p>
          
          <div style="border-top: 1px solid #eee; margin-top: 30px; padding-top: 20px; text-align: center;">
            <p style="color: #999; font-size: 12px; margin: 0;">
              © 2024 EIRA - Student Mental Health Support System
            </p>
          </div>
        </div>
      </div>
    `
  })
};

// Send welcome email
const sendWelcomeEmail = async (email, name, verificationUrl) => {
  const template = emailTemplates.welcome(name, verificationUrl);
  return await sendEmail({
    to: email,
    subject: template.subject,
    html: template.html
  });
};

// Send password reset email
const sendPasswordResetEmail = async (email, name, resetUrl) => {
  const template = emailTemplates.passwordReset(name, resetUrl);
  return await sendEmail({
    to: email,
    subject: template.subject,
    html: template.html
  });
};

// Send emergency alert email
const sendEmergencyAlert = async (counselorEmail, userName, userEmail, alertDetails) => {
  const template = emailTemplates.emergencyAlert(userName, userEmail, alertDetails);
  return await sendEmail({
    to: counselorEmail,
    subject: template.subject,
    html: template.html
  });
};

// Send appointment reminder
const sendAppointmentReminder = async (email, userName, appointmentDetails) => {
  const template = emailTemplates.appointmentReminder(userName, appointmentDetails);
  return await sendEmail({
    to: email,
    subject: template.subject,
    html: template.html
  });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendEmergencyAlert,
  sendAppointmentReminder,
  emailTemplates
};
