import { ComicCover } from '@/components/journal/ComicCover';
import { useNavigationInset } from '@/components/journal/navigationInset';
import { memo, useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Easing, Modal, PanResponder, Pressable, ScrollView, StyleSheet, View, useWindowDimensions,
  type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { CourtBackground, Button, Copy, Tap } from '@/components/journal/Primitives';
import { Icon } from '@/components/journal/Icon';
import { useColors, createThemeStyles, layout } from '@/components/journal/tokens';
import { lessonById, lessons, worlds, type LearningWorld, type Lesson, type LessonType } from './curriculum';
import { useLearning } from './LearningContext';
import { completedWorld, currentLesson, lessonStatus, missingPrerequisite, type LessonStatus, type Progress } from './progression';
import { worldArt } from './worldArt';
import { useJourneyMotion } from './useJourneyMotion';

const types: Record<LessonType, string> = {
  Learn: 'M12 5v15M3 4q5-1 9 2 4-3 9-2v14q-5-1-9 2-4-3-9-2z',
  Demonstration: 'M4 5h16v14H4zM10 9l5 3-5 3z',
  'Shadow practice': 'M3 17h6l4-10h8m-4-4 4 4-4 4M3 12h4',
  'Racket drill': 'M9 15 4 20m5-5 2-2m2 0c-7 0-4-10 2-10 7 0 7 7 2 10-1 1-4 1-4 0z',
  'Game IQ': 'M8 8a4 4 0 1 1 6 3c-2 1-2 2-2 3m0 5h.01',
  'Partner drill': 'M3 18h18M7 14V7m10 7V7M4 10l3-3 3 3m4 0 3-3 3 3',
  Challenge: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 1v6m-4 0h8',
  Revision: 'M5 13a7 7 0 1 0 2-5L4 11m0-5v5h5',
};

function Glyph({ type, color }: { type: LessonType | 'lock'; color?: string }) {
  const colors = useColors();
  return <Svg aria-hidden width={23} height={23} viewBox="0 0 24 24" fill="none" stroke={color ?? colors.ink}
    strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round">
    <Path d={type === 'lock' ? 'M7 11h10v9H7zM9 11V7a3 3 0 0 1 6 0v4m-3 4v1' : types[type]} />
  </Svg>;
}

const worldNumber = (index: number) => String(index + 1).padStart(2, '0');
const statusText: Record<LessonStatus, string> = {
  available: 'Ready to start', 'in-progress': 'In progress', completed: 'Completed · Review', locked: 'Locked', 'coming-soon': 'Coming soon',
};
type CompanionState = 'next' | 'milestone';
function CompanionAnchor({ state, reduced }: { state: CompanionState; reduced: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced) { scale.setValue(1); return; }
    const pulse = Animated.sequence([
      Animated.timing(scale, { toValue: 1.12, duration: 210, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 240, useNativeDriver: true }),
    ]);
    pulse.start();
    return () => pulse.stop();
  }, [scale, reduced, state]);
  return <Animated.View aria-hidden pointerEvents="none" style={[styles.anchor, state === 'next' && { backgroundColor: colors.live }, { transform: [{ scale }] }]}>
    <Icon name={state === 'next' ? 'shuttle' : 'check'} color={colors.ink} size={state === 'next' ? 15 : 12} />
  </Animated.View>;
}

