import {
  Platform,
  PermissionsAndroid,
  Permission,
  Alert,
  Linking,
} from 'react-native';

export type PermissionStatusResult =
  | 'granted'
  | 'denied'
  | 'never_ask_again';

export interface PermissionExplanation {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
}

/**
 * Parses numeric Android API version safely
 */
export function getAndroidApiLevel(): number {
  if (Platform.OS !== 'android') return 0;
  return typeof Platform.Version === 'number'
    ? Platform.Version
    : parseInt(String(Platform.Version), 10) || 0;
}

/**
 * Opens system app settings page with prompt or directly
 */
export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch (error) {
    console.warn('[Permissions] Failed to open app settings:', error);
  }
}

/**
 * Displays an explanation dialog before directing to Android Settings when a permission is blocked
 */
export function showPermanentlyDeniedAlert(
  featureName: string,
  explanation: string,
): void {
  Alert.alert(
    `${featureName} Permission Required`,
    `${explanation}\n\nPlease enable it in App Settings to use this feature.`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Open Settings',
        onPress: () => {
          openAppSettings();
        },
      },
    ],
  );
}

// ============================================================================
// 1. CAMERA PERMISSION
// ============================================================================

export async function checkCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
  } catch {
    return false;
  }
}

/**
 * Requests Android CAMERA runtime permission.
 * Displays the native Android dialog ("While Using the App / Only This Time / Don't Allow").
 * If user blocked permission permanently, guides them to Settings.
 */
export async function requestCameraPermission(options?: {
  showRationale?: boolean;
}): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  try {
    const isAlreadyGranted = await checkCameraPermission();
    if (isAlreadyGranted) return true;

    const rationale = options?.showRationale !== false
      ? {
          title: 'Camera Access',
          message:
            'DigitalContent needs camera access so you can take photos and record videos directly for your posts.',
          buttonPositive: 'Continue',
          buttonNegative: 'Cancel',
        }
      : undefined;

    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      rationale,
    );

    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      return true;
    }

    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showPermanentlyDeniedAlert(
        'Camera',
        'Camera permission is disabled for DigitalContent.',
      );
    }

    return false;
  } catch (error) {
    console.warn('[Permissions] Camera request error:', error);
    return false;
  }
}

// ============================================================================
// 2. MICROPHONE / RECORD_AUDIO PERMISSION
// ============================================================================

export async function checkMicrophonePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    );
  } catch {
    return false;
  }
}

/**
 * Requests RECORD_AUDIO permission. Needed for recording video with sound or voice audio.
 */
export async function requestMicrophonePermission(options?: {
  showRationale?: boolean;
}): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  try {
    const isAlreadyGranted = await checkMicrophonePermission();
    if (isAlreadyGranted) return true;

    const rationale = options?.showRationale !== false
      ? {
          title: 'Microphone Access',
          message:
            'Microphone access is required to record audio while capturing videos or voice clips for your posts.',
          buttonPositive: 'Continue',
          buttonNegative: 'Cancel',
        }
      : undefined;

    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      rationale,
    );

    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      return true;
    }

    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showPermanentlyDeniedAlert(
        'Microphone',
        'Microphone permission is disabled for DigitalContent.',
      );
    }

    return false;
  } catch (error) {
    console.warn('[Permissions] Microphone request error:', error);
    return false;
  }
}

/**
 * Requests both Camera and Microphone (for video recording with audio)
 */
