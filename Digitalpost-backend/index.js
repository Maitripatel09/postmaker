// index.js
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const nodemailer = require("nodemailer");
const path = require("path");
const Template = require("./src/models/Template");
let DaySuggestion;
try {
  DaySuggestion = require("./src/models/DaySuggestion");
} catch {
  DaySuggestion = null;
}
let Policy;
try {
  Policy = require("./src/models/Policy");
} catch {
  Policy = null;
}
const CalendarEvent = require("./src/models/CalendarEvent");
const seedStarterTemplates = require("./src/services/seedStarterTemplates");
const { syncCalendar } = require("./src/services/calendarSyncService");

const app = express();

// ======================================
// MIDDLEWARE
// ======================================
app.use(cors());
app.use(express.json({ limit: "25mb" }));
app.use(
  "/assets/templates",
  express.static(path.join(__dirname, "src", "data", "templates"), {
    immutable: true,
    maxAge: "1y",
  }),
);

// ======================================
// GMAIL SMTP TRANSPORTER
// ======================================
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// ======================================
// SEND PASSWORD RESET OTP EMAIL
// ======================================
async function sendPasswordResetOTP(email, otp) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error("SMTP_USER and SMTP_PASS must be set in .env");
  }

  const info = await transporter.sendMail({
    from: `"Digital Content" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Digital Content - Password Reset OTP",
    text: `Your password reset OTP is ${otp}. It is valid for 5 minutes. If you did not request this, ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Digital Content</h2>
        <p>Your password reset OTP is:</p>
        <h1 style="letter-spacing: 6px;">${otp}</h1>
        <p>This OTP is valid for 5 minutes.</p>
        <p>If you did not request this, ignore this email.</p>
      </div>
    `,
  });

  console.log("OTP mail accepted:", info.accepted);
  console.log("OTP mail rejected:", info.rejected);
  console.log("Gmail response:", info.response);

  if (info.rejected && info.rejected.length > 0) {
    throw new Error("Gmail rejected the recipient: " + info.rejected.join(", "));
  }

  return info;
}

app.locals.sendPasswordResetOTP = sendPasswordResetOTP;

// ======================================
// HEALTH CHECK
// ======================================
const healthHandler = (req, res) => {
  res.json({
    success: true,
    message: "Digital Content Backend is Working",
  });
};
app.get("/", healthHandler);
app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

// ======================================
// ROUTES
// ======================================
const authRoutes = require("./src/routes/authRoutes");
app.use("/auth", authRoutes);
app.use("/api/auth", authRoutes);
app.use("/business", require("./src/routes/businessRoutes"));
app.use("/posts", require("./src/routes/postRoutes"));
app.use("/api/calendar", require("./src/routes/calendarRoutes"));
app.use("/api/templates", require("./src/routes/templateRoutes"));
app.use("/templates", require("./src/routes/templateRoutes"));
app.use("/api/notifications", require("./src/routes/notificationRoutes"));
app.use("/api/ai", require("./src/routes/aiRoutes"));

if (DaySuggestion) {
  app.post("/api/calendar/suggest", async (req, res, next) => {
    try {
      const suggestion = await DaySuggestion.create({
        ...req.body,
        status: req.body.status || "pending",
      });
      res.status(201).json({ success: true, suggestion });
    } catch (error) {
      next(error);
    }
  });
}

if (Policy) {
  app.get("/policies", async (req, res, next) => {
    try {
      const policies = await Policy.find().sort({ policyId: 1 }).lean();
      res.json({ success: true, policies });
    } catch (error) {
      next(error);
    }
  });
  app.get("/policies/:policyId", async (req, res, next) => {
    try {
      const policy = await Policy.findOne({ policyId: req.params.policyId }).lean();
      if (!policy) {
        return res.status(404).json({ success: false, message: "Policy not found" });
      }
      res.json({ success: true, policy });
    } catch (error) {
      next(error);
    }
  });
  app.put("/policies/:policyId", async (req, res, next) => {
    try {
      const policy = await Policy.findOne({ policyId: req.params.policyId });
      if (!policy) {
        return res.status(404).json({ success: false, message: "Policy not found" });
      }
      Object.assign(policy, req.body);
      policy.version = (policy.version || 1) + 1;
      if (typeof policy.save === "function") await policy.save();
      res.json({ success: true, policy });
    } catch (error) {
      next(error);
    }
  });
}

const startCalendarCron = require("./src/jobs/calendarCron");

// ======================================
// 404 HANDLER (always JSON)
// ======================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ======================================
// ERROR HANDLER (always JSON)
// ======================================
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON body. Use double-quoted property names and string values.",
    });
  }

  console.error("Unhandled error:", err);

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

// ======================================
// START SERVER
// ======================================
const PORT = process.env.PORT || 5000;

async function startServer() {
  const required = ["MONGO_URI", "JWT_SECRET", "SMTP_USER", "SMTP_PASS"];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error(`Missing in .env: ${missing.join(", ")}`);
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected Successfully");

    // Start the server first, so the app can connect while syncing runs.
    // 0.0.0.0 = accept connections from outside the server
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server Running On Port ${PORT}`);
    });

    const seededCount = await seedStarterTemplates(Template);
    if (seededCount > 0) {
      console.log(`Added ${seededCount} starter templates`);
    }

    // Sync additional templates from Cloudinary
    try {
      const { syncCloudinaryTemplates } = require("./src/services/cloudinaryTemplateSyncService");
      const cloudResult = await syncCloudinaryTemplates(Template);
      console.log("Cloudinary templates sync complete:", cloudResult);
    } catch (cloudErr) {
      console.error("Cloudinary templates sync error:", cloudErr.message);
    }

    // Generate and sync festival templates across 2026-2030
    try {
      const { generateFestivalTemplates } = require("./src/services/festivalTemplateGenerator");
      const { refreshFestivalTemplateSortOrder } = require("./src/services/templateRotationService");
      const festivalResult = await generateFestivalTemplates(Template);
      console.log("Festival templates generation complete:", festivalResult);
      await refreshFestivalTemplateSortOrder();
    } catch (festErr) {
      console.error("Festival template generation error:", festErr.message);
    }

    // Always reconcile the MongoDB collection with the source JSON files.
    // This is required after calendar records are removed or renamed.
    try {
      console.log("Synchronizing calendar 2026-2030...");
      await syncCalendar();
      await CalendarEvent.deleteMany({
        $or: [
          { name: /ekadashi|ekadasi|akadasi|aekadashi/i },
          { name: /pradosh|prados|pradoshvrat|pradosvrat/i },
          { name: /maha\s*shiv(?:a)?r(?:a)?tri/i },
          { name: /amavasya|amabashya/i },
        ],
      });
      await CalendarEvent.deleteMany({
        name: /purnima|poornima/i,
        $nor: [
          { name: /guru\s+purnima/i },
          { name: /buddha\s+purnima/i },
        ],
      });
      await Template.deleteMany({
        $or: [
          { festivalKey: /maha-shivaratri|maha-shivaratri|maha shivaratri/i },
          { title: /maha\s*shiv(?:a)?r(?:a)?tri/i },
          { tags: { $in: [/maha-shivaratri|maha shivaratri|shivratri|shivaratri/i] } },
        ],
      });
      const finalCount = await CalendarEvent.countDocuments();
      console.log("Calendar sync completed");
      console.log(`Calendar events in DB: ${finalCount}`);
    } catch (calErr) {
      console.error("Calendar sync initialization error:", calErr.message);
    }

    startCalendarCron();
    console.log("DigitalPost Calendar Cron Started");
  } catch (error) {
    console.error("Server startup error:", error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };