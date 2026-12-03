import { Pill, Smile, Stethoscope } from "lucide-react";

export const TRACKS = {
  medicine: {
    id: "medicine",
    label: "Medicine",
    tagline: "Diagnosis, physiology and ward decisions.",
    icon: Stethoscope,
  },
  pharmacy: {
    id: "pharmacy",
    label: "Pharmacy",
    tagline: "Therapeutics, interactions and dosing safety.",
    icon: Pill,
  },
  dental: {
    id: "dental",
    label: "Dental",
    tagline: "Oral pathology, anesthesia and operative care.",
    icon: Smile,
  },
};

export const TRACK_LIST = [TRACKS.medicine, TRACKS.pharmacy, TRACKS.dental];

export function getTrack(trackId) {
  return TRACKS[trackId] ?? null;
}