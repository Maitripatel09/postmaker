export type CategoryId =
  | 'festivals'
  | 'offers'
  | 'badges'
  | 'business-cta'
  | 'accents'
  | 'good-morning'
  | 'birthday'
  | 'thank-you';

export interface StickerCategory {
  id: CategoryId;
  title: string;
  icon: string;
  background: string;
  textColor: string;
}

export interface Sticker {
  id: string;
  categoryId: CategoryId | string;
  text: string;
  emoji: string;
  tag?: string;
  url?: string;
  name?: string;
  category?: string;
  tags?: string[];
  source?: 'iconify' | 'cloudinary' | string;
  set?: string;
  icon?: string;
  cloudinaryPath?: string;
}

export const STICKER_CATEGORIES: StickerCategory[] = [
  { id: 'festivals', title: 'Festivals', icon: '🪔', background: '#FEF3C7', textColor: '#B45309' },
  { id: 'offers', title: 'Offers & Sales', icon: '🏷️', background: '#FEE2E2', textColor: '#B91C1C' },
  { id: 'badges', title: 'Trust Badges', icon: '⭐', background: '#EDE9FE', textColor: '#6D28D9' },
  { id: 'business-cta', title: 'Business CTA', icon: '📞', background: '#DCFCE7', textColor: '#15803D' },
  { id: 'accents', title: 'Decor & Accents', icon: '✨', background: '#E0F2FE', textColor: '#0369A1' },
  { id: 'good-morning', title: 'Daily & Morning', icon: '🌅', background: '#FFFBEB', textColor: '#92400E' },
  { id: 'birthday', title: 'Birthday & Party', icon: '🎂', background: '#FCE7F3', textColor: '#BE185D' },
  { id: 'thank-you', title: 'Thank You', icon: '🙏', background: '#F5F3FF', textColor: '#5B21B6' },
];

