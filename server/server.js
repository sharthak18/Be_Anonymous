import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend port during local dev
app.use(cors());
app.use(express.json());

// Ensure the local storage directories exist
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const PROFILE_FILE = path.join(DATA_DIR, 'profile.json');
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json');
const BROKERS_DB_FILE = path.join(__dirname, 'brokers_db.json');

// Helper to read JSON safely
const readJsonFile = (filePath, defaultVal = {}) => {
  try {
    if (!fs.existsSync(filePath)) {
      return defaultVal;
    }
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
    return defaultVal;
  }
};

// Helper to write JSON safely
const writeJsonFile = (filePath, data) => {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error(`Error writing file ${filePath}:`, error);
    return false;
  }
};

// Default profile structure
const DEFAULT_PROFILE = {
  personal: {
    firstName: '',
    lastName: '',
    emails: [''],
    phones: [''],
    city: '',
    state: '',
    country: '',
    zipCode: '',
    dob: '',
    jurisdiction: 'CCPA'
  },
  smtp: {
    host: '',
    port: 587,
    secure: false,
    user: '',
    pass: '',
    senderName: ''
  }
};

// --- ROUTES ---

// 1. Get Static Brokers DB
app.get('/api/brokers', (req, res) => {
  const brokers = readJsonFile(BROKERS_DB_FILE, []);
  res.json(brokers);
});

// 2. Get User Profile
app.get('/api/profile', (req, res) => {
  const profile = readJsonFile(PROFILE_FILE, DEFAULT_PROFILE);
  res.json(profile);
});

// 3. Save User Profile
app.post('/api/profile', (req, res) => {
  const profileData = req.body;
  
  // Basic structures check
  const mergedProfile = {
    personal: { ...DEFAULT_PROFILE.personal, ...profileData.personal },
    smtp: { ...DEFAULT_PROFILE.smtp, ...profileData.smtp }
  };
  
  const success = writeJsonFile(PROFILE_FILE, mergedProfile);
  if (success) {
    res.json({ success: true, message: 'Profile saved successfully', profile: mergedProfile });
  } else {
    res.status(500).json({ success: false, message: 'Failed to write profile to disk' });
  }
});

// 4. Get Opt-Out Progress
app.get('/api/progress', (req, res) => {
  const progress = readJsonFile(PROGRESS_FILE, {});
  res.json(progress);
});

// 5. Update Opt-Out Progress for specific broker
app.post('/api/progress', (req, res) => {
  const { brokerId, status, notes } = req.body;
  if (!brokerId || !status) {
    return res.status(400).json({ success: false, message: 'Missing brokerId or status' });
  }

  const progress = readJsonFile(PROGRESS_FILE, {});
  
  const oldBrokerProgress = progress[brokerId] || {
    status: 'NOT_STARTED',
    history: []
  };

  const newHistory = [...(oldBrokerProgress.history || [])];
  newHistory.push({
    status: status,
    timestamp: new Date().toISOString()
  });

  progress[brokerId] = {
    status: status,
    notes: notes !== undefined ? notes : (oldBrokerProgress.notes || ''),
    updatedAt: new Date().toISOString(),
    history: newHistory
  };

  const success = writeJsonFile(PROGRESS_FILE, progress);
  if (success) {
    res.json({ success: true, progress: progress[brokerId] });
  } else {
    res.status(500).json({ success: false, message: 'Failed to save progress' });
  }
});

// 6. Test SMTP connection
app.post('/api/smtp/test', async (req, res) => {
  const { host, port, secure, user, pass } = req.body;
  
  if (!host || !port || !user || !pass) {
    return res.status(400).json({ success: false, message: 'Missing required SMTP configurations' });
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure: secure === true || secure === 'true', // true for 465, false for other ports
      auth: {
        user,
        pass
      },
      tls: {
        rejectUnauthorized: false // Helps avoid local cert errors during custom SMTP setups
      }
    });

    // Test connection
    await transporter.verify();
    res.json({ success: true, message: 'SMTP credentials verified successfully!' });
  } catch (error) {
    console.error('SMTP Validation Error:', error);
    res.status(500).json({ success: false, message: error.message || 'SMTP Connection verification failed' });
  }
});

// 7. Send Automated Opt-out Email
app.post('/api/smtp/send', async (req, res) => {
  const { brokerId, toEmail, subject, htmlBody } = req.body;

  if (!brokerId || !toEmail || !subject || !htmlBody) {
    return res.status(400).json({ success: false, message: 'Missing mailing details (brokerId, toEmail, subject, body)' });
  }

  // Load configured SMTP credentials from profile.json
  const profile = readJsonFile(PROFILE_FILE, null);
  if (!profile || !profile.smtp || !profile.smtp.host || !profile.smtp.user || !profile.smtp.pass) {
    return res.status(400).json({ success: false, message: 'SMTP is not configured in your profile. Please set it up first.' });
  }

  const { host, port, secure, user, pass, senderName } = profile.smtp;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure: secure === true || secure === 'true',
      auth: {
        user,
        pass
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    const fromHeader = senderName ? `"${senderName}" <${user}>` : user;

    const mailOptions = {
      from: fromHeader,
      to: toEmail,
      subject: subject,
      html: htmlBody,
      text: htmlBody.replace(/<[^>]*>/g, '') // Basic HTML strip for plain text fallback
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email successfully sent to ${toEmail}: ${info.messageId}`);

    // Update status in local progress database automatically
    const progress = readJsonFile(PROGRESS_FILE, {});
    const oldBrokerProgress = progress[brokerId] || { status: 'NOT_STARTED', history: [] };
    const newHistory = [...(oldBrokerProgress.history || [])];
    
    newHistory.push({
      status: 'SENT',
      timestamp: new Date().toISOString()
    });

    progress[brokerId] = {
      status: 'SENT',
      notes: `Opt-out email sent automatically via SMTP. MessageID: ${info.messageId}`,
      updatedAt: new Date().toISOString(),
      history: newHistory
    };

    writeJsonFile(PROGRESS_FILE, progress);

    res.json({ 
      success: true, 
      message: `Opt-out request sent to ${toEmail}`,
      messageId: info.messageId,
      progress: progress[brokerId]
    });
  } catch (error) {
    console.error('SMTP Mail Transmission Error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'SMTP failed to send mail. Check credentials and networks.' 
    });
  }
});

// Boot server
app.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(` Anonymus Privacy Engine listening on port ${PORT} `);
  console.log(`=================================================`);
});
