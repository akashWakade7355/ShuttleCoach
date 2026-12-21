import { useCallback, useEffect, useReducer, useState } from 'react';
import { AccessibilityInfo, AppState, BackHandler } from 'react-native';
import { useLearning } from '@/features/learning/LearningContext';
import { lessonById, type Lesson } from '@/features/learning/curriculum';
import { lessonStatus, progressFor } from '@/features/learning/progression';
import { router, useFocusEffect, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { cue, primeAudio, stopSpeech } from '@/features/practice/audio';
import { advance, clockReducer, toRecord } from '@/features/practice/clock';
import { useJournal } from '@/features/practice/JournalContext';
import { Live } from '@/features/practice/Live';
import { initialPlan, makeCues, movementName, targetName, type PracticePlan, type SessionRecord } from '@/features/practice/model';
import { quickDrills } from '@/features/practice/quickDrills';
import { Setup, setupStepCount } from '@/features/practice/Setup';

import { useColors } from '@/components/journal/tokens';
import { Button, Copy, IconButton, Intro, Page, Panel } from '@/components/journal/Primitives';
import { Debrief } from '@/features/practice/debrief/Debrief';

export default function PracticeScreen() {
  const { repeat, guided, drill } = useLocalSearchParams<{ repeat?: string; guided?: string; drill?: string }>();
  const { loaded, records } = useJournal();
  if (guided) return <GuidedPractice id={guided} />;
  if (repeat && !loaded) return <Page><Copy>Loading practice settings…</Copy></Page>;
  const preset = quickDrills.find(item => item.id === drill);
  if (preset) return <PracticeFlow key={preset.id} seed={preset.plan} />;
  const seed = records.find(({ id }) => id === repeat)?.plan ?? initialPlan;
  return <PracticeFlow key={repeat ?? 'new'} seed={seed} />;
}

function GuidedPractice({ id }: { id: string }) {
  const { progress, loading, error } = useLearning();
  const lesson = Object.hasOwn(lessonById, id) ? lessonById[id] : undefined;
  const plan = lesson?.content?.exercise?.plan;
  if (loading) return <Page><Copy>Loading guided drill…</Copy></Page>;
  const status = lesson && lessonStatus(lesson, progress, lessonById);
  const reviewed = lesson && progressFor(progress, lesson)?.reviewed;
  if (!lesson || !plan || error === 'read' || status === 'locked' || status === 'coming-soon' ||
    reviewed === undefined || reviewed < (lesson.content?.blocks.length ?? 0)) {
    return <Page><Intro title="Guided drill unavailable" subtitle="Open the lesson and finish reading to start its guided drill." />
      <Button label="Back to journey" onPress={() => router.replace('/training-hub')} /></Page>;
  }
  return <PracticeFlow key={id} seed={plan} guided={lesson} />;
}

function startSession(plan: PracticePlan) {
  const date = new Date().toISOString();
  return { type: 'start' as const, plan, cues: makeCues(plan), now: performance.now(), date, id: `${date}-${Math.random().toString(36).slice(2, 8)}` };
}

function PracticeFlow({ seed, guided }: { seed: PracticePlan; guided?: Lesson }) {
  const colors = useColors();
  const navigation = useNavigation();
  const { preferences, saveRecord } = useJournal();
  const [step, setStep] = useState(1);
  const [plan, setPlan] = useState(seed);
  const [session, dispatch] = useReducer(clockReducer, seed, (initial) =>
    initial.quick ? clockReducer(null, startSession(initial)) : null);
  const [stoppedRecord, setStoppedRecord] = useState<SessionRecord | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);
  const [wasPaused, setWasPaused] = useState(false);
  const [audioOverride, setAudioOverride] = useState<boolean | null>(null);
  const [systemReduced, setSystemReduced] = useState(true);
  const muted = audioOverride === null ? !preferences.cadence && !preferences.voice : !audioOverride;
  const voice = !muted && (preferences.voice || (!preferences.cadence && audioOverride === true));
  const cadence = !muted && preferences.cadence;
  const asRecord = useCallback((value: Parameters<typeof toRecord>[0]): SessionRecord => {
    const record = toRecord(value);
    return guided ? { ...record, learning: { lessonId: guided.id, version: guided.version } } : record;
  }, [guided]);
  const completeRecord = session?.phase === 'complete' ? asRecord(session) : null;
  const phase = session?.phase;
  const paused = session?.paused;
  const rep = session?.rep ?? 0;
  const sessionId = session?.id;
  const liveCue = session?.cues[rep - 1];
  const readySecond = phase === 'ready' && session ? Math.ceil(session.remainingMs / 1000) : 0;

  const pause = useCallback(() => dispatch({ type: 'pause', now: performance.now() }), []);
  const resume = () => dispatch({ type: 'resume', now: performance.now() });

  useEffect(() => {
    let subscribed = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (subscribed) setSystemReduced(value);
    }).catch(() => undefined);
    const change = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => { subscribed = false; change.remove(); };
  }, []);

  useEffect(() => {
    if (!phase || phase === 'complete' || paused) return;
    const timer = setInterval(() => dispatch({ type: 'tick', now: performance.now() }), 80);
    return () => clearInterval(timer);
  }, [phase, paused]);

  useEffect(() => {
    const change = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        pause();
        stopSpeech();
      }
    });
    return () => change.remove();
  }, [pause]);

  useFocusEffect(useCallback(() => () => {
    pause();
    stopSpeech();
  }, [pause]));

  useEffect(() => {
    if (!phase || paused) {
      stopSpeech();
      return;
    }
    const text = phase === 'ready' ? String(readySecond)
      : phase === 'recovery' ? 'Return to centre'
      : phase === 'complete' ? 'Practice complete'
      : liveCue ? `${movementName(liveCue.player)}. ${liveCue.shot}. Target ${targetName(liveCue.opponent)}.` : '';
    const tone = phase === 'recovery' ? 480 : phase === 'ready' ? 750 : phase === 'complete' ? 1150 : 960;
    cue({ text, tone: cadence ? tone : undefined, voice, haptic: preferences.haptics && phase !== 'ready' });
  }, [phase, paused, cadence, voice, preferences.haptics, liveCue, readySecond]);

  useEffect(() => {
    if (phase === 'active' && sessionId && !paused) dispatch({ type: 'issueCue', id: sessionId, rep });
  }, [phase, sessionId, rep, paused]);

  useEffect(() => {
    if (session?.phase === 'complete') saveRecord(asRecord(session));
  }, [session, saveRecord, asRecord]);

  const stop = () => {
    if (session && session.phase !== 'ready') {
      const record = asRecord(session.paused ? session : advance(session, performance.now()));
      saveRecord(record);
      setStoppedRecord(record);
    }
    dispatch({ type: 'reset' });
    setConfirmStop(false);
    stopSpeech();
  };

  const requestStop = useCallback(() => {
    setWasPaused(Boolean(paused));
    pause();
    setConfirmStop(true);
  }, [pause, paused]);

  const closeConfirmation = () => {
    setConfirmStop(false);
    if (!wasPaused) resume();
  };

  const back = useCallback(() => {
    if (phase === 'ready') {
      dispatch({ type: 'reset' });
      stopSpeech();
    } else if (phase && phase !== 'complete') {
      requestStop();
    } else if (step > 1 && phase !== 'complete' && !stoppedRecord) {
      setStep((current) => current - 1);
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      router.replace(guided ? '/training-hub' : '/');
    }
  }, [phase, step, requestStop, navigation, stoppedRecord, guided]);

  usePreventRemove((phase === 'ready' || phase === 'active' || phase === 'recovery' || (step > 1 && !phase && !stoppedRecord)), () => {
    back();
  });

  useFocusEffect(useCallback(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => listener.remove();
  }, [back]));

  const next = () => {
    if (!guided && step < setupStepCount) {
      setStep(step + 1);
      return;
    }
    const action = startSession(plan);
    if (!action.cues.length) return;
    if (cadence) primeAudio();
    dispatch(action);
  };

  const summary = stoppedRecord ?? completeRecord;
  useEffect(() => {
    if (seed.quick && !session && !stoppedRecord) {
      if (router.canGoBack()) router.back();
      else router.replace('/quick-drills');
    }
  }, [seed.quick, session, stoppedRecord]);
  if (summary) {
    return <Debrief key={summary.id} record={summary} onHome={() => router.replace('/')} onHistory={() => router.replace('/history')}
      onLesson={guided ? () => {
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/learning-lesson', params: { id: guided.id } });
      } : undefined}
      onTrain={() => {
        if (summary.plan.quick) {
          if (cadence) primeAudio();
          setStoppedRecord(null);
          dispatch(startSession(summary.plan));
          return;
        }
        setPlan(summary.plan);
        setStep(1);
        setStoppedRecord(null);
        dispatch({ type: 'reset' });
      }} />;
  }

  const toggleAudio = () => {
    if (muted) primeAudio();
    else stopSpeech();
    setAudioOverride(muted);
  };

  if (session) {
    return <Live session={session} muted={muted} onMute={toggleAudio} onPause={paused ? resume : pause}
      onStopRequest={requestStop} onStop={stop} confirmation={confirmStop} onDismiss={closeConfirmation}
      reduced={systemReduced || preferences.reduceMotion} />;
  }
  if (seed.quick) return null;
  if (guided) {
    return (
      <Page footer={<Button label="Start practice" icon="play" onPress={next} />}>
        <IconButton label="Back to lesson" icon="back" onPress={back} />
        <Intro title="Guided shadow practice" eyebrow="FROM YOUR LEARNING JOURNEY" subtitle={guided.title} />
        <Panel>
          <Copy variant="card">{plan.reps} repetitions</Copy>
          <Copy>{plan.ready}s ready · {plan.active}s per repetition · {plan.rest}s recovery</Copy>
          <Copy>Movement · {plan.players.map(movementName).join(', ')}</Copy>
          <Copy color={colors.muted}>{guided.content?.exercise?.instruction}</Copy>
          <Button label={muted ? 'Enable session audio' : 'Mute session audio'} icon={muted ? 'muted' : 'sound'} secondary onPress={toggleAudio} />
        </Panel>
      </Page>
    );
  }
  return <Setup step={step} plan={plan} onChange={(patch) => setPlan((current) => ({ ...current, ...patch }))}
    onBack={back}
    onNext={next} muted={muted} onMute={toggleAudio} reduced={systemReduced || preferences.reduceMotion} />;
}
