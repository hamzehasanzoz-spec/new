import { Laugh, Smile, Meh, Frown } from 'lucide-react';

export const MOODS = [
  { value: 'ممتاز', Icon: Laugh, color: 'text-accent' },
  { value: 'جيد', Icon: Smile, color: 'text-brand' },
  { value: 'متوسط', Icon: Meh, color: 'text-warn' },
  { value: 'سيء', Icon: Frown, color: 'text-danger' },
];

export const EMPTY_FORM = {
  hours_studied: '',
  questions_attempted: '',
  questions_correct: '',
  subjects_studied: [],
  mood: 'جيد',
  challenges: '',
  achievements: '',
};
