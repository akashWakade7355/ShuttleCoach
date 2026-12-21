import { router } from 'expo-router';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Button, Chips, Copy, IconButton, Intro } from '@/components/journal/Primitives';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import { GlassSurface, JournalCanvas, journalLayout } from '@/features/history/JournalSurfaces';
import { useJournal } from '@/features/practice/JournalContext';

function PreferenceSwitch({ title, detail, value, onChange, disabled }: {
  title: string; detail: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.copy}><Copy variant="card">{title}</Copy><Copy variant="small" color={colors.muted}>{detail}</Copy></View>
      <View style={styles.switchTarget}>
        <Switch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={title} accessibilityHint={detail}
          trackColor={{ false: colors.line, true: colors.spruce }} thumbColor={value && colors.isDark ? colors.onAccent : colors.paper}
          hitSlop={8} />
      </View>
    </View>
  );
}

export default function ProfileSettings() {
  const colors = useColors();
  const { preferences, loaded, setPreference, storageError, retryStorage } = useJournal();
  return (
    <JournalCanvas>
      <ScrollView contentContainerStyle={journalLayout.content}>
      <IconButton label="Back to profile" icon="back" onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')} />
      <Intro title="Profile & settings" subtitle="Manage your practice settings on this device." />
      {storageError && <GlassSurface style={journalLayout.stack}><Copy color={colors.error}>Device storage is unavailable. Changes may be lost after closing the app.</Copy><Button label="Retry preferences" secondary onPress={retryStorage} /></GlassSurface>}
      {!loaded ? <GlassSurface style={journalLayout.stack}><Copy color={colors.muted}>Loading preferences…</Copy></GlassSurface> : (
        <>
          <GlassSurface style={journalLayout.stack}>
            <Copy variant="section" heading>Coaching cues</Copy>
            <PreferenceSwitch title="Cadence tones" detail="Use a tone at phase changes in the web player." value={preferences.cadence} onChange={(v) => setPreference('cadence', v)} />
            <PreferenceSwitch title="Voice guidance" detail="Hear countdown, movement and shot prompts." value={preferences.voice} onChange={(v) => setPreference('voice', v)} />
            <PreferenceSwitch title="Haptic feedback" detail="Feel phase changes on supported mobile devices." value={preferences.haptics} onChange={(v) => setPreference('haptics', v)} />
          </GlassSurface>
          <GlassSurface style={journalLayout.stack}>
            <Copy variant="section" heading>Practice</Copy>
            <Copy variant="card">Weekly goal</Copy>
            <Copy variant="small" color={colors.muted}>Completed sessions per week</Copy>
            <Chips options={[2, 3, 5, 7]} value={preferences.goal} label="Weekly goal" format={(n) => `${n} / week`} onChange={(v) => setPreference('goal', v)} />
            <Copy variant="card">Court perspective</Copy>
            <Chips options={['player', 'coach']} value={preferences.perspective} label="Court perspective" format={(value) => value === 'player' ? 'Player' : 'Coach'} onChange={(v) => setPreference('perspective', v)} />
          </GlassSurface>
          <GlassSurface style={journalLayout.stack}>
            <Copy variant="section" heading>Display</Copy>
            <PreferenceSwitch title="Dark theme" detail="Use darker backgrounds throughout Reppop." value={preferences.darkTheme} onChange={(value) => setPreference('darkTheme', value)} />
            <PreferenceSwitch title="High-contrast court lines" detail="Brighten court markings." value={preferences.highContrast} onChange={(v) => setPreference('highContrast', v)} />
            <PreferenceSwitch title="Reduce motion" detail="Skip animated setup transitions." value={preferences.reduceMotion} onChange={(v) => setPreference('reduceMotion', v)} />
          </GlassSurface>
        </>
      )}
      <GlassSurface style={journalLayout.stack}>
        <Copy variant="section" heading>About Reppop</Copy>
        <Copy color={colors.muted}>Your training and learning records are stored on this device.</Copy>
      </GlassSurface>
      </ScrollView>
    </JournalCanvas>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  row: { flexDirection: 'row', minHeight: 48, alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  copy: { flex: 1, gap: 2 },
  switchTarget: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
}));
