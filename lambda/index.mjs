import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

const sesRegion = process.env.SES_REGION || 'eu-west-3';
const adminEmail = process.env.ADMIN_EMAIL_ADDRESS;
const sesClient = new SESClient({ region: sesRegion });

export const handler = async (event) => {
  console.log('📧 Lambda invoked for email sending');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    // Determine the payload format and extract the email data
    let payload = {};
    
    console.log('📋 Event structure analysis:');
    console.log('   - event.body exists:', !!event.body);
    console.log('   - event.body type:', typeof event.body);
    console.log('   - event.to exists:', !!event.to);
    console.log('   - event.subject exists:', !!event.subject);
    
    // Case 1: Event IS the payload (direct Lambda invocation or already parsed)
    if (event.to && event.subject && (event.body === undefined || event.body)) {
      console.log('✅ Event is already the payload (direct invocation)');
      payload = event;
    }
    // Case 2: Body is a JSON string (API Gateway v1)
    else if (typeof event.body === 'string') {
      console.log('✅ Parsing event.body as JSON string');
      try {
        payload = JSON.parse(event.body);
      } catch (parseError) {
        console.error('❌ Failed to parse event.body as JSON:', parseError.message);
        console.error('   Body preview:', event.body.substring(0, 100));
        throw new Error(`Invalid JSON in event.body: ${parseError.message}`);
      }
    }
    // Case 3: Body is already an object
    else if (typeof event.body === 'object' && event.body !== null) {
      console.log('✅ event.body is already an object');
      payload = event.body;
    }
    // Case 4: Unexpected format
    else {
      console.warn('⚠️  Unexpected event format');
      payload = event;
    }

    console.log('Parsed payload:', JSON.stringify(payload, null, 2));
    
    const { to, subject, body: emailBody, reportId } = payload;

    if (!to || !subject || !emailBody) {
      console.error('❌ Missing required fields. Got:', { to, subject, emailBody, reportId });
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: 'Missing required fields: to, subject, body' }),
      };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(to)) {
      console.error('❌ Invalid email format:', to);
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: 'Invalid email address format' }),
      };
    }

    if (!adminEmail) {
      console.error('❌ ADMIN_EMAIL_ADDRESS not configured');
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ error: 'Email sender not configured in Lambda' }),
      };
    }

    const params = {
      Source: adminEmail,
      Destination: { ToAddresses: [to] },
      Message: {
        Subject: { Data: subject, Charset: 'UTF-8' },
        Body: { Text: { Data: emailBody, Charset: 'UTF-8' } },
      },
    };

    console.log(`📧 Sending email from ${adminEmail} to ${to}`);
    if (reportId) console.log(`📧 Report ID: ${reportId}`);

    const command = new SendEmailCommand(params);
    const result = await sesClient.send(command);

    console.log(`✅ Email sent successfully. MessageId: ${result.MessageId}`);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ success: true, messageId: result.MessageId, to, subject }),
    };
  } catch (error) {
    console.error('❌ Error sending email:', error);

    let statusCode = 500;
    let errorMessage = 'Failed to send email';

    if (error.code === 'MessageRejected') {
      statusCode = 400;
      errorMessage = 'Email rejected by SES - recipient may not be verified';
    } else if (error.code === 'AccessDenied') {
      statusCode = 403;
      errorMessage = 'Lambda does not have SES permissions';
    }

    return {
      statusCode,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: errorMessage, details: error.message }),
    };
  }
};