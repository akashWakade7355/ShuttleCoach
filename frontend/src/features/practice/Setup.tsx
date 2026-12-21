import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { SelectionCourt } from '@/components/journal/SelectionCourt';
import { Icon } from '@/components/journal/Icon';
import { Button, Chips, Copy, IconButton, Intro, Page, Panel, Tap } from '@/components/journal/Primitives';
import { useColors, createThemeStyles, layout, type } from '@/components/journal/tokens';
import { availableShots, clockText, destinations, duration, movementName, targetName, targets, type PracticePlan } from './model';
import { useJournal } from './JournalContext';
import { selectionHaptic } from './audio';

const headers = [
  { title: 'Player movement', subtitle: 'Tap the zones you want to move to. Return to base 0 after each shot.' },
  { title: 'Opponent targets', subtitle: 'Tap the spots you want to aim for across the net.' },
  { title: 'Choose your shots', subtitle: 'Select the shots to rehearse during the drill.' },
  { title: 'Set the rhythm', subtitle: 'Set your repetitions and the time to work and recover.' },
  { title: 'Review & ready', subtitle: 'Check your session and set time to get into position.' },
];

export const setupStepCount = headers.length;

function Choice({ label, detail, selected, onPress, image }: {
  label: string; detail: string; selected: boolean; onPress: () => void; image: ReactNode;
}) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Tap selected={selected} onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}>
      <View style={styles.choiceImage}>{image}</View>
      <View style={styles.choiceCopy}><Copy variant="card">{label}</Copy><Copy variant="small" color={colors.muted}>{detail}</Copy></View>
      <View style={[styles.check, selected && styles.checkSelected]}>
        {selected && <Icon name="check" size={15} color={colors.onAccent} />}
      </View>
    </Tap>
  );
}

function StageEntry({ reduced, children }: { reduced: boolean; children: ReactNode }) {
  const styles = useStyles();
  const [entrance] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      entrance.setValue(1);
      return;
    }
    const animation = Animated.timing(entrance, {
      toValue: 1, duration: layout.stepMotion, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [entrance, reduced]);
  return (
    <Animated.View style={[styles.stage, {
      opacity: entrance.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }),
      transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
    }]}>
      {children}
    </Animated.View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  const styles = useStyles();
  return <View style={styles.detailRow}><Copy variant="small" color={colors.muted}>{label}</Copy><Copy variant="button" style={styles.detailValue}>{value}</Copy></View>;
}

type SetupProps = {
  step: number; plan: PracticePlan; onChange: (patch: Partial<PracticePlan>) => void;
  onNext: () => void; onBack: () => void; muted: boolean; onMute: () => void; reduced: boolean;
};

