import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Copy, IconButton } from '@/components/journal/Primitives';
import { JournalCanvas, journalLayout } from '@/features/history/JournalSurfaces';
import { AchievementCollection } from '@/features/profile/AchievementCollection';
import { usePassportProgress } from '@/features/profile/usePassportProgress';

export default function ProfileAchievements() {
  const { achievements, journal, learning } = usePassportProgress();
  return (
    <JournalCanvas>
      <ScrollView contentContainerStyle={journalLayout.content}>
        <View style={[journalLayout.row, { justifyContent: 'flex-start' }]}>
          <IconButton label="Back to profile" icon="back" onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')} />
          <Copy variant="title" heading>Achievements</Copy>
        </View>
        {!journal.loaded || learning.loading ? <Copy>Loading your achievements…</Copy> : <AchievementCollection badges={achievements} />}
      </ScrollView>
    </JournalCanvas>
  );
}
