import { useNavigationInset } from '@/components/journal/navigationInset';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Copy, Tap } from '@/components/journal/Primitives';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import { Icon, type IconName } from '@/components/journal/Icon';
import { useJournal } from '@/features/practice/JournalContext';
import { Debrief } from '@/features/practice/debrief/Debrief';
import { usePracticeDay } from '@/hooks/use-practice-day';
import { ActivityChart, PeriodSelector } from '@/features/history/ActivityChart';
import { GlassSurface, JournalCanvas, JournalSession, JourneyHeader, journalLayout } from '@/features/history/JournalSurfaces';
import { dayKey, durationLabel, groupEntries, overview, sortRecords, type Period } from '@/features/history/calendar';

export default function HistoryScreen() {
  const navInset = useNavigationInset();
  const colors = useColors();
  const styles = useStyles();
  const { session, from } = useLocalSearchParams<{ session?: string; from?: 'journal' | 'log' }>();
  const { records, loaded, storageError, retryStorage, preferences } = useJournal();
  const active = records.find(({ id }) => id === session);

  if (active) {
    return <Debrief key={active.id} record={active} onHome={() => router.navigate('/')}
      backToHistory={() => {
        if (from && router.canGoBack()) router.back();
        else router.navigate(from === 'log' ? '/history-log' : '/history');
      }}
      onTrain={() => router.push({ pathname: '/practice', params: { repeat: active.id } })} />;
  }

  return (
    <JournalCanvas withTabs>
      <ScrollView contentContainerStyle={[journalLayout.content, { paddingBottom: navInset + 24 }]}>
        <JourneyHeader />
        {!loaded && <Skeleton />}
        {loaded && storageError && (
          <GlassSurface style={styles.message}>
            <Copy variant="card" heading>Journal unavailable</Copy>
            <Copy color={colors.error}>Device storage is unavailable. Saved sessions may not be shown.</Copy>
            <Button label="Retry" secondary onPress={retryStorage} />
          </GlassSurface>
        )}
        {loaded && !storageError && session && (
          <GlassSurface><Copy color={colors.muted}>This session is no longer available on this device.</Copy></GlassSurface>
        )}
        {loaded && !storageError && !records.length && (
          <GlassSurface style={styles.message}>
            <View style={journalLayout.row}>
              <Copy variant="title" style={{ flex: 1 }} heading>First rally?</Copy>
              <View style={styles.stamp}><Icon name="shuttle" size={38} color={colors.ink} /></View>
            </View>
            <Copy color={colors.muted}>Start a shadow practice. Your session time, timed reps and training days will show up here.</Copy>
            <Button label="Start practice" icon="arrow" onPress={() => router.push('/practice')} />
          </GlassSurface>
        )}
        {records.length > 0 && <JournalOverview reduced={preferences.reduceMotion} />}
      </ScrollView>
    </JournalCanvas>
  );
}

