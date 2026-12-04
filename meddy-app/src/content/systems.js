// systems.js — الأنظمة الطبية المشتركة بين الكليات
// كل نظام له أيقونة (Lucide) ولون مميّز داخل الهوية.
import {
  HeartPulse, Brain, Wind, Activity, Droplets, Bone,
  Eye, Ear, Baby, ShieldPlus, Pill, Microscope, Stethoscope,
} from 'lucide-react';

export const SYSTEMS = {
  cardio: { id: 'cardio', label: 'القلب والأوعية', en: 'Cardiovascular', icon: HeartPulse, color: '#EF4444' },
  neuro: { id: 'neuro', label: 'الأعصاب', en: 'Neurology', icon: Brain, color: '#8B5CF6' },
  resp: { id: 'resp', label: 'الجهاز التنفسي', en: 'Respiratory', icon: Wind, color: '#3B82F6' },
  gi: { id: 'gi', label: 'الجهاز الهضمي', en: 'Gastrointestinal', icon: Activity, color: '#F59E0B' },
  renal: { id: 'renal', label: 'الكلى والمسالك', en: 'Renal', icon: Droplets, color: '#06B6D4' },
  heme: { id: 'heme', label: 'الدم', en: 'Hematology', icon: Droplets, color: '#DC2626' },
  endo: { id: 'endo', label: 'الغدد الصماء', en: 'Endocrine', icon: Activity, color: '#10B981' },
  msk: { id: 'msk', label: 'العضلات والعظام', en: 'Musculoskeletal', icon: Bone, color: '#F97316' },
  pharm: { id: 'pharm', label: 'علم الأدوية', en: 'Pharmacology', icon: Pill, color: '#14B8A6' },
  micro: { id: 'micro', label: 'الأحياء الدقيقة والمناعة', en: 'Microbiology', icon: Microscope, color: '#6366F1' },
  eye: { id: 'eye', label: 'العيون', en: 'Ophthalmology', icon: Eye, color: '#0EA5E9' },
  ent: { id: 'ent', label: 'الأنف والأذن والحنجرة', en: 'ENT', icon: Ear, color: '#A855F7' },
  dental: { id: 'dental', label: 'طب الأسنان', en: 'Dentistry', icon: Stethoscope, color: '#0D9488' },
  peds: { id: 'peds', label: 'طب الأطفال', en: 'Pediatrics', icon: Baby, color: '#F472B6' },
  preventive: { id: 'preventive', label: 'الطب الوقائي', en: 'Preventive', icon: ShieldPlus, color: '#22C55E' },
};

export function getSystem(id) {
  return SYSTEMS[id] || SYSTEMS.cardio;
}