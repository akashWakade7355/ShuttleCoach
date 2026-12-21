import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Chips, Copy, IconButton, Intro, Page, Panel, Tap } from '@/components/journal/Primitives';
import { Icon } from '@/components/journal/Icon';
import { useColors, createThemeStyles } from '@/components/journal/tokens';
import { useJournal } from '@/features/practice/JournalContext';
import { lessonById, worlds, type Lesson, type LessonContent } from '@/features/learning/curriculum';
import { useLearning } from '@/features/learning/LearningContext';
import { LessonDiagram } from '@/features/learning/LessonDiagram';
import { canComplete, completedWorld, guidedEvidence, lessonStatus, missingPrerequisite, progressFor, reflections,
  type LessonProgress } from '@/features/learning/progression';
import { useJourneyMotion } from '@/features/learning/useJourneyMotion';

function backToMap() {
  if (router.canGoBack()) router.back();
  else router.replace('/training-hub');
}

export default function LearningLessonRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { progress, loading, error, reload } = useLearning();
  const lesson = id && Object.hasOwn(lessonById, id) ? lessonById[id] : undefined;
  const missing = lesson && missingPrerequisite(lesson, progress, lessonById);
  const back = <IconButton label="Back to journey" icon="back" onPress={backToMap} />;
  if (loading) return <Page>{back}<Copy>Loading your lesson…</Copy></Page>;
  if (error === 'read') return <Page>{back}<Copy>Learning progress is unavailable.</Copy><Button label="Retry progress" onPress={() => void reload()} /></Page>;
  if (!lesson?.content || missing) return <Page>{back}<Intro title={lesson?.title ?? 'Lesson unavailable'}
    subtitle={missing ? `Complete ${lessonById[missing]?.title ?? 'the prerequisite'} to unlock this lesson.`
      : 'This lesson is coming soon.'} /></Page>;

  return <LearningLesson key={lesson.id} lesson={lesson} content={lesson.content} initial={progressFor(progress, lesson)} />;
}

