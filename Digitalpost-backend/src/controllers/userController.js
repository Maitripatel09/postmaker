const { Buffer } = require("node:buffer");
const jwt = require("jsonwebtoken");
const { User, PasswordResetOTP } = require("../models/User");
const { initFirebase } = require("../services/notificationService");

/**
 * Resolves authenticated user from Authorization header.
 * Supports:
 * 1. Standard application JWT (Bearer <jwt>)
 * 2. Firebase ID token (Bearer <firebaseToken>) via Firebase Admin SDK
 */
const resolveUserFromRequest = async (req) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  if (!token) {
    return { status: 401, message: "Authorization token required" };
  }

  // 1. Try standard application JWT
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload?.userId) {
      const user = await User.findById(payload.userId);
      if (user) return { user };
    } else if (payload?.email) {
      const user = await User.findOne({ email: String(payload.email).toLowerCase() });
      if (user) return { user };
    }
  } catch (jwtErr) {
    // If not standard JWT, proceed to check Firebase ID token
  }

  // 2. Try Firebase ID Token verification if Firebase Admin is available
  try {
    const admin = initFirebase();
    if (admin && admin.auth) {
      const decoded = await admin.auth().verifyIdToken(token);
      if (decoded?.uid) {
        let user = await User.findOne({ googleId: decoded.uid });
        if (!user && decoded.email) {
          user = await User.findOne({ email: decoded.email.toLowerCase() });
        }
        if (user) return { user };
      }
    }
  } catch (fbErr) {
    // Token is neither a valid app JWT nor a valid Firebase ID token
  }

  return { status: 401, message: "Invalid or expired authorization token" };
};

const getUserFromRequest = async (req) => {
  return resolveUserFromRequest(req);
};

const isUserSubscribed = (user) => {
  if (!user.subscription || !user.subscription.isSubscribed) return false;
  if (user.subscription.expiryDate && new Date() > new Date(user.subscription.expiryDate)) {
    return false;
  }
  return true;
};

const toPublicUser = (user) => {
  const activeSub = isUserSubscribed(user);
  const used = user.freeDownloadsUsed ?? 0;
  const limit = user.subscription?.downloadLimit ?? null;
  const paidUsed = user.subscription?.paidDownloadsUsed ?? 0;
  const remainingPaid =
    limit !== null ? Math.max(0, limit - paidUsed) : null;

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || null,
    authProvider: user.authProvider || 'local',
    freeDownloadsUsed: used,
    freeDownloadsLimit: 3,
    remainingFreeDownloads: activeSub ? null : Math.max(0, 3 - used),
    subscription: {
      isSubscribed: activeSub,
      planId: user.subscription?.planId ?? null,
      planName: activeSub
        ? user.subscription?.planName ?? "Premium Plan"
        : "Free Plan",
      status: activeSub
        ? "active"
        : user.subscription?.status === "active"
          ? "expired"
          : user.subscription?.status ?? "inactive",
      startDate: user.subscription?.startDate ?? null,
      expiryDate: user.subscription?.expiryDate ?? null,
      amountPaid: user.subscription?.amountPaid ?? 0,
      paymentId: user.subscription?.paymentId ?? null,
      downloadLimit: activeSub ? limit : null,
      paidDownloadsUsed: activeSub ? paidUsed : 0,
      remainingPaidDownloads: activeSub ? remainingPaid : null,
    },
  };
};

// GET /auth/users
const getAllUsers = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);

    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error("Get users error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

// GET /auth/user
const getUser = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);

    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    return res.status(200).json({
      success: true,
      user: toPublicUser(auth.user),
    });
  } catch (error) {
    console.error("Get profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// PUT /auth/user
const updateUser = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);

    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const user = auth.user;
    const { name, email } = req.body;

    if (name === undefined && email === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide name or email",
      });
    }

    if (name !== undefined) {
      const cleanName = String(name).trim();

      if (!cleanName) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }

      if (cleanName.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Name cannot exceed 100 characters",
        });
      }

      user.name = cleanName;
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid email",
        });
      }

      const taken = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });

      if (taken) {
        return res.status(409).json({
          success: false,
          message: "Email already used",
        });
      }

      user.email = normalizedEmail;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: toPublicUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already used",
      });
    }

    console.error("Update profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// DELETE /auth/user
const deleteUser = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);

    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    await PasswordResetOTP.deleteMany({
      email: auth.user.email,
    });

    await User.deleteOne({
      _id: auth.user._id,
    });

    return res.status(200).json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    console.error("Delete account error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// POST /auth/logout
const logout = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);

    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// GET /auth/subscription
