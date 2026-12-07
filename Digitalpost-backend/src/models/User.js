
const mongoose = require("mongoose");



const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: function () {
        return this.authProvider === 'local' || (!this.googleId && this.authProvider !== 'google');
      },
    },
    googleId: {
      type: String,
      default: null,
      sparse: true,
      index: true,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local',
    },
    avatar: {
      type: String,
      default: null,
    },
    freeDownloadsUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
    fcmToken: {
      type: String,
      default: null,
    },
    subscription: {
      isSubscribed: {
        type: Boolean,
        default: false,
      },
      planId: {
        type: String,
        default: null,
      },
      planName: {
        type: String,
        default: "Free Plan",
      },
      startDate: {
        type: Date,
        default: null,
      },
      expiryDate: {
        type: Date,
        default: null,
      },
      status: {
        type: String,
        enum: ["inactive", "active", "expired"],
        default: "inactive",
      },
      amountPaid: {
        type: Number,
        default: 0,
      },
      paymentId: {
        type: String,
        default: null,
      },
      paymentMethod: {
        type: String,
        default: null,
      },
      downloadLimit: {
        type: Number,
        default: null, // null means unlimited (1-year plan), 50 for 1-month, 150 for 3-months
      },
      paidDownloadsUsed: {
        type: Number,
        default: 0,
      },
    },
  },
  { timestamps: true }
);

const passwordResetOTPSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    attempts: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

passwordResetOTPSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const User = mongoose.models.User ||
  mongoose.model("User", userSchema);

const PasswordResetOTP = mongoose.models.PasswordResetOTP ||
  mongoose.model("PasswordResetOTP", passwordResetOTPSchema);

module.exports = {
  User,
  PasswordResetOTP,
};

