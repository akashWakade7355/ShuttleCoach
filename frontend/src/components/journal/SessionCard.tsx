import { StyleSheet, View } from 'react-native';
import { clockText, practiceName, type SessionRecord } from '@/features/practice/model';
import { knownCount, sessionDate } from '@/features/history/calendar';
import { colors } from './tokens';
import { Copy, Tap } from './Primitives';
import { Icon } from './Icon';

export function SessionCard({ record, onPress }: { record: SessionRecord; onPress: () => void }) {
  const savedDate = sessionDate(record);
  const date = savedDate ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(savedDate) : 'Date unavailable';
  const reps = knownCount(record.timedReps);
  const seconds = knownCount(record.seconds);
  return (
    <Tap onPress={onPress} style={styles.card}>
      <View style={styles.icon}><Icon name="clock" size={19} /></View>
      <View style={styles.details}>
        <Copy variant="card">{practiceName(record.plan)}</Copy>
        <Copy variant="small" color={colors.muted}>{date} · {reps === undefined ? 'Rep count unavailable' : `${reps} timed reps`} · {seconds === undefined ? '—' : clockText(seconds)}</Copy>
        <Copy variant="small" color={record.status === 'complete' ? colors.spruce : colors.warning}>
          {record.status === 'complete' ? 'Completed' : 'Stopped early'}
        </Copy>
      </View>
      <Icon name="chevron" size={17} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.paper, flexDirection: 'row', alignItems: 'center', borderRadius: 15, borderWidth: 1, borderColor: colors.line, padding: 12, gap: 12 },
  icon: { backgroundColor: colors.selected, borderRadius: 10, width: 41, height: 41, alignItems: 'center', justifyContent: 'center' },
  details: { flex: 1, gap: 2 },
});
