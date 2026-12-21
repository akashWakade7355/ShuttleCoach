import { Image } from 'expo-image';
import { useFonts } from 'expo-font';
import { router, useIsFocused } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { Button, Copy, IconButton } from '@/components/journal/Primitives';
import { black, lime, useColors } from '@/components/journal/tokens';
import { useNavigationInset } from '@/components/journal/navigationInset';
import { JournalCanvas, journalLayout } from '@/features/history/JournalSurfaces';
import { useJourneyMotion } from '@/features/learning/useJourneyMotion';
import { primeAudio } from '@/features/practice/audio';
import { DrillPreview } from '@/features/practice/DrillPreview';
import { useJournal } from '@/features/practice/JournalContext';
import { duration } from '@/features/practice/model';
import { quickDrills } from '@/features/practice/quickDrills';

const covers = [
  { art: require('@/assets/images/characters/dash.png'), tint: '#FFAB54' },
  { art: require('@/assets/images/characters/neon.png'), tint: lime },
  { art: require('@/assets/images/characters/ronin.png'), tint: '#BFA3FF' },
  { art: require('@/assets/images/characters/luna.png'), tint: '#83E8FF' },
  { art: require('@/assets/images/characters/ember.png'), tint: '#FFAECD' },
  { art: require('@/assets/images/characters/blaze.png'), tint: '#FF8168' },
];

export default function QuickDrills() {
  const colors = useColors();
  const inset = useNavigationInset();
  const { preferences } = useJournal();
  const focused = useIsFocused();
  const reduced = useJourneyMotion();
  const [ready] = useFonts({ Anton: require('@/assets/fonts/Anton.ttf') });
  const { width } = useWindowDimensions();
  const size = Math.min(width - 36, 540);
  return (
    <JournalCanvas withTabs>
      <ScrollView contentContainerStyle={[journalLayout.content, { paddingBottom: inset + 24, gap: 18 }]}>
        <View style={styles.header}>
          <IconButton
            label="Back to training"
            icon="back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/training-hub'))}
          />
          <Copy heading variant="title">
            Quick drills
          </Copy>
        </View>
        <Copy color={colors.ink}>
          Pick a drill. Start at centre and return to base between cues. Each drill includes a 5s countdown.
        </Copy>
        {quickDrills.map(({ id, name, plan, focus, difficulty }, index) => {
          const { art, tint } = covers[index];
          const pattern = 'print-' + id;
          return (
            <View key={id} style={[styles.card, { borderColor: colors.isDark ? tint : black }]}>
              <View style={[styles.cover, { height: size * 0.43, backgroundColor: tint }]}>
                <Image
                  source={art}
                  contentFit="cover"
                  contentPosition="top center"
                  style={styles.portrait}
                  aria-hidden
                />
                <Svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 360 154"
                  preserveAspectRatio="none"
                  style={StyleSheet.absoluteFill}
                  aria-hidden
                >
                  <Defs>
                    <Pattern id={pattern} width={7} height={7} patternUnits="userSpaceOnUse">
                      <Circle cx={3} cy={3} r={1.4} fill="#00000035" />
                    </Pattern>
                  </Defs>
                  <Path d="M0 0H214L189 60 207 54 175 154H0Z" fill={black} />
                  <Path d="M0 0H208L181 67 200 61 170 154H0Z" fill={tint} />
                  <Rect width={150} height={154} fill={`url(#${pattern})`} />
                  <Path d="M0 27L168 8 144 144 0 150Z" fill={tint} />
                  <Path d="M0 144L88 137 0 151ZM360 124L325 154H336Z" fill={black} />
                </Svg>
                <View style={styles.titleBlock}>
                  <Text style={[styles.badge, { fontSize: size * 0.03 }]} maxFontSizeMultiplier={1.1}>
                    0{index + 1} / {difficulty.toUpperCase()}
                  </Text>
                  <Text
                    accessibilityRole="header"
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    style={[
                      styles.title,
                      {
                        fontFamily: ready ? 'Anton' : undefined,
                        fontSize: size * 0.111,
                        lineHeight: size * 0.118,
                      },
                    ]}
                  >
                    {name.toUpperCase().replace(/ (\S+)$/, '\n$1')}
                  </Text>
                </View>
              </View>
              <View style={styles.details}>
                <View style={styles.preview}>
                  <DrillPreview players={plan.players} animate={focused && !reduced} />
                </View>
                <View style={styles.description}>
                  <Copy variant="card" color={tint}>
                    {duration(plan) / 60} min · {plan.reps} reps
                  </Copy>
                  <Copy variant="small" color="#FFFFFF">
                    {focus}
                  </Copy>
                  <Copy variant="small" color="#D0CDDC">
                    {plan.active}s move · {plan.rest}s reset
                  </Copy>
                </View>
              </View>
              <View style={styles.footer}>
                <Button
                  label={`Start ${name}`}
                  icon="play"
                  dark
                  onPress={() => {
                    if (preferences.cadence) primeAudio();
                    router.push({ pathname: '/practice', params: { drill: id } });
                  }}
                />
              </View>
            </View>
          );
        })}
      </ScrollView>
    </JournalCanvas>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  card: {
    borderRadius: 22,
    borderWidth: 2,
    overflow: 'hidden',
    backgroundColor: '#171326',
    boxShadow: '3px 4px 0px #110C20',
  },
  cover: { justifyContent: 'center' },
  portrait: { position: 'absolute', right: '-4%', width: '59%', height: '100%' },
  titleBlock: { width: '48%', marginLeft: '5%', gap: 5, transform: [{ rotate: '-5deg' }] },
  badge: {
    backgroundColor: black,
    color: 'white',
    fontWeight: '900',
    paddingHorizontal: 7,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  title: { color: black, letterSpacing: -0.8 },
  details: { paddingHorizontal: 15, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 15 },
  preview: { width: '39%', aspectRatio: 1.6 },
  description: { flex: 1, gap: 3 },
  footer: { paddingHorizontal: 13, paddingBottom: 13 },
});
