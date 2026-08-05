require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const USERS_FILE = path.join(__dirname, 'users.json');

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Serve auth main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'auth.html'));
});

// Serve contact page
app.get('/contact-us.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'contact-us.html'));
});

// Serve admin delete page
app.get('/admin-delete.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin-delete.html'));
});

// Helpers to read/write users
function readUsers() {
  if (!fs.existsSync(USERS_FILE)) return [];
  const data = fs.readFileSync(USERS_FILE, 'utf-8');
  return JSON.parse(data);
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
}

// Nodemailer transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function sendEmail(to, subject, text) {
  return transporter.sendMail({ from: process.env.EMAIL_USER, to, subject, text });
}

// Register route
app.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: 'Name, email, and password are required.' });

  const users = readUsers();
  if (users.find(u => u.email === email))
    return res.status(400).json({ error: 'Email already registered.' });

  const newUser = { name, email, password, loggedIn: false };
  users.push(newUser);
  writeUsers(users);

  try {
    await sendEmail(email, 'Welcome to District Delights TN!', `Hi ${name},\nThanks for registering!`);
    res.json({ message: 'Registered successfully. Confirmation email sent.' });
  } catch (err) {
    console.error('Email send error:', err);
    res.status(500).json({ error: 'Registered, but failed to send confirmation email.' });
  }
});

// Login route
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required.' });

  const users = readUsers();
  const user = users.find(u => u.email === email);

  if (!user || user.password !== password)
    return res.status(401).json({ error: 'Invalid email or password.' });

  user.loggedIn = true;
  writeUsers(users);

  try {
    await sendEmail(email, 'Login Notification', `Hi ${user.name}, you logged in at ${new Date().toLocaleString()}`);
    res.json({ message: 'Login successful. Notification email sent.' });
  } catch (err) {
    console.error('Login email error:', err);
    res.status(500).json({ error: 'Login succeeded, but email failed to send.' });
  }
});

// ✅ Contact form route (added here)
app.post('/send-email', async (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const emailContent = `Name: ${name}\nEmail: ${email}\nMessage:\n${message}`;

  try {
    await sendEmail(process.env.EMAIL_USER, 'Contact Form Submission', emailContent);
    res.status(200).json({ message: 'Message sent successfully.' });
  } catch (err) {
    console.error('Contact email error:', err);
    res.status(500).json({ error: 'Failed to send contact form message.' });
  }
});

// Admin: list users
app.get('/admin/list-users', (req, res) => {
  const adminPassword = req.query.adminPassword;

  if (adminPassword !== process.env.ADMIN_SECRET) {
    return res.status(403).json({ error: 'Unauthorized access.' });
  }

  const users = readUsers();
  const usersArray = users.map((user, idx) => ({
    index: idx,
    name: user.name,
    email: user.email,
    loggedIn: user.loggedIn || false,
  }));

  res.json({ count: usersArray.length, users: usersArray });
});

// Admin: delete user by index
app.delete('/admin/delete-user-by-index', (req, res) => {
  const { index, adminPassword } = req.body;

  if (adminPassword !== process.env.ADMIN_SECRET) {
    return res.status(403).json({ error: 'Unauthorized access.' });
  }

  const users = readUsers();

  if (index < 0 || index >= users.length) {
    return res.status(400).json({ error: 'Invalid user index.' });
  }

  const deletedUser = users.splice(index, 1)[0];
  writeUsers(users);

  res.json({ message: `User at index ${index} (email: ${deletedUser.email}) deleted successfully.` });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
