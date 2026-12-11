import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Button, Copy, Tap } from '@/components/journal/Primitives';
import { Icon } from '@/components/journal/Icon';
import { colors } from '@/components/journal/tokens';
import { durationLabel } from '@/features/history/calendar';
import { GlassSurface, JournalCanvas, journalLayout } from '@/features/history/JournalSurfaces';
import { worlds } from '@/features/learning/curriculum';
import { useJourneyMotion } from '@/features/learning/useJourneyMotion';
import { worldArt } from '@/features/learning/worldArt';
import { Reveal } from '@/features/practice/debrief/Reveal';
import { achievementKey } from '@/features/profile/achievements';
import { BadgePreview } from '@/features/profile/AchievementCollection';
import { EditIdentity } from '@/features/profile/EditIdentity';
import type { Identity } from '@/features/profile/identity';
import { PassportIcon, ProfileAvatar, ProgressMeter } from '@/features/profile/PassportVisuals';
import { usePassport } from '@/features/profile/usePassport';
import { usePassportProgress } from '@/features/profile/usePassportProgress';

const settings = () => router.push('/profile-settings');
const train = () => router.push('/training-hub');

export default function ProfileScreen() {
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
      <ScrollView contentContainerStyle={[journalLayout.content, styles.page]}>
        <View style={journalLayout.row}>
          <View style={styles.flex}>
            <Copy variant="label" color={colors.spruce} style={styles.eyebrow}>THE ATHLETE IN YOU</Copy>
            <Copy variant="title" heading>Profile</Copy>
          </View>
          <Tap onPress={settings} accessibilityLabel="Open settings" style={styles.gear}><PassportIcon mark="gear" size={24} /></Tap>
        </View>
        <IdentityCard identity={passport.identity} editable={loaded && error !== 'read'} learning={learningReady ? data.journey.world.title : undefined}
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

function IdentityCard({ identity, editable, learning, openEdit }: { identity: Identity; editable: boolean; learning?: string; openEdit: () => void }) {
  return (
    <View style={styles.identity}>
      <LinearGradient colors={['#0B4147', colors.live, '#0D4F48']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill} pointerEvents="none" />
      <Svg width={230} height={178} viewBox="0 0 230 178" aria-hidden pointerEvents="none" style={styles.courtArt}>
        <Path d="M8 119 133 54l89 45-124 65zM22 126 147 61M84 156l125-64M69 87l89 45M100 70l89 45M38 103l89 45M52 141l55-29m31-16 41-22"
          fill="none" stroke={colors.liveMuted} strokeWidth={1.5} opacity={0.44} />
        <Path d="M67 74 158 121v16L67 91z" fill="#6EFFCB" fillOpacity={0.12} stroke={colors.liveMuted} strokeWidth={1.5} />
      </Svg>
      <View style={styles.identityRow}>
        <ProfileAvatar identity={identity} />
        <View style={styles.identityCopy}>
          <Copy variant="label" color={colors.accent} style={styles.eyebrow}>ATHLETE PASSPORT</Copy>
          <Copy variant="section" heading color={colors.paper} style={styles.name}>{identity.name || 'Your athlete profile'}</Copy>
          <Copy variant="small" color={colors.liveMuted}>{identity.experience ? `${identity.experience} · Self-reported` : 'Badminton learner'}</Copy>
        </View>
      </View>
      <View style={styles.identityBottom}>
        {learning && <View style={styles.worldTag}><Icon name="training" size={15} color={colors.liveMuted} />
          <Copy variant="small" color={colors.liveMuted} style={styles.flex}>{learning}</Copy></View>}
        <Button label={identity.name ? 'Edit profile' : 'Set up profile'} secondary dark icon="chevron" onPress={openEdit} disabled={!editable} />
      </View>
    </View>
  );
}

function TrainingStats({ training }: { training: ReturnType<typeof usePassportProgress>['training']['lifetime'] }) {
  if (!training.sessions) {
    return (
      <GlassSurface style={journalLayout.stack}>
        <Copy variant="card" heading>Your badminton story starts here.</Copy>
        <Copy color={colors.muted}>Your first lesson or practice session starts your collection.</Copy>
        <Button label="Start practice" secondary icon="arrow" onPress={() => router.push('/practice')} />
      </GlassSurface>
    );
  }
  const metrics = [
    { label: 'Training days', value: training.undated === training.sessions ? '—' : training.days.toLocaleString(), mark: 'calendar' },
    { label: 'Total sessions', value: training.sessions.toLocaleString(), mark: 'court' },
    { label: 'App-timed reps', value: training.timedReps?.toLocaleString() ?? '—', mark: 'burst' },
    { label: 'Recorded session time', value: durationLabel(training.seconds), mark: 'clock' },
  ] as const;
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

const styles = StyleSheet.create({
  page: { gap: 20 },
  flex: { flex: 1 },
  eyebrow: { letterSpacing: 1.6 },
  gear: { width: 48, alignItems: 'center', borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.84)' },
  identity: { borderRadius: 25, padding: 16, gap: 16, overflow: 'hidden', backgroundColor: colors.live },
  courtArt: { position: 'absolute', right: -51, top: 7, opacity: 0.48 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  identityCopy: { flex: 1, gap: 5 },
  name: { fontWeight: '800', lineHeight: 26 },
  identityBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap' },
  worldTag: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 33, flexGrow: 1, flexBasis: 100 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { width: '48%', flexGrow: 1, gap: 4, minHeight: 95 },
  number: { fontVariant: ['tabular-nums'], fontWeight: '800', fontSize: 26, lineHeight: 30 },
  learning: { gap: 10 },
  learningMain: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  landmark: { width: '29%', aspectRatio: 1, borderRadius: 15, backgroundColor: '#E5F4EB' },
  celebration: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: 15, backgroundColor: '#DDF5AD' },
  companion: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  companionArt: { width: 55, height: 55, borderRadius: 17, backgroundColor: '#DAF2E7', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  companionStripe: { width: 30, height: 2, backgroundColor: '#91CDB0', position: 'absolute', bottom: 8 },
});
