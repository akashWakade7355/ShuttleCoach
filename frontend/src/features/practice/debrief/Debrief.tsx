import { knownCount, sessionDate } from '@/features/history/calendar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Icon, type IconName } from '@/components/journal/Icon';
import { Button, Copy, IconButton, Page, Panel, Tap } from '@/components/journal/Primitives';
import { colors } from '@/components/journal/tokens';
import { selectionHaptic } from '../audio';
import { useJournal } from '../JournalContext';
import { clockText, movementName, practiceName, targetName, type PaceFeedback, type SessionRecord } from '../model';
import { ShotDistribution, TimeBreakdown } from './Charts';
import { CourtCoverage } from './CourtCoverage';
import { nextSession, percent } from './insights';
import { Reveal } from './Reveal';

const paceOptions: { id: PaceFeedback; label: string; icon: IconName }[] = [
  { id: 'easy', label: 'Too easy', icon: 'plus' },
  { id: 'right', label: 'Just right', icon: 'check' },
  { id: 'fast', label: 'Too fast', icon: 'clock' },
];

function CompletionHero({ record, reduced }: { record: SessionRecord; reduced: boolean }) {
  const complete = record.status === 'complete';
  return (
    <View style={styles.hero}>
      <View style={styles.heroArt} pointerEvents="none" aria-hidden>
        <Svg width="100%" height="100%" viewBox="0 0 150 160" preserveAspectRatio="xMidYMid slice">
          <Path d="M27 20H168V152H27Z M43 20V152 M135 20V152 M27 46H168 M27 126H168 M27 86H168 M91 20V46 M91 126V152"
            stroke={colors.courtLine} strokeWidth="1.1" opacity="0.34" fill="none" />
          <Path d="M40 140 Q88 54 133 58" stroke={colors.accent} strokeWidth="1.3" opacity="0.58" strokeDasharray="4 5" fill="none" />
        </Svg>
        <View style={styles.heroShuttle}><Icon name="shuttle" size={48} color={colors.liveMuted} /></View>
      </View>
      <Reveal reduced={reduced}>
        <View style={styles.heroBody}>
          <View style={styles.heroTop}>
            <View style={[styles.completionMark, !complete && styles.stoppedMark]}><Icon name={complete ? 'check' : 'stop'} size={22} /></View>
            <Copy variant="label" color={complete ? colors.accent : colors.recovery}>PRACTICE DEBRIEF</Copy>
          </View>
          <Copy variant="title" heading color={colors.paper}>{complete ? 'Practice complete' : 'Practice stopped'}</Copy>
          <Copy variant="small" color={colors.liveMuted}>{practiceName(record.plan)}</Copy>
          <Copy color={colors.paper}>{complete ? 'You showed up. Keep building your game.' : 'Take a moment to review what you covered.'}</Copy>
        </View>
      </Reveal>
    </View>
  );
}

function KeyMetrics({ record }: { record: SessionRecord }) {
  const reps = knownCount(record.timedReps);
  const seconds = knownCount(record.seconds);
  const progress = percent(reps ?? 0, record.plan.reps);
  return (
    <View style={styles.metrics}>
      <Panel style={styles.metric}>
        <Copy variant="title" style={styles.metricValue}>{reps ?? '—'}/{record.plan.reps}</Copy>
        <Copy variant="small" color={colors.muted}>App-timed repetitions</Copy>
        <View accessibilityRole="progressbar" accessibilityLabel="App-timed repetitions"
          aria-valuemin={0} aria-valuemax={record.plan.reps} aria-valuenow={reps === undefined ? undefined : Math.min(reps, record.plan.reps)}
          style={styles.progress}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
      </Panel>
      <Panel style={styles.metric}>
        <View style={styles.timerTop}>
          <Copy variant="title" style={styles.metricValue}>{seconds === undefined ? '—' : clockText(seconds)}</Copy>
          <Icon name="clock" size={19} color={colors.spruce} />
        </View>
        <Copy variant="small" color={colors.muted}>Total session time</Copy>
      </Panel>
    </View>
  );
}

type ChartKey = 'time' | 'shots';

