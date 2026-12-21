import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { Chips, Copy } from '@/components/journal/Primitives';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import type { Demonstration } from './curriculum';

const courtModes = ['Singles', 'Doubles'] as const;
const movementModes = ['Ready', 'Push right'] as const;

export function LessonDiagram({ kind }: { kind: Demonstration }) {
  const colors = useColors();
  const styles = useStyles();
  const [court, setCourt] = useState<typeof courtModes[number]>('Singles');
  const [movement, setMovement] = useState<typeof movementModes[number]>('Ready');
  if (kind === 'court') {
    return (
      <View style={styles.group}>
        <View accessible accessibilityLabel={`${court} court, applicable sidelines highlighted`} style={styles.diagram}>
          <Svg aria-hidden viewBox="0 0 236 128" width="100%" height={142}>
            <Rect x={19} y={15} width={198} height={98} rx={4} fill={colors.courtFar} />
            <Path d="M22 18h192v92H22z M22 29h192m-192 70h192M45 18v92m146-92v92M82 18v92m72-92v92M22 64h60m72 0h60"
              fill="none" stroke={colors.courtLine} strokeWidth={1} />
            <Path d={court === 'Singles' ? 'M22 29h192M22 99h192' : 'M22 18h192M22 110h192'}
              fill="none" stroke={colors.accent} strokeWidth={3} strokeLinecap="round" />
            <Line x1={118} y1={11} x2={118} y2={117} stroke={colors.onDark} strokeWidth={3} />
          </Svg>
        </View>
        <Chips options={courtModes} value={court} label="Court diagram" format={(value) => value} onChange={setCourt} />
      </View>
    );
  }

  if (kind === 'grip') {
    return (
      <View style={styles.group}>
        <View accessible accessibilityLabel="Racket diagram. The string bed is inside the head, above the shaft and handle." style={styles.diagram}>
          <Svg aria-hidden viewBox="0 0 240 130" width="100%" height={142}>
            <Ellipse cx={88} cy={45} rx={26} ry={34} fill="#ECF7AC" stroke={colors.courtFar} strokeWidth={4} />
            <Path d="M71 27h34M65 38h46M65 50h46M70 61h36M78 18v53M88 13v63M98 18v53"
              fill="none" stroke={colors.courtFar} strokeWidth={1} />
            <Line x1={88} x2={88} y1={79} y2={102} stroke={colors.live} strokeWidth={4} />
            <Rect x={81} y={98} width={14} height={24} rx={4} fill={colors.courtFar} />
            <Path d="M119 42h46M95 90h70m-64 20h64" fill="none" stroke={colors.spruce} strokeDasharray="2 3" />
            <Circle cx={170} cy={42} r={4} fill={colors.courtFar} />
            <Circle cx={170} cy={90} r={4} fill={colors.courtFar} />
            <Circle cx={170} cy={110} r={4} fill={colors.courtFar} />
          </Svg>
        </View>
        <Copy variant="small" color={colors.muted}>Top to bottom · String bed, shaft, handle</Copy>
      </View>
    );
  }

  const push = movement === 'Push right';
  return (
    <View style={styles.group}>
      <View accessible accessibilityLabel={push ? 'Step outward with the right foot from the ready stance' : 'Ready stance viewed from above, with space between the feet'} style={styles.diagram}>
        <Svg aria-hidden viewBox="0 0 210 116" width="100%" height={128}>
          <Path d="M21 91h168M105 12v84" stroke={colors.courtLine} strokeWidth={2} strokeDasharray="4 5" />
          <Ellipse cx={79} cy={64} rx={10} ry={20} rotation={-12} originX={79} originY={64} fill={colors.courtFar} />
          <Ellipse cx={push ? 147 : 125} cy={push ? 48 : 64} rx={10} ry={20} rotation={push ? 24 : 12}
            originX={push ? 147 : 125} originY={push ? 48 : 64} fill={push ? colors.brand : colors.courtFar} />
          {push && <Path d="M108 84q37 6 53-10m-1 10 3-11-11 1" fill="none" stroke={colors.brand} strokeWidth={3} />}
        </Svg>
      </View>
      <Chips options={movementModes} value={movement} label="Movement diagram" format={(value) => value} onChange={setMovement} />
    </View>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  group: { gap: 6 },
  diagram: { borderRadius: 14, backgroundColor: colors.selected, overflow: 'hidden' },
}));
