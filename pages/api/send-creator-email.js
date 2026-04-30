/**
 * API endpoint to send email to video creator via AWS SES
 * POST /api/send-creator-email
 * 
 * Required environment variables:
 * - AWS_REGION
 * - AWS_ACCESS_KEY_ID
 * - AWS_SECRET_ACCESS_KEY
 * - ADMIN_EMAIL_ADDRESS (verified sender email in SES)
 */

import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

const sesClient = new SESClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { to, subject, body, reportId } = req.body;

    // Validate required fields
    if (!to || !subject || !body) {
      return res.status(400).json({ error: 'Missing required fields: to, subject, body' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      return res.status(400).json({ error: 'Invalid email address' });
    }

    const adminEmail = process.env.ADMIN_EMAIL_ADDRESS;
    if (!adminEmail) {
      console.error('❌ ADMIN_EMAIL_ADDRESS not configured in environment variables');
      return res.status(500).json({ error: 'Email sender not configured' });
    }

    // Prepare email parameters
    const params = {
      Source: adminEmail,
      Destination: {
        ToAddresses: [to],
      },
      Message: {
        Subject: {
          Data: subject,
          Charset: 'UTF-8',
        },
        Body: {
          Text: {
            Data: body,
            Charset: 'UTF-8',
          },
        },
      },
    };

    console.log(`📧 Sending email via AWS SES to ${to}`);
    if (reportId) {
      console.log(`📧 Report ID: ${reportId}`);
    }

    // Send the email
    const command = new SendEmailCommand(params);
    const result = await sesClient.send(command);

    console.log(`✅ Email sent successfully. MessageId: ${result.MessageId}`);

    return res.status(200).json({
      success: true,
      messageId: result.MessageId,
      to,
      subject,
    });
  } catch (error) {
    console.error('❌ Error sending email via SES:', error);

    // Handle specific AWS errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: 'Email validation failed', details: error.message });
    }

    if (error.code === 'MessageRejected') {
      return res.status(400).json({ error: 'Email rejected by SES', details: error.message });
    }

    if (error.code === 'ConfigurationSetDoesNotExist') {
      return res.status(500).json({ error: 'SES not properly configured', details: error.message });
    }

    return res.status(500).json({
      error: 'Failed to send email',
      message: error.message,
    });
  }
}
