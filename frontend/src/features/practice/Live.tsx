import { Modal, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Button, Copy, IconButton, Page } from '@/components/journal/Primitives';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import { phaseSeconds, type LiveSession } from './clock';
import { movementName, targetName } from './model';
import { useJournal } from './JournalContext';
import { LiveCourt } from './LiveCourt';

const circumference = 2 * Math.PI * 48;

function Readout({ session, color }: { session: LiveSession; color: string }) {
  const colors = useColors();
  const styles = useStyles();
  const seconds = Math.ceil(session.remainingMs / 1000);
  const ratio = Math.max(0, Math.min(1, seconds / Math.max(1, phaseSeconds(session))));
  return (
    <View style={styles.dial} accessible accessibilityLabel={`${seconds} seconds remaining`}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg viewBox="0 0 110 110" width="100%" height="100%">
          <Circle cx="55" cy="55" r="48" stroke={colors.liveLine} strokeWidth="2.2" fill="none" />
          <Circle cx="55" cy="55" r="48" stroke={color} strokeWidth="2.2" fill="none"
            strokeDasharray={[circumference, circumference]} strokeDashoffset={circumference * (1 - ratio)}
            transform="rotate(-90 55 55)" strokeLinecap="round" />
        </Svg>
      </View>
      <Copy variant="timer" color={colors.onDark}>{String(seconds).padStart(2, '0')}</Copy>
      <Copy variant="label" color={colors.liveMuted}>SECONDS</Copy>
    </View>
  );
}

type LiveProps = {
  session: LiveSession;
  muted: boolean;
  onMute: () => void;
  onPause: () => void;
  onStopRequest: () => void;
  onStop: () => void;
  confirmation: boolean;
  reduced: boolean;
  onDismiss: () => void;
};

export function Live({ session, muted, onMute, onPause, onStopRequest, onStop, confirmation, onDismiss, reduced }: LiveProps) {
  const colors = useColors();
  const styles = useStyles();
  const { preferences } = useJournal();
  const ready = session.phase === 'ready';
  const recovery = session.phase === 'recovery';
  const instruction = session.cues[session.rep - 1];
  const phase = session.paused ? 'Paused' : ready ? 'Get ready' : recovery ? 'Recovery' : 'Move';
  const title = ready ? 'Take your stance' : recovery ? 'Return to base' : movementName(instruction.player);
  const accent = recovery ? colors.recovery : colors.accent;

  return (
    <>
      <Page dark footer={
        <View style={styles.controls}>
          {(!ready || session.paused) && <Button dark label={session.paused ? 'Resume' : 'Pause'} icon={session.paused ? 'play' : 'pause'} onPress={onPause} style={styles.flex} />}
          <Button label={ready ? 'Cancel countdown' : 'Stop'} icon={ready ? undefined : 'stop'} onPress={ready ? onStop : onStopRequest} secondary dark style={styles.flex} />
        </View>
      }>
        <View style={styles.top}>
          <View style={styles.phase}>
            <Copy variant="label" color={colors.liveMuted}>{ready ? (session.plan.quick?.name.toUpperCase() ?? 'PREPARATION') : `REPETITION ${session.rep} OF ${session.plan.reps}`}</Copy>
            <View accessibilityLiveRegion="polite"><Copy variant="button" color={accent}>{phase}</Copy></View>
          </View>
          <IconButton dark label={muted ? 'Enable session audio' : 'Mute session audio'} icon={muted ? 'muted' : 'sound'} onPress={onMute} />
        </View>
        <View style={styles.instruction}>
          <Copy variant="title" color={colors.onDark} heading style={styles.center}>{title}</Copy>
          <Copy variant="card" color={accent} style={styles.center}>
            {ready ? 'Start at centre base 0' : recovery ? 'Reset your stance and breathe' : instruction.shot}
          </Copy>
        </View>
        <Readout session={session} color={accent} />
        <LiveCourt key={`${session.id}-${session.rep}-${session.phase}`} cue={instruction}
          phase={ready ? 'ready' : recovery ? 'recovery' : 'active'} deadline={session.deadline} durationMs={phaseSeconds(session) * 1000}
          pausedRemainingMs={session.paused ? session.remainingMs : undefined}
          coach={preferences.perspective === 'coach'} contrast={preferences.highContrast} reduced={reduced} />
        {ready && <Copy color={colors.liveMuted} style={styles.center}>First cue · {movementName(instruction.player)} · {instruction.shot}</Copy>}
        {!ready && !recovery && (
          <Copy color={colors.liveMuted} style={styles.center}>Target T{instruction.opponent} · {targetName(instruction.opponent)}</Copy>
        )}
      </Page>
      <Modal visible={confirmation} animationType="none" transparent onRequestClose={onDismiss}>
        <View style={styles.scrim}>
          <View accessibilityViewIsModal style={styles.dialog}>
            <Copy variant="section" heading>Stop this session?</Copy>
            <Copy color={colors.muted}>Your finished timed repetitions will be recorded.</Copy>
            <Button label="Keep practising" onPress={onDismiss} />
            <Button label="Stop session" onPress={onStop} secondary />
          </View>
        </View>
      </Modal>
    </>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  phase: { gap: 3, flex: 1 },
  instruction: { alignItems: 'center', gap: 3 },
  center: { textAlign: 'center' },
  dial: { width: 176, height: 176, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
  scrim: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: colors.scrim },
  dialog: { backgroundColor: colors.paper, padding: 20, borderRadius: 18, gap: 10, width: '100%', maxWidth: 420 },
}));
