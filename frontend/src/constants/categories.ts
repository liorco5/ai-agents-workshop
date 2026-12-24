import type { CampaignStatus } from '../types';

export const DEFAULT_CAMPUS = 'המכללה האקדמית תל אביב-יפו';

export const CAMPUS_SUGGESTIONS = [
  'המכללה האקדמית תל אביב-יפו',
  'אוניברסיטת תל אביב',
  'אוניברסיטת בר-אילן',
  'אוניברסיטת בן-גוריון בנגב',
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
    badgeClass: 'bg-blue-50 text-blue-800 border border-blue-200',
    barClass: 'bg-blue-600',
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
    badgeClass: 'bg-teal-50 text-teal-800 border border-teal-200',
    barClass: 'bg-teal-600',
  },
};
