// systems.js — الأنظمة الطبية المشتركة بين الكليات
// كل نظام له أيقونة (Lucide) ولون مميّز داخل الهوية.
import {
  HeartPulse, Brain, Wind, Activity, Droplets, Bone,
  Eye, Ear, Baby, ShieldPlus, Pill, Microscope, Stethoscope,
} from 'lucide-react';

export const SYSTEMS = {
  cardio: { id: 'cardio', label: 'القلب والأوعية', en: 'Cardiovascular', icon: HeartPulse, color: '#DC2626' },
  neuro: { id: 'neuro', label: 'الأعصاب', en: 'Neurology', icon: Brain, color: '#7C3AED' },
  resp: { id: 'resp', label: 'الجهاز التنفسي', en: 'Respiratory', icon: Wind, color: '#2563EB' },
  gi: { id: 'gi', label: 'الجهاز الهضمي', en: 'Gastrointestinal', icon: Activity, color: '#B45309' },
  renal: { id: 'renal', label: 'الكلى والمسالك', en: 'Renal', icon: Droplets, color: '#0E7490' },
  heme: { id: 'heme', label: 'الدم', en: 'Hematology', icon: Droplets, color: '#DC2626' },
  endo: { id: 'endo', label: 'الغدد الصماء', en: 'Endocrine', icon: Activity, color: '#0F766E' },
  msk: { id: 'msk', label: 'العضلات والعظام', en: 'Musculoskeletal', icon: Bone, color: '#C2410C' },
  pharm: { id: 'pharm', label: 'علم الأدوية', en: 'Pharmacology', icon: Pill, color: '#0F766E' },
  micro: { id: 'micro', label: 'الأحياء الدقيقة والمناعة', en: 'Microbiology', icon: Microscope, color: '#4F46E5' },
  eye: { id: 'eye', label: 'العيون', en: 'Ophthalmology', icon: Eye, color: '#0284C7' },
  ent: { id: 'ent', label: 'الأنف والأذن والحنجرة', en: 'ENT', icon: Ear, color: '#7E22CE' },
  dental: { id: 'dental', label: 'طب الأسنان', en: 'Dentistry', icon: Stethoscope, color: '#0F766E' },
  peds: { id: 'peds', label: 'طب الأطفال', en: 'Pediatrics', icon: Baby, color: '#DB2777' },
  preventive: { id: 'preventive', label: 'الطب الوقائي', en: 'Preventive', icon: ShieldPlus, color: '#15803D' },
};

export function getSystem(id) {
  return SYSTEMS[id] || SYSTEMS.cardio;
}