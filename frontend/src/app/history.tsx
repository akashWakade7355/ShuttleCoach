import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Copy, Tap } from '@/components/journal/Primitives';
import { colors } from '@/components/journal/tokens';
import { Icon, type IconName } from '@/components/journal/Icon';
import { useJournal } from '@/features/practice/JournalContext';
import { Debrief } from '@/features/practice/debrief/Debrief';
import { usePracticeDay } from '@/hooks/use-practice-day';
import { ActivityChart, PeriodSelector } from '@/features/history/ActivityChart';
import { GlassSurface, JournalCanvas, JournalSession, JourneyHeader, journalLayout } from '@/features/history/JournalSurfaces';
import { dayKey, durationLabel, groupEntries, overview, sortRecords, type Period } from '@/features/history/calendar';

export default function HistoryScreen() {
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
      <ScrollView contentContainerStyle={journalLayout.content}>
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
            <Copy variant="section" heading>Your journey starts here.</Copy>
            <Copy color={colors.muted}>Start a shadow practice to log your first session and see it here.</Copy>
            <Button label="Start practice" icon="arrow" onPress={() => router.push('/practice')} />
          </GlassSurface>
        )}
        {records.length > 0 && <JournalOverview reduced={preferences.reduceMotion} />}
      </ScrollView>
    </JournalCanvas>
  );
}

function JournalOverview({ reduced: preferenceReduced }: { reduced: boolean }) {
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
  return (
    <GlassSurface style={styles.metric}>
      <Icon name={icon} size={17} color={colors.spruce} />
      <Copy variant="label" color={colors.muted} style={styles.metricLabel}>{label.toUpperCase()}</Copy>
      <Copy variant="section" style={styles.metricValue}>{value}</Copy>
    </GlassSurface>
  );
}

function Observation({ stats, previous }: { stats: ReturnType<typeof overview>['stats']; previous?: number }) {
  const sessionText = `${stats.sessions} ${stats.sessions === 1 ? 'session' : 'sessions'}`;
  const dayText = `${stats.days} training ${stats.days === 1 ? 'day' : 'days'}`;
  const change = previous ? stats.sessions - previous : 0;
  return (
    <View style={styles.observation}>
      <View style={styles.observationLabel}>
        <Icon name="shuttle" size={19} color={colors.accent} />
        <Copy variant="label" color={colors.accent}>YOUR TRAINING JOURNEY</Copy>
      </View>
      <Copy variant="card" color={colors.paper}>
        {stats.days ? `${dayText}. ${sessionText} logged.` : `${sessionText} logged.`}
      </Copy>
      <Copy variant="small" color={colors.liveMuted}>
        {change > 0 ? `${change} more ${change === 1 ? 'session' : 'sessions'} than the previous period.`
          : stats.completed > 0
            ? `${stats.completed} ${stats.completed === 1 ? 'session' : 'sessions'} reached the end of the plan.`
            : 'Early-ended sessions count toward your journal.'}
      </Copy>
    </View>
  );
}

function Skeleton() {
  return (
    <View accessibilityLabel="Loading sessions" accessibilityState={{ busy: true }} style={journalLayout.stack}>
      <GlassSurface style={styles.skeletonChart}><View style={styles.skeletonLine} /></GlassSurface>
      <View style={styles.metrics}>{[0, 1, 2, 3].map((value) => (
        <GlassSurface key={value} style={styles.metric}><View style={styles.skeletonLine} /></GlassSurface>
      ))}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  rangeGroup: { gap: 1 },
  dates: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  periodArrow: { minWidth: 48, alignItems: 'center', borderRadius: 12, transform: [{ rotate: '180deg' }] },
  next: { transform: [{ rotate: '0deg' }] },
  dateLabel: { flexShrink: 1, textAlign: 'center', paddingVertical: 8 },
  message: { gap: 11 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { width: '48%', flexGrow: 1, minHeight: 94, gap: 4, justifyContent: 'space-between' },
  metricLabel: { letterSpacing: 0.65 },
  metricValue: { fontSize: 27, lineHeight: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  observation: { padding: 15, borderRadius: 20, backgroundColor: colors.live, gap: 5 },
  observationLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 10, paddingHorizontal: 5 },
  skeletonChart: { height: 180 },
  skeletonLine: { backgroundColor: colors.line, width: '55%', minHeight: 12, borderRadius: 8 },
});
