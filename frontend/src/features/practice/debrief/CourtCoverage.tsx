import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { Chips, Copy, Panel, Tap } from '@/components/journal/Primitives';
import { useColors, createThemeStyles, layout } from '@/components/journal/tokens';
import { destinations, targets, type IssuedCue } from '../model';
import { countZones, coverageObservation, percent } from './insights';
import { Reveal } from './Reveal';

const sides = ['player', 'opponent'] as const;
type Side = typeof sides[number];
const positions = { player: [190, 244, 298], opponent: [42, 96, 150] };

export function CourtCoverage({ cues, reduced }: { cues?: IssuedCue[]; reduced: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  const [side, setSide] = useState<Side>('player');
  const [selectedId, setSelectedId] = useState<number | undefined>();
  const choices = side === 'player' ? destinations : targets;
  const accent = side === 'player' ? colors.accent : colors.target;
  const counts = countZones(cues ?? [], side);
  const peak = Math.max(1, ...counts.map(({ count }) => count));
  const selected = counts.find(({ id }) => id === selectedId)
    ?? counts.reduce((highest, current) => current.count > highest.count ? current : highest);
  const detailLabel = choices[selected.id - 1].label;

  return (
    <View style={styles.section}>
      <Copy variant="section" heading>Court coverage</Copy>
      <Copy variant="small" color={colors.muted}>Where the app directed each practice cue.</Copy>
      {cues?.length ? (
        <>
          <Chips options={sides} value={side} label="Court view" format={(value) => value === 'player' ? 'Player positions' : 'Opponent targets'}
            onChange={(value) => { setSide(value); setSelectedId(undefined); }} />
          <Reveal key={side} reduced={reduced}>
            <View style={styles.board}>
              <View style={styles.court} accessibilityLabel="Top-down badminton court">
                <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
                  <Svg width="100%" height="100%" viewBox="0 0 200 340">
                    <Rect x="27" y="13" width="146" height="314" rx="5" fill={colors.court} />
                    <Rect x="30" y={side === 'player' ? 16 : 170} width="140" height="154" fill={colors.live} opacity="0.36" />
                    <Rect x="30" y="16" width="140" height="308" fill="none" stroke={colors.courtLine} strokeWidth="1.2" />
                    <Path d="M40.6 16V324 M159.4 16V324 M30 33.6H170 M30 306.4H170 M30 124.5H170 M30 215.5H170 M100 16V124.5 M100 215.5V324"
                      fill="none" stroke={colors.courtLine} strokeWidth="1.2" />
                    <Line x1="23" y1="170" x2="177" y2="170" stroke={colors.onDark} strokeWidth="2" />
                  </Svg>
                </View>
                <View style={styles.base} accessibilityLabel="Centre base, position zero">
                  <Copy variant="label" color={colors.onDark}>0</Copy>
                </View>
                {counts.map(({ id, count }) => {
                  const y = positions[side][Math.floor((id - 1) / 2)];
                  const size = count ? 28 + 13 * count / peak : 25;
                  const active = id === selected.id;
                  return (
                    <Tap key={id} selected={active} onPress={() => setSelectedId(id)}
                      accessibilityLabel={`${choices[id - 1].label}, ${count} ${count === 1 ? 'cue' : 'cues'}`}
                      style={[styles.hit, { left: id % 2 ? '30.5%' : '69.5%', top: `${y / 340 * 100}%` }, active && styles.selected]}>
                      <View style={[styles.marker, { width: size, height: size, backgroundColor: count ? accent : colors.live }, active && styles.markerSelected]}>
                        <Copy variant="button" color={count ? colors.onAccent : colors.liveMuted}>{count}</Copy>
                      </View>
                    </Tap>
                  );
                })}
              </View>
              <View style={styles.legend}>
                <View style={[styles.legendMarker, { backgroundColor: accent }]} />
                <Copy variant="small" color={colors.liveMuted}>Larger marker · more cues</Copy>
              </View>
            </View>
          </Reveal>
          <Panel style={styles.detail}>
            <View accessibilityLiveRegion="polite" style={styles.detailRow}>
              <Copy variant="card" style={styles.detailName}>{detailLabel}</Copy>
              <Copy variant="button">{selected.count} {selected.count === 1 ? 'cue' : 'cues'} · {percent(selected.count, cues.length)}%</Copy>
            </View>
            {selected.shots.length > 0 && <Copy variant="small" color={colors.muted}>
              {selected.shots.map(([shot, count]) => `${shot} × ${count}`).join(' · ')}
            </Copy>}
          </Panel>
          <Copy color={colors.muted}>{coverageObservation(counts, side)}</Copy>
        </>
      ) : <Panel><Copy color={colors.muted}>{cues ? 'No court cues were issued before this session ended.' : 'Court cues weren’t recorded for this session.'}</Copy></Panel>}
    </View>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  section: { gap: 8 },
  board: { backgroundColor: colors.live, borderRadius: 18, paddingTop: 4, paddingBottom: 12, alignItems: 'center', gap: 4 },
  court: { position: 'relative', width: '100%', maxWidth: 216, aspectRatio: 200 / 340 },
  base: { position: 'absolute', left: '50%', top: '72%', width: 23, height: 23, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.live, borderRadius: 6, borderWidth: 1, borderColor: colors.courtLine, transform: [{ translateX: -11.5 }, { translateY: -11.5 }] },
  hit: { position: 'absolute', width: layout.touch, height: layout.touch, borderRadius: 24, alignItems: 'center',
    transform: [{ translateX: -layout.touch / 2 }, { translateY: -layout.touch / 2 }] },
  selected: { borderColor: colors.paper },
  marker: { borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  markerSelected: { borderWidth: 1, borderColor: colors.live },
  legend: { flexDirection: 'row', gap: 7, alignItems: 'center', paddingHorizontal: 10 },
  legendMarker: { width: 10, height: 10, borderRadius: 5 },
  detail: { gap: 5 },
  detailRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  detailName: { flexShrink: 1 },
}));