export function Setup({ step, plan, onChange, onNext, onBack, muted, onMute, reduced }: SetupProps) {
  const colors = useColors();
  const styles = useStyles();
  const { preferences } = useJournal();
  const header = headers[step - 1];
  const playerStep = step === 1;
  const selectedZones = playerStep ? plan.players : plan.opponents;
  const allZones = playerStep ? destinations : targets;

  const updatePlayers = (players: number[]) => {
    const eligible = availableShots(players);
    const selected = plan.shots.filter((id) => eligible.some((shot) => shot.id === id));
    onChange({ players, shots: selected.length ? selected : ['Clear'] });
  };

  const updateZones = (zones: number[]) => {
    if (preferences.haptics) selectionHaptic();
    if (playerStep) updatePlayers(zones);
    else onChange({ opponents: zones });
  };

  const toggleZone = (id: number) => {
    const checked = selectedZones.includes(id);
    if (checked && selectedZones.length === 1) return;
    updateZones(checked ? selectedZones.filter((zone) => zone !== id) : [...selectedZones, id].sort());
  };

  return (
    <Page key={step} footer={<Button label={step === setupStepCount ? 'Start practice' : 'Continue'} icon="arrow" onPress={onNext} />}>
      <View style={styles.top}>
        <IconButton label={step === 1 ? 'Back to home' : 'Previous setup step'} icon="back" onPress={onBack} />
        <Copy variant="label" color={colors.muted}>SETUP  /  {step} OF {setupStepCount}</Copy>
        <IconButton label={muted ? 'Enable session audio' : 'Mute session audio'} icon={muted ? 'muted' : 'sound'} onPress={onMute} />
      </View>
      <View style={styles.segments} accessibilityRole="progressbar" accessibilityLabel="Setup progress" aria-valuemin={0} aria-valuemax={setupStepCount} aria-valuenow={step}>
        {headers.map(({ title }, index) => <View key={title} style={[styles.segment, index < step && styles.segmentDone]} />)}
      </View>
      <StageEntry reduced={reduced}>
        <Intro title={header.title} subtitle={header.subtitle} />
        {step <= 2 && (
          <>
            <View style={styles.courtHeader}>
              <View style={styles.courtLegend}>
                <View style={[styles.legendDot, !playerStep && styles.opponentDot]} />
                <Copy variant="label" color={colors.muted}>{playerStep ? 'MOVEMENT ZONES' : 'OPPONENT TARGETS'}</Copy>
                <Copy variant="small" color={colors.muted}>{selectedZones.length} of {allZones.length} selected</Copy>
              </View>
              <Tap onPress={() => updateZones(allZones.map(({ id }) => id))}
                disabled={selectedZones.length === allZones.length} style={styles.textAction}>
                <Copy variant="button" color={colors.spruce}>Select all</Copy>
              </Tap>
            </View>
            <SelectionCourt side={playerStep ? 'player' : 'opponent'} selected={selectedZones} onSelect={toggleZone}
              coach={preferences.perspective === 'coach'} contrast={preferences.highContrast} reduced={reduced} />
            <Copy variant="small" color={colors.muted}>
              {selectedZones.length === 1
                ? 'Keep at least one zone selected.'
                : selectedZones.map(playerStep ? movementName : targetName).join(' · ')}
            </Copy>
          </>
        )}
        {step === 3 && availableShots(plan.players).map((shot) => (
          <Choice key={shot.id} label={shot.id} detail={shot.text} selected={plan.shots.includes(shot.id)}
            onPress={() => {
              if (plan.shots.includes(shot.id) && plan.shots.length === 1) return;
              onChange({ shots: plan.shots.includes(shot.id) ? plan.shots.filter((id) => id !== shot.id) : [...plan.shots, shot.id] });
            }}
            image={<Svg width="27" height="27" viewBox="0 0 24 24"><Path d={shot.path} fill="none" stroke={colors.spruce} strokeWidth="1.8" strokeDasharray="2.6 2" /><Circle cx="3" cy={shot.id === 'Smash' ? 5 : 18} r="1.9" fill={colors.spruce} /></Svg>} />
        ))}
        {step === 3 && <Copy variant="small" color={colors.muted}>Keep at least one shot selected. Drives are available with a centre zone.</Copy>}
        {step === 4 && (
          <>
            <Panel>
              <Copy variant="card" heading>Repetitions</Copy>
              <View style={styles.stepper}>
                <IconButton icon="minus" label="Decrease repetitions" disabled={plan.reps <= 4} onPress={() => onChange({ reps: plan.reps - 2 })} />
                <Copy variant="section" style={styles.tabular}>{plan.reps}</Copy>
                <IconButton icon="plus" label="Increase repetitions" disabled={plan.reps >= 40} onPress={() => onChange({ reps: plan.reps + 2 })} />
              </View>
              <Chips options={[8, 12, 16, 24]} value={plan.reps} label="Repetitions" format={String} onChange={(reps) => onChange({ reps })} />
            </Panel>
            <Panel><Copy variant="card" heading>Active per repetition</Copy>
              <Copy variant="small" color={colors.muted}>Time to move, shadow the shot and return to base.</Copy>
              <Chips options={[5, 8, 10, 12, 15]} value={plan.active} label="Active time" format={(n) => `${n}s`} onChange={(active) => onChange({ active })} />
            </Panel>
            <Panel><Copy variant="card" heading>Recovery</Copy>
              <Copy variant="small" color={colors.muted}>Rest at base between repetitions.</Copy>
              <Chips options={[3, 4, 6, 8]} value={plan.rest} label="Recovery time" format={(n) => `${n}s`} onChange={(rest) => onChange({ rest })} />
            </Panel>
          </>
        )}
        {step === setupStepCount && (
          <>
            <Panel><Copy variant="card" heading>Ready countdown</Copy>
              <Chips options={[3, 5, 10]} value={plan.ready} label="Ready countdown" format={(n) => `${n}s`} onChange={(ready) => onChange({ ready })} />
            </Panel>
            <View style={styles.estimate}>
              <Copy variant="label" color={colors.liveMuted}>ESTIMATED SESSION</Copy>
              <Copy variant="title" color={colors.accent} style={styles.tabular}>{clockText(duration(plan))}</Copy>
              <Copy variant="small" color={colors.onDark}>{plan.reps * plan.active}s active · {(plan.reps - 1) * plan.rest}s recovery · {plan.ready}s ready</Copy>
            </View>
            <Panel>
              <DetailRow label="Repetitions" value={String(plan.reps)} />
              <DetailRow label="Movement zones" value={plan.players.map(movementName).join(', ')} />
              <DetailRow label="Opponent targets" value={plan.opponents.map((id) => `T${id}`).join(', ')} />
              <DetailRow label="Shots" value={plan.shots.join(', ')} />
            </Panel>
          </>
        )}
      </StageEntry>
    </Page>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  segments: { flexDirection: 'row', gap: 5 },
  segment: { height: 4, borderRadius: 4, flex: 1, backgroundColor: colors.line },
  segmentDone: { backgroundColor: colors.spruce },
  stage: { gap: 12 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, borderRadius: 14, padding: 9 },
  choiceSelected: { borderColor: colors.focus, backgroundColor: colors.selected },
  choiceImage: { width: 43, height: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.canvas },
  choiceCopy: { flex: 1 },
  check: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.quiet },
  checkSelected: { borderColor: colors.spruce, backgroundColor: colors.accent },
  courtHeader: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  courtLegend: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, flex: 1 },
  legendDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.accent, borderWidth: 1, borderColor: colors.spruce },
  opponentDot: { backgroundColor: colors.target },
  textAction: { paddingHorizontal: 6, borderRadius: 6 },
  stepper: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.canvas, borderRadius: 12, padding: 4 },
  tabular: { fontVariant: ['tabular-nums'] },
  estimate: { backgroundColor: colors.live, padding: 18, borderRadius: 16, gap: 3 },
  detailRow: { flexDirection: 'row', gap: 14, justifyContent: 'space-between', alignItems: 'baseline' },
  detailValue: { flex: 1, textAlign: 'right', ...type.small },
}));
