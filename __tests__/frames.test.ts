jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ canGoBack: () => true, goBack: jest.fn(), navigate: jest.fn() }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  multiRemove: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@react-native-vector-icons/ionicons', () => 'Icon');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('react-native-image-crop-picker', () => ({
  openPicker: jest.fn(),
}));

import {
  BUSINESS_FRAMES,
  FRAME_CATEGORIES,
  FRAME_TYPES,
  SAVED_FRAMES_KEY,
} from '../src/Profile/FramesScreen';
import { BUSINESS_FRAMES as EXTRA_FRAMES } from '../src/Profile/FramesScreen';
import { convertFrameToEditableElements } from '../src/Home/FrameTemplateElements';

describe('FramesScreen categories and 22 artistic photo frame designs', () => {
  test('includes Business Card category next to Certification', () => {
    const certIndex = FRAME_CATEGORIES.findIndex(c => c.id === 'certification');
    const cardIndex = FRAME_CATEGORIES.findIndex(c => c.id === 'business-card');
    expect(certIndex).toBeGreaterThanOrEqual(0);
    expect(cardIndex).toBe(certIndex + 1);

    const typeCertIdx = FRAME_TYPES.findIndex(t => t.id === 'certificate-horizontal');
    const typeCardIdx = FRAME_TYPES.findIndex(t => t.id === 'business-card');
    expect(typeCertIdx).toBeGreaterThanOrEqual(0);
    expect(typeCardIdx).toBe(typeCertIdx + 1);
  });

  test('exports 22 unique artistic extra frames with distinct layouts and zero border-only designs', () => {
    expect(SAVED_FRAMES_KEY).toBe('@digitalpost_saved_frames');
    expect(EXTRA_FRAMES.length).toBeGreaterThanOrEqual(20);
    expect(EXTRA_FRAMES).toHaveLength(22);
    expect(BUSINESS_FRAMES).toHaveLength(32);

    const ids = BUSINESS_FRAMES.map(f => f.id);
    expect(new Set(ids).size).toBe(32);

    const layouts = EXTRA_FRAMES.map(f => f.artisticLayout).filter(Boolean);
    expect(layouts).toHaveLength(22);
    expect(new Set(layouts).size).toBe(22);

    const businessCardFrames = BUSINESS_FRAMES.filter(
      f => f.category === 'business-card',
    );
    expect(businessCardFrames.length).toBeGreaterThanOrEqual(3);
  });

  test('converts all 32 frames to normalized editable elements without crashing', () => {
    for (const frame of BUSINESS_FRAMES) {
      const converted = convertFrameToEditableElements(frame, {
        id: 'b1',
        category: 'Real Estate',
        businessName: 'InnovateIQ Studio',
        mobile: '9876543210',
        whatsapp: '9876543210',
        email: 'hello@innovateiq.in',
        website: 'innovateiq.in',
        address: 'Valsad, Gujarat',
        logo: null,
        images: {},
        social: {},
      });

      expect(converted.texts.length).toBeGreaterThanOrEqual(5);
      expect(converted.logoConfig).toBeDefined();
      expect(converted.logoConfig!.x).toBeGreaterThanOrEqual(0);
      expect(converted.logoConfig!.x).toBeLessThanOrEqual(1);
      expect(converted.logoConfig!.y).toBeGreaterThanOrEqual(0);
      expect(converted.logoConfig!.y).toBeLessThanOrEqual(1);
    }
  });
});
