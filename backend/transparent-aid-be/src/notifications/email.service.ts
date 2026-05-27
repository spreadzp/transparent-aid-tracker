import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

interface QueuedEmail {
  to: string;
  template: EmailTemplate;
  attempts: number;
  lastAttempt: Date;
}

@Injectable()
export class EmailService {
  private emailQueue: Map<string, QueuedEmail> = new Map();
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY_MS = 5000; // 5 seconds

  constructor(private readonly configService: ConfigService) {
    // Start queue processor
    this.startQueueProcessor();
  }

  async sendEmail(
    to: string,
    template: EmailTemplate,
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    // For MVP, we'll log the email instead of actually sending it
    // In production, integrate with a real email service (SendGrid, AWS SES, etc.)
    console.log('Email Service - Sending email:', {
      to,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });

    // Simulate successful email send
    return {
      success: true,
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }

  async sendWithRetry(
    to: string,
    template: EmailTemplate,
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const queueKey = `${to}_${Date.now()}`;

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        const result = await this.sendEmail(to, template);
        if (result.success) {
          return result;
        }
      } catch (error) {
        console.error(`Email send attempt ${attempt} failed:`, error);

        if (attempt < this.MAX_RETRIES) {
          // Add to queue for retry
          this.emailQueue.set(queueKey, {
            to,
            template,
            attempts: attempt,
            lastAttempt: new Date(),
          });

          // Wait before next attempt
          await this.sleep(this.RETRY_DELAY_MS);
        }
      }
    }

