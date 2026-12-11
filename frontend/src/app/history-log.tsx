import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Chips, Copy, IconButton, Tap } from '@/components/journal/Primitives';
import { Icon } from '@/components/journal/Icon';
import { colors } from '@/components/journal/tokens';
import { useJournal } from '@/features/practice/JournalContext';
import { legacyLevels, type SessionRecord } from '@/features/practice/model';
import { usePracticeDay } from '@/hooks/use-practice-day';
import { entriesIn, getRange, groupEntries, parseDay, rangeLabel, sortRecords } from '@/features/history/calendar';
import { GlassSurface, JournalCanvas, JournalSession, journalLayout } from '@/features/history/JournalSurfaces';

const statusOptions = ['All', 'Completed', 'Stopped early'] as const;
const dateOptions = ['All dates', 'Week', 'Month', 'Year'] as const;
const levels = { All: 'All levels', ...legacyLevels };
type DateOption = typeof dateOptions[number] | 'Selected dates';

export default function TrainingLog() {
  const { start, end } = useLocalSearchParams<{ start?: string; end?: string }>();
  const custom = useMemo(() => {
    const first = parseDay(start);
    const last = parseDay(end);
    return first && last && first < last ? { start: first, end: last } : undefined;
  }, [start, end]);
  const [date, setDate] = useState<DateOption>(custom ? 'Selected dates' : 'All dates');
  const [offset, setOffset] = useState(0);
  const [status, setStatus] = useState<typeof statusOptions[number]>('All');
  const [level, setLevel] = useState<keyof typeof levels>('All');
  const { records, loaded, storageError, retryStorage } = useJournal();
  const today = usePracticeDay();
  const sorted = useMemo(() => sortRecords(records), [records]);
  const range = useMemo(() => date === 'Selected dates' ? custom
    : date === 'All dates' ? undefined : getRange(date, today, offset), [date, custom, today, offset]);
  const hasLevel = records.some(({ plan }) => plan.level && plan.level in legacyLevels);
  const sections = useMemo(() => groupEntries(entriesIn(sorted, range).filter(({ record }) =>
    (status === 'All' || record.status === (status === 'Completed' ? 'complete' : 'stopped'))
    && (level === 'All' || record.plan.level === level))), [sorted, range, status, level]);
  const earlier = Boolean(range && sorted.some(({ date }) => date && date < range.start));

  function open(record: SessionRecord) {
    router.push({ pathname: '/history', params: { session: record.id, from: 'log' } });
  }

  return (
    <JournalCanvas>
      <SectionList sections={sections} keyExtractor={({ id }) => id}
        style={styles.list} contentContainerStyle={journalLayout.content} stickySectionHeadersEnabled={false}
        initialNumToRender={12} maxToRenderPerBatch={12} windowSize={7}
        ListHeaderComponent={(
          <View style={styles.header}>
            <View style={styles.title}>
              <IconButton label="Back to journal" icon="back"
                onPress={() => router.canGoBack() ? router.back() : router.replace('/history')} />
              <Copy variant="title" heading>Training log</Copy>
            </View>
            <GlassSurface style={styles.filters}>
              <Copy variant="card" heading>Dates</Copy>
              <Chips<DateOption> value={date} options={custom ? ['Selected dates', ...dateOptions] : dateOptions}
                label="Date range" format={(value) => value} onChange={(value) => { setDate(value); setOffset(0); }} />
              {range && (
                <View style={journalLayout.row}>
                  {date !== 'Selected dates' && <Tap disabled={!earlier} accessibilityLabel="Previous log period"
                    onPress={() => setOffset(offset + 1)} style={[styles.arrow, styles.previous]}><Icon name="chevron" size={16} /></Tap>}
                  <Copy variant="small" color={colors.muted} style={styles.date}>{rangeLabel(range)}</Copy>
                  {date !== 'Selected dates' && <Tap disabled={!offset} accessibilityLabel="Next log period"
                    onPress={() => setOffset(offset - 1)} style={styles.arrow}><Icon name="chevron" size={16} /></Tap>}
                </View>
              )}
              <Copy variant="card" heading>Status</Copy>
              <Chips value={status} options={statusOptions} label="Session status" format={(value) => value} onChange={setStatus} />
              {hasLevel && (
                <>
                  <Copy variant="card" heading>Difficulty</Copy>
                  <Chips value={level} options={Object.keys(levels) as (keyof typeof levels)[]}
                    label="Difficulty" format={(value) => levels[value]} onChange={setLevel} />
                </>
              )}
            </GlassSurface>
            {loaded && storageError && (
              <GlassSurface>
                <Copy color={colors.error}>Device storage is unavailable. Saved sessions may not be shown.</Copy>
                <Button label="Retry" secondary onPress={retryStorage} />
              </GlassSurface>
            )}
          </View>
        )}
        ListEmptyComponent={storageError ? undefined : (
          <GlassSurface><Copy color={colors.muted}>
            {!loaded ? 'Loading sessions…' : 'No sessions match these filters.'}
          </Copy></GlassSurface>
        )}
        renderSectionHeader={({ section }) => (
          <Copy variant="label" color={colors.muted} heading style={styles.group}>{section.title.toLocaleUpperCase()}</Copy>
        )}
        renderItem={({ item }) => <View style={styles.item}><JournalSession record={item} onPress={() => open(item)} /></View>}
      />
    </JournalCanvas>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  header: { gap: 14 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  filters: { gap: 8 },
  date: { flexShrink: 1 },
  arrow: { width: 48, alignItems: 'center', borderRadius: 12 },
  previous: { transform: [{ rotate: '180deg' }] },
  group: { marginTop: 10, marginBottom: 6 },
  item: { marginBottom: 6 },
});