function JournalOverview({ reduced: preferenceReduced }: { reduced: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  const [systemReduced, setSystemReduced] = useState(true);
  const reduced = preferenceReduced || systemReduced;
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setSystemReduced(value);
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  const { records } = useJournal();
  const today = usePracticeDay();
  const [period, setPeriod] = useState<Period>('Week');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const entries = useMemo(() => sortRecords(records), [records]);
  const data = useMemo(() => overview(entries, period, today, offset), [entries, period, today, offset]);
  const recent = useMemo(() => groupEntries(data.selected.slice(0, 5)), [data]);
  const { stats } = data;

  function changePeriod(next: Period) {
    if (period === next) return;
    setPeriod(next);
    setOffset(0);
    setSelected(null);
  }

  function browse(delta: number) {
    setOffset(offset + delta);
    setSelected(null);
  }

  function explore(index: number) {
    const { start, end } = data.buckets[index].range;
    router.push({ pathname: '/history-log', params: { start: dayKey(start), end: dayKey(end) } });
  }

  return (
    <>
      <View style={styles.rangeGroup}>
        <PeriodSelector period={period} onChange={changePeriod} reduced={reduced} />
        <View style={styles.dates}>
          {data.range && <Tap accessibilityLabel="Previous period" disabled={!data.canGoEarlier}
            onPress={() => browse(1)} style={styles.periodArrow}><Icon name="chevron" size={16} /></Tap>}
          <Copy variant="small" color={colors.muted} style={styles.dateLabel}>{data.label}</Copy>
          {data.range && <Tap accessibilityLabel="Next period" disabled={!offset} onPress={() => browse(-1)}
            style={[styles.periodArrow, styles.next]}><Icon name="chevron" size={16} /></Tap>}
        </View>
      </View>
      <ActivityChart period={period} data={data} epoch={offset} reduced={reduced} selected={selected}
        onSelect={(index) => setSelected(selected === index ? null : index)} onOpen={explore} />
      {stats.sessions > 0 ? (
        <>
          <View style={styles.metrics}>
            <Metric label="Training days" value={stats.undated === stats.sessions ? '—' : String(stats.days)} icon="practice" />
            <Metric label="Total sessions" value={String(stats.sessions)} icon="training" />
            <Metric label="App-timed reps" value={stats.timedReps?.toLocaleString() ?? '—'} icon="shuttle" />
            <Metric label="Longest session" value={durationLabel(stats.longest)} icon="clock" />
          </View>
          <Observation stats={stats} previous={data.previous} />
        </>
      ) : period !== 'Lifetime' && (
        <Button label="See lifetime activity" secondary onPress={() => changePeriod('Lifetime')} />
      )}
      <View style={journalLayout.stack}>
        <View style={journalLayout.row}>
          <Copy variant="section" heading>Recent sessions</Copy>
          <Tap onPress={() => router.push('/history-log')} accessibilityLabel="View all sessions" style={styles.link}>
            <Copy variant="button" color={colors.spruce}>View all</Copy>
            <Icon name="arrow" size={15} color={colors.spruce} />
          </Tap>
        </View>
        {!recent.length && <Copy color={colors.muted}>No sessions to show for these dates.</Copy>}
        {recent.map(({ key, title, data: sessions }) => (
          <View key={key} style={journalLayout.stack}>
            <Copy variant="label" color={colors.muted} style={journalLayout.group} heading>{title.toLocaleUpperCase()}</Copy>
            {sessions.map((record) => (
              <JournalSession key={record.id} record={record}
                onPress={() => router.push({ pathname: '/history', params: { session: record.id, from: 'journal' } })} />
            ))}
          </View>
        ))}
      </View>
    </>
  );
}

function Metric({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const colors = useColors();
  const styles = useStyles();
  const tint = icon === 'practice' ? '#FFE06C' : icon === 'training' ? '#C4ADFF' : icon === 'shuttle' ? '#FFB184' : '#A6E8FF';
  return (
    <GlassSurface style={[styles.metric, { backgroundColor: colors.isDark ? '#1E1929' : tint, borderColor: colors.isDark ? tint : '#171124' }]}>
      <Icon name={icon} size={19} color={colors.isDark ? tint : colors.ink} />
      <Copy variant="label" color={colors.ink} style={styles.metricLabel}>{label.toUpperCase()}</Copy>
      <Copy variant="section" color={colors.isDark ? tint : colors.ink} style={styles.metricValue}>{value}</Copy>
    </GlassSurface>
  );
}

function Observation({ stats, previous }: { stats: ReturnType<typeof overview>['stats']; previous?: number }) {
  const colors = useColors();
  const styles = useStyles();
  const sessionText = `${stats.sessions} ${stats.sessions === 1 ? 'session' : 'sessions'}`;
  const dayText = `${stats.days} training ${stats.days === 1 ? 'day' : 'days'}`;
  const change = previous ? stats.sessions - previous : 0;
  return (
    <View style={styles.observation}>
      <View style={styles.observationLabel}>
        <Icon name="shuttle" size={19} color={colors.accent} />
        <Copy variant="label" color={colors.accent}>YOUR TRAINING JOURNEY</Copy>
      </View>
      <Copy variant="card" color={colors.onDark}>
        {stats.days ? `${dayText}. ${sessionText} logged.` : `${sessionText} logged.`}
      </Copy>
      <Copy variant="small" color="#F6EDFF">
        {change > 0 ? `${change} more ${change === 1 ? 'session' : 'sessions'} than the previous period.`
          : stats.completed > 0
            ? `${stats.completed} ${stats.completed === 1 ? 'session' : 'sessions'} reached the end of the plan.`
            : 'Early-ended sessions count toward your journal.'}
      </Copy>
    </View>
  );
}

function Skeleton() {
  const styles = useStyles();
  return (
    <View accessibilityLabel="Loading sessions" accessibilityState={{ busy: true }} style={journalLayout.stack}>
      <GlassSurface style={styles.skeletonChart}><View style={styles.skeletonLine} /></GlassSurface>
      <View style={styles.metrics}>{[0, 1, 2, 3].map((value) => (
        <GlassSurface key={value} style={styles.metric}><View style={styles.skeletonLine} /></GlassSurface>
      ))}</View>
    </View>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  rangeGroup: { gap: 1 },
  dates: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  periodArrow: { minWidth: 48, alignItems: 'center', borderRadius: 12, transform: [{ rotate: '180deg' }] },
  next: { transform: [{ rotate: '0deg' }] },
  dateLabel: { flexShrink: 1, textAlign: 'center', paddingVertical: 8 },
  stamp: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: '#5927BF', borderWidth: 2, borderColor: colors.ink, transform: [{ rotate: '-14deg' }] },
  message: { gap: 11, padding: 20, backgroundColor: colors.paper, borderColor: colors.isDark ? '#957AD5' : '#171124', borderWidth: 2, boxShadow: '3px 4px 0px #171124' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { borderWidth: 1.8, borderRadius: 16, width: '48%', flexGrow: 1, minHeight: 94, gap: 4, justifyContent: 'space-between' },
  metricLabel: { letterSpacing: 0.65 },
  metricValue: { fontSize: 27, lineHeight: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  observation: { padding: 15, borderRadius: 20, borderWidth: 2, borderColor: colors.isDark ? colors.line : colors.ink, backgroundColor: '#46209D', gap: 5 },
  observationLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 10, paddingHorizontal: 5 },
  skeletonChart: { height: 180 },
  skeletonLine: { backgroundColor: colors.line, width: '55%', minHeight: 12, borderRadius: 8 },
}));
