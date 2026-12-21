import { useEffect, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Copy, Tap } from '@/components/journal/Primitives';
import { Icon } from '@/components/journal/Icon';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import { durationLabel, periods, rangeLabel, type Period, type overview } from './calendar';
import { GlassSurface, journalLayout } from './JournalSurfaces';

type Overview = ReturnType<typeof overview>;

export function PeriodSelector({ period, onChange, reduced }: {
  period: Period; onChange: (period: Period) => void; reduced: boolean;
}) {
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const index = periods.indexOf(period);
  const [position] = useState(() => new Animated.Value(index));
  useEffect(() => {
    if (reduced) {
      position.setValue(index);
      return;
    }
    const transition = Animated.timing(position, {
      toValue: index, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true,
    });
    transition.start();
    return () => transition.stop();
  }, [index, position, reduced]);
  const segment = Math.max(0, (width - 8) / periods.length);
  return (
    <View style={styles.segment} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <Animated.View pointerEvents="none" style={[styles.indicator, { width: segment, transform: [{ translateX: Animated.multiply(position, segment) }] }]} />
      {periods.map((value) => (
        <Tap key={value} selected={value === period} onPress={() => onChange(value)}
          style={[styles.segmentButton, !segment && value === period && styles.segmentFallback]}>
          <Copy variant={value === period ? 'button' : 'small'} color={value === period ? '#171221' : '#FFFDF5'}
            style={styles.center}>{value}</Copy>
        </Tap>
      ))}
    </View>
  );
}

const chartTitles = {
  Week: ['7-day activity', 'Daily recorded session time'],
  Month: ['Monthly activity', 'Recorded time by 7-day date blocks'],
  Year: ['Yearly activity', 'Recorded time by calendar month'],
  Lifetime: ['Lifetime activity', 'Recorded time across your training history'],
};

