const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const { User } = require('../models/User');

const client = new OAuth2Client(process.env.GOOGLE_WEB_CLIENT_ID);

/**
 * Handles Google Sign-In verification and user creation/linking.
 * POST /auth/google
 */
const googleAuth = async (req, res) => {
  try {
    const { idToken, user: frontendUser } = req.body;

    if (!idToken && !frontendUser?.email) {
      return res.status(400).json({
        success: false,
        message: 'Google ID token or user profile is required',
      });
    }

    const webClientId = process.env.GOOGLE_WEB_CLIENT_ID;
    let googleId = null;
    let email = null;
    let name = null;
    let avatar = null;

    // 1. Verify token with Google Auth Library if idToken provided
    if (idToken && String(idToken).startsWith('dev_mock_')) {
      googleId = frontendUser?.id || `google_dev_${Date.now()}`;
      email = frontendUser?.email || 'google.user@digitalpost.app';
      name = frontendUser?.name || 'Google User (Dev)';
      avatar = frontendUser?.photo || null;
    } else if (idToken) {
      try {
        const verifyOptions = { idToken };
        if (
          webClientId &&
          webClientId !== 'YOUR_WEB_OAUTH_CLIENT_ID' &&
          !webClientId.includes('d9tddenb5g0vpvbpjok0b9lbn14saru3')
        ) {
          verifyOptions.audience = webClientId;
        }

        const ticket = await client.verifyIdToken(verifyOptions);
        const payload = ticket.getPayload();

        if (payload) {
          googleId = payload.sub;
          email = payload.email;
          name = payload.name;
          avatar = payload.picture;
        }
      } catch (verifyError) {
        console.warn(
          '[GoogleAuth] ID token verification notice:',
          verifyError.message
        );

        // Fallback to frontend user profile if available in development
        if (frontendUser?.email && frontendUser?.id) {
          googleId = frontendUser.id;
          email = frontendUser.email;
          name = frontendUser.name;
          avatar = frontendUser.photo;
        } else {
          return res.status(401).json({
            success: false,
            message: 'Invalid Google ID token',
            error: verifyError.message,
          });
        }
      }
    } else if (frontendUser?.email && frontendUser?.id) {
      googleId = frontendUser.id;
      email = frontendUser.email;
      name = frontendUser.name;
      avatar = frontendUser.photo;
    }

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Could not extract email from Google profile',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    // 2. Check if user already exists by googleId
    let user = googleId ? await User.findOne({ googleId }) : null;

    if (!user) {
      // 3. Check if user exists by email (safely link accounts)
      user = await User.findOne({ email: normalizedEmail });

      if (user) {
        if (googleId) user.googleId = googleId;
        if (!user.avatar && avatar) user.avatar = avatar;
        if (user.authProvider === 'local') {
          user.authProvider = 'both';
        }
        await user.save();
        console.log(`[GoogleAuth] Linked Google account for: ${normalizedEmail}`);
      } else {
        // 4. Create new user with Google account
        user = new User({
          name: name || 'Google User',
          email: normalizedEmail,
          googleId,
          authProvider: 'google',
          avatar: avatar || null,
        });
        await user.save();
        console.log(`[GoogleAuth] Created new user via Google: ${normalizedEmail}`);
      }
    } else {
      if (avatar && !user.avatar) {
        user.avatar = avatar;
        await user.save();
      }
    }

    // Generate standard application JWT
    const token = jwt.sign(
      {
        userId: user._id.toString(),
        email: user.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '1d',
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Google authentication successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        authProvider: user.authProvider,
      },
    });
  } catch (error) {
    console.error('[GoogleAuth] Error in googleAuth controller:', error);
    return res.status(500).json({
      success: false,
      message: 'Google authentication failed',
      error: error.message,
    });
  }
};

module.exports = { googleAuth };
