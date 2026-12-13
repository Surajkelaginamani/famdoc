import {
  BadgeCheck,
  Building2,
  Car,
  CreditCard,
  FileText,
  GraduationCap,
  HeartPulse,
  Landmark,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

export const FOLDERS = [
  { id: 'Aadhaar', icon: BadgeCheck, accent: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'PAN', icon: CreditCard, accent: 'bg-blue-50 text-blue-800 border-blue-200' },
  { id: 'Land Records', icon: MapPin, accent: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { id: 'Property', icon: Building2, accent: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  { id: 'Education', icon: GraduationCap, accent: 'bg-purple-50 text-purple-800 border-purple-200' },
  { id: 'Medical', icon: HeartPulse, accent: 'bg-rose-50 text-rose-800 border-rose-200' },
  { id: 'Insurance', icon: ShieldCheck, accent: 'bg-teal-50 text-teal-800 border-teal-200' },
  { id: 'Vehicle', icon: Car, accent: 'bg-orange-50 text-orange-800 border-orange-200' },
  { id: 'Bank', icon: Landmark, accent: 'bg-sky-50 text-sky-800 border-sky-200' },
  { id: 'Other', icon: FileText, accent: 'bg-stone-100 text-stone-800 border-stone-300' },
];
