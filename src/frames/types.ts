export type FrameCategory = 'business' | 'festival' | 'quote' | 'custom';

export type FrameCategoryFilter = 'all' | FrameCategory;

export type FrameVariant = 'light' | 'dark';

export type FrameCornerShape = 'sharp' | 'rounded' | 'pill';

export type FrameStyle =
  | 'business-contact-strip'
  | 'business-split-footer'
  | 'business-minimal-footer'
  | 'business-triple-footer'
  | 'business-address-footer'
  | 'classic-ribbon'
  | 'modern-wave'
  | 'split-banner'
  | 'tech-capsule'
  | 'luxury-lines'
  | 'minimal-pill'
  | 'geo-triangles'
  | 'neon-glow'
  | 'gold-accent'
  | 'corporate-box'
  | 'certificate-seal'
  | 'bordered-classic'
  | 'card-executive'
  | 'card-diagonal'
  | 'corner-accent';

export type ArtisticLayout = string;

export type FrameType = {
  id: string;
  name: string;
  width: number;
  height: number;
  ratio: number;
  description: string;
};

export type BusinessFrame = {
  id: string;
  name: string;
  category?: FrameCategory;
  primary: string;
  secondary: string;
  accent: string;
  style: FrameStyle;
  artisticLayout?: ArtisticLayout;
  variant: FrameVariant;
  cornerShape: FrameCornerShape;
};