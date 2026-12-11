import { useLocalSearchParams } from 'expo-router';
import { JourneyMap } from '@/features/learning/JourneyMap';
import { FootworkGuides } from '@/features/learning/FootworkGuides';

export default function TrainingHub() {
  const { lesson } = useLocalSearchParams<{ lesson?: string }>();
  if (lesson === 'split-step' || lesson === 'recover-base') return <FootworkGuides id={lesson} />;
  return <JourneyMap />;
}
