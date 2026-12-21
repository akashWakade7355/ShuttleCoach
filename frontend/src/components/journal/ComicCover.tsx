import { useFonts } from 'expo-font';
import { Image } from 'expo-image';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { black, lime, useColors } from './tokens';

export function ComicCover({ training = false }: { training?: boolean }) {
  const { isDark } = useColors();
  const { width } = useWindowDimensions();
  const [ready] = useFonts({ Anton: require('@/assets/fonts/Anton.ttf') });
  const size = Math.min(width - 36, 510);
  const color = training ? '#5420C9' : '#141124';
  const pattern = training ? 'training-dots' : 'history-dots';
  return (
    <View style={[styles.frame, { height: size * 0.48, borderColor: isDark ? '#A88AFF' : black }]}>
      <Image
        style={styles.art}
        contentFit="cover"
        contentPosition="top center"
        aria-hidden
        source={
          training
            ? require('@/assets/images/characters/volt.png')
            : require('@/assets/images/characters/peach.png')
        }
      />
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox="0 0 400 192"
        preserveAspectRatio="none"
        aria-hidden
      >
        <Defs>
          <Pattern id={pattern} width={8} height={8} patternUnits="userSpaceOnUse">
            <Circle cx={3} cy={3} r={1.6} fill="#FFFFFF35" />
          </Pattern>
        </Defs>
        <Path fill={black} d="M0 0H244L216 79 238 69 197 192H0Z" />
        <Path fill={color} d="M0 0H238L210 85 231 75 190 192H0Z" />
        <Rect width={186} height={192} fill={`url(#${pattern})`} />
        <Path fill={color} d="M0 36L215 9 175 183 0 165Z" />
        <Path fill={lime} d="M0 175L125 159 0 184ZM140 0L224 0 191 6Z" />
        <Path fill="#FFFBE9" d="M355 192L400 143V159ZM322 192L400 169V176Z" />
      </Svg>
      <View style={styles.copy}>
        <Text maxFontSizeMultiplier={1.1} style={[styles.tag, { fontSize: size * 0.031 }]}>
          {training ? 'SKILL MAP' : 'COURT JOURNAL'}
        </Text>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            fontFamily: ready ? 'Anton' : undefined,
            fontWeight: ready ? '400' : '900',
            color: training ? '#FFFBE9' : lime,
            fontSize: size * 0.136,
            lineHeight: size * 0.174,
            letterSpacing: -1,
          }}
        >
          {training ? 'TRAINING' : 'HISTORY'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', borderRadius: 21, borderWidth: 2, backgroundColor: lime },
  art: { position: 'absolute', right: '-5%', top: 0, width: '62%', height: '100%' },
  copy: { position: 'absolute', left: '4%', width: '49%', top: '22%', transform: [{ rotate: '-5deg' }], gap: 4 },
  tag: {
    alignSelf: 'flex-start',
    color: black,
    fontWeight: '900',
    backgroundColor: lime,
    letterSpacing: 1.2,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});
