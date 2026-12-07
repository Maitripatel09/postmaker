# Digital Content (Digitalpost) — Complete Project Documentation

Comprehensive technical and operational documentation for the **Digital Content (`Digitalpost`)** platform — a React Native CLI Android/iOS mobile application backed by a Node.js, Express, and MongoDB API server for creating branded festival, business, and daily social media posts.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [System Architecture](#3-system-architecture)
4. [Repository Structure](#4-repository-structure)
5. [Frontend Architecture & Features](#5-frontend-architecture--features)
6. [Calendar, Festival Matching & Template System](#6-calendar-festival-matching--template-system)
7. [Authentication & User Management](#7-authentication--user-management)
8. [Subscription & Razorpay Payment Flow](#8-subscription--razorpay-payment-flow)
9. [Push Notifications & Cron Automation](#9-push-notifications--cron-automation)
10. [Backend API Reference](#10-backend-api-reference)
11. [Database Models (MongoDB / Mongoose)](#11-database-models-mongodb--mongoose)
12. [Environment Variables & Configuration](#12-environment-variables--configuration)
13. [Setup, Run & Testing Commands](#13-setup-run--testing-commands)
14. [Operational Notes & Troubleshooting](#14-operational-notes--troubleshooting)

---

## 1. Project Overview

**Digital Content** enables small businesses and individuals to create ready-to-share promotional posters, festival greetings, and custom social posts with automated business branding (logo, contact details, watermarks, custom frames) in **English (`en`)**, **Hindi (`hi`)**, and **Gujarati (`gu`)**.

### Core Capabilities
- **Dynamic Festival & Event Dashboard**: Displays Today's event templates and the next 3 unique upcoming events sourced from multi-year calendar JSON files (`2026`–`2030` and extensible to additional year JSONs).
- **Upcoming Events Calendar**: Interactive full-year calendar view supporting filtering by date and year selection (`1989`–`2050` UI picker backed by backend calendar data).
- **Multi-Language Template Catalog**: Starter curated templates, Cloudinary-synced assets, and auto-generated festival templates with English, Hindi, and Gujarati localization.
- **Full Canvas Post Editor**: Supports Photo, Video, Logo, Image-to-Video, and Digital Card workflows with text styling, stickers, backgrounds, business frames, watermarks, audio tracks, layer management, drafts, downloads, and native sharing.
- **Business Profiles**: Multi-business management with light/dark logos, watermarks, social links, and business categories used to personalize Dashboard sections.
- **Monetization & Quotas**: 3 free downloads per account, 4 paid membership tiers (`monthly`, `festival_3m`, `half_yearly`, `yearly`), Razorpay order creation, UPI QR/Intent checkout, payment signature verification, and webhook support.
- **Automated Push Notifications**: Firebase Cloud Messaging (FCM) + Notifee local foreground presentation, in-app notification center, and IST-scheduled `node-cron` daily campaigns.

---

## 2. Tech Stack

### Frontend (`d:\InnovateIQ`)
- **Framework**: React Native `0.87.1` (CLI, TypeScript `^6.0.3`, React `19.2.3`)
- **Navigation**: `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`
- **Networking & Storage**: `axios`, `@react-native-async-storage/async-storage`
- **Auth**: `@react-native-google-signin/google-signin`
- **Media & Canvas**: `react-native-fast-image`, `react-native-image-picker`, `@react-native-community/image-editor`, `react-native-view-shot`, `@react-native-camera-roll/camera-roll`, `react-native-share`, `react-native-svg`, `react-native-video`
- **Notifications**: `@react-native-firebase/app`, `@react-native-firebase/messaging`, `@notifee/react-native`
- **UI & Forms**: `react-hook-form`, `@react-native-vector-icons/ionicons`, `react-native-calendars`, `react-native-modal-datetime-picker`, `react-native-otp-entry`, `react-native-safe-area-context`
- **Testing**: `jest`, `eslint`, Maestro UI smoke flows (`.maestro/flows/`)

### Backend (`d:\InnovateIQ\Digitalpost-backend`)
- **Runtime & Web Framework**: Node.js (`>= 22.11.0`), Express `^5.2.1`
- **Database**: MongoDB with Mongoose `^9.11.1`
- **Auth & Security**: `jsonwebtoken`, `bcrypt` / `bcryptjs`, `google-auth-library`, `nodemailer` (Gmail SMTP OTP)
- **Push Messaging**: `firebase-admin` `^14.5.1` (modular `firebase-admin/app` & `firebase-admin/messaging` API)
- **Scheduling**: `node-cron` `^4.6.0` (timezone `Asia/Kolkata`)
- **Media**: Cloudinary REST API integration + local static asset serving (`/assets/templates`)
- **Payments**: Razorpay Orders & QR Codes REST API + HMAC-SHA256 verification

---

## 3. System Architecture

```mermaid
flowchart LR
    RN["React Native App (Android / iOS)"]
    API["Express Backend (:5000)"]
    DB[("MongoDB Atlas")]
    FCM["Firebase Cloud Messaging (FCM v1)"]
    CLD["Cloudinary CDN & API"]
    RZP["Razorpay API & Webhooks"]
    SMTP["Gmail SMTP (OTP)"]

    RN -->|"REST + Bearer JWT / Firebase ID Token"| API
    API <--> DB
    API -->|"Admin SDK (Service Account)"| FCM
    FCM -->|"Push Payload"| RN
    API <-->|"Sync & Fetch Assets"| CLD
    RN -->|"Load Images / Videos"| CLD
    API <-->|"Orders / UPI QR / Verify"| RZP
    API -->|"Password Reset OTP"| SMTP
```

### Android Development Connectivity
In development (`__DEV__`), [src/api/api.ts](file:///d:/InnovateIQ/src/api/api.ts) probes `/api/health` across candidate URLs (Metro bundle host `:5000`, `127.0.0.1:5000`, `localhost:5000`, Android emulator `10.0.2.2:5000`) and persists the working base URL in `AsyncStorage` (`@digitalpost_api_base_url`). Running `npm run android` also executes `scripts/android-backend-port-forward.js` (`adb reverse`) for USB devices.

---

## 4. Repository Structure

### Root Workspace (`d:\InnovateIQ`)
```text
d:\InnovateIQ\
├── App.tsx                          # Root SafeAreaProvider + ThemeProvider + AppNavigator
├── index.js                         # Registers FCM background handler + AppRegistry
├── package.json                     # Frontend deps, Jest, ESLint, Maestro UI scripts
├── app.json                         # App name ("Digitalpost")
├── catalog.json                     # Bundled icon/sticker/category catalog metadata
├── android/                         # Android native Gradle project (com.digitalpost)
│   └── app/
│       ├── build.gradle             # applicationId "com.digitalpost", Hermes enabled
│       ├── google-services.json     # Firebase Android client config
│       └── src/main/
│           ├── AndroidManifest.xml  # Permissions + FCM default channel ("festivals_channel")
│           └── java/com/digitalpost/
│               ├── MainActivity.kt
│               ├── MainApplication.kt
│               ├── DigitalNotificationHelper.kt
│               ├── DigitalNotificationModule.kt
│               ├── DigitalNotificationPackage.kt
│               └── DigitalNotificationReceiver.kt
├── scripts/
│   └── android-backend-port-forward.js
├── .maestro/flows/                  # Automated Android E2E UI smoke test YAML flows
└── src/                             # React Native TypeScript & JS source
```

### Frontend `src/` Modules
```text
src/
├── AppNavigator.tsx                 # Root stack (Welcome/Home, Auth, Loading, Dashboard, Notifications)
├── BottomTabNavigator.tsx           # Bottom tabs (Home, CustomPost, Profile) + FCM listeners
├── HomeScreen.tsx                   # Welcome / landing screen
├── SignInScreen.tsx                 # Email/password + Google Sign-In
├── SignupScreen.tsx                 # Account registration
├── ForgotPasswordScreen.tsx         # Request OTP
├── OtpVerificationScreen.tsx        # Verify email OTP
├── ResetPasswordScreen.tsx          # Reset password
├── LoadingScreen.tsx                # Session bootstrap & routing to Dashboard
├── Authstorage.ts                   # Auth storage utilities
├── catalogService.ts                # Sticker/background catalog fetcher & AsyncStorage cache
├── stickerService.ts                # Sticker catalog service
├── assets.ts / extraStickers.ts     # Bundled visual assets & extended stickers
├── api/
│   ├── api.ts                       # Axios instance, dev URL probing, JWT tokenStorage
│   ├── auth.js                      # Auth, user, subscription, download, FCM API calls
│   ├── business.ts                  # Business CRUD API calls
│   ├── posts.js                     # User post CRUD API calls
│   └── templates.ts                 # Template & calendar API calls + event normalization
├── Home/
│   ├── DashboardScreen.tsx          # Main dashboard (header, search, shortcuts, banners, today & 3 upcoming festivals, business, inspiration)
│   ├── UpcomingPosts.tsx            # Full Upcoming Calendar & date filter screen
│   ├── CreateScreen.tsx             # Full canvas editor (layers, text, stickers, frames, watermarks, audio, export)
│   ├── TemplateDetailScreen.tsx     # Template preview, language switch (en/hi/gu), related images/videos
│   ├── BackgroundScreen.tsx         # Background selector
│   ├── StickerScreen.tsx            # Sticker picker
│   ├── NotificationsModal.tsx       # In-app notification inbox
│   ├── festivals.ts                 # Canonical festival normalization, deduplication, matching, API aggregation
│   ├── festivalKeywords.ts          # Festival keyword definitions
│   ├── sections.ts                  # Section categorization (business, offers, thoughts, inspiring, video)
│   ├── templates.ts                 # Template types & backendToTemplate transformer
│   ├── templateApi.ts               # Dynamic template API helpers & language persistence
│   ├── FrameTemplateElements.ts     # Frame element builders for CreateScreen
│   ├── audioTracks.ts / backgrounds.ts / Sticker.ts / assets.ts
│   └── components/                  # AudioPanel, DraftsListModal, LayerManagerModal, WatermarkModal
├── CustomPost/
│   └── CustomPostScreen.tsx         # Browse festivals & templates to customize
├── Profile/
│   ├── ProfileScreen.tsx            # Account profile, business selector, drafts/downloads, language & theme settings
│   ├── BusinessDetailsScreen.tsx    # Create/edit business branding details
│   ├── FramesScreen.tsx             # Business frame styles & export dimensions
│   └── PolicyScreen.tsx             # Privacy Policy, Terms, Refund policy viewer
├── Subscription/
│   └── SubscriptionModal.tsx        # VIP paywall, plan carousel, Razorpay/UPI payment UI
├── components/                      # Shared UI components (AppHeader, AppModal, Buttons, CategoryChip, SearchBar, etc.)
├── theme/
│   ├── ThemeContext.tsx             # Light/Dark theme provider
│   └── designTokens.ts
└── utils/
    ├── notifications.ts             # FCM v27 + Notifee channel/handlers + pull-based notification helpers
    ├── subscription.ts              # Plans, free/paid download quota checks, Razorpay client flow
    ├── permissions.ts               # Camera, media, storage, Android 13+ notification permissions
    ├── googleAuth.ts                # Google Sign-In helper
    └── getErrorMessage.js           # Safe error message extractor
```

### Backend (`d:\InnovateIQ\Digitalpost-backend`)
```text
Digitalpost-backend/
├── index.js                         # Express setup, MongoDB connection, startup syncs, cron launch
├── package.json
├── exportCatalogJson.js             # Catalog export script
├── generateFestivalPosters.js       # Festival poster generator utility
├── exports/catalog.json
├── __tests__/                       # Node test runner unit & integration tests
└── src/
    ├── config/                      # Firebase Admin SDK service account JSON
    ├── controllers/                 # Route handlers (auth, user, business, calendar, notifications, posts, templates)
    ├── data/
    │   ├── calendar/                # 2026.json .. 2030.json event calendars
    │   ├── templates/               # Static fallback/festival poster images
    │   ├── festivalInventory.json   # Discovered festival occurrence metadata
    │   ├── generatedFestivalPosters.json # Manifest of generated poster Cloudinary URLs
    │   └── starterTemplates.js      # 27 curated starter templates (with en/hi/gu copy)
    ├── jobs/
    │   └── calendarCron.js          # Scheduled IST cron tasks
    ├── middleware/
    │   └── requireAdminKey.js       # Protects admin template endpoints via x-template-admin-key
    ├── models/                      # Mongoose schemas (User, Business, Post, Template, CalendarEvent, NotificationLog, NotificationMessage)
    ├── routes/                      # Express routers
    └── services/                    # Business logic (calendar sync, festival config/generator, Cloudinary sync, rotation, notifications)
```

---

## 5. Frontend Architecture & Features

### Navigation Hierarchy
1. **`AppNavigator` (`src/AppNavigator.tsx`)**:
   - Checks JWT token existence via `tokenStorage.get()` on launch (`Home` when signed out, `Loading` when signed in).
   - Stack screens: `Home`, `SignIn`, `SignUp`, `ForgotPassword`, `OtpVerification`, `ResetPassword`, `Loading`, `Dashboard` (`BottomTabNavigator`), `Notifications` (`NotificationsModal`).
2. **`BottomTabNavigator` (`src/BottomTabNavigator.tsx`)**:
   - Initializes FCM foreground & token-refresh listeners via `setupNotificationListeners()`.
   - Tabs: **Home** (`DashboardScreen`), **Custom Post** (`CustomPostScreen`), **Profile** (`ProfileScreen`).

### Core User Screens
- **Dashboard (`DashboardScreen.tsx`)**:
  - Fixed header with IIQT Digital Content branding, user avatar shortcut to Profile, search input, and 5 creation shortcuts (`Photo`, `Video`, `Logo`, `Image to Video`, `Digital Card`).
  - Auto-advancing promotional banner carousel.
  - **Today's Post**: Shows templates strictly matching today's local date event (`todayFestival`), with an `Upcoming` link to `UpcomingScreen`.
  - **Upcoming Festivals**: Displays the next 3 unique upcoming events sorted chronologically, each showing event name, emoji, local date + remaining days (`DD MMM YYYY · in N days`), a 3-column template grid, and a `View All` view.
  - **Business & Inspiration**: Personalized section for the user's business category and a mixed image/video inspiration grid (`Post & Templates`).
- **Upcoming Calendar (`UpcomingPosts.tsx`)**:
  - Fetches future events from backend calendar APIs and yearly calendar endpoints, displays chronological cards with date badges, and includes an interactive month/year date-picker modal (`1989`–`2050`) with event indicator dots.
- **Post Editor (`CreateScreen.tsx`)**:
  - Interactive canvas supporting draggable/resizable text, images, stickers, business frame overlays (`BUSINESS_FRAMES`), custom dimensions (`FRAME_TYPES`), watermarks, background swapping, audio track attachment, layer reordering (`LayerManagerModal`), draft saving (`@digitalpost_drafts_v1_<uid>`), gallery export (with quota check via `recordImageDownload`), and sharing.
- **Profile & Settings (`ProfileScreen.tsx`)**:
  - Account details editing & logout/deletion, Business profile switching (`BusinessDetailsScreen`), custom frame selection (`FramesScreen`), Saved Drafts & Downloads viewer, Content Language preference (`English`, `Hindi`, `Gujarati` persisted in `AsyncStorage`), Dark/Light Theme toggle, WhatsApp support, and legal policies (`PolicyScreen`).

---

## 6. Calendar, Festival Matching & Template System

### Single Source of Truth (Calendar JSONs)
- Calendar files reside in `Digitalpost-backend/src/data/calendar/<YYYY>.json` (`2026.json` through `2030.json`).
- Each file maps months and formatted date strings to either a single event object `{ event, type, extras }` or an array of event objects when multiple observances share a date (e.g., `January 14, 2027` has both `Lohri` and `Makar Sankranti`).
- `calendarSyncService.js` and `festivalTemplateGenerator.js` scan `src/data/calendar/` dynamically for `/^\d{4}\.json$/` files via `discoverCalendarYears()`, handle multi-event arrays cleanly, and remove stale `User Calendar JSON` records no longer present in the source files.
- `calendarSyncService.js` executes automatically on server startup (`Digitalpost-backend/index.js`) and monthly via cron (`0 3 1 * *` IST).

### Canonical Normalization, Deduplication & Exclusions
- **Canonical Key Resolution (`normalizeFestivalKey`)**: Both backend (`festivalTemplateConfig.js`) and frontend (`src/Home/festivals.ts`) normalize event aliases and localized names into canonical identifiers:
  - `Christmas` / `Merry Christmas` / `Xmas` / `क्रिसमस` / `નાતાલ` → `christmas`
  - `English New Year` / `New Year` → `new-year` (while keeping `gujarati-new-year`, `parsi-new-year`, `islamic-new-year`, and `new-years-eve` distinct)
  - `Makar Sankranti` / `Makara Sankranti` / `Uttarayan` → `makar-sankranti`
  - `Kali Chaudas` / `Narak Chaturdashi` → `kali-chaudas`
  - `Rakhi` / `Raksha Bandhan` → `raksha-bandhan`
  - Apostrophe/punctuation variants (`children-s-day` / `Children's Day` → `childrens-day`, `Rama Navami *Smarta` / `*ISKCON` → `rama-navami`, etc.)
- **Exclusions**: `isExcludedDashboardFestival` excludes `"Shortest Day of Year"` / `"Shortest Days of Year"` from Dashboard/Upcoming festival sections; `calendarVisibility.js` filters minor recurring lunar observances (such as *ekadashi*, *pradosh*, *amavasya*, and minor *purnima* entries while preserving *Guru Purnima* and *Buddha Purnima*) from visible calendar lists.

### Template Identification & Matching Logic (`getFestivalTemplates`)
Templates come from 3 backend sources stored in MongoDB `Template`:
1. **Starter Catalog** (`starterTemplates.js`, 27 curated templates with multilingual translations).
2. **Generated Festival Posters** (`festivalTemplateGenerator.js` + `generatedFestivalPosters.json`, generating `en`/`hi`/`gu` variants across all discovered calendar events).
3. **Cloudinary Imports** (`cloudinaryTemplateSyncService.js`, inferring `category`, `festivalKey`, and `tags` from Cloudinary `public_id`).

Frontend template matching (`getFestivalTemplates` in `src/Home/festivals.ts`) follows a strict 3-tier hierarchy to avoid weak keyword false positives (e.g., preventing `"holi"` from matching `"holiday"`):
1. **Explicit `festivalKey` Match**: If a template defines `festivalKey`, it matches **only** if its canonical key equals the target event's canonical key.
2. **Explicit Specific `category` Match**: If `category` is non-generic (not `Festival`, `National`, `Awareness`, `Business`, `Other`, etc.), it matches **only** if its canonical category equals the target event's canonical key.
3. **Normalized Tag & Whole-Phrase Boundary Match**: Otherwise, matches against normalized `tags` or word-boundary regex (`hasExactPhrase`) across title/category/tags/keywords.

---

## 7. Authentication & User Management

- **Local Auth**: `signupController.js` & `signinController.js` hash passwords with `bcrypt`/`bcryptjs` and issue signed JWTs (`JWT_SECRET`, `JWT_EXPIRES_IN`).
- **Google OAuth**: `googleAuthController.js` verifies Google ID tokens using `google-auth-library` (`GOOGLE_WEB_CLIENT_ID`), linking or creating accounts with `authProvider: 'google' | 'both'`.
- **Password Reset via OTP**: `forgotPasswordController.js` generates and hashes a time-limited OTP (`PasswordResetOTP` collection) and emails it via Gmail SMTP (`nodemailer`); `otpController.js` verifies it; `resetPasswordController.js` updates the password.
- **Request Auth Resolution (`userController.js`)**: `resolveUserFromRequest` accepts `Authorization: Bearer <token>` and validates either standard backend JWTs or Firebase ID tokens via Firebase Admin SDK.

---

## 8. Subscription & Razorpay Payment Flow

### Plans (`SUBSCRIPTION_PLANS` in `src/utils/subscription.ts`)
| Plan ID | Name | Duration | Price (INR) | Download Limit |
| :--- | :--- | :--- | :--- | :--- |
| `yearly` | 1 Year Membership Plan | 12 Months | ₹999 | Unlimited (`null`) |
| `half_yearly` | 6 Months Membership Plan | 6 Months | ₹699 | 60 (frontend) |
| `festival_3m` | 3 Months Membership Plan | 3 Months | ₹499 | 30 (frontend) / 150 (backend check) |
| `monthly` | 1 Month Starter Plan | 1 Month | ₹199 | 10 (frontend) / 50 (backend check) |

> **Note**: Verify alignment between frontend `SUBSCRIPTION_PLANS` download limits (`10`, `30`, `60`) and backend fallback limits in `userController.js` (`50`, `150`, `null`) before production release.

### Quota & Payment Workflow
- **Free Quota**: Users receive **3 free downloads** (`freeDownloadsUsed < 3`).
- **Download Check (`POST /auth/downloads/record`)**: Enforces either free quota or active plan `downloadLimit` and returns HTTP `403` when exhausted.
- **Order & Verification**:
  1. `POST /auth/subscription/create-order` creates a Razorpay order + dynamic UPI QR (`qr_codes` API or fallback QR URL) and returns `upiIntentString` + `orderId`.
  2. Client polls `POST /auth/subscription/check-order-status` or completes checkout.
  3. `POST /auth/subscription/verify-payment` verifies the Razorpay HMAC-SHA256 signature (`razorpay_order_id|razorpay_payment_id`) and activates `user.subscription`.
  4. `POST /auth/subscription/webhook` processes `payment.captured` / `order.paid` server-to-server events using `x-razorpay-signature`.

---

## 9. Push Notifications & Cron Automation

### Frontend (`index.js`, `src/utils/notifications.ts`, `AndroidManifest.xml`)
- **Android Manifest**: Declares `POST_NOTIFICATIONS` permission and `com.google.firebase.messaging.default_notification_channel_id` set to `festivals_channel`.
- **Foreground & Background**:
  - `index.js` registers `registerBackgroundNotificationHandler()` before `AppRegistry.registerComponent`.
  - `BottomTabNavigator.tsx` calls `setupNotificationListeners()` (`onMessage` displays local high-importance Notifee notifications on `festivals_channel`; `onTokenRefresh` syncs new tokens to `/auth/fcm-token`).
  - Only genuine FCM device tokens are stored and sent (synthetic `fcm_dev_` / `fcm_fallback_` tokens are rejected).

### Backend (`notificationService.js` & `calendarCron.js`)
- **Firebase Admin Initialization (`initFirebase`)**: Uses modular `firebase-admin/app` and `firebase-admin/messaging` (`getMessaging(app)`). Searches `FIREBASE_SERVICE_ACCOUNT_PATH`, `Digitalpost-backend/src/config/digital-content-57da3-firebase-adminsdk-fbsvc-ae516a60c6.json`, `firebase-service-account.json` paths, or `GOOGLE_APPLICATION_CREDENTIALS`.
- **Deduplication**: `NotificationLog` enforces a unique compound index `{ type, dateStr }` (`YYYY-MM-DD` in `Asia/Kolkata`) so scheduled daily pushes never send twice for the same day/category.
- **In-App Inbox**: `NotificationMessage` persists per-user notifications accessible via `/api/notifications/list` and `NotificationsModal.tsx`.
- **Invalid Token Cleanup**: Failed multicast sends with `registration-token-not-registered` / `invalid-registration-token` automatically clear stale `fcmToken` values in MongoDB.
- **Scheduled Cron Jobs (`calendarCron.js`, timezone `Asia/Kolkata`)**:
  - `0 3 1 * *`: Monthly calendar JSON sync (`syncCalendar()`) + dynamic festival `sortOrder` refresh.
  - `23 15 * * *` (3:23 PM IST): Tomorrow festival reminder notification check (`sendTomorrowFestivalNotifications()`).
  - `28 14 * * *` (2:28 PM IST): Daily automated notifications (`runDailyAutomatedNotifications()` — active Premium user notifications, all-user Business Growth tips, and Today's Festival wishes).

---

## 10. Backend API Reference

### Health & Static Assets (`Digitalpost-backend/index.js`)
- `GET /`, `GET /health`, `GET /api/health` — Server health status
- `GET /assets/templates/*` — Static files from `src/data/templates`

### Auth, Profile, Subscription & FCM (`/auth/*` & `/api/auth/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/auth/signup` | Register user account & return JWT |
| `POST` | `/auth/signin` | Authenticate with email/password |
| `POST` | `/auth/google` | Authenticate/link account via Google ID token |
| `POST` | `/auth/forgot-password` | Send 5-minute password reset OTP via email |
| `POST` | `/auth/verify-otp` | Verify email OTP |
| `POST` | `/auth/reset-password` | Update password after OTP verification |
| `POST` | `/auth/logout` | Logout authenticated session |
| `GET` | `/auth/users` | List all users (authenticated) |
| `GET` | `/auth/user` | Get current user profile & subscription details |
| `PUT` | `/auth/user` | Update current user `name` / `email` |
| `DELETE` | `/auth/user` | Delete user account & OTP records |
| `POST` | `/auth/fcm-token` | Save/re-assign user FCM push token |
| `GET` | `/auth/subscription` | Get active plan & download quota status |
| `POST` | `/auth/subscription/upgrade` | Activate/upgrade subscription |
| `POST` | `/auth/subscription/create-order` | Create Razorpay order & UPI QR payload |
| `POST` | `/auth/subscription/check-order-status` | Poll Razorpay payment capture status |
| `POST` | `/auth/subscription/verify-payment` | Verify Razorpay HMAC signature & activate plan |
| `POST` | `/auth/subscription/webhook` | Razorpay server webhook handler |
| `POST` | `/auth/subscription/reset` | Reset account back to Free Plan (testing/admin) |
| `POST` | `/auth/downloads/record` | Consume 1 download from free or paid quota |

### Templates (`/api/templates/*`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/templates` | Public | Paginated templates (`page`, `limit`, `language`, `category`, `mediaType`, `search`) |
| `GET` | `/api/templates/categories` | Public | Distinct active categories (`['All', ...]`) |
| `GET` | `/api/templates/for-today` | Public | Templates matching today's (or `?date=`) calendar events |
| `GET` | `/api/templates/upcoming-festivals` | Public | Upcoming festivals (`?days=30`, `?language=`) with matched templates |
| `GET` | `/api/templates/:id` | Public | Get single template by MongoDB ObjectId |
| `POST` | `/api/templates` | Admin Key | Create template |
| `PUT` | `/api/templates/:id` | Admin Key | Update template |
| `DELETE` | `/api/templates/:id` | Admin Key | Delete template |
| `POST` | `/api/templates/import` | Admin Key | Bulk import up to 500 templates |
| `POST` | `/api/templates/regenerate-festival` | Admin Key | Re-run festival template generator & sort order refresh |
| `POST` | `/api/templates/sync-cloudinary` | Admin Key | Import new Cloudinary images into MongoDB |

*(Admin endpoints require header `x-template-admin-key` verified by `src/middleware/requireAdminKey.js`.)*

### Calendar (`/api/calendar/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/calendar/upcoming` | Future active events (`date >= today`, `?state=Gujarat`, `?limit=`, `?category=`) |
| `GET` | `/api/calendar/today` | Events for today IST (`Asia/Kolkata`) |
| `GET` | `/api/calendar/dashboard` | Today's events + upcoming events from calendar JSONs / DB |
| `GET` | `/api/calendar/year/:year` | All active events for a specific year (`2020`–`2100`) |
| `GET` | `/api/calendar/search?q=` | Case-insensitive regex search on event name |
| `POST` | `/api/calendar/sync` | Trigger `syncCalendar()` manually (protect before production) |
| `POST` | `/api/calendar/test-notification` | Trigger dev test festival notification (disabled when `NODE_ENV=production`) |

### Businesses (`/business/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/business` | List businesses for `?userId=` |
| `POST` | `/business` | Create business profile |
| `GET` | `/business/all` | List all businesses |
| `GET` | `/business/categories` | List business categories |
| `GET` | `/business/:id` | Get single business |
| `PUT` | `/business/:id` | Update business profile |
| `DELETE` | `/business/:id` | Delete business profile |

### Custom Posts (`/posts/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/posts` | List user posts (`?userId=`, optional `?status=draft\|published`) |
| `POST` | `/posts` | Create post with canvas layers, stickers, audio, frames |
| `GET` | `/posts/:id` | Get post details |
| `PUT` | `/posts/:id` | Update post |
| `DELETE` | `/posts/:id` | Delete post |

### Notifications (`/api/notifications/*`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/notifications/status` | Firebase Admin config status, valid token count, recent logs |
| `POST` | `/api/notifications/test-daily` | Trigger daily automated notification suite |
| `POST` | `/api/notifications/test-push` | Send test push notification |
| `GET` | `/api/notifications/list` | Get authenticated user's in-app notifications |
| `PATCH` | `/api/notifications/:notificationId/read` | Mark single notification read |
| `PATCH` | `/api/notifications/read-all` | Mark all user notifications read |
| `POST` | `/api/notifications/send` | Push notification to specific user |
| `POST` | `/api/notifications/welcome` | Send welcome notification |
| `POST` | `/api/notifications/subscription-expiry` | Send subscription expiry reminder |
| `POST` | `/api/notifications/promo` | Send promo notification |
| `POST` | `/api/notifications/system-alert` | Send system alert |
| `POST` | `/api/notifications/payment-success` | Send payment confirmation push |
| `POST` | `/api/notifications/download-limit` | Send download quota alert |
| `GET` | `/api/notifications/types` | Return notification category metadata |

---

## 11. Database Models (MongoDB / Mongoose)

- **`User` (`src/models/User.js`)**: `name`, `email` (unique), `password`, `googleId`, `authProvider` (`local` | `google` | `both`), `avatar`, `freeDownloadsUsed`, `fcmToken`, `subscription` (`isSubscribed`, `planId`, `planName`, `startDate`, `expiryDate`, `status`, `amountPaid`, `paymentId`, `paymentMethod`, `downloadLimit`, `paidDownloadsUsed`).
- **`PasswordResetOTP` (`src/models/User.js`)**: `email`, `otpHash`, `expiresAt`, `verified`, `attempts`.
- **`Business` (`src/models/Business.js`)**: `userId` (ref `User`), `name`, `businessName`, `tagline`, `category`, `mobile`, `whatsapp`, `email`, `website`, `address`, `logo`, `lightLogo`, `darkLogo`, `lightWatermark`, `darkWatermark`, `images`, `social`.
- **`Post` (`src/models/Post.js`)**: `userId` (ref `User`), `title`, `description`, `type` (`custom` | `photo` | `video` | `logo` | `i2v` | `card`), `imageUrl`, `templateId`, `texts`, `background`, `frameId`, `frames`, `watermark`, `stickers`, `images`, `audio`, `layers`, `status` (`draft` | `published`).
- **`Template` (`src/models/Template.js`)**: `catalogKey` (unique sparse), `festivalKey` (indexed), `title`, `category`, `tags`, `backgroundUrl`, `defaultText`, `translations` (`en` / `hi` / `gu`), `recommendedTextColor`, `defaultFontSize`, `language` (`all` | `en` | `hi` | `gu`), `mediaType` (`image` | `video`), `isActive`, `isAutoGenerated`, `sortOrder`, `source` (`admin` | `import` | `auto`).
- **`CalendarEvent` (`src/models/CalendarEvent.js`)**: `eventKey` (unique), `name`, `gujaratiName`, `hindiName`, `date` (`YYYY-MM-DD`), `year`, `category` (`Festival` | `National Day` | `International Day` | `Birth Anniversary` | `Religious Day` | `Government Holiday` | `Other`), `religion`, `states`, `description`, `source`, `verified`, `active`.
- **`NotificationLog` (`src/models/NotificationLog.js`)**: `type`, `dateStr`, `title`, `body`, `sentCount`, `failedCount`, `metadata` — unique `{ type, dateStr }` index.
- **`NotificationMessage` (`src/models/NotificationMessage.js`)**: `userId`, `type`, `title`, `body`, `data`, `read`, `readAt`, `fcmSent`, `metadata`.

---

## 12. Environment Variables & Configuration

### Backend (`Digitalpost-backend/.env`)
| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `MONGO_URI` | Yes | MongoDB Atlas / local connection URI |
| `JWT_SECRET` | Yes | Secret key for signing auth JWTs |
| `SMTP_USER` | Yes | Gmail address for sending password reset OTP emails |
| `SMTP_PASS` | Yes | Gmail app password for SMTP transport |
| `PORT` | Optional | HTTP server port (defaults to `5000`) |
| `NODE_ENV` | Optional | Set `production` to disable dev-only endpoints |
| `JWT_EXPIRES_IN` | Optional | JWT lifetime |
| `GOOGLE_WEB_CLIENT_ID` | Optional | Google OAuth client ID for ID token verification |
| `FIREBASE_PROJECT_ID` | Optional | Fallback Firebase project ID |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Optional | Custom path to Firebase Admin service account JSON |
| `GOOGLE_APPLICATION_CREDENTIALS` | Optional | Standard Google service account path fallback |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary account cloud name for asset sync |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary REST API key |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary REST API secret |
| `RAZORPAY_KEY_ID` | Optional | Razorpay API Key ID |
| `RAZORPAY_KEY_SECRET` | Optional | Razorpay API Secret (enables live orders & HMAC verification) |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | Secret for verifying `x-razorpay-signature` webhooks |
| `TEMPLATE_ADMIN_KEY` | Optional | Key checked by `requireAdminKey` via `x-template-admin-key` |

### Firebase Files Required
- **Frontend Android**: `android/app/google-services.json`
- **Backend Admin SDK**: `Digitalpost-backend/src/config/digital-content-57da3-firebase-adminsdk-fbsvc-ae516a60c6.json` (or `firebase-service-account.json` / env path)

---

## 13. Setup, Run & Testing Commands

### 1. Start Backend Server
```powershell
cd d:\InnovateIQ\Digitalpost-backend
npm install
npm start
```

### 2. Start Frontend Metro & Android App
```powershell
# Terminal 1: Start Metro bundler
cd d:\InnovateIQ
npm install
npm start

# Terminal 2: Forward port 5000 & build/run Android app
cd d:\InnovateIQ
npm run android
```

### 3. Run Code Quality & Automated Tests
```powershell
# Frontend TypeScript check & ESLint
cd d:\InnovateIQ
npx tsc --noEmit
npm run lint

# Frontend Jest tests
npm test

# Backend Node.js unit tests (from Digitalpost-backend)
cd d:\InnovateIQ\Digitalpost-backend
npm test

# Android UI Smoke Tests (Maestro)
cd d:\InnovateIQ
npm run test:ui
```

---

## 14. Operational Notes & Troubleshooting

1. **Cron Schedule Comment vs Active Expression (`Digitalpost-backend/src/jobs/calendarCron.js`)**:
   - The comments state `3:15 PM` and `4:35 PM` IST, while the configured cron strings are `'23 15 * * *'` (`15:23` IST) and `'28 14 * * *'` (`14:28` IST). Adjust those cron strings if you need exact 3:15 PM / 4:35 PM execution.
2. **Route Ordering Note (`Digitalpost-backend/src/routes/notificationRoutes.js`)**:
   - `router.patch('/:notificationId/read', ...)` is declared right before `router.patch('/read-all', ...)`; this works safely because `/read-all` lacks `/read` at the end, though placing static routes above parameterized routes is good practice.
3. **MongoDB Atlas Network / DNS (`querySrv ETIMEOUT`)**:
   - If MongoDB Atlas SRV lookup times out on startup, ensure active internet connectivity, DNS resolution for `_mongodb._tcp.<cluster>`, and that your current IP is whitelisted in MongoDB Atlas Network Access.
4. **Placeholder Package URL (`src/Home/CreateScreen.tsx`)**:
   - `APP_DOWNLOAD_URL` currently contains a placeholder Play Store URL (`id=YOUR.PACKAGE.NAME`) — update this to `com.digitalpost` before publishing.
5. **Android Release Signing (`android/app/build.gradle`)**:
   - `release` currently uses `signingConfigs.debug` — configure a production release keystore before Play Store distribution.