const getSubscriptionStatus = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);
    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const publicData = toPublicUser(auth.user);
    return res.status(200).json({
      success: true,
      freeDownloadsUsed: publicData.freeDownloadsUsed,
      freeDownloadsLimit: 3,
      remainingFreeDownloads: publicData.remainingFreeDownloads,
      canDownload: publicData.subscription.isSubscribed || publicData.freeDownloadsUsed < 3,
      subscription: publicData.subscription,
    });
  } catch (error) {
    console.error("Get subscription status error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// POST /auth/subscription/upgrade
const upgradeSubscription = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);
    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const user = auth.user;
    const {
      planId = "yearly",
      planName = "1 Year VIP Plan",
      durationMonths = 12,
      amountPaid = 999,
      paymentMethod = "UPI",
      paymentId,
    } = req.body;

    const startDate = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + Math.max(1, Number(durationMonths)) * 30);

    const downloadLimit =
      planId === "yearly" ? null : planId === "festival_3m" ? 150 : 50;

    user.subscription = {
      isSubscribed: true,
      planId: String(planId),
      planName: String(planName),
      startDate,
      expiryDate,
      status: "active",
      amountPaid: Number(amountPaid) || 999,
      paymentId: paymentId || `DP365_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      paymentMethod: String(paymentMethod),
      downloadLimit,
      paidDownloadsUsed: 0,
    };

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Subscription upgraded successfully!",
      user: toPublicUser(user),
    });
  } catch (error) {
    console.error("Upgrade subscription error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Upgrade subscription failed",
    });
  }
};

// POST /auth/downloads/record
const recordDownload = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);
    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const user = auth.user;
    const activeSub = isUserSubscribed(user);

    if (activeSub) {
      const limit = user.subscription?.downloadLimit ?? null;
      if (limit !== null) {
        const paidUsed = user.subscription?.paidDownloadsUsed ?? 0;
        if (paidUsed >= limit) {
          return res.status(403).json({
            success: false,
            allowed: false,
            isSubscribed: true,
            limitReached: true,
            message: `You have reached your plan limit of ${limit} template downloads. Upgrade to the 1 Year VIP Plan for unlimited downloads!`,
            downloadLimit: limit,
            paidDownloadsUsed: paidUsed,
            remainingPaidDownloads: 0,
          });
        }

        user.subscription.paidDownloadsUsed = paidUsed + 1;
        await user.save();

        const remaining = Math.max(0, limit - user.subscription.paidDownloadsUsed);
        return res.status(200).json({
          success: true,
          allowed: true,
          isSubscribed: true,
          downloadLimit: limit,
          paidDownloadsUsed: user.subscription.paidDownloadsUsed,
          remainingPaidDownloads: remaining,
          message: `Post downloaded! You have ${remaining} template download${remaining === 1 ? "" : "s"} remaining in your plan.`,
        });
      }

      return res.status(200).json({
        success: true,
        allowed: true,
        isSubscribed: true,
        message: "Download permitted (VIP Unlimited)",
        freeDownloadsUsed: user.freeDownloadsUsed ?? 0,
        freeDownloadsLimit: 3,
        remainingFreeDownloads: null,
      });
    }

    const currentUsed = user.freeDownloadsUsed ?? 0;
    if (currentUsed >= 3) {
      return res.status(403).json({
        success: false,
        allowed: false,
        isSubscribed: false,
        message: "You have used your 3 free downloads. Please upgrade to a subscription for unlimited downloads.",
        freeDownloadsUsed: currentUsed,
        freeDownloadsLimit: 3,
        remainingFreeDownloads: 0,
      });
    }

    user.freeDownloadsUsed = currentUsed + 1;
    await user.save();

    const remaining = Math.max(0, 3 - user.freeDownloadsUsed);

    return res.status(200).json({
      success: true,
      allowed: true,
      isSubscribed: false,
      message:
        remaining === 0
          ? "Post downloaded! You have used all 3 free downloads. Upgrade for unlimited downloads."
          : `Post downloaded! You have ${remaining} free download${remaining === 1 ? "" : "s"} remaining.`,
      freeDownloadsUsed: user.freeDownloadsUsed,
      freeDownloadsLimit: 3,
      remainingFreeDownloads: remaining,
    });
  } catch (error) {
    console.error("Record download error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// POST /auth/subscription/reset
const resetSubscription = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);
    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const user = auth.user;
    user.freeDownloadsUsed = 0;
    user.subscription = {
      isSubscribed: false,
      planId: null,
      planName: "Free Plan",
      startDate: null,
      expiryDate: null,
      status: "inactive",
      amountPaid: 0,
      paymentId: null,
      paymentMethod: null,
      downloadLimit: null,
      paidDownloadsUsed: 0,
    };

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Subscription reset to free plan (3 free downloads restored)",
      user: toPublicUser(user),
    });
  } catch (error) {
    console.error("Reset subscription error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

const crypto = require("crypto");

// POST /auth/subscription/create-order
const createRazorpayOrder = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);
    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const { planId = "yearly", amount = 999, currency = "INR" } = req.body;
    const amountInPaise = Math.round(Number(amount) * 100);

    const keyId = process.env.RAZORPAY_KEY_ID || "rzp_test_U4LneezHIqi0LF";
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    let orderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    let qrCodeUrl = null;
    let upiIntentString = `upi://pay?pa=digitalcontent.rzp@icici&pn=DigitalContent&am=${Number(amount)}&cu=INR&tn=Sub_${planId}`;

    if (keySecret && keySecret !== "placeholder" && keyId !== "rzp_test_placeholder") {
      try {
        const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${authHeader}`,
          },
          body: JSON.stringify({
            amount: amountInPaise,
            currency,
            receipt: `rcpt_${auth.user._id.toString().slice(-8)}_${Date.now()}`,
            notes: {
              userId: auth.user._id.toString(),
              planId,
            },
          }),
        });

        const rzpData = await rzpResponse.json();
        if (rzpData && rzpData.id) {
          orderId = rzpData.id;
        }

        // Generate dynamic Razorpay UPI QR code if supported/activated for merchant
        try {
          const qrResponse = await fetch("https://api.razorpay.com/v1/payments/qr_codes", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Basic ${authHeader}`,
            },
            body: JSON.stringify({
              type: "upi_qr",
              name: `Sub_${planId}_${auth.user.name.slice(0, 15)}`,
              usage: "single_use",
              fixed_amount: true,
              payment_amount: amountInPaise,
              description: `Subscription ${planId}`,
              notes: {
                orderId,
                userId: auth.user._id.toString(),
                planId,
              },
            }),
          });
          const qrData = await qrResponse.json();
          if (qrData?.image_url) {
            qrCodeUrl = qrData.image_url;
          }
          if (qrData?.payload_details?.upi_intent) {
            upiIntentString = qrData.payload_details.upi_intent;
          }
        } catch (qrErr) {
          console.warn("Razorpay dynamic QR creation notice (uses standard UPI string):", qrErr.message);
        }
      } catch (rzpErr) {
        console.warn("Razorpay order API call warning, using generated orderId:", rzpErr.message);
      }
    }

    // Dynamic QR fallback URL using standard Google Charts API with upiIntentString
    if (!qrCodeUrl) {
      qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiIntentString)}`;
    }

    return res.status(200).json({
      success: true,
      orderId,
      amount: amountInPaise,
      currency,
      keyId,
      planId,
      qrCodeUrl,
      upiIntentString,
      user: {
        name: auth.user.name,
        email: auth.user.email,
      },
    });
  } catch (error) {
    console.error("Create Razorpay order error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not create payment order",
    });
  }
};

// POST /auth/subscription/verify-payment
const verifyRazorpayPayment = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);
    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      planId = "yearly",
      planName = "1 Year VIP Plan",
      durationMonths = 12,
      amountPaid = 999,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({
        success: false,
        message: "Order ID and Payment ID are required",
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keySecret && keySecret !== "placeholder" && razorpay_signature) {
      const generatedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      if (generatedSignature !== razorpay_signature) {
        return res.status(400).json({
          success: false,
          message: "Payment verification failed. Invalid signature.",
        });
      }
    }

    const user = auth.user;
    const startDate = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + Math.max(1, Number(durationMonths)) * 30);

    const downloadLimit =
      planId === "yearly" ? null : planId === "festival_3m" ? 150 : 50;

    user.subscription = {
      isSubscribed: true,
      planId: String(planId),
      planName: String(planName),
      startDate,
      expiryDate,
      status: "active",
      amountPaid: Number(amountPaid),
      paymentId: razorpay_payment_id,
      paymentMethod: "Razorpay",
      downloadLimit,
      paidDownloadsUsed: 0,
    };

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Payment verified and subscription activated successfully",
      subscription: user.subscription,
      user: toPublicUser(user),
    });
  } catch (error) {
    console.error("Verify Razorpay payment error:", error);
    return res.status(500).json({
      success: false,
      message: "Payment verification failed",
    });
  }
};

// POST /auth/subscription/check-order-status
const checkOrderStatus = async (req, res) => {
  try {
    const auth = await getUserFromRequest(req);
    if (!auth.user) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const { orderId } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, message: "orderId is required" });
    }

    // Check if user's subscription already recorded this order
    if (auth.user.subscription?.paymentId?.includes(orderId)) {
      return res.status(200).json({
        success: true,
        status: "paid",
        isSubscribed: true,
      });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || "rzp_test_U4LneezHIqi0LF";
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keySecret && keySecret !== "placeholder" && keyId !== "rzp_test_placeholder" && orderId.startsWith("order_")) {
      try {
        const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const rzpResponse = await fetch(`https://api.razorpay.com/v1/orders/${orderId}/payments`, {
          headers: { Authorization: `Basic ${authHeader}` },
        });
        const data = await rzpResponse.json();
        const payments = data?.items || [];
        const captured = payments.find((p) => p.status === "captured");

        if (captured) {
          return res.status(200).json({
            success: true,
            status: "paid",
            paymentId: captured.id,
          });
        }
      } catch (err) {
        console.warn("Check order status warning:", err.message);
      }
    }

    return res.status(200).json({
      success: true,
      status: "pending",
    });
  } catch (error) {
    console.error("Check order status error:", error);
    return res.status(500).json({ success: false, message: "Error checking status" });
  }
};

