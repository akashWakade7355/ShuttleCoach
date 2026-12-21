import { Redirect, useLocalSearchParams } from 'expo-router';
import { FootworkGuides } from '@/features/learning/FootworkGuides';

export default function FootworkGuidesRoute() {
  const { lesson } = useLocalSearchParams<{ lesson?: string }>();
  return lesson === 'split-step' || lesson === 'recover-base' ? (
    <FootworkGuides id={lesson} />
  ) : (
    <Redirect href="/quick-drills" />
  );
}
