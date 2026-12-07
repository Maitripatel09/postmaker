const bcrypt = require("bcryptjs");
const { User, PasswordResetOTP } = require("../models/User");

const resetPassword = async (req, res) => {
  try {
    const { email, password, confirmPassword } = req.body;

    if (!email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, password and confirmPassword are required",
      });
    }

    if (!/^\d{6}$/.test(String(password))) {
      return res.status(400).json({
        success: false,
        message: "Password must be exactly 6 digits",
      });
    }

    if (String(password) !== String(confirmPassword)) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const otpRecord = await PasswordResetOTP.findOne({
      email: normalizedEmail,
      verified: true,
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "Please verify your OTP first",
      });
    }

    if (otpRecord.expiresAt <= new Date()) {
      await PasswordResetOTP.deleteMany({
        email: normalizedEmail,
      });

      return res.status(400).json({
        success: false,
        message: "OTP verification expired. Please start again.",
      });
    }

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    user.password = hashedPassword;
    await user.save();

    const updatedUser = await User.findOne({
      email: normalizedEmail,
    });

    const passwordSaved = updatedUser
      ? await bcrypt.compare(String(password), updatedUser.password)
      : false;

    console.log("Reset password saved correctly:", passwordSaved);

    if (!passwordSaved) {
      return res.status(500).json({
        success: false,
        message: "New password could not be verified after saving",
      });
    }

    await PasswordResetOTP.deleteMany({
      email: normalizedEmail,
    });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. Please sign in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Password reset failed",
    });
  }
};

module.exports = { resetPassword };