export function ActivityChart({ period, data, epoch, reduced, selected, onSelect, onOpen }: {
  period: Period; data: Overview; epoch: number; reduced: boolean; selected: number | null;
  onSelect: (index: number) => void; onOpen: (index: number) => void;
}) {
  const colors = useColors();
  const styles = useStyles();
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const { fontScale } = useWindowDimensions();
  const [chartWidth, setChartWidth] = useState(0);
  useEffect(() => {
    progress.setValue(reduced ? 1 : 0);
    if (reduced) return;
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [period, epoch, progress, reduced]);

  const highest = Math.max(0, ...data.buckets.map(({ seconds }) => seconds ?? 0));
  const chosen = selected === null ? undefined : data.buckets[selected];
  const [title, description] = chartTitles[period];
  const minWidth = period === 'Lifetime' ? 60 : 44;
  const minDayWidth = period === 'Week' && chartWidth && fontScale <= 1.15
    ? Math.max(36, Math.min(minWidth, Math.floor(chartWidth / 7))) : minWidth;
  const barWidth = Math.ceil(minDayWidth * Math.max(1, fontScale * 0.85));
  const scrollable = chartWidth > 0 && data.buckets.length * barWidth > chartWidth;

  return (
    <GlassSurface style={styles.chart}>
      <View style={styles.chartHeader}>
        <Copy variant="card" heading style={styles.chartTitle}>{title}</Copy>
        <Copy variant="section" style={styles.numeric}>{durationLabel(data.stats.seconds)}</Copy>
      </View>
      <Copy variant="small" color={colors.muted} style={styles.chartDescription}>{description}</Copy>
      {!!data.buckets.length && (
        <ScrollView horizontal key={`${period}-${epoch}`} style={styles.chartScroll}
          contentContainerStyle={styles.bars} showsHorizontalScrollIndicator={scrollable}
          onLayout={(event) => setChartWidth(event.nativeEvent.layout.width)}>
          {data.buckets.map((bucket, index) => {
            const { seconds, sessions, timedReps, range, label } = bucket;
            const active = index === selected;
            const hasDuration = seconds !== undefined && seconds > 0;
            return (
              <Tap key={range.start.toISOString()} selected={active} onPress={() => onSelect(index)}
                accessibilityLabel={`${rangeLabel(range)}, ${seconds === undefined ? 'duration unavailable' : durationLabel(seconds)}, ${sessions} sessions, ${timedReps === undefined ? 'repetitions unavailable' : `${timedReps} app-timed repetitions`}`}
                style={[styles.bar, { minWidth: barWidth }, active && styles.selectedBar]}>
                <Copy variant="small" color={hasDuration ? colors.spruce : colors.quiet} style={[styles.center, styles.numeric]}>
                  {seconds === 0 && sessions === 0 ? '—' : durationLabel(seconds, true)}
                </Copy>
                <View style={styles.track} aria-hidden>
                  {hasDuration && <Animated.View style={[styles.fill, {
                    height: `${seconds / highest * 100}%`,
                    backgroundColor: seconds === highest ? (colors.isDark ? colors.accent : '#5721C8') : (colors.isDark ? '#AF8AFF' : '#FF793B'),
                    transform: [{ scaleY: progress }],
                  }]} />}
                </View>
                <Copy variant="small" color={colors.muted} style={styles.center}>{label}</Copy>
              </Tap>
            );
          })}
        </ScrollView>
      )}
      {!data.stats.sessions && <Copy variant="small" color={colors.muted}>No sessions were recorded in this period.</Copy>}
      {chosen && (
        <View style={styles.selection}>
          <View accessibilityLiveRegion="polite" style={journalLayout.stack}>
            <Copy variant="button">{rangeLabel(chosen.range)}</Copy>
            <Copy variant="small" color={colors.muted}>
              {`${durationLabel(chosen.seconds)} · ${chosen.sessions} ${chosen.sessions === 1 ? 'session' : 'sessions'} · ${chosen.timedReps ?? '—'} app-timed reps`}
            </Copy>
          </View>
          {chosen.sessions > 0 && selected !== null && (
            <Tap onPress={() => onOpen(selected)} style={styles.open}>
              <Copy variant="button" color={colors.spruce}>Explore sessions</Copy>
              <Icon name="arrow" color={colors.spruce} size={16} />
            </Tap>
          )}
        </View>
      )}
      {!chosen && data.stats.sessions > 0 && data.buckets.length > 0 && (
        <Copy variant="small" color={colors.muted}>
          {scrollable ? 'Swipe for more dates. Select a bar to explore.' : 'Select a bar to explore that date.'}
        </Copy>
      )}
      {(data.stats.undated > 0 || data.stats.missingSeconds > 0 || data.stats.missingReps > 0) && (
        <Copy variant="small" color={colors.muted}>Some older records have incomplete details. The chart uses dated sessions with recorded time.</Copy>
      )}
    </GlassSurface>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  segment: { flexDirection: 'row', padding: 4, borderRadius: 18, backgroundColor: '#24163F' },
  indicator: { position: 'absolute', top: 4, bottom: 4, left: 4, backgroundColor: colors.accent, borderRadius: 14,
    boxShadow: '0px 2px 6px rgba(7, 50, 57, 0.10)' },
  segmentFallback: { backgroundColor: colors.accent },
  segmentButton: { flex: 1, alignItems: 'center', borderRadius: 14, paddingVertical: 3, minWidth: 0 },
  chart: { gap: 10, backgroundColor: colors.paper, borderWidth: 2, borderColor: colors.isDark ? '#A98BE9' : '#171124', boxShadow: '3px 4px 0px #171124' },
  chartHeader: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 4 },
  chartTitle: { flexShrink: 1 },
  chartDescription: { marginTop: -8 },
  numeric: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  chartScroll: { flexGrow: 0 },
  bars: { flexGrow: 1, alignItems: 'stretch' },
  bar: { flexGrow: 1, flexBasis: 0, alignItems: 'center', justifyContent: 'space-between', gap: 7,
    paddingTop: 5, paddingBottom: 5, borderRadius: 14 },
  selectedBar: { backgroundColor: colors.selected, borderColor: '#889C39' },
  track: { width: '74%', maxWidth: 40, height: 104, borderRadius: 10, backgroundColor: colors.isDark ? '#39304D' : '#EDE5FF',
    justifyContent: 'flex-end', overflow: 'hidden' },
  fill: { width: '100%', borderRadius: 9, transformOrigin: 'bottom' },
  center: { textAlign: 'center' },
  selection: { padding: 10, borderRadius: 12, backgroundColor: colors.selected, gap: 2 },
  open: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 6, alignSelf: 'flex-start', borderRadius: 9 },
}));