// Webhook handling
const handleRazorpayWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;
    const signature = req.headers["x-razorpay-signature"];

    if (webhookSecret && signature) {
      const shasum = crypto.createHmac("sha256", webhookSecret);
      shasum.update(JSON.stringify(req.body));
      const digest = shasum.digest("hex");
      if (digest !== signature) {
        return res.status(400).json({ success: false, message: "Invalid webhook signature" });
      }
    }

    const event = req.body?.event;
    if (event === "payment.captured" || event === "order.paid") {
      const paymentEntity = req.body?.payload?.payment?.entity;
      const notes = paymentEntity?.notes || req.body?.payload?.order?.entity?.notes || {};
      const userId = notes.userId;
      const planId = notes.planId || "yearly";

      if (userId) {
        const user = await User.findById(userId);
        if (user && !user.subscription?.isSubscribed) {
          const durationMonths = planId === "yearly" ? 12 : planId === "festival_3m" ? 3 : 1;
          const expiryDate = new Date();
          expiryDate.setDate(expiryDate.getDate() + durationMonths * 30);

          user.subscription = {
            isSubscribed: true,
            planId,
            planName: `${planId} Plan`,
            startDate: new Date(),
            expiryDate,
            status: "active",
            amountPaid: (paymentEntity?.amount || 99900) / 100,
            paymentId: paymentEntity?.id || `wh_${Date.now()}`,
            paymentMethod: paymentEntity?.method || "Razorpay Webhook",
            downloadLimit: planId === "yearly" ? null : 50,
            paidDownloadsUsed: 0,
          };
          await user.save();
        }
      }
    }

    return res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("Webhook processing error:", err);
    return res.status(500).json({ success: false });
  }
};

