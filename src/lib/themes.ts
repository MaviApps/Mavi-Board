import { BusinessType, ThemePreset } from '../types/workspace';

export const MINI_GUARDIAN_IMAGE = '/assets/aistudio/WhatsApp_Image_2026-10-11_at_09.53.34_be808d7a.jpeg';

export interface ThemeConfig {
  id: ThemePreset;
  name: string;
  subtitle: string;
  recommendedFor: BusinessType;
  primary: string;
  primaryHover: string;
  accent: string;
  darkPrimary: string;
  darkAccent: string;
}

export const THEME_PRESETS: Record<ThemePreset, ThemeConfig> = {
  mavi_guardian: {
    id: 'mavi_guardian',
    name: 'Mavi Guardian',
    subtitle: 'Deep Mavi Navy & Mini Emerald',
    recommendedFor: 'educational_institute',
    primary: '#0F4C81',
    primaryHover: '#0B3B66',
    accent: '#10B981',
    darkPrimary: '#1D63B8',
    darkAccent: '#34D399',
  },
  emerald_commerce: {
    id: 'emerald_commerce',
    name: 'Emerald Commerce',
    subtitle: 'Executive Forest & Mint',
    recommendedFor: 'small_business',
    primary: '#065F46',
    primaryHover: '#064E3B',
    accent: '#0F4C81',
    darkPrimary: '#059669',
    darkAccent: '#34D399',
  },
  royal_cobalt: {
    id: 'royal_cobalt',
    name: 'Royal Cobalt',
    subtitle: 'Bright Academic & SaaS Blue',
    recommendedFor: 'educational_institute',
    primary: '#1D4ED8',
    primaryHover: '#1E40AF',
    accent: '#0EA5E9',
    darkPrimary: '#2563EB',
    darkAccent: '#38BDF8',
  },
  obsidian_slate: {
    id: 'obsidian_slate',
    name: 'Obsidian Teal',
    subtitle: 'Graphite Slate & Ocean Teal',
    recommendedFor: 'small_business',
    primary: '#0F766E',
    primaryHover: '#115E59',
    accent: '#1E293B',
    darkPrimary: '#0D9488',
    darkAccent: '#2DD4BF',
  },
};

export function applyThemePreset(preset: ThemePreset): void {
  const cfg = THEME_PRESETS[preset] || THEME_PRESETS.mavi_guardian;
  const root = document.documentElement;
  root.style.setProperty('--mavi-primary', cfg.primary);
  root.style.setProperty('--mavi-primary-hover', cfg.primaryHover);
  root.style.setProperty('--mavi-accent', cfg.accent);
  root.style.setProperty('--mavi-dark-primary', cfg.darkPrimary);
  root.style.setProperty('--mavi-dark-accent', cfg.darkAccent);
}
