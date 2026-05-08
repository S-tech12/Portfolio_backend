const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { Resend } = require('resend');
require('dotenv').config();

const app = express();

// Middleware
app.use(express.json());

app.use(cors({
  origin: [
    "http://localhost:5173",
    process.env.FRONTEND_URL
  ],
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"]
}));

// Test Route
app.get("/", (req, res) => {
  res.send("Backend Running...");
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected..."))
  .catch(err => console.log("MongoDB connection error:", err));

// Message Schema
const messageSchema = new mongoose.Schema({
  email: String,
  message: String,
  date: {
    type: Date,
    default: Date.now
  }
});

const Message = mongoose.model("PortFolioMessage", messageSchema);

// Resend Configuration
const resend = new Resend(process.env.RESEND_API_KEY);

// Contact Route
app.post('/api/contact', async (req, res) => {

  const { email, message } = req.body;

  try {

    console.log("Route Hit");

    // Save Message in MongoDB
    const newMessage = new Message({
      email,
      message
    });

    await newMessage.save();

    console.log("Message saved in DB");

    // Send Email Using Resend
    const data = await resend.emails.send({
      from: 'onboarding@resend.dev',
      to: process.env.RECEIVER_EMAIL,
      subject: `New Portfolio Message from ${email}`,
      text: `
You have received a new portfolio message.

Sender Email:
${email}

Message:
${message}
`
    });

    console.log("Email Sent:", data);

    res.status(200).json({
      success: true,
      message: "Message sent successfully!"
    });

  } catch (error) {

    console.log("FULL ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Email failed."
    });

  }

});

// Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});