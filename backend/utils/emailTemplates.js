// ========================================
// FILE: backend/utils/emailTemplates.js
// ========================================

// Keep templates in one place so the controller stays clean.
const teacherWelcomeEmail = ({ name, email, password, schoolName = 'ZPP School Godamgaon' }) => {
  const loginUrl = process.env.CLIENT_URL || 'http://localhost:3000';

  return `
  <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
    <h2 style="color: #4f46e5; margin-bottom: 4px;">Welcome to ${schoolName} 💡</h2>
    <p style="color: #6b7280; margin-top: 0;">Godamgaon Vidya Vahini — School Management System</p>

    <p>Dear ${name},</p>
    <p>Your teacher account has been created by the school admin. Use the details below to log in:</p>

    <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
      <tr>
        <td style="padding: 8px 0; color: #6b7280;">Login Email</td>
        <td style="padding: 8px 0; font-weight: bold;">${email}</td>
      </tr>
      <tr>
        <td style="padding: 8px 0; color: #6b7280;">Temporary Password</td>
        <td style="padding: 8px 0; font-weight: bold;">${password}</td>
      </tr>
    </table>

    <a href="${loginUrl}/login"
       style="display: inline-block; background: #4f46e5; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold;">
      Login to Dashboard
    </a>

    <p style="margin-top: 24px; font-size: 13px; color: #9ca3af;">
      For security, please change your password after your first login.
      If you did not expect this email, please contact the school admin.
    </p>
  </div>
  `;
};

module.exports = { teacherWelcomeEmail };