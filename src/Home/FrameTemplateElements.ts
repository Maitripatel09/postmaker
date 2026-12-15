import type { Business } from '../Profile/BusinessDetailsScreen';
import type { BusinessFrame, FrameStyle } from '../Profile/FramesScreen';
import type { CanvasText, CanvasLogoConfig } from './CreateScreen';

export type FrameElementCategory =
  | 'logo'
  | 'company-name'
  | 'heading'
  | 'phone'
  | 'email'
  | 'website'
  | 'address'
  | 'decorative-shape'
  | 'ribbon';

export type FrameCanvasElement = {
  id: string;
  category: FrameElementCategory;
  type: 'text' | 'image' | 'shape';
  value: string;
  x: number;          // Normalized 0 to 1
  y: number;          // Normalized 0 to 1
  width?: number;     // Normalized width or px
  height?: number;    // Normalized height or px
  size?: number;
  fontSize?: number;
  color?: string;
  backgroundColor?: string;
  fontWeight?: 'normal' | 'bold' | '700' | '800' | '900';
  align?: 'left' | 'center' | 'right';
  rotation?: number;
  opacity?: number;
  zIndex?: number;
  isLocked?: boolean;
  isHidden?: boolean;
  editable: boolean;
  draggable: boolean;
};

export type BusinessFrameTemplateSchema = {
  templateId: string;
  name: string;
  style: FrameStyle;
  canvasWidth: number;
  canvasHeight: number;
  elements: FrameCanvasElement[];
};

/**
 * Normalizes an address string from a Business object.
 */
function getFullAddress(business?: Business | null): string {
  if (!business) return '';
  const addr = business.address;
  if (!addr) return '';
  if (typeof addr === 'string') return addr;
  const parts = [
    (addr as any).street,
    (addr as any).city,
    (addr as any).state,
    (addr as any).pincode,
  ].filter(Boolean);
  return parts.join(', ');
}

/**
 * Converts a selected BusinessFrame into an array of individually draggable,
 * editable canvas elements (Text, Logo, Contact Ribbons, Decorative Shapes)
 * positioned using normalized coordinates (0.0 to 1.0) so they render identically
 * across all Android device screen sizes.
 */
export function convertFrameToEditableElements(
  frame: BusinessFrame,
  business?: Business | null,
): {
  texts: CanvasText[];
  logoConfig?: CanvasLogoConfig;
  elements: FrameCanvasElement[];
} {
  const companyName = business?.businessName || 'DAIRY & SWEETS';
  const logo = business?.logo || null;
  const mobile = business?.mobile || '1234543212';
  const email = business?.email || 'maitry@gmail.com';
  const website = business?.website || 'www.sweets.com';
  const address = getFullAddress(business) || 'KBC, Valsad';

  const { style, primary, secondary, accent, variant } = frame;
  const isDark = variant === 'dark';
  const elements: FrameCanvasElement[] = [];
  const texts: CanvasText[] = [];

  // 1. Company Logo element (top left/center/right depending on frame style)
  let logoX = 0.05;
  let logoY = 0.04;
  if (
    style === 'modern-wave' ||
    style === 'geo-triangles' ||
    style === 'card-diagonal' ||
    style === 'corner-accent'
  ) {
    logoX = 0.80;
  } else if (
    style === 'split-banner' ||
    style === 'luxury-lines' ||
    style === 'neon-glow' ||
    style === 'corporate-box' ||
    style === 'certificate-seal' ||
    style === 'bordered-classic'
  ) {
    logoX = 0.42;
  }

  const logoConfig: CanvasLogoConfig = {
    enabled: true,
    uri: logo,
    x: logoX,
    y: logoY,
    size: 56,
    opacity: 1,
    rotation: 0,
    isLocked: false,
    isHidden: false,
  };

  elements.push({
    id: `frame-${frame.id}-logo`,
    category: 'logo',
    type: 'image',
    value: logo || 'company-logo',
    x: logoX,
    y: logoY,
    size: 56,
    editable: true,
    draggable: true,
    zIndex: 10,
  });

  // 2. Company Name & Heading text elements
  let compNameX = logoX + 0.16;
  let compNameY = logoY + 0.01;
  let compAlign: 'left' | 'center' | 'right' = 'left';

  if (
    style === 'modern-wave' ||
    style === 'geo-triangles' ||
    style === 'card-diagonal' ||
    style === 'corner-accent'
  ) {
    compNameX = 0.05;
    compAlign = 'left';
  } else if (
    style === 'split-banner' ||
    style === 'luxury-lines' ||
    style === 'neon-glow' ||
    style === 'corporate-box' ||
    style === 'certificate-seal' ||
    style === 'bordered-classic'
  ) {
    compNameX = 0.05;
    compNameY = logoY + 0.08;
    compAlign = 'center';
  }

  // Heading element
  const headingText: CanvasText = {
    id: `frame-${frame.id}-heading`,
    value: '',    //DIGITAL CONTENT
    x: compNameX,
    y: Math.max(0, compNameY - 0.03),
    fontSize: 12,
    color: accent,
    fontWeight: '900',
    align: compAlign,
    isLocked: false,
    isHidden: false,
  };
  texts.push(headingText);

  // Company Name element
  const nameText: CanvasText = {
    id: `frame-${frame.id}-company-name`,
    value: companyName,
    x: compNameX,
    y: compNameY,
    fontSize: 18,
    color: isDark ? '#F8FAFC' : '#0F172A',
    fontWeight: '800',
    align: compAlign,
    isLocked: false,
    isHidden: false,
  };
  texts.push(nameText);

  // 3. Bottom Contact Detail Elements (Phone, Email, Website, Address)
  // Structured with ribbons & decorative shapes matching the pre-designed frame

  // Phone number
  const phoneText: CanvasText = {
    id: `frame-${frame.id}-phone`,
    value: `📞 ${mobile}`,
    x: 0.05,
    y: 0.88,
    fontSize: 12,
    color: '#FFFFFF',
    backgroundColor: secondary || '#111827',
    fontWeight: '700',
    align: 'center',
    isLocked: false,
    isHidden: false,
  };
  texts.push(phoneText);

  // Email Address
  const emailText: CanvasText = {
    id: `frame-${frame.id}-email`,
    value: `✉️ ${email}`,
    x: 0.52,
    y: 0.88,
    fontSize: 12,
    color: '#FFFFFF',
    backgroundColor: secondary || '#111827',
    fontWeight: '700',
    align: 'center',
    isLocked: false,
    isHidden: false,
  };
  texts.push(emailText);

  // Website URL
  const websiteText: CanvasText = {
    id: `frame-${frame.id}-website`,
    value: `🌐 ${website}`,
    x: 0.05,
    y: 0.925,
    fontSize: 12,
    color: '#FFFFFF',
    backgroundColor: accent || '#EA580C',
    fontWeight: '700',
    align: 'center',
    isLocked: false,
    isHidden: false,
  };
  texts.push(websiteText);

  // Business Address
  if (address) {
    const addressText: CanvasText = {
      id: `frame-${frame.id}-address`,
      value: `📍 ${address}`,
      x: 0.05,
      y: 0.965,
      fontSize: 11,
      color: isDark ? '#E2E8F0' : '#334155',
      backgroundColor: primary || '#FFFFFF',
      fontWeight: '700',
      align: 'center',
      isLocked: false,
      isHidden: false,
    };
    texts.push(addressText);
  }

  return {
    texts,
    logoConfig,
    elements,
  };
}