export async function requestCameraAndMicrophonePermissions(): Promise<{
  camera: boolean;
  microphone: boolean;
}> {
  if (Platform.OS !== 'android') {
    return { camera: true, microphone: true };
  }

  try {
    const camGranted = await checkCameraPermission();
    const micGranted = await checkMicrophonePermission();

    if (camGranted && micGranted) {
      return { camera: true, microphone: true };
    }

    const permsToRequest: Permission[] = [];
    if (!camGranted) permsToRequest.push(PermissionsAndroid.PERMISSIONS.CAMERA);
    if (!micGranted)
      permsToRequest.push(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);

    const statuses = await PermissionsAndroid.requestMultiple(permsToRequest);

    const finalCam = camGranted || statuses[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.GRANTED;
    const finalMic = micGranted || statuses[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED;

    if (!finalCam && statuses[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showPermanentlyDeniedAlert('Camera', 'Camera permission is blocked.');
    } else if (!finalMic && statuses[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showPermanentlyDeniedAlert('Microphone', 'Microphone permission is blocked.');
    }

    return {
      camera: finalCam,
      microphone: finalMic,
    };
  } catch (error) {
    console.warn('[Permissions] Camera+Mic request error:', error);
    return { camera: false, microphone: false };
  }
}

// ============================================================================
// 3. GALLERY / MEDIA READ PERMISSIONS
// ============================================================================

/**
 * Checks if the app has permission to read images from gallery/storage.
 * On Android 13+ (API 33+), uses READ_MEDIA_IMAGES.
 * On Android 10-12, Android Photo Picker works without permissions, but broad access checks READ_EXTERNAL_STORAGE.
 */
export async function checkImageMediaPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const api = getAndroidApiLevel();

  try {
    if (api >= 33) {
      return await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
      );
    } else {
      return await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      );
    }
  } catch {
    return false;
  }
}

/**
 * Requests image media read permission when required.
 */
export async function requestImageMediaPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const api = getAndroidApiLevel();

  try {
    const already = await checkImageMediaPermission();
    if (already) return true;

    const targetPerm: Permission =
      api >= 33
        ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
        : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

    const result = await PermissionsAndroid.request(targetPerm, {
      title: 'Gallery Access',
      message:
        'Photo access allows you to select images from your gallery for your custom posts and templates.',
      buttonPositive: 'Allow',
      buttonNegative: 'Cancel',
    });

    if (result === PermissionsAndroid.RESULTS.GRANTED) return true;

    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showPermanentlyDeniedAlert(
        'Gallery Photos',
        'Photo library access is disabled for DigitalContent.',
      );
    }

    return false;
  } catch (error) {
    console.warn('[Permissions] Image media permission error:', error);
    return false;
  }
}

/**
 * Checks video media permission for Android 13+ (READ_MEDIA_VIDEO) or legacy storage
 */
export async function checkVideoMediaPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const api = getAndroidApiLevel();

  try {
    if (api >= 33) {
      return await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
      );
    } else {
      return await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      );
    }
  } catch {
    return false;
  }
}

export async function requestVideoMediaPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const api = getAndroidApiLevel();

  try {
    const already = await checkVideoMediaPermission();
    if (already) return true;

    const targetPerm: Permission =
      api >= 33
        ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO
        : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

    const result = await PermissionsAndroid.request(targetPerm, {
      title: 'Video Library Access',
      message:
        'Video access allows you to select and upload video clips from your gallery for your posts.',
      buttonPositive: 'Allow',
      buttonNegative: 'Cancel',
    });

    if (result === PermissionsAndroid.RESULTS.GRANTED) return true;

    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showPermanentlyDeniedAlert(
        'Video Library',
        'Video library access is disabled for DigitalContent.',
      );
    }

    return false;
  } catch (error) {
    console.warn('[Permissions] Video media permission error:', error);
    return false;
  }
}

// ============================================================================
// 4. STORAGE WRITE / SAVE TO GALLERY PERMISSION
// ============================================================================

/**
 * Android 10+ (API >= 29) uses Scoped Storage (MediaStore API). CameraRoll writes to public pictures without WRITE_EXTERNAL_STORAGE.
 * Android 9 and older requires WRITE_EXTERNAL_STORAGE.
 */
export async function checkStorageSavePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const api = getAndroidApiLevel();
  if (api >= 29) return true;

  try {
    return await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    );
  } catch {
    return false;
  }
}

export async function requestStorageSavePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const api = getAndroidApiLevel();
  if (api >= 29) return true;

  try {
    const already = await checkStorageSavePermission();
    if (already) return true;

    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
      {
        title: 'Storage Permission Required',
        message:
          'DigitalContent needs storage permission to save your created posts to the device gallery.',
        buttonPositive: 'Allow',
        buttonNegative: 'Cancel',
      },
    );

    if (result === PermissionsAndroid.RESULTS.GRANTED) return true;

    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showPermanentlyDeniedAlert(
        'Storage',
        'Storage permission is disabled. Please allow storage access to save posts to gallery.',
      );
    }

    return false;
  } catch (error) {
    console.warn('[Permissions] Storage write error:', error);
    return true; // Fallback to let CameraRoll attempt
  }
}

// ============================================================================
// 5. AUDIO SELECTION PERMISSIONS
// ============================================================================

/**
 * Checks audio read permission on Android 13+ (READ_MEDIA_AUDIO) or legacy storage
 */
export async function checkAudioMediaPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const api = getAndroidApiLevel();

  try {
    if (api >= 33) {
      return await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
      );
    } else {
      return await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      );
    }
  } catch {
    return false;
  }
}