const saveFcmToken = async (req, res) => {
  try {
    const { token, fcmToken } = req.body;
    const resolvedToken = token || fcmToken;

    if (!resolvedToken) {
      return res.status(400).json({
        success: false,
        message: "FCM token is required"
      });
    }

    // ✅ Validate token format
    if (resolvedToken.length < 20) {
      return res.status(400).json({
        success: false,
        message: "Invalid FCM token format"
      });
    }

    const resolved = await resolveUserFromRequest(req);
    if (!resolved.user) {
      return res.status(resolved.status || 401).json({
        success: false,
        message: resolved.message || "User not authenticated",
      });
    }

    const user = resolved.user;

    // ✅ Duplicate token handling: remove this token from other users
    await User.updateMany(
      { fcmToken: resolvedToken, _id: { $ne: user._id } },
      { $unset: { fcmToken: "" } }
    );

    // ✅ Save token to current user
    user.fcmToken = resolvedToken;
    await user.save();

    console.log(`[FCM] ✅ Token saved for user: ${user.email} (${user._id})`);
    console.log(`[FCM] Token preview: ${resolvedToken.slice(0, 30)}...`);

    return res.status(200).json({
      success: true,
      message: "FCM token saved successfully",
      tokenPreview: `${resolvedToken.slice(0, 20)}...`
    });
  } catch (error) {
    console.error("[FCM] ❌ saveFcmToken error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  resolveUserFromRequest,
  getUserFromRequest,
  isUserSubscribed,
  getAllUsers,
  getUser,
  updateUser,
  deleteUser,
  logout,
  getSubscriptionStatus,
  upgradeSubscription,
  recordDownload,
  resetSubscription,
  createRazorpayOrder,
  verifyRazorpayPayment,
  checkOrderStatus,
  handleRazorpayWebhook,
  saveFcmToken,
};