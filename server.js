const express = require('express');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST'],
  credentials: true
}));

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected...'))
  .catch(err => console.log('MongoDB connection error:', err));

// Message Schema
const messageSchema = new mongoose.Schema({
  email: String,
  message: String,
  date: { type: Date, default: Date.now }
});

const Message = mongoose.model('PortFolioMessage', messageSchema);

// Nodemailer Transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Routes
app.post('/api/contact', async (req, res) => {
  const { email, message } = req.body;

  try {
    // 1. Save to Database
    const newMessage = new Message({ email, message });
    await newMessage.save();

    // 2. Send Email
    const mailOptions = {
      from: `"${email}" <${process.env.EMAIL_USER}>`,
      to: process.env.RECEIVER_EMAIL,
      replyTo: email,
      subject: `New Portfolio Message from ${email}`,
      text: `You have received a new message from your portfolio contact form:\n\nEmail: ${email}\nMessage: ${message}`
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.log('Email error:', error);
        return res.status(500).json({ success: false, message: 'Message saved but email failed to send.' });
      }
      console.log('Email sent:', info.response);
      res.status(200).json({ success: true, message: 'Message sent successfully!' });
    });

  } catch (error) {
    console.log('Server error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again later.' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