function Waypoint({ lesson, status, isCurrent, selected, reduced, side, onPress }: {
  lesson: Lesson; status: LessonStatus; isCurrent: boolean; selected: boolean; reduced: boolean;
  side: number; onPress: () => void;
}) {
  const colors = useColors();
  const styles = useStyles();
  const completed = status === 'completed';
  const locked = status === 'locked' || status === 'coming-soon';
  const challenge = lesson.type === 'Challenge';
  const showOnRight = side < 0.5;
  const left = `${side * 100}%` as const;
  const labelLeft = `${side * 100 + 11}%` as const;
  const labelRight = `${(1 - side) * 100 + 11}%` as const;
  return (
    <Tap selected={selected} onPress={onPress}
      accessibilityLabel={`Lesson ${lesson.order}, ${lesson.title}, ${lesson.content ? statusText[status] : 'Coming soon'}, ${lesson.type}`}
      style={styles.waypoint}>
      <View style={[styles.node, { left }, completed && styles.nodeDone, locked && styles.nodeLocked, isCurrent && styles.nodeCurrent,
        challenge && styles.nodeChallenge, selected && styles.nodeSelected]}>
        <Glyph type={locked ? (lesson.content ? 'lock' : lesson.type) : completed ? 'Revision' : lesson.type}
          color={locked ? colors.quiet : isCurrent ? colors.onAccent : colors.ink} />
        {completed && challenge && <CompanionAnchor state="milestone" reduced={reduced} />}
        {completed && !challenge && <View style={styles.check}><Icon name="check" size={12} color={colors.paper} /></View>}
        {isCurrent && <CompanionAnchor state="next" reduced={reduced} />}
      </View>
      <View style={[styles.waypointLabel, showOnRight ? { left: labelLeft, right: 10 } : { left: 10, right: labelRight, alignItems: 'flex-end' }]}>
        <Copy variant="label" color={isCurrent ? colors.spruce : colors.muted} style={[styles.nodeMeta, !showOnRight && styles.alignRight]}>
          {isCurrent ? 'NEXT LESSON' : completed ? 'REVIEW' : !lesson.content ? 'COMING SOON' : lesson.type.toUpperCase()}
        </Copy>
        <Copy variant="button" color={locked && !isCurrent ? colors.muted : colors.ink} style={!showOnRight && styles.alignRight}>{lesson.title}</Copy>
      </View>
    </Tap>
  );
}

const routeX = [0.26, 0.68, 0.37, 0.73, 0.24, 0.64, 0.42];
const districtTints = ['#FFCF55', '#BFAAFF', '#FFAE86', '#A1E9FF', '#FFB9E1', '#D9F945'];