    return {
      success: false,
      error: `Failed to send email after ${this.MAX_RETRIES} attempts`,
    };
  }

  private startQueueProcessor(): void {
    // Process queue every 30 seconds
    setInterval(() => {
      this.processQueue();
    }, 30000);
  }

  private async processQueue(): Promise<void> {
    const now = new Date();
    const entries = Array.from(this.emailQueue.entries());

    for (const [key, queuedEmail] of entries) {
      const timeSinceLastAttempt =
        now.getTime() - queuedEmail.lastAttempt.getTime();

      if (
        timeSinceLastAttempt >= this.RETRY_DELAY_MS &&
        queuedEmail.attempts < this.MAX_RETRIES
      ) {
        try {
          const result = await this.sendEmail(
            queuedEmail.to,
            queuedEmail.template,
          );
          if (result.success) {
            this.emailQueue.delete(key);
            console.log(`Email sent successfully after retry: ${key}`);
          } else {
            // Update attempt count
            queuedEmail.attempts++;
            queuedEmail.lastAttempt = new Date();
            this.emailQueue.set(key, queuedEmail);

            if (queuedEmail.attempts >= this.MAX_RETRIES) {
              this.emailQueue.delete(key);
              console.error(`Email failed after max retries: ${key}`);
            }
          }
        } catch (error) {
          console.error(`Queue processing error for ${key}:`, error);
          queuedEmail.attempts++;
          queuedEmail.lastAttempt = new Date();

          if (queuedEmail.attempts >= this.MAX_RETRIES) {
            this.emailQueue.delete(key);
          }
        }
      }
    }
  }

  getQueueStatus(): { queueSize: number; items: any[] } {
    const items = Array.from(this.emailQueue.entries()).map(([key, value]) => ({
      key,
      to: value.to,
      attempts: value.attempts,
      lastAttempt: value.lastAttempt,
    }));

    return {
      queueSize: this.emailQueue.size,
      items,
    };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Email templates
  getDonationReceivedTemplate(
    userName: string,
    amount: number,
    campaignTitle: string,
  ): EmailTemplate {
    return {
      subject: `Donation Received: ${amount} for ${campaignTitle}`,
      html: `
        <h2>Donation Received</h2>
        <p>Dear ${userName},</p>
        <p>You have received a donation of <strong>${amount}</strong> for your campaign "<strong>${campaignTitle}</strong>".</p>
        <p>Thank you for your work in making a difference!</p>
        <p>Best regards,<br>Transparent Aid Tracker Team</p>
      `,
      text: `Donation Received\n\nDear ${userName},\n\nYou have received a donation of ${amount} for your campaign "${campaignTitle}".\n\nThank you for your work in making a difference!\n\nBest regards,\nTransparent Aid Tracker Team`,
    };
  }

  getDonationCompletedTemplate(
    userName: string,
    amount: number,
    campaignTitle: string,
  ): EmailTemplate {
    return {
      subject: `Donation Completed: ${amount} for ${campaignTitle}`,
      html: `
        <h2>Donation Completed</h2>
        <p>Dear ${userName},</p>
        <p>Your donation of <strong>${amount}</strong> for campaign "<strong>${campaignTitle}</strong>" has been completed successfully.</p>
        <p>Thank you for your generosity!</p>
        <p>Best regards,<br>Transparent Aid Tracker Team</p>
      `,
      text: `Donation Completed\n\nDear ${userName},\n\nYour donation of ${amount} for campaign "${campaignTitle}" has been completed successfully.\n\nThank you for your generosity!\n\nBest regards,\nTransparent Aid Tracker Team`,
    };
  }

  getRefundInitiatedTemplate(userName: string, amount: number): EmailTemplate {
    return {
      subject: `Refund Request Initiated: ${amount}`,
      html: `
        <h2>Refund Request Initiated</h2>
        <p>Dear ${userName},</p>
        <p>A refund request for <strong>${amount}</strong> has been initiated for your donation.</p>
        <p>We will review your request and notify you of the decision.</p>
        <p>Best regards,<br>Transparent Aid Tracker Team</p>
      `,
      text: `Refund Request Initiated\n\nDear ${userName},\n\nA refund request for ${amount} has been initiated for your donation.\n\nWe will review your request and notify you of the decision.\n\nBest regards,\nTransparent Aid Tracker Team`,
    };
  }

  getRefundCompletedTemplate(userName: string, amount: number): EmailTemplate {
    return {
      subject: `Refund Completed: ${amount}`,
      html: `
        <h2>Refund Completed</h2>
        <p>Dear ${userName},</p>
        <p>Your refund of <strong>${amount}</strong> has been completed successfully.</p>
        <p>The funds have been returned to your original payment method.</p>
        <p>Best regards,<br>Transparent Aid Tracker Team</p>
      `,
      text: `Refund Completed\n\nDear ${userName},\n\nYour refund of ${amount} has been completed successfully.\n\nThe funds have been returned to your original payment method.\n\nBest regards,\nTransparent Aid Tracker Team`,
    };
  }

  getRefundRejectedTemplate(
    userName: string,
    amount: number,
    reason: string,
  ): EmailTemplate {
    return {
      subject: `Refund Request Rejected: ${amount}`,
      html: `
        <h2>Refund Request Rejected</h2>
        <p>Dear ${userName},</p>
        <p>Your refund request for <strong>${amount}</strong> has been rejected.</p>
        <p><strong>Reason:</strong> ${reason}</p>
        <p>If you have any questions, please contact our support team.</p>
        <p>Best regards,<br>Transparent Aid Tracker Team</p>
      `,
      text: `Refund Request Rejected\n\nDear ${userName},\n\nYour refund request for ${amount} has been rejected.\n\nReason: ${reason}\n\nIf you have any questions, please contact our support team.\n\nBest regards,\nTransparent Aid Tracker Team`,
    };
  }

  getCampaignCreatedTemplate(
    userName: string,
    campaignTitle: string,
  ): EmailTemplate {
    return {
      subject: `Campaign Created: ${campaignTitle}`,
      html: `
        <h2>Campaign Created Successfully</h2>
        <p>Dear ${userName},</p>
        <p>Your campaign "<strong>${campaignTitle}</strong>" has been created successfully.</p>
        <p>It is currently in draft status. You can publish it when ready.</p>
        <p>Best regards,<br>Transparent Aid Tracker Team</p>
      `,
      text: `Campaign Created Successfully\n\nDear ${userName},\n\nYour campaign "${campaignTitle}" has been created successfully.\n\nIt is currently in draft status. You can publish it when ready.\n\nBest regards,\nTransparent Aid Tracker Team`,
    };
  }

  getCampaignCompletedTemplate(
    userName: string,
    campaignTitle: string,
  ): EmailTemplate {
    return {
      subject: `Campaign Completed: ${campaignTitle}`,
      html: `
        <h2>Campaign Completed</h2>
        <p>Dear ${userName},</p>
        <p>Your campaign "<strong>${campaignTitle}</strong>" has been completed successfully.</p>
        <p>Thank you for your hard work in making this campaign a success!</p>
        <p>Best regards,<br>Transparent Aid Tracker Team</p>
      `,
      text: `Campaign Completed\n\nDear ${userName},\n\nYour campaign "${campaignTitle}" has been completed successfully.\n\nThank you for your hard work in making this campaign a success!\n\nBest regards,\nTransparent Aid Tracker Team`,
    };
  }
}