export const STICKERS: Sticker[] = [
  // Festivals
  { id: 'fst-1', categoryId: 'festivals', text: 'Happy Diwali', emoji: '🪔', tag: 'diwali' },
  { id: 'fst-2', categoryId: 'festivals', text: 'શુભ દીપાવલી', emoji: '🪔', tag: 'diwali' },
  { id: 'fst-3', categoryId: 'festivals', text: 'Happy Dhanteras', emoji: '🪙', tag: 'dhanteras' },
  { id: 'fst-4', categoryId: 'festivals', text: 'Nutan Varshabhinandan', emoji: '🎉', tag: 'newyear' },
  { id: 'fst-5', categoryId: 'festivals', text: 'Happy New Year 2027', emoji: '🎆', tag: 'newyear' },
  { id: 'fst-6', categoryId: 'festivals', text: 'Happy Makar Sankranti', emoji: '🪁', tag: 'sankranti' },
  { id: 'fst-7', categoryId: 'festivals', text: 'Happy Holi', emoji: '🎨', tag: 'holi' },
  { id: 'fst-8', categoryId: 'festivals', text: 'Eid Mubarak', emoji: '🌙', tag: 'eid' },
  { id: 'fst-9', categoryId: 'festivals', text: 'Merry Christmas', emoji: '🎄', tag: 'christmas' },
  { id: 'fst-10', categoryId: 'festivals', text: 'Happy Republic Day', emoji: '🇮🇳', tag: 'national' },
  { id: 'fst-11', categoryId: 'festivals', text: 'Happy Independence Day', emoji: '🇮🇳', tag: 'national' },
  { id: 'fst-12', categoryId: 'festivals', text: 'Happy Raksha Bandhan', emoji: '👫', tag: 'rakhi' },

  // Offers & Sales
  { id: 'off-1', categoryId: 'offers', text: 'Mega Festive Sale', emoji: '🏷️', tag: 'sale' },
  { id: 'off-2', categoryId: 'offers', text: 'Flat 50% Off', emoji: '🔥', tag: 'discount' },
  { id: 'off-3', categoryId: 'offers', text: 'Special Discount', emoji: '⚡', tag: 'deal' },
  { id: 'off-4', categoryId: 'offers', text: 'Limited Time Deal', emoji: '⏳', tag: 'limited' },
  { id: 'off-5', categoryId: 'offers', text: 'Buy 1 Get 1 Free', emoji: '🎁', tag: 'bogo' },
  { id: 'off-6', categoryId: 'offers', text: 'Best Price Guarantee', emoji: '💎', tag: 'price' },
  { id: 'off-7', categoryId: 'offers', text: 'Grand Opening Sale', emoji: '🥳', tag: 'opening' },
  { id: 'off-8', categoryId: 'offers', text: 'Clearance Sale', emoji: '💥', tag: 'clearance' },

  // Trust Badges
  { id: 'bdg-1', categoryId: 'badges', text: '100% Verified Business', emoji: '✔️', tag: 'verified' },
  { id: 'bdg-2', categoryId: 'badges', text: 'Premium Quality Assured', emoji: '⭐', tag: 'quality' },
  { id: 'bdg-3', categoryId: 'badges', text: 'ISO 9001 Certified', emoji: '🛡️', tag: 'certified' },
  { id: 'bdg-4', categoryId: 'badges', text: 'Government Registered', emoji: '🏛️', tag: 'gov' },
  { id: 'bdg-5', categoryId: 'badges', text: 'Award Winning Service', emoji: '🏆', tag: 'award' },
  { id: 'bdg-6', categoryId: 'badges', text: '10+ Years Trust', emoji: '🤝', tag: 'trust' },

  // Business CTA
  { id: 'cta-1', categoryId: 'business-cta', text: 'Call Us Today', emoji: '📞', tag: 'call' },
  { id: 'cta-2', categoryId: 'business-cta', text: 'WhatsApp Booking Available', emoji: '💬', tag: 'whatsapp' },
  { id: 'cta-3', categoryId: 'business-cta', text: 'Visit Our Showroom', emoji: '📍', tag: 'visit' },
  { id: 'cta-4', categoryId: 'business-cta', text: 'Shop Online Now', emoji: '🛒', tag: 'shop' },
  { id: 'cta-5', categoryId: 'business-cta', text: 'Book Free Consultation', emoji: '📅', tag: 'book' },
  { id: 'cta-6', categoryId: 'business-cta', text: 'All India Delivery', emoji: '🚚', tag: 'delivery' },

  // Accents & Decorations
  { id: 'acc-1', categoryId: 'accents', text: 'Traditional Diya', emoji: '🪔', tag: 'diya' },
  { id: 'acc-2', categoryId: 'accents', text: 'Auspicious Kalash', emoji: '🏺', tag: 'kalash' },
  { id: 'acc-3', categoryId: 'accents', text: 'Golden Sparkles', emoji: '✨', tag: 'sparkle' },
  { id: 'acc-4', categoryId: 'accents', text: 'Marigold Flowers', emoji: '🌼', tag: 'flower' },
  { id: 'acc-5', categoryId: 'accents', text: 'Celebration Confetti', emoji: '🎊', tag: 'confetti' },
  { id: 'acc-6', categoryId: 'accents', text: 'Festive Toran Ribbon', emoji: '🎀', tag: 'ribbon' },

  // Daily & Morning
  { id: 'gm-1', categoryId: 'good-morning', text: 'Good Morning', emoji: '🌅', tag: 'morning' },
  { id: 'gm-2', categoryId: 'good-morning', text: 'Suprabhat', emoji: '☀️', tag: 'morning' },
  { id: 'gm-3', categoryId: 'good-morning', text: 'Have a Blessed Day', emoji: '🙏', tag: 'blessing' },
  { id: 'gm-4', categoryId: 'good-morning', text: 'Stay Positive', emoji: '🌱', tag: 'mindset' },

  // Birthday & Party
  { id: 'bday-1', categoryId: 'birthday', text: 'Happy Birthday', emoji: '🎂', tag: 'birthday' },
  { id: 'bday-2', categoryId: 'birthday', text: 'Janamdin Mubarak', emoji: '🎈', tag: 'birthday' },
  { id: 'bday-3', categoryId: 'birthday', text: 'Best Wishes Always', emoji: '🎁', tag: 'wishes' },

  // Thank You
  { id: 'ty-1', categoryId: 'thank-you', text: 'Thank You For Choosing Us', emoji: '💖', tag: 'thanks' },
  { id: 'ty-2', categoryId: 'thank-you', text: 'Grateful For Your Trust', emoji: '🙏', tag: 'thanks' },
];

export const getCategory = (id: CategoryId): StickerCategory | undefined =>
  STICKER_CATEGORIES.find(c => c.id === id);

export const filterStickers = (
  categoryId: CategoryId | 'all',
  query = '',
): Sticker[] => {
  const term = query.trim().toLowerCase();
  return STICKERS.filter(item => {
    const matchesCat = categoryId === 'all' || item.categoryId === categoryId;
    if (!matchesCat) return false;
    if (!term) return true;
    return (
      item.text.toLowerCase().includes(term) ||
      (item.tag && item.tag.toLowerCase().includes(term))
    );
  });
};
