const bcrypt = require("bcryptjs");
const { PasswordResetOTP } = require("../models/User");

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const { User } = require("../models/User");
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const sendOTP = req.app.locals.sendPasswordResetOTP;

    if (typeof sendOTP !== "function") {
      return res.status(500).json({
        success: false,
        message: "Email service is not configured",
      });
    }

    const otp = String(
      Math.floor(1000 + Math.random() * 9000)
    );

    const otpHash = await bcrypt.hash(otp, 10);

    await PasswordResetOTP.deleteMany({ email: normalizedEmail });

    await PasswordResetOTP.create({
      email: normalizedEmail,
      otpHash,
      expiresAt: new Date(Date.now() + 2 * 60 * 1000),
      verified: false,
      attempts: 0,
    });

    try {
      await sendOTP(normalizedEmail, otp);
    } catch (emailError) {
      await PasswordResetOTP.deleteMany({ email: normalizedEmail });
      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: "OTP sent to your email. It expires in 1 minutes.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send OTP",
    });
  }
};

module.exports = { forgotPassword };