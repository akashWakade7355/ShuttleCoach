import { useNavigationInset } from '@/components/journal/navigationInset';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { Button, Copy, Tap } from '@/components/journal/Primitives';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import { passMetrics } from '@/features/profile/passMetrics';
import { GlassSurface, JournalCanvas, journalLayout } from '@/features/history/JournalSurfaces';
import { worlds } from '@/features/learning/curriculum';
import { useJourneyMotion } from '@/features/learning/useJourneyMotion';
import { worldArt } from '@/features/learning/worldArt';
import { Reveal } from '@/features/practice/debrief/Reveal';
import { achievementKey } from '@/features/profile/achievements';
import { BadgePreview } from '@/features/profile/AchievementCollection';
import { EditIdentity } from '@/features/profile/EditIdentity';
import { AthletePass } from '@/features/profile/AthletePass';
import { PassportIcon, ProgressMeter } from '@/features/profile/PassportVisuals';
import { usePassport } from '@/features/profile/usePassport';
import { usePassportProgress } from '@/features/profile/usePassportProgress';

const settings = () => router.push('/profile-settings');
const train = () => router.push('/training-hub');

export default function ProfileScreen() {
  const navInset = useNavigationInset();
  const colors = useColors();
  const styles = useStyles();
  const local = usePassport();
  const data = usePassportProgress();
  const { passport, loaded, error, acknowledge } = local;
  const { practiceReady, learningReady, achievements, journal } = data;
  const [editing, setEditing] = useState(false);
  const [celebration, setCelebration] = useState<string[]>([]);
  const reduced = useJourneyMotion();
  const unlocked = useMemo(() => achievements.filter(({ state }) => state === 'unlocked'), [achievements]);
  const names = celebration.map((key) => unlocked.find((badge) => achievementKey(badge) === key)?.title).filter(Boolean);

  useFocusEffect(useCallback(() => {
    if (!loaded || !practiceReady || !learningReady || error) return;
    let focused = true;
    void acknowledge(unlocked.map(achievementKey)).then((newIds) => {
      if (focused && newIds?.length) setCelebration(newIds);
    });
    return () => { focused = false; setCelebration([]); };
  }, [acknowledge, loaded, practiceReady, learningReady, unlocked, error]));

  return (
    <JournalCanvas withTabs>
      <ScrollView contentContainerStyle={[journalLayout.content, styles.page, { paddingBottom: navInset + 24 }]}>
        <View style={journalLayout.row}>
          <View style={styles.flex}>
            <Copy variant="label" color={colors.spruce} style={styles.eyebrow}>THE ATHLETE IN YOU</Copy>
            <Copy variant="title" heading>Profile</Copy>
          </View>
          <Tap onPress={() => router.push('/login')} style={styles.login}><Copy variant="button">Log in</Copy></Tap>
          <Tap onPress={settings} accessibilityLabel="Open settings" style={styles.gear}><PassportIcon mark="gear" size={24} /></Tap>
        </View>
        <AthletePass training={practiceReady ? data.training.lifetime : journal.loaded ? null : undefined} reduced={reduced || editing} identity={passport.identity} editable={loaded && error !== 'read'} learning={learningReady ? data.journey.world.title : undefined}
          openEdit={() => setEditing(true)} />
        {error && (
          <GlassSurface style={journalLayout.stack}>
            <Copy color={colors.error}>{error === 'read' ? 'Your saved passport could not be read.' : 'Your latest passport changes could not be saved.'}</Copy>
            <Button label="Retry passport storage" secondary onPress={local.load} />
          </GlassSurface>
        )}
        <View style={journalLayout.stack}>
          <Copy variant="section" heading>Lifetime training</Copy>
          {!journal.loaded ? <GlassSurface><Copy>Loading your training record…</Copy></GlassSurface>
            : !practiceReady ? <GlassSurface style={journalLayout.stack}><Copy>Your training record is currently unavailable.</Copy>
              <Button label="Retry journal" secondary onPress={journal.retryStorage} /></GlassSurface>
            : <TrainingStats training={data.training.lifetime} />}
        </View>
        <LearningPassport ready={learningReady} data={data} />
        {names.length > 0 && (
          <Reveal reduced={reduced}>
            <View style={styles.celebration} accessibilityLiveRegion="polite">
              <PassportIcon mark="trophy" />
              <View style={styles.flex}>
                <Copy variant="button">New in your collection</Copy>
                <Copy variant="small" color={colors.muted}>{names.join(' · ')}</Copy>
              </View>
            </View>
          </Reveal>
        )}
        <BadgePreview badges={achievements} viewAll={() => router.push('/profile-achievements')} />
        <CompanionCorner />
        <View style={journalLayout.stack}>
          <Copy variant="section" heading>Training preferences</Copy>
          <GlassSurface style={journalLayout.stack}>
            <Copy>{passport.identity.hand ?? 'Dominant hand not set'} · {passport.identity.experience ?? 'Experience not set'}</Copy>
            {journal.loaded && <Copy variant="small" color={colors.muted}>{journal.preferences.goal} completed sessions per week ·
              {journal.preferences.voice ? ' Voice prompts on' : ' Voice prompts off'}</Copy>}
            <Button label="Manage training settings" secondary icon="chevron" onPress={settings} />
          </GlassSurface>
        </View>
        <View style={journalLayout.stack}>
          <Copy variant="section" heading>Account & settings</Copy>
          <GlassSurface style={journalLayout.stack}>
            <Copy color={colors.muted}>This profile and your training progress are stored on this device.</Copy>
            <Button label="About & app settings" secondary icon="chevron" onPress={settings} />
          </GlassSurface>
        </View>
      </ScrollView>
      {editing && <EditIdentity identity={passport.identity} close={() => setEditing(false)} save={local.saveIdentity} error={error === 'write'} />}
    </JournalCanvas>
  );
}

