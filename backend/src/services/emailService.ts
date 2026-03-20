import nodemailer from 'nodemailer';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { CreateNotificationInput } from '../models/Notification.js';

/**
 * Email configuration
 */
interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

/**
 * Create nodemailer transporter
 */
function createTransporter(): nodemailer.Transporter {
  const emailConfig: EmailConfig = {
    host: config.email.host,
    port: config.email.port,
    secure: config.email.secure,
    auth: {
      user: config.email.user,
      pass: config.email.password,
    },
  };

  return nodemailer.createTransport(emailConfig);
}

/**
 * Email Service
 * Handles sending emails for notifications
 */
export const emailService = {
  /**
   * Send a generic email
   */
  async sendEmail(
    to: string,
    subject: string,
    html: string
  ): Promise<boolean> {
    try {
      const transporter = createTransporter();

      const info = await transporter.sendMail({
        from: config.email.from,
        to,
        subject,
        html,
      });

      logger.info({ messageId: info.messageId, to }, 'Email sent successfully');
      return true;
    } catch (error) {
      logger.error({ to, subject, error }, 'Failed to send email');
      return false;
    }
  },

  /**
   * Send task assigned notification email
   */
  async sendTaskAssignedEmail(
    to: string,
    userName: string,
    data: CreateNotificationInput
  ): Promise<boolean> {
    const subject = 'New Task Assigned to You';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">New Task Assigned</h2>
        <p>Hello ${userName},</p>
        <p>${data.message || 'You have been assigned to a new task.'}</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Task:</strong> ${data.entityId}</p>
        </div>
        <p>Please log in to ProjectFlow to view the task details.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This is an automated notification. Please do not reply to this email.
        </p>
      </div>
    `;

    return this.sendEmail(to, subject, html);
  },

  /**
   * Send task completed notification email
   */
  async sendTaskCompletedEmail(
    to: string,
    userName: string,
    data: CreateNotificationInput
  ): Promise<boolean> {
    const subject = 'Task Completed';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Task Completed</h2>
        <p>Hello ${userName},</p>
        <p>${data.message || 'A task has been completed.'}</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Task:</strong> ${data.entityId}</p>
        </div>
        <p>Please log in to ProjectFlow to view the task details.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This is an automated notification. Please do not reply to this email.
        </p>
      </div>
    `;

    return this.sendEmail(to, subject, html);
  },

  /**
   * Send comment notification email
   */
  async sendCommentNotificationEmail(
    to: string,
    userName: string,
    data: CreateNotificationInput
  ): Promise<boolean> {
    const subject = 'New Comment on Your Task';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">New Comment</h2>
        <p>Hello ${userName},</p>
        <p>${data.message || 'Someone commented on a task.'}</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Task:</strong> ${data.entityId}</p>
        </div>
        <p>Please log in to ProjectFlow to view the comment.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This is an automated notification. Please do not reply to this email.
        </p>
      </div>
    `;

    return this.sendEmail(to, subject, html);
  },

  /**
   * Send mention notification email
   */
  async sendMentionNotificationEmail(
    to: string,
    userName: string,
    data: CreateNotificationInput
  ): Promise<boolean> {
    const subject = 'You were mentioned in a comment';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">You were mentioned</h2>
        <p>Hello ${userName},</p>
        <p>${data.message || 'Someone mentioned you in a comment.'}</p>
        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Task:</strong> ${data.entityId}</p>
        </div>
        <p>Please log in to ProjectFlow to view the mention.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This is an automated notification. Please do not reply to this email.
        </p>
      </div>
    `;

    return this.sendEmail(to, subject, html);
  },

  /**
   * Send deadline reminder email
   */
  async sendDeadlineReminderEmail(
    to: string,
    userName: string,
    data: CreateNotificationInput
  ): Promise<boolean> {
    const subject = 'Task Deadline Reminder';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Deadline Reminder</h2>
        <p>Hello ${userName},</p>
        <p>${data.message || 'You have an upcoming task deadline.'}</p>
        <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107;">
          <p style="margin: 0;"><strong>Task:</strong> ${data.entityId}</p>
        </div>
        <p>Please log in to ProjectFlow to view the task details and complete it before the deadline.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This is an automated notification. Please do not reply to this email.
        </p>
      </div>
    `;

    return this.sendEmail(to, subject, html);
  },
};
