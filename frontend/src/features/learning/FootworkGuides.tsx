import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Court } from '@/components/journal/Court';
import { Icon } from '@/components/journal/Icon';
import { Button, Copy, IconButton, Intro, Page, Panel, Tap } from '@/components/journal/Primitives';
import { useColors, createThemeStyles } from '@/components/journal/tokens';

const lessons = [
  { id: 'split-step', title: 'Find your split-step', area: 'FIRST MOVEMENT', brief: 'Time a small landing before you push towards the shuttle.',
    steps: ['Start with your feet apart and your knees soft.', 'Make a small split step as you imagine the opponent hitting.', 'Land and push toward the called zone in one smooth movement.'] },
  { id: 'recover-base', title: 'Recover to centre', area: 'COURT POSITIONING', brief: 'Get back to a ready stance after each shadow shot.',
    steps: ['Move from base 0 toward the called zone.', 'Shadow the shot, then push back toward the centre.', 'Reset your feet and racket before the next cue.'] },
] as const;

export function FootworkGuides({ id }: { id?: string }) {
  const colors = useColors();
  const styles = useStyles();
  const lesson = lessons.find((item) => item.id === id);
  if (lesson) {
    return (
      <Page footer={<Button label="Set up a practice" icon="arrow" onPress={() => router.push('/practice')} />}>
        <IconButton label="Back to training" icon="back" onPress={() => router.navigate('/training-hub')} />
        <Intro title={lesson.title} eyebrow={lesson.area} subtitle={lesson.brief} />
        <Court compact routes={id === 'split-step'} player={id === 'recover-base' ? 0 : undefined} />
        <Panel>
          <Copy variant="card" heading>How to practise</Copy>
          {lesson.steps.map((line, index) => (
            <View key={line} style={styles.step}><Copy variant="button" color={colors.spruce}>{index + 1}.</Copy><Copy style={styles.flex}>{line}</Copy></View>
          ))}
        </Panel>
      </Page>
    );
  }

  return (
    <Page>
      <IconButton label="Back to training hub" icon="back" onPress={() => router.navigate('/training-hub')} />
      <Intro title="Footwork guides" subtitle="Work on the footwork that sets up your next shot." />
      <Court compact routes />
      <View style={styles.section}>
        <Copy variant="section" heading>Footwork lessons</Copy>
        {lessons.map((item) => (
          <Tap key={item.id} onPress={() => router.push({ pathname: '/footwork-guides', params: { lesson: item.id } })} style={styles.lesson}>
            <View style={styles.flex}>
              <Copy variant="label" color={colors.spruce}>{item.area}</Copy>
              <Copy variant="card">{item.title}</Copy>
              <Copy variant="small" color={colors.muted}>{item.brief}</Copy>
            </View>
            <Icon name="chevron" size={18} />
          </Tap>
        ))}
      </View>
    </Page>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  section: { gap: 10 },
  lesson: { flexDirection: 'row', alignItems: 'center', padding: 15, gap: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  flex: { flex: 1, gap: 4 },
  step: { flexDirection: 'row', gap: 10 },
}));
