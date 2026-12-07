import type { ImageSourcePropType } from 'react-native';
import { cloudinaryUrl } from './assets';

export type BackgroundTemplate = {
  id: string;
  category: string;
  source: ImageSourcePropType | { uri: string };
  cloudinaryPath?: string;
};

export const BACKGROUND_TEMPLATES: BackgroundTemplate[] = [
  { id: 'bg1', category: 'Festival', source: require('../Image/background/bg1.jpg') },
  { id: 'bg2', category: 'Festival', source: require('../Image/background/bg2.jpg') },
  { id: 'bg3', category: 'Festival', source: require('../Image/background/bg3.jpg') },
  { id: 'bg4', category: 'Mandala', source: require('../Image/background/bg4.jpg') },
  { id: 'bg5', category: 'Mandala', source: require('../Image/background/bg5.jpg') },
  { id: 'bg6', category: 'Ethnic', source: require('../Image/background/bg6.jpg') },
  { id: 'bg7', category: 'Textured', source: require('../Image/background/bg7.jpg') },
  { id: 'bg8', category: 'Dark', source: require('../Image/background/bg8.jpg') },
  { id: 'bg9', category: 'Light', source: require('../Image/background/bg9.jpg') },
  { id: 'bg10', category: 'Light', source: require('../Image/background/bg10.jpg') },
  { id: 'bg11', category: 'Gold', source: require('../Image/background/bg11.jpg') },
  { id: 'bg12', category: 'Royal Blue', source: require('../Image/background/bg12.jpg') },
  { id: 'bg13', category: 'Green', source: require('../Image/background/bg13.jpg') },
  { id: 'bg14', category: 'Purple', source: require('../Image/background/bg14.jpg') },
  { id: 'bg15', category: 'Purple', source: require('../Image/background/bg15.jpg') },
  { id: 'bg16', category: 'Pink', source: require('../Image/background/bg16.jpg') },
  { id: 'bg17', category: 'Blue', source: require('../Image/background/bg17.jpg') },
  { id: 'bg18', category: 'Blue', source: require('../Image/background/bg18.jpg') },
  { id: 'bg19', category: 'Orange', source: require('../Image/background/bg19.jpg') },
];

export const getBackgroundById = (id?: string | null): BackgroundTemplate | null => {
  if (!id) return null;
  const local = BACKGROUND_TEMPLATES.find(item => item.id === id);
  if (local) return local;

  // If id is a catalog id like bg019 or bg19 or contains path
  if (id.startsWith('bg') || id.includes('/')) {
    const numMatch = id.match(/\d+/);
    const num = numMatch ? parseInt(numMatch[0], 10) : 1;
    return {
      id,
      category: 'Festival',
      cloudinaryPath: `v1795756627/bg${num}.jpg`,
      source: { uri: cloudinaryUrl(`v1795756627/bg${num}.jpg`) },
    };
  }
  return null;
};