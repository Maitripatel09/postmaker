
import API, { tokenStorage } from "./api";

// SIGN IN
export async function signin(email, password) {
  try {
    const res = await API.post("/auth/signin", {
      email: email.trim().toLowerCase(),
      password,
    });

    if (res.data?.token) {
      await tokenStorage.set(res.data.token);
    } else {
      console.warn("Sign in succeeded, but no token was returned.");
    }

    return res.data;
  } catch (error) {
    console.log("SIGN IN ERROR:", error.message);
    console.log("SIGN IN STATUS:", error.response?.status ?? "No response");
    console.log("SIGN IN RESPONSE:", error.response?.data ?? "No response data");
    throw error;
  }
}

// SIGN UP
export async function signup(name, email, password) {
  try {
    const res = await API.post("/auth/signup", {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });

    if (res.data?.token) {
      await tokenStorage.set(res.data.token);
    }

    return res.data;
  } catch (error) {
    console.log("SIGN UP ERROR:", error.message);
    console.log("SIGN UP STATUS:", error.response?.status ?? "No response");
    console.log("SIGN UP RESPONSE:", error.response?.data ?? "No response data");
    throw error;
  }
}

// FORGOT PASSWORD
export async function forgotPassword(email) {
  try {
    const res = await API.post("/auth/forgot-password", {
      email: email.trim().toLowerCase(),
    });

    return res.data;
  } catch (error) {
    console.log("FORGOT PASSWORD ERROR:", error.message);
    throw error;
  }
}

// VERIFY OTP
export async function verifyOtp(email, otp) {
  try {
    const res = await API.post("/auth/verify-otp", {
      email: email.trim().toLowerCase(),
      otp: String(otp).trim(),
    });

    return res.data;
  } catch (error) {
    console.log("VERIFY OTP ERROR:", error.message);
    throw error;
  }
}

// RESET PASSWORD
export async function resetPassword(email, password, confirmPassword) {
  try {
    const res = await API.post("/auth/reset-password", {
      email: email.trim().toLowerCase(),
      password,
      confirmPassword,
    });

    return res.data;
  } catch (error) {
    console.log("RESET PASSWORD ERROR:", error.message);
    throw error;
  }
}

// GET ALL USERS
export async function getAllUsers() {
  try {
    const res = await API.get("/auth/users");
    return res.data;
  } catch (error) {
    console.log("GET ALL USERS ERROR:", error.message);
    throw error;
  }
}

// GET SIGNED-IN USER PROFILE
export async function getUser() {
  try {
    const res = await API.get("/auth/user");
    return res.data;
  } catch (error) {
    console.log("GET USER ERROR:", error.message);
    throw error;
  }
}

// UPDATE SIGNED-IN USER PROFILE
export async function updateUser(data) {
  try {
    const res = await API.put("/auth/user", data);
    return res.data;
  } catch (error) {
    console.log("UPDATE USER ERROR:", error.message);
    throw error;
  }
}

// DELETE SIGNED-IN USER ACCOUNT
export async function deleteUser() {
  try {
    const res = await API.delete("/auth/user");

    await tokenStorage.clear();

    return res.data;
  } catch (error) {
    console.log("DELETE USER ERROR:", error.message);
    throw error;
  }
}

// LOGOUT
export async function logout() {
  try {
    const res = await API.post("/auth/logout");
    return res.data;
  } catch (error) {
    console.log("LOGOUT API ERROR:", error.message);
    throw error;
  } finally {
    await tokenStorage.clear();
    try {
      const { signOutFromGoogle } = require('../utils/googleAuth');
      await signOutFromGoogle();
    } catch (e) {
      // Ignored if Google sign in not initialized
    }
  }
}

// GET SUBSCRIPTION STATUS & DOWNLOADS
export async function getSubscriptionStatus() {
  try {
    const res = await API.get("/auth/subscription");
    return res.data;
  } catch (error) {
    console.log("GET SUBSCRIPTION ERROR:", error.message);
    throw error;
  }
}

// UPGRADE SUBSCRIPTION
export async function upgradeSubscription(planData) {
  try {
    const res = await API.post("/auth/subscription/upgrade", planData);
    return res.data;
  } catch (error) {
    console.log("UPGRADE SUBSCRIPTION ERROR:", error.message);
    throw error;
  }
}

// RECORD DOWNLOAD
export async function recordImageDownload() {
  try {
    const res = await API.post("/auth/downloads/record");
    return res.data;
  } catch (error) {
    console.log("RECORD DOWNLOAD ERROR:", error.message);
    throw error;
  }
}

// RESET SUBSCRIPTION (TESTING)
export async function resetSubscription() {
  try {
    const res = await API.post("/auth/subscription/reset");
    return res.data;
  } catch (error) {
    console.log("RESET SUBSCRIPTION ERROR:", error.message);
    throw error;
  }
}