const WorldSection = memo(function WorldSection({ world, index, progress, nextId, selectedId, list, reduced, select, registerWorld, registerHeader }: {
  world: LearningWorld; index: number; progress: Progress; nextId?: string; selectedId?: string; list: boolean; reduced: boolean;
  select: (lesson: Lesson) => void; registerWorld: (worldId: string, y: number) => void;
  registerHeader: (worldId: string, y: number) => void;
}) {
  const colors = useColors();
  const styles = useStyles();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(340);
  const rowHeight = Math.ceil(86 * Math.max(1, fontScale * 0.87));
  const ready = world.lessons.filter((lesson) => lessonStatus(lesson, progress, lessonById) === 'completed').length;
  const done = completedWorld(world, progress, lessonById);
  const playable = world.lessons.filter(({ content }) => content).length;
  const frontier = world.lessons.some(({ id }) => id === nextId);
  const waypoints = world.lessons.map((_, row) => ({ x: width * routeX[row % routeX.length], y: rowHeight * (row + 0.5) + 15 }));
  const height = world.lessons.length * rowHeight + 30;
  const points = [{ x: width / 2, y: 0 }, ...waypoints, { x: width / 2, y: height }];
  const segment = (index: number) => {
    const { x, y } = points[index];
    const target = points[index + 1];
    const mid = (target.y + y) / 2;
    return `C ${x} ${mid} ${target.x} ${mid} ${target.x} ${target.y}`;
  };
  const path = (segments: number) => `M ${points[0].x} ${points[0].y} ${points.slice(0, segments).map((_, item) => segment(item)).join(' ')}`;
  const full = path(points.length - 1);
  const active = path(done ? points.length - 1 : Math.min(waypoints.length, ready + Number(frontier)));

  return (
    <View onLayout={(event) => registerWorld(world.id, event.nativeEvent.layout.y)} style={styles.world}>
      <View style={[styles.landmark, { backgroundColor: colors.isDark ? colors.paper : districtTints[index] }]}>
        <View style={styles.landmarkArt} aria-hidden>
          <Image source={worldArt[world.id]} style={StyleSheet.absoluteFill} contentFit="contain"
            priority={index === 0 ? 'high' : 'low'} transition={0} recyclingKey={world.id} />
        </View>
        <View style={styles.worldCopy}>
          <Copy variant="label" color="#FFFFFF" style={styles.worldTag}>WORLD {worldNumber(index)}</Copy>
          <Copy variant="section" heading style={styles.worldTitle}>{world.title}</Copy>
          <Copy variant="small" color={colors.muted}>{world.district}</Copy>
          <Copy variant="small" color={colors.spruce} style={styles.worldStatus}>
            {done ? 'World complete' : frontier ? `${ready} of ${playable} complete` : 'Explore world'}
          </Copy>
        </View>
      </View>
      <Copy style={styles.worldBrief} color={colors.muted}>{world.brief}</Copy>
      <View onLayout={(event) => {
        setWidth(Math.max(1, event.nativeEvent.layout.width));
        registerHeader(world.id, event.nativeEvent.layout.y);
      }} style={list ? styles.listRows : { height }}>
        {!list && (
          <Svg aria-hidden pointerEvents="none" width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={StyleSheet.absoluteFill}>
            {waypoints.filter((_, row) => row % 2 === 0).map(({ y }, row) => {
              const left = row % 2 === 0;
              return <G key={row} x={left ? 14 : width - 21} y={y - 20} opacity={0.75}>
                <Path d="M0 -13L3 -2 14 1 3 4 0 15 -3 4 -13 1 -3 -2Z" fill={left ? '#FF984B' : '#B290FF'} stroke={colors.ink} strokeWidth={1.5} />
                <Path d="M9 -13v7M5.5 -9.5h7" stroke={colors.ink} strokeWidth={1.6} />
              </G>;
            })}
            <Path d={full} stroke={colors.isDark ? colors.line : "#19142A"} strokeWidth={24} fill="none" strokeLinecap="round" />
            <Path d={full} stroke={colors.isDark ? colors.paper : "#C6ABFF"} strokeWidth={18} fill="none" strokeLinecap="round" />
            <Path d={full} stroke="#7358A6" strokeWidth={1.8} strokeDasharray="2 8" fill="none" strokeLinecap="round" />
            {(ready > 0 || frontier) && <Path d={active} stroke="#5420C9" strokeWidth={17} fill="none" strokeLinecap="round" />}
            {(ready > 0 || frontier) && <Path d={active} stroke="#DDFA28" strokeWidth={2} strokeDasharray="2 8" fill="none" strokeLinecap="round" />}
            {waypoints.map(({ x, y }, row) => {
              const side = row % 2 ? -1 : 1;
              const markerX = x + side * 19;
              return <Circle key={row} cx={markerX} cy={y - rowHeight * 0.4} r={4} fill="#FFC538" stroke="#181124" strokeWidth={1.4} />;
            })}
          </Svg>
        )}
        {world.lessons.map((lesson, row) => {
          const status = lessonStatus(lesson, progress, lessonById);
          return list ? (
            <Tap key={lesson.id} onPress={() => select(lesson)} style={styles.listRow}
              accessibilityLabel={`Lesson ${lesson.order}, ${lesson.title}, ${lesson.content ? statusText[status] : 'Coming soon'}`}>
              <Glyph type={status === 'locked' ? 'lock' : lesson.type} />
              <View style={styles.flex}><Copy variant="button">{lesson.title}</Copy>
                <Copy variant="small" color={colors.muted}>{lesson.content ? statusText[status] : 'Coming soon'}</Copy></View>
              <Icon name="chevron" size={17} />
            </Tap>
          ) : (
            <View key={lesson.id} style={{ marginTop: row === 0 ? 15 : 0, height: rowHeight }}>
              <Waypoint lesson={lesson} status={status} side={routeX[row % routeX.length]} isCurrent={lesson.id === nextId}
                selected={lesson.id === selectedId} reduced={reduced} onPress={() => select(lesson)} />
            </View>
          );
        })}
      </View>
    </View>
  );
});