function TrainingStats({ training }: { training: ReturnType<typeof usePassportProgress>['training']['lifetime'] }) {
  const colors = useColors();
  const styles = useStyles();
  if (!training.sessions) {
    return (
      <GlassSurface style={journalLayout.stack}>
        <Copy variant="card" heading>Your badminton story starts here.</Copy>
        <Copy color={colors.muted}>Your first lesson or practice session starts your collection.</Copy>
        <Button label="Start practice" secondary icon="arrow" onPress={() => router.push('/practice')} />
      </GlassSurface>
    );
  }
  const metrics = passMetrics(training);
  return (
    <>
      <View style={styles.stats}>
        {metrics.map(({ label, value, mark }) => (
          <GlassSurface key={label} style={styles.metric}>
            <PassportIcon mark={mark} size={18} />
            <Copy variant="section" style={styles.number}>{value}</Copy>
            <Copy variant="small" color={colors.muted}>{label}</Copy>
          </GlassSurface>
        ))}
      </View>
      {(training.undated > 0 || training.missingSeconds > 0 || training.missingReps > 0) &&
        <Copy variant="small" color={colors.muted}>Some older sessions have incomplete details. Totals use the available records.</Copy>}
    </>
  );
}

function LearningPassport({ ready, data }: { ready: boolean; data: ReturnType<typeof usePassportProgress> }) {
  const colors = useColors();
  const styles = useStyles();
  const { journey, learning } = data;
  return (
    <View style={journalLayout.stack}>
      <Copy variant="section" heading>My Learning Journey</Copy>
      {ready ? (
        <GlassSurface style={styles.learning}>
          <View style={styles.learningMain}>
            <View style={[styles.flex, journalLayout.stack]}>
              <Copy variant="label" color={colors.spruce}>WORLD {String(journey.index + 1).padStart(2, '0')} OF {String(worlds.length).padStart(2, '0')}</Copy>
              <Copy variant="section" heading>{journey.world.title}</Copy>
              <Copy variant="small" color={colors.muted}>{journey.worldComplete} of {journey.worldAvailable} playable lessons in this world</Copy>
              <ProgressMeter label="Current world progress" value={journey.worldComplete} max={journey.worldAvailable} />
            </View>
            <Image source={worldArt[journey.world.id]} style={styles.landmark} contentFit="contain" aria-hidden />
          </View>
          <Copy variant="small" color={colors.muted}>{journey.completed.size} of {journey.overallAvailable} playable lessons overall</Copy>
          <Button label={journey.next ? 'Continue learning' : 'Review your journey'} icon="arrow" onPress={train} />
        </GlassSurface>
      ) : (
        <GlassSurface style={journalLayout.stack}>
          <Copy>{learning.loading ? 'Loading your learning progress…' : 'Learning progress is currently unavailable.'}</Copy>
          {!learning.loading && <Button label="Retry learning progress" secondary onPress={() => void learning.reload()} />}
        </GlassSurface>
      )}
    </View>
  );
}

function CompanionCorner() {
  const colors = useColors();
  const styles = useStyles();
  return (
    <GlassSurface style={styles.companion}>
      <View style={styles.companionArt}><PassportIcon mark="shuttle" size={29} /><View style={styles.companionStripe} /></View>
      <View style={[styles.flex, { gap: 3 }]}>
        <Copy variant="label" color={colors.spruce}>YOUR TRAINING PARTNER</Copy>
        <Copy variant="card" heading>Companion corner</Copy>
        <Copy variant="small" color={colors.muted}>Companion customisation is planned for a future release.</Copy>
      </View>
    </GlassSurface>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  page: { gap: 20 },
  flex: { flex: 1 },
  eyebrow: { letterSpacing: 1.6 },
  login: { paddingHorizontal: 15, borderRadius: 24, backgroundColor: colors.glass },
  gear: { width: 48, alignItems: 'center', borderRadius: 15, backgroundColor: colors.isDark ? colors.paper : 'rgba(255,255,255,0.84)' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { width: '48%', flexGrow: 1, gap: 4, minHeight: 95 },
  number: { fontVariant: ['tabular-nums'], fontWeight: '800', fontSize: 26, lineHeight: 30 },
  learning: { gap: 10 },
  learningMain: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  landmark: { width: '29%', aspectRatio: 1, borderRadius: 15, backgroundColor: colors.selected },
  celebration: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: 15, backgroundColor: colors.isDark ? colors.paper : colors.selected },
  companion: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  companionArt: { width: 55, height: 55, borderRadius: 17, backgroundColor: colors.selected, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  companionStripe: { width: 30, height: 2, backgroundColor: colors.brand, position: 'absolute', bottom: 8 },
}));
