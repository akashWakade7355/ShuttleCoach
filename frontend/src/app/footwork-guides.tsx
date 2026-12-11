import { useLocalSearchParams } from 'expo-router';
import { FootworkGuides } from '@/features/learning/FootworkGuides';

export default function FootworkGuidesRoute() {
  const { lesson } = useLocalSearchParams<{ lesson?: string }>();
  return <FootworkGuides id={lesson} />;
}
