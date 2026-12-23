import React from 'react';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import type { CanvasText } from './CreateScreen';
import type { Business } from '../Profile/BusinessDetailsScreen';

export type SvgCategoryKey =
    | 'icard' | 'business_card' | 'letterhead' | 'certificate' | 'logo';

type Field =
    | 'company' | 'initial' | 'person' | 'role'
    | 'phone' | 'email' | 'contact' | 'title';

// x, y are 0-1 positions on the canvas; size is the font size
type Slot = { field: Field; x: number; y: number; size: number; color: string; center?: boolean };

export type SvgTemplateDef = {
    id: string;
    title: string;
    category: SvgCategoryKey;
    aspectRatio: number;
    primaryColor: string;
    accentColor: string;
    canvasBg: string;
    hasLogoSlot?: boolean;
    logoSlot?: { x: number; y: number; size: number };
    slots: Slot[];
};

export const SVG_COLOR_PRESETS: string[] = [
    '#1D4ED8', '#7C3AED', '#0369A1', '#047857', '#B91C1C', '#B45309', '#BE185D', '#111827',
];
export const SVG_ACCENT_PRESETS: string[] = [
    '#F59E0B', '#FACC15', '#14B8A6', '#EC4899', '#EF4444', '#84CC16', '#F8FAFC', '#111827',
];

const DARK = '#1F2937';
const WHITE = '#FFFFFF';

export const SVG_TEMPLATES: SvgTemplateDef[] = [
    {
        id: 'icard_1', title: 'iCard', category: 'icard', aspectRatio: 1.6,
        primaryColor: '#1D4ED8', accentColor: '#F59E0B', canvasBg: WHITE,
        hasLogoSlot: true, logoSlot: { x: 0.07, y: 0.4, size: 64 },
        slots: [
            { field: 'company', x: 0, y: 0.02, size: 17, color: WHITE, center: true },
            { field: 'person', x: 0.34, y: 0.3, size: 17, color: DARK },
            { field: 'role', x: 0.34, y: 0.49, size: 12, color: DARK },
            { field: 'phone', x: 0.34, y: 0.68, size: 12, color: DARK },
        ],
    },
    {
        id: 'card_1', title: 'Business Card', category: 'business_card', aspectRatio: 1.75,
        primaryColor: '#7C3AED', accentColor: '#FACC15', canvasBg: WHITE,
        hasLogoSlot: true, logoSlot: { x: 0.06, y: 0.33, size: 64 },
        slots: [
            { field: 'person', x: 0.36, y: 0.07, size: 17, color: DARK },
            { field: 'role', x: 0.36, y: 0.29, size: 12, color: DARK },
            { field: 'phone', x: 0.36, y: 0.53, size: 12, color: DARK },
            { field: 'email', x: 0.36, y: 0.73, size: 11, color: DARK },
        ],
    },
    {
        id: 'letter_1', title: 'Letterhead', category: 'letterhead', aspectRatio: 0.707,
        primaryColor: '#0369A1', accentColor: '#14B8A6', canvasBg: WHITE,
        hasLogoSlot: true, logoSlot: { x: 0.78, y: 0.02, size: 36 },
        slots: [
            { field: 'company', x: 0.03, y: 0.02, size: 15, color: WHITE },
            { field: 'contact', x: 0, y: 0.89, size: 8, color: WHITE, center: true },
        ],
    },
    {
        id: 'cert_1', title: 'Certificate', category: 'certificate', aspectRatio: 1.414,
        primaryColor: '#B45309', accentColor: '#F59E0B', canvasBg: WHITE,
        slots: [
            { field: 'title', x: 0, y: 0.11, size: 24, color: '#B45309', center: true },
            { field: 'person', x: 0, y: 0.41, size: 20, color: DARK, center: true },
            { field: 'company', x: 0, y: 0.69, size: 13, color: DARK, center: true },
        ],
    },
    {
        id: 'logo_1', title: 'Round Logo', category: 'logo', aspectRatio: 1,
        primaryColor: '#7C3AED', accentColor: '#EC4899', canvasBg: WHITE,
        slots: [
            { field: 'initial', x: 0, y: 0.24, size: 70, color: WHITE, center: true },
            { field: 'company', x: 0, y: 0.76, size: 22, color: DARK, center: true },
        ],
    },
];

