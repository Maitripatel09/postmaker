const bcrypt = require("bcryptjs");
const { PasswordResetOTP } = require("../models/User");

const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    if (!/^\d{4}$/.test(String(otp))) {
      return res.status(400).json({
        success: false,
        message: "OTP must be 4 digits",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const otpRecord = await PasswordResetOTP.findOne({
      email: normalizedEmail,
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "OTP not found. Please request a new OTP.",
      });
    }

    if (otpRecord.expiresAt <= new Date()) {
      await PasswordResetOTP.deleteOne({ _id: otpRecord._id });

      return res.status(400).json({
        success: false,
        message: "OTP expired. Please request a new OTP.",
      });
    }

    if (otpRecord.verified) {
      return res.status(200).json({
        success: true,
        message: "OTP already verified. You can reset your password.",
      });
    }

    if (otpRecord.attempts >= 5) {
      await PasswordResetOTP.deleteOne({ _id: otpRecord._id });

      return res.status(429).json({
        success: false,
        message: "Too many attempts. Please request a new OTP.",
      });
    }

    const isValidOTP = await bcrypt.compare(
      String(otp),
      otpRecord.otpHash
    );

    if (!isValidOTP) {
      otpRecord.attempts += 1;
      await otpRecord.save();

      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
        attemptsRemaining: Math.max(0, 5 - otpRecord.attempts),
      });
    }

    otpRecord.verified = true;
    await otpRecord.save();

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully. You can now reset your password.",
    });
  } catch (error) {
    console.error("Verify OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "OTP verification failed",
    });
  }
};

module.exports = { verifyOTP };