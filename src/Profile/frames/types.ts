export type FrameCategory =
  | 'business'
  | 'social'
  | 'certification'
  | 'business-card';

export type FrameCategoryFilter = 'all' | FrameCategory;

export type FrameStyle =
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
  | 'card-executive'
  | 'card-diagonal'
  | 'bordered-classic'
  | 'corner-accent';

export type ArtisticLayout =
  | 'polaroid-tilt'
  | 'royal-jharokha'
  | 'circle-medallion'
  | 'hexagon-prism'
  | 'filmstrip-cinema'
  | 'diagonal-magazine'
  | 'botanical-arch'
  | 'split-duo-collage'
  | 'scallop-postcard'
  | 'diamond-spotlight'
  | 'wave-horizon'
  | 'shield-crest'
  | 'ticket-stub'
  | 'torn-paper-art'
  | 'mandala-corner'
  | 'oval-cameo'
  | 'neon-cyber-hud'
  | 'sunburst-halo'
  | 'ribbon-scroll'
  | 'triptych-window'
  | 'heart-celebration'
  | 'retro-browser';

export type FrameVariant = 'light' | 'dark';
export type FrameCornerShape = 'rounded' | 'sharp' | 'pill';

export type BusinessFrame = {
  id: string;
  name: string;
  category?: FrameCategory;
  primary: string;
  secondary: string;
  accent: string;
  style: FrameStyle;
  artisticLayout?: ArtisticLayout;
  variant?: FrameVariant;
  cornerShape?: FrameCornerShape;
  borderColor?: string;
  borderWidth?: number;
};

export type FrameType = {
  id: string;
  name: string;
  width: number;
  height: number;
  ratio: number;
  description: string;
};