export function Debrief({ record, onTrain, onHome, onHistory, backToHistory, onLesson }: {
  record: SessionRecord; onTrain: () => void; onHome: () => void;
  onHistory?: () => void; backToHistory?: () => void; onLesson?: () => void;
}) {
  const savedDate = sessionDate(record);
  const { preferences, records, setPace } = useJournal();
  const pace = records.find(({ id }) => id === record.id)?.pace;
  const [planOpen, setPlanOpen] = useState(false);
  const [systemReduced, setSystemReduced] = useState(true);
  const reduced = systemReduced || preferences.reduceMotion;
  const [visible, setVisible] = useState({ time: false, shots: false });
  const charts = useRef<Record<ChartKey, number>>({ time: Infinity, shots: Infinity });
  const viewport = useRef({ offset: 0, height: 0 });
  const showVisibleCharts = useCallback(() => {
    const end = viewport.current.offset + viewport.current.height;
    const time = charts.current.time + 38 <= end;
    const shots = charts.current.shots + 38 <= end;
    setVisible((previous) => previous.time === (previous.time || time) && previous.shots === (previous.shots || shots)
      ? previous : { time: previous.time || time, shots: previous.shots || shots });
  }, []);

  useEffect(() => {
    let subscribed = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (subscribed) setSystemReduced(value);
    }).catch(() => undefined);
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => { subscribed = false; listener?.remove(); };
  }, []);

  function markChart(key: ChartKey, event: LayoutChangeEvent) {
    charts.current[key] = event.nativeEvent.layout.y;
    showVisibleCharts();
  }

  function measureViewport(event: LayoutChangeEvent) {
    viewport.current.height = event.nativeEvent.layout.height;
    showVisibleCharts();
  }

  function scroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    viewport.current = { offset: event.nativeEvent.contentOffset.y, height: event.nativeEvent.layoutMeasurement.height };
    showVisibleCharts();
  }

  return (
    <Page footer={<Button label={onLesson ? "Return to lesson" : "Train again"} icon="arrow" onPress={onLesson ?? onTrain} />}
      scrollProps={{ onLayout: measureViewport, onScroll: scroll, scrollEventThrottle: 32 }}>
      {backToHistory && (
        <View style={styles.historyHeader}>
          <IconButton label="Back to history" icon="back" onPress={backToHistory} />
          <Copy variant="small" color={colors.muted}>
            {savedDate ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(savedDate) : 'Date unavailable'}
          </Copy>
        </View>
      )}
      <CompletionHero record={record} reduced={reduced} />
      <KeyMetrics record={record} />
      <View onLayout={(event) => markChart('time', event)}><TimeBreakdown record={record} visible={visible.time} reduced={reduced} /></View>
      <CourtCoverage cues={record.issuedCues} reduced={reduced} />
      <View onLayout={(event) => markChart('shots', event)}><ShotDistribution record={record} visible={visible.shots} reduced={reduced} /></View>
      <Panel style={styles.reflection}>
        <Copy variant="section" heading>How was the pace?</Copy>
        <Copy variant="small" color={colors.muted}>Log how the session felt to you.</Copy>
        <View style={styles.paceRow}>
          {paceOptions.map(({ id, label, icon }) => (
            <Tap key={id} selected={pace === id} onPress={() => {
              if (preferences.haptics) selectionHaptic();
              setPace(record.id, pace === id ? undefined : id);
            }} style={[styles.paceOption, pace === id && styles.paceSelected]}>
              <Icon name={icon} color={colors.spruce} size={19} />
              <Copy variant="button" style={styles.paceLabel}>{label}</Copy>
            </Tap>
          ))}
        </View>
      </Panel>
      {pace && (
        <Reveal key={pace} reduced={reduced}>
          <Panel style={styles.recommendation}>
            <Copy variant="card" heading>Next session</Copy>
            <Copy>{nextSession(record.plan, pace)}</Copy>
            <Copy variant="small" color={colors.muted}>Based on your pace feedback.</Copy>
          </Panel>
        </Reveal>
      )}
      <View style={styles.actions}>
        {backToHistory && (
          <Panel>
            <Tap accessibilityLabel="Session settings" aria-expanded={planOpen} accessibilityState={{ expanded: planOpen }}
              onPress={() => setPlanOpen(!planOpen)} style={styles.settingsToggle}>
              <Copy variant="card">Session settings</Copy><Icon name={planOpen ? 'minus' : 'plus'} size={18} />
            </Tap>
            {planOpen && (
              <>
                <Copy color={colors.muted}>{record.plan.active}s active · {record.plan.rest}s recovery · {record.plan.ready}s ready</Copy>
                <Copy>Movement · {record.plan.players.map(movementName).join(', ')}</Copy>
                <Copy>Targets · {record.plan.opponents.map(targetName).join(', ')}</Copy>
                <Copy>Planned shots · {record.plan.shots.join(', ')}</Copy>
              </>
            )}
          </Panel>
        )}
        {onLesson && <Button label="Train again" secondary onPress={onTrain} />}
        {onHistory && <Button label="View session history" secondary icon="chevron" onPress={onHistory} />}
        <Button label="Back to home" secondary onPress={onHome} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.live, padding: 20, borderRadius: 23, overflow: 'hidden', position: 'relative' },
  heroArt: { position: 'absolute', width: 130, height: 144, right: -11, top: -10, opacity: 0.75 },
  heroShuttle: { position: 'absolute', right: 22, top: 29, transform: [{ rotate: '-17deg' }] },
  heroBody: { gap: 7 },
  heroTop: { flexDirection: 'row', gap: 9, alignItems: 'center', marginBottom: 6 },
  completionMark: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center' },
  stoppedMark: { backgroundColor: colors.recovery },
  metrics: { flexDirection: 'row', gap: 10 },
  metric: { flex: 1, minWidth: 0, padding: 13, gap: 5 },
  metricValue: { fontVariant: ['tabular-nums'], fontSize: 32 },
  timerTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  progress: { height: 5, marginTop: 3, backgroundColor: colors.selected, borderRadius: 3 },
  progressFill: { height: '100%', backgroundColor: colors.brand, borderRadius: 3 },
  reflection: { backgroundColor: colors.selected },
  paceRow: { flexDirection: 'row', gap: 6 },
  paceOption: { flex: 1, minHeight: 63, padding: 5, gap: 3, alignItems: 'center', borderRadius: 12, backgroundColor: colors.paper },
  paceSelected: { borderColor: colors.spruce, backgroundColor: colors.accent },
  paceLabel: { textAlign: 'center', fontSize: 13 },
  recommendation: { borderLeftWidth: 4, borderLeftColor: colors.brand },
  historyHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  settingsToggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 7 },
  actions: { gap: 8 },
});