export async function requestAudioMediaPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const api = getAndroidApiLevel();

  try {
    const already = await checkAudioMediaPermission();
    if (already) return true;

    const targetPerm: Permission =
      api >= 33
        ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO
        : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

    const result = await PermissionsAndroid.request(targetPerm, {
      title: 'Audio Library Access',
      message:
        'Audio access allows you to select background music tracks (MP3, WAV, M4A) stored on your device.',
      buttonPositive: 'Allow',
      buttonNegative: 'Cancel',
    });

    if (result === PermissionsAndroid.RESULTS.GRANTED) return true;

    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      showPermanentlyDeniedAlert(
        'Audio Access',
        'Audio library access is disabled for DigitalContent.',
      );
    }

    return false;
  } catch (error) {
    console.warn('[Permissions] Audio media permission error:', error);
    return false;
  }
}

// ============================================================================
// 6. REQUEST ALL APP PERMISSIONS AFTER LOGIN
// ============================================================================

export interface AllPermissionsResult {
  camera: boolean;
  images: boolean;
  video: boolean;
  audio: boolean;
  storage: boolean;
}

/**
 * Requests all required application permissions at once after login:
 * 1. Camera - for taking photos / videos
 * 2. Image Media - for selecting photos from gallery
 * 3. Video Media - for selecting videos from gallery
 * 4. Audio Media - for selecting background music tracks
 * 5. Storage Save - for saving posts to gallery (Android 9 and below)
 *
 * Uses PermissionsAndroid.requestMultiple so the native Android system dialogs
 * flow smoothly without crashing or blocking.
 */
export async function requestAllAppPermissions(): Promise<AllPermissionsResult> {
  if (Platform.OS !== 'android') {
    return {
      camera: true,
      images: true,
      video: true,
      audio: true,
      storage: true,
    };
  }

  const api = getAndroidApiLevel();
  const permsToRequest: Permission[] = [];

  // 1. Camera
  try {
    const hasCam = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.CAMERA,
    );
    if (!hasCam) permsToRequest.push(PermissionsAndroid.PERMISSIONS.CAMERA);
  } catch {}

  // 2. Media permissions depending on Android version
  if (api >= 33) {
    // Android 13+ granular media permissions
    try {
      const hasImg = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
      );
      if (!hasImg)
        permsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES);
    } catch {}

    try {
      const hasVid = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
      );
      if (!hasVid)
        permsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO);
    } catch {}

    try {
      const hasAud = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
      );
      if (!hasAud)
        permsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO);
    } catch {}
  } else {
    // Android 12 and below: READ_EXTERNAL_STORAGE
    try {
      const hasRead = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      );
      if (!hasRead)
        permsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
    } catch {}

    // Android 9 and below: WRITE_EXTERNAL_STORAGE
    if (api < 29) {
      try {
        const hasWrite = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        );
        if (!hasWrite)
          permsToRequest.push(
            PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          );
      } catch {}
    }
  }

  // If all permissions are already granted, return immediately
  if (permsToRequest.length === 0) {
    return {
      camera: true,
      images: true,
      video: true,
      audio: true,
      storage: true,
    };
  }

  try {
    const statuses = await PermissionsAndroid.requestMultiple(permsToRequest);

    const isGranted = (perm: Permission) =>
      statuses[perm] === PermissionsAndroid.RESULTS.GRANTED;

    const cameraGranted =
      !permsToRequest.includes(PermissionsAndroid.PERMISSIONS.CAMERA) ||
      isGranted(PermissionsAndroid.PERMISSIONS.CAMERA);

    const imagesGranted =
      api >= 33
        ? !permsToRequest.includes(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES) ||
          isGranted(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES)
        : !permsToRequest.includes(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE) ||
          isGranted(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);

    const videoGranted =
      api >= 33
        ? !permsToRequest.includes(PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO) ||
          isGranted(PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO)
        : imagesGranted;

    const audioGranted =
      api >= 33
        ? !permsToRequest.includes(PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO) ||
          isGranted(PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO)
        : imagesGranted;

    const storageGranted =
      api >= 29
        ? true
        : !permsToRequest.includes(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE) ||
          isGranted(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);

    return {
      camera: cameraGranted,
      images: imagesGranted,
      video: videoGranted,
      audio: audioGranted,
      storage: storageGranted,
    };
  } catch (error) {
    console.warn('[Permissions] requestAllAppPermissions error:', error);
    return {
      camera: false,
      images: false,
      video: false,
      audio: false,
      storage: false,
    };
  }
}