function LearningLesson({ lesson, content, initial }: { lesson: Lesson; content: LessonContent; initial?: LessonProgress }) {
  const colors = useColors();
  const styles = useStyles();
  const { progress, apply, error } = useLearning();
  const { records } = useJournal();
  const reduced = useJourneyMotion();
  const [page, setPage] = useState(initial?.completedAt ? 0 : Math.min(initial?.reviewed ?? 0, content.blocks.length));
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [wrong, setWrong] = useState<Record<number, number>>({});
  const saved = progressFor(progress, lesson) ?? { version: lesson.version, reviewed: 0, correct: [] };
  const world = worlds.find(({ id }) => id === lesson.worldId)!;
  const evidence = guidedEvidence(lesson, records);
  const ready = canComplete(lesson, saved, evidence);
  const block = content.blocks[page];
  const status = lessonStatus(lesson, progress, lessonById);
  const worldDone = finished && completedWorld(world, progress, lessonById);

  useEffect(() => { void apply(lesson, { type: 'begin' }); }, [apply, lesson]);

  async function submit(action: Parameters<typeof apply>[1], after?: () => void) {
    setBusy(true);
    try { if (await apply(lesson, action)) after?.(); }
    finally { setBusy(false); }
  }

  function advance() {
    if (page < saved.reviewed) setPage(page + 1);
    else void submit({ type: 'review', index: page }, () => setPage(page + 1));
  }

  function beginDrill() {
    router.push({ pathname: '/practice', params: { guided: lesson.id } });
  }

  if (finished) {
    return (
      <Page footer={<Button label="Return to your journey" icon="arrow" onPress={backToMap} />}>
        <CompletionBanner worldDone={worldDone} worldTitle={world.title} name={lesson.title} reduced={reduced} />
        <Copy color={colors.muted}>{worldDone
          ? 'Your next world is ready to explore. You can return to any completed lesson for a review.'
          : 'Your progress is saved. Revisit this lesson whenever you’d like a refresher.'}</Copy>
      </Page>
    );
  }

  const footer = block
    ? <Button label={page + 1 < content.blocks.length ? 'Continue lesson' : 'Finish reading'} icon="arrow" disabled={busy} onPress={advance} />
    : status === 'completed' ? <Button label="Back to journey" icon="arrow" onPress={backToMap} />
    : <Button label="Complete lesson" icon="check" disabled={!ready || busy}
      onPress={() => void submit({ type: 'complete', evidence, at: new Date().toISOString() }, () => setFinished(true))} />;

  return (
    <Page footer={footer}>
      <View style={styles.navigation}>
        <IconButton label="Back to journey" icon="back" onPress={backToMap} />
        {page > 0 && <Button label="Previous card" secondary onPress={() => setPage(page - 1)} />}
      </View>
      <Intro title={lesson.title} eyebrow={`${world.title.toUpperCase()} · ${lesson.type.toUpperCase()}`} subtitle={lesson.objective} />
      <Copy variant="small" color={colors.muted}>Draft learning content · Coach review pending</Copy>
      {error === 'write' && <Panel><Copy color={colors.error}>Progress could not be saved. Retry the last action.</Copy></Panel>}
      {block ? (
        <Panel key={page} style={styles.card}>
          <Copy variant="label" color={colors.spruce}>{`CARD ${page + 1} / ${content.blocks.length}`}</Copy>
          <Copy variant="section" heading>{block.title}</Copy>
          <Copy>{block.body}</Copy>
          {block.visual && <LessonDiagram key={block.visual} kind={block.visual} />}
          {block.tip && <View style={styles.tip}><Copy variant="button" color={colors.spruce}>Practice note</Copy><Copy>{block.tip}</Copy></View>}
        </Panel>
      ) : (
        <>
          {content.exercise && (
            <Panel>
              <Copy variant="section" heading>Practise</Copy>
              <Copy>{content.exercise.instruction}</Copy>
              <Copy variant="small" color={colors.muted}>{lesson.partner ? 'Partner needed' : 'Solo activity'} · {lesson.equipment.join(', ') || 'No equipment'}</Copy>
              {content.exercise.plan && (
                <>
                  <Button label={evidence ? 'Repeat guided drill' : 'Start guided drill'} icon="play" onPress={beginDrill} />
                  <Copy color={colors.muted}>{evidence
                    ? 'App timer complete. You can now finish this lesson.'
                    : 'Finish the guided timer to meet the drill requirement.'}</Copy>
                </>
              )}
              {content.criteria.includes('self-report') && (
                <Button secondary disabled={Boolean(saved.selfReported) || busy}
                  label={saved.selfReported ? 'Practice recorded' : 'I tried this drill'}
                  onPress={() => void submit({ type: 'self-report' })} />
              )}
            </Panel>
          )}
          {content.questions?.map((question, item) => {
            const passed = saved.correct.includes(item);
            return (
              <Panel key={question.question}>
                <Copy variant="label" color={colors.spruce}>KNOWLEDGE CHECK · {item + 1}</Copy>
                <Copy variant="card" heading>{question.question}</Copy>
                {question.options.map((option, number) => (
                  <Tap key={option} accessibilityLabel={option} selected={passed ? number === question.correct : wrong[item] === number}
                    disabled={passed || busy} style={[styles.answer, passed && number === question.correct && styles.correct]}
                    onPress={() => {
                      if (number === question.correct) void submit({ type: 'answer', question: item, option: number });
                      else setWrong({ ...wrong, [item]: number });
                    }}>
                    <Copy>{option}</Copy>
                    {passed && number === question.correct && <Icon name="check" size={18} />}
                  </Tap>
                ))}
                {passed && <View accessibilityLiveRegion="polite"><Copy color={colors.spruce}>Correct. {question.explanation}</Copy></View>}
                {!passed && wrong[item] !== undefined && <View accessibilityLiveRegion="polite"><Copy color={colors.warning}>Try another answer.</Copy></View>}
              </Panel>
            );
          })}
          {content.exercise && (
            <Panel>
              <Copy variant="card" heading>How did it feel?</Copy>
              <Copy variant="small" color={colors.muted}>Optional reflection</Copy>
              <Chips options={reflections} value={saved.reflection ?? ''} label="Reflection" format={(value) => value}
                onChange={(value) => {
                  const reflection = reflections.find((item) => item === value);
                  if (reflection) void submit({ type: 'reflect', reflection });
                }} />
            </Panel>
          )}
        </>
      )}
    </Page>
  );
}

function CompletionBanner({ worldDone, worldTitle, name, reduced }: {
  worldDone: boolean; worldTitle: string; name: string; reduced: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
  const [entry] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) { entry.setValue(1); return; }
    const animation = Animated.timing(entry, { toValue: 1, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [entry, reduced]);
  return (
    <Animated.View style={[styles.completed, {
      opacity: entry.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
      transform: [{ translateY: entry.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
    }]}>
      <View style={styles.mark}><Icon name="check" size={26} color={colors.onAccent} /></View>
      <Copy variant="label" color={colors.accent}>{worldDone ? 'WORLD COMPLETE' : 'LESSON COMPLETE'}</Copy>
      <Copy variant="title" color={colors.onDark} heading>{worldDone ? worldTitle : name}</Copy>
    </Animated.View>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  card: { gap: 10 },
  tip: { backgroundColor: colors.selected, padding: 11, borderRadius: 11, gap: 3 },
  answer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10,
    gap: 8, borderRadius: 11, backgroundColor: colors.canvas },
  correct: { backgroundColor: colors.selected },
  completed: { backgroundColor: colors.live, borderRadius: 23, padding: 20, gap: 10 },
  mark: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
}));
