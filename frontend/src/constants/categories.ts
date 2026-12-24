import type { CampaignStatus } from '../types';

export const DEFAULT_CAMPUS = 'המכללה האקדמית תל אביב-יפו';

export const CAMPUS_SUGGESTIONS = [
  'המכללה האקדמית תל אביב-יפו',
  'אוניברסיטת תל אביב',
  'אוניברסיטת בן-גוריון',
  'אוניברסיטת בר-אילן',
  'האוניברסיטה העברית בירושלים',
  'הטכניון',
  'אוניברסיטת רייכמן',
];

export const CATEGORIES = [
  'חדר כושר',
  'ציוד טכנולוגי',
  'מזון',
  'קורסים',
  'תחבורה',
  'אחר',
] as const;

export interface StatusMeta {
  labelHe: string;
  labelEn: CampaignStatus;
  descriptionHe: string;
  badgeClass: string;
  barClass: string;
}

export const CAMPAIGN_STATUS_META: Record<CampaignStatus, StatusMeta> = {
  'Collecting Demand': {
    labelHe: 'איסוף ביקוש',
    labelEn: 'Collecting Demand',
    descriptionHe: 'אוספים הבעות עניין מסטודנטים עד להגעה ליעד הקבוצתי',
    badgeClass: 'bg-[#EDE7FF] text-[#6C3DFF] border border-[#DDD6FE]',
    barClass: 'bg-[#6C3DFF]',
  },
  Qualified: {
    labelHe: 'הגיע ליעד',
    labelEn: 'Qualified',
    descriptionHe: 'הקמפיין עבר את יעד הסטודנטים ומוכן למעבר למחקר שוק',
    badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    barClass: 'bg-emerald-600',
  },
  Researching: {
    labelHe: 'במחקר שוק',
    labelEn: 'Researching',
    descriptionHe: 'בדיקת ספקים, השוואת מחירים ובחינת הצעות קבוצתיות',
    badgeClass: 'bg-purple-50 text-purple-800 border border-purple-200',
    barClass: 'bg-[#A855F7]',
  },
};
