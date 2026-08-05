require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// JSON file to store users
const usersFile = path.join(__dirname, 'users.json');
if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, '[]');

// Nodemailer setup
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// SIGNUP
app.post('/signup', (req, res) => {
  const { name, email, password } = req.body;
  const users = JSON.parse(fs.readFileSync(usersFile));

  if (users.find(u => u.email === email)) {
    return res.status(400).send('Email already registered!');
  }

  users.push({ name, email, password });
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  console.log(`✅ New signup: ${email} | Total users: ${users.length}`);

  const mailOptions = {
    from: `"District Delights TN" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Welcome to District Delights TN!',
    html: `<h2>Hello ${name}!</h2><p>Thanks for signing up at <b>District Delights TN</b> 🎉</p>`
  };

  const adminNotification = {
    from: `"District Delights TN" <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_USER,
    subject: '📬 New User Signup',
    text: `A new user signed up:\n\nName: ${name}\nEmail: ${email}`
  };

  transporter.sendMail(mailOptions, err => {
    if (err) console.log("❌ Email error:", err);
    else console.log("📧 Welcome email sent");

    transporter.sendMail(adminNotification, adminErr => {
      if (adminErr) console.log("⚠️ Admin email failed:", adminErr);
      else console.log("📢 Admin notified");
      res.send(`Signup successful! Welcome, ${name}!`);
    });
  });
});

// LOGIN
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  const users = JSON.parse(fs.readFileSync(usersFile));

  const user = users.find(u => u.email === email && u.password === password);

  if (user) {
    res.send(`Welcome back, ${user.name}!`);
  } else {
    res.status(401).send('Login failed. Invalid email or password.');
  }
});

// UPDATE PASSWORD
app.put('/update-password', (req, res) => {
  const { email, oldPassword, newPassword } = req.body;
  let users = JSON.parse(fs.readFileSync(usersFile));

  const userIndex = users.findIndex(u => u.email === email && u.password === oldPassword);

  if (userIndex === -1) {
    return res.status(400).send("Incorrect email or current password.");
  }

  users[userIndex].password = newPassword;
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  res.send("Password updated successfully.");
});

// DELETE USER (admin only)
app.delete('/admin/delete-user', (req, res) => {
  const { email, adminPassword } = req.body;

  if (adminPassword !== process.env.ADMIN_PASS) {
    return res.status(403).send("Access denied.");
  }

  let users = JSON.parse(fs.readFileSync(usersFile));
  const userIndex = users.findIndex(u => u.email === email);

  if (userIndex === -1) {
    return res.status(404).send("User not found.");
  }

  users.splice(userIndex, 1);
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  console.log(`🗑️ User deleted: ${email}`);
  res.send(`User ${email} has been deleted.`);
});


// GET ALL USERS (admin)
app.get('/admin/users', (req, res) => {
  const users = JSON.parse(fs.readFileSync(usersFile));
  res.json({
    total: users.length,
    users: users.map((u, i) => ({
      index: i,
      name: u.name,
      email: u.email
    }))
  });
});

// DELETE USER BY INDEX (admin only)
app.delete('/admin/delete-user-by-index', (req, res) => {
  const { index, adminPassword } = req.body;

  if (adminPassword !== process.env.ADMIN_PASS) {
    return res.status(403).send("Access denied.");
  }

  let users = JSON.parse(fs.readFileSync(usersFile));

  if (index < 0 || index >= users.length) {
    return res.status(404).send("Invalid index. User not found.");
  }

  const deletedUser = users.splice(index, 1)[0]; // remove the user
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  console.log(`🗑️ User deleted by index: ${deletedUser.email}`);
  res.send(`User ${deletedUser.email} (index ${index}) has been deleted.`);
});

// Redirect root
app.get('/', (req, res) => {
  res.redirect('/auth.html'); // or index.html
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