export const getSvgTemplateById = (id?: string | null): SvgTemplateDef | null =>
    SVG_TEMPLATES.find(t => t.id === id) ?? null;

function valueFor(field: Field, business?: Business | null): string {
    const company = business?.businessName?.trim() || 'Your Company';
    const phone = business?.mobile?.trim() || '+91 00000 00000';
    const email = business?.email?.trim() || 'hello@example.com';
    const values: Record<Field, string> = {
        company, phone, email,
        initial: company.charAt(0).toUpperCase(),
        person: 'Your Name',
        role: 'Designation',
        title: 'Certificate',
        contact: `${phone} | ${email}`,
    };
    return values[field];
}

// Approximate on-screen canvas width, used to place text
const canvasPx = (t: SvgTemplateDef) => (t.aspectRatio < 1 ? 226 : 330);

export function buildEditableTextsForSvgTemplate(
    def: SvgTemplateDef,
    business?: Business | null,
): CanvasText[] {
    return def.slots.map((s, i): CanvasText => {
        const value = valueFor(s.field, business);
        const boxW = Math.max(64, value.length * s.size * 0.55 + 28);
        return {
            id: `svg-${def.id}-${i}-${Date.now()}`,
            value,
            x: s.center ? Math.max(0.02, 0.5 - boxW / (2 * canvasPx(def))) : s.x,
            y: s.y,
            fontSize: s.size,
            color: s.color,
            fontWeight: '700',
            align: s.center ? 'center' : 'left',
        };
    });
}

function shapes(category: SvgCategoryKey, H: number, p: string, a: string) {
    switch (category) {
        case 'icard':
            return (
                <>
                    <Rect width={400} height={H * 0.22} fill={p} />
                    <Circle cx={68} cy={H * 0.57} r={48} fill="#E5E7EB" />
                    <Rect y={H - 14} width={400} height={14} fill={a} />
                </>
            );
        case 'business_card':
            return (
                <>
                    <Rect width={124} height={H} fill={p} />
                    <Rect x={124} width={8} height={H} fill={a} />
                </>
            );
        case 'letterhead':
            return (
                <>
                    <Rect width={400} height={H * 0.13} fill={p} />
                    <Rect y={H * 0.13} width={400} height={6} fill={a} />
                    <Rect y={H * 0.88} width={400} height={H * 0.12} fill={p} />
                </>
            );
        case 'certificate':
            return (
                <>
                    <Rect x={8} y={8} width={384} height={H - 16} fill="none" stroke={p} strokeWidth={8} />
                    <Rect x={22} y={22} width={356} height={H - 44} fill="none" stroke={a} strokeWidth={2} />
                    <Line x1={90} y1={H * 0.6} x2={310} y2={H * 0.6} stroke={a} strokeWidth={2} />
                </>
            );
        case 'logo':
            return (
                <>
                    <Circle cx={200} cy={160} r={132} fill="none" stroke={a} strokeWidth={8} />
                    <Circle cx={200} cy={160} r={118} fill={p} />
                </>
            );
    }
}

export function SvgTemplateArtwork({
    template,
    primaryColor = template.primaryColor,
    accentColor = template.accentColor,
}: {
    template: SvgTemplateDef;
    primaryColor?: string;
    accentColor?: string;
}) {
    const H = Math.round(400 / template.aspectRatio);
    return (
        <Svg width="100%" height="100%" viewBox={`0 0 400 ${H}`}>
            {shapes(template.category, H, primaryColor, accentColor)}
        </Svg>
    );
}

export function SvgTemplatePreview({
    template,
    width,
    height,
}: {
    template: SvgTemplateDef;
    width: number;
    height: number;
}) {
    const H = Math.round(400 / template.aspectRatio);
    const k = 400 / canvasPx(template);
    return (
        <Svg width={width} height={height} viewBox={`0 0 400 ${H}`}>
            <Rect width={400} height={H} fill={template.canvasBg} />
            {shapes(template.category, H, template.primaryColor, template.accentColor)}
            {template.slots.map(s => (
                <SvgText
                    key={s.field}
                    x={s.center ? 200 : s.x * 400 + 12 * k}
                    y={s.y * H + (s.size + 8) * k}
                    fontSize={s.size * k}
                    fontWeight="bold"
                    fill={s.color}
                    textAnchor={s.center ? 'middle' : 'start'}
                >
                    {valueFor(s.field)}
                </SvgText>
            ))}
        </Svg>
    );
}