function LessonPreview({ lesson, progress, reduced, dismiss, start }: {
  lesson: Lesson; progress: Progress; reduced: boolean; dismiss: () => void; start: () => void;
}) {
  const colors = useColors();
  const styles = useStyles();
  const status = lessonStatus(lesson, progress, lessonById);
  const world = worlds.findIndex(({ id }) => id === lesson.worldId);
  const missing = missingPrerequisite(lesson, progress, lessonById);
  const canOpen = status === 'available' || status === 'completed' || status === 'in-progress';
  const [position] = useState(() => new Animated.Value(reduced ? 0 : 26));
  const drag = PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => gesture.dy > 10 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
    onPanResponderRelease: (_, gesture) => { if (gesture.dy > 45) dismiss(); },
  });
  useEffect(() => {
    if (reduced) { position.setValue(0); return; }
    const motion = Animated.timing(position, { toValue: 0, duration: 195, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    motion.start();
    return () => motion.stop();
  }, [position, reduced]);

  return (
    <Modal visible transparent animationType="none" onRequestClose={dismiss}>
      <SafeAreaView style={styles.modal} edges={['top', 'bottom']}>
        <Pressable style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={dismiss} accessibilityLabel="Dismiss lesson preview" />
        <Animated.View accessibilityViewIsModal aria-modal role="dialog" style={[styles.sheet, { transform: [{ translateY: position }] }]}>
          <View style={styles.drag} {...drag.panHandlers}><View style={styles.handle} /></View>
          <ScrollView contentContainerStyle={styles.sheetContent} bounces={false}>
            <View style={styles.toolbar}>
              <Copy variant="label" color={colors.spruce}>WORLD {worldNumber(world)} · LESSON {String(lesson.order).padStart(2, '0')}</Copy>
              <Tap accessibilityLabel="Close lesson preview" onPress={dismiss} style={styles.close}>
                <Svg aria-hidden width={21} height={21} viewBox="0 0 24 24" stroke={colors.ink} strokeWidth={1.7}>
                  <Path d="m6 6 12 12M18 6 6 18" />
                </Svg>
              </Tap>
            </View>
            <Copy variant="title" heading>{lesson.title}</Copy>
            <Copy color={colors.muted}>{lesson.objective}</Copy>
            <View style={styles.previewType}><Glyph type={lesson.type} />
              <Copy variant="button">{lesson.type} · {lesson.minutes} min</Copy>
            </View>
            <Copy variant="small" color={colors.muted}>{lesson.partner ? 'Partner needed' : 'Solo activity'} · {lesson.equipment.join(', ') || 'No equipment'}</Copy>
            <Copy variant="small" color={colors.spruce}>{lesson.content ? statusText[status] : 'Coming soon'}</Copy>
            {!canOpen && missing && <Copy color={colors.muted}>Complete {lessonById[missing]?.title ?? 'the previous lesson'} to unlock this stop.</Copy>}
            {canOpen && (
              <Button label={status === 'completed' ? 'Review lesson' : status === 'in-progress' ? 'Continue lesson' : 'Start lesson'}
                onPress={start} icon="arrow" />
            )}
          </ScrollView>
        </Animated.View>
      </SafeAreaView>
    </Modal>
  );
}

function JourneyCanvas({ children }: { children: ReactNode }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <SafeAreaView edges={['top']} style={styles.canvas}>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <CourtBackground />
      {children}
    </SafeAreaView>
  );
}

export function JourneyMap() {
  const navInset = useNavigationInset();
  const colors = useColors();
  const styles = useStyles();
  const { progress, loading, error, reload } = useLearning();
  const reduced = useJourneyMotion();
  const [picked, setPicked] = useState<Lesson>();
  const [list, setList] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [positions, setPositions] = useState<Record<string, { world?: number; header?: number }>>({});
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positioned = useRef<string | undefined>(undefined);
  const next = currentLesson(lessons, progress, lessonById);
  const completed = lessons.filter((lesson) => lessonStatus(lesson, progress, lessonById) === 'completed').length;
  const available = lessons.filter((lesson) => lesson.content).length;
  const index = next ? worlds.findIndex(({ id }) => id === next.worldId) : -1;
  const { fontScale } = useWindowDimensions();
  const rowHeight = Math.ceil(86 * Math.max(1, fontScale * 0.87));
  const register = useCallback((worldId: string, key: 'world' | 'header', y: number) => {
    setPositions((previous) => previous[worldId]?.[key] === y ? previous
      : { ...previous, [worldId]: { ...previous[worldId], [key]: y } });
  }, []);
  const registerWorld = useCallback((id: string, y: number) => register(id, 'world', y), [register]);
  const registerHeader = useCallback((id: string, y: number) => register(id, 'header', y), [register]);
  const position = next && positions[next.worldId];
  const currentY = next && position?.world !== undefined && position.header !== undefined
    ? position.world + position.header + 15 + rowHeight * (next.order - 0.5) : undefined;

  const jump = useCallback((animated: boolean) => {
    if (currentY === undefined) return;
    const y = next?.order === 1 && index === 0 ? 0 : Math.max(0, currentY - viewport * 0.42);
    scroll.current?.scrollTo({ y, animated: animated && !reduced });
    setScrollY(y);
  }, [currentY, next, index, viewport, reduced]);

  useFocusEffect(useCallback(() => {
    if (list || loading || !viewport || currentY === undefined || !next || positioned.current === next.id) return;
    // Layout callbacks have resolved locations before the focus jump.
    const frame = requestAnimationFrame(() => {
      positioned.current = next.id;
      jump(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [list, loading, viewport, currentY, next, jump]));

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setScrollY(event.nativeEvent.contentOffset.y);
  }

  const far = currentY !== undefined && viewport > 0 &&
    (scrollY > currentY + 170 || scrollY + viewport < currentY - 170);

  function chooseView() {
    setList(!list);
    positioned.current = undefined;
    if (!list) scroll.current?.scrollTo({ y: 0, animated: false });
  }

  return (
    <JourneyCanvas>
      <ScrollView ref={scroll} contentContainerStyle={[styles.mapContent, { paddingBottom: navInset + 80 }]} onScroll={handleScroll}
        scrollEventThrottle={64} onLayout={(event) => setViewport(event.nativeEvent.layout.height)}>
        <View style={styles.hero}>
          <ComicCover training />
          <View style={styles.progressRow} accessibilityRole="progressbar" accessibilityLabel="Learning progress"
            accessibilityValue={{ min: 0, max: available, now: completed }}>
            <View style={styles.track}><View style={[styles.fill, { width: `${100 * completed / available}%` }]} /></View>
            <Copy variant="small" color={colors.onDark}>{completed}/{available} lessons</Copy>
          </View>
        </View>
        <View style={styles.mapTools}>
          <Tap selected={list} onPress={chooseView} style={styles.tool}><Copy variant="button" color={colors.spruce}>{list ? 'Show map' : 'Lesson list'}</Copy></Tap>
          <Tap onPress={() => router.push('/quick-drills')} style={styles.tool}>
            <Copy variant="button" color={colors.spruce}>Quick Drills</Copy><Icon name="chevron" size={15} color={colors.spruce} />
          </Tap>
        </View>
        {loading && <Copy style={styles.notice}>Loading your journey…</Copy>}
        {error === 'read' && <View style={styles.notice}><Copy>Learning progress is unavailable on this device.</Copy>
          <Button label="Retry progress" secondary onPress={() => void reload()} /></View>}
        {!loading && error !== 'read' && worlds.map((world, worldIndex) => (
          <WorldSection key={world.id} world={world} index={worldIndex} progress={progress} nextId={next?.id} list={list} reduced={reduced}
            selectedId={picked?.id} select={setPicked}
            registerWorld={registerWorld} registerHeader={registerHeader} />
        ))}
      </ScrollView>
      {far && next && !list && (
        <Tap accessibilityLabel="Return to current lesson" onPress={() => jump(true)} style={[styles.return, { bottom: navInset + 8 }]}>
          <Icon name="practice" size={17} color={colors.spruce} />
          <Copy variant="button" color={colors.spruce}>Return to current lesson</Copy>
        </Tap>
      )}
      {picked && (
        <LessonPreview lesson={picked} progress={progress} reduced={reduced} dismiss={() => setPicked(undefined)} start={() => {
          router.push({ pathname: '/learning-lesson', params: { id: picked.id } });
          setPicked(undefined);
        }} />
      )}
    </JourneyCanvas>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  canvas: { backgroundColor: colors.canvas, flex: 1 },
  mapContent: { width: '100%', maxWidth: layout.max, alignSelf: 'center', paddingHorizontal: 14, paddingTop: 12 },
  hero: { borderRadius: 22, backgroundColor: '#100E19', paddingBottom: 11, gap: 4 },
  worldTag: { alignSelf: 'flex-start', backgroundColor: '#5220BD', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5, letterSpacing: 1.4, transform: [{ rotate: '-3deg' }], marginBottom: 4 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, paddingHorizontal: 16 },
  track: { height: 8, borderRadius: 4, flex: 1, overflow: 'hidden', backgroundColor: colors.liveLine },
  fill: { height: '100%', backgroundColor: colors.accent },
  mapTools: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, gap: 4 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, borderRadius: 24, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.ink, flexGrow: 1, justifyContent: 'center' },
  world: { marginTop: 2 },
  landmark: { minHeight: 146, borderRadius: 21, borderWidth: 2, borderColor: colors.isDark ? '#B997FF' : '#121019', boxShadow: '3px 4px 0px #151220', padding: 10, gap: 5,
    flexDirection: 'row', alignItems: 'center' },
  landmarkArt: { width: '46%', aspectRatio: 1, overflow: 'hidden', borderRadius: 14, borderWidth: 1.5, borderColor: '#101010', backgroundColor: colors.selected },
  worldCopy: { flex: 1, paddingStart: 6, gap: 3 },
  worldTitle: { fontWeight: '800' },
  worldStatus: { alignSelf: 'flex-start', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3,
    backgroundColor: colors.isDark ? colors.paper : 'rgba(255,255,255,0.65)', marginTop: 4 },
  worldBrief: { paddingVertical: 14, paddingHorizontal: 5 },
  waypoint: { height: '100%', borderRadius: 14, position: 'relative' },
  node: { position: 'absolute', top: '50%', width: 52, height: 49, marginLeft: -26, marginTop: -25,
    borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper,
    borderWidth: 1, borderBottomWidth: 5, borderColor: '#8DA049' },
  nodeDone: { backgroundColor: colors.selected, borderColor: '#677F18' },
  nodeCurrent: { backgroundColor: colors.accent, borderColor: '#181329', boxShadow: '3px 3px 0px #6123CB' },
  nodeLocked: { backgroundColor: colors.isDark ? colors.paper : '#F2F4EB', borderColor: colors.isDark ? '#837797' : '#352650' },
  nodeChallenge: { borderRadius: 13, width: 58, marginLeft: -29 },
  nodeSelected: { borderColor: colors.spruce },
  anchor: { position: 'absolute', top: -8, right: -8, width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.spruce, alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', top: -5, right: -6, width: 17, height: 17, borderRadius: 9,
    backgroundColor: colors.spruce, alignItems: 'center', justifyContent: 'center' },
  waypointLabel: { position: 'absolute', gap: 1, top: 0, bottom: 0, justifyContent: 'center' },
  nodeMeta: { fontSize: 10, letterSpacing: 0.65 },
  alignRight: { textAlign: 'right' },
  listRows: { paddingVertical: 10, gap: 5 },
  listRow: { borderWidth: 1.5, borderColor: colors.isDark ? '#937DBB' : '#261939', padding: 10, borderRadius: 12, flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.paper },
  flex: { flex: 1 },
  notice: { padding: 12, gap: 10 },
  return: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center',
    gap: 6, paddingHorizontal: 12, borderRadius: 24, backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1,
    boxShadow: '0px 3px 10px rgba(7,50,57,0.12)' },
  modal: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 10, paddingBottom: 10 },
  backdrop: { backgroundColor: 'rgba(5, 31, 36, 0.58)' },
  sheet: { width: '100%', maxWidth: layout.max, maxHeight: '86%', alignSelf: 'center', borderRadius: 26, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.paper, backgroundColor: colors.isDark ? colors.paper : '#FAFBEF' },
  sheetContent: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  drag: { height: 18, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 33, height: 4, backgroundColor: colors.isDark ? colors.paper : '#ABCBBA', borderRadius: 3 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  close: { width: 48, alignItems: 'center', borderRadius: 15, backgroundColor: colors.paper },
  previewType: { flexDirection: 'row', alignItems: 'center', gap: 7 },
}));
