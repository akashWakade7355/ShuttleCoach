import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GlassSurface, journalLayout } from '@/features/history/JournalSurfaces';
import { Copy, Tap } from '@/components/journal/Primitives';
import { colors } from '@/components/journal/tokens';
import { Icon } from '@/components/journal/Icon';
import { BadgeArt, PassportSheet, ProgressMeter } from './PassportVisuals';
import type { Achievement } from './achievements';

const stateLabels = {
  unlocked: 'Unlocked', 'in-progress': 'In progress', locked: 'Locked', unavailable: 'Progress unavailable',
};

const progressText = ({ value, target }: Achievement) => value === undefined ? 'Progress unavailable' : `${value} / ${target}`;
const accessibleLabel = (badge: Achievement) => `${badge.title}, ${stateLabels[badge.state]}, ${progressText(badge)}`;

function BadgeDetails({ badge, close }: { badge: Achievement; close: () => void }) {
  return (
    <PassportSheet title={badge.title} onClose={close}>
      <View style={styles.detailArt}><BadgeArt category={badge.category} mark={badge.mark} state={badge.state} size={112} /></View>
      <Copy variant="label" color={colors.spruce}>{badge.category.toUpperCase()} · {stateLabels[badge.state].toUpperCase()}</Copy>
      <Copy>{badge.requirement}</Copy>
      {badge.value !== undefined && <ProgressMeter label={`${badge.title} progress`} value={badge.value} max={badge.target} />}
      <Copy variant="button" color={colors.muted}>{progressText(badge)}</Copy>
    </PassportSheet>
  );
}

export function BadgePreview({ badges, viewAll }: { badges: readonly Achievement[]; viewAll: () => void }) {
  const [selected, select] = useState<Achievement>();
  const rank = { unlocked: 0, 'in-progress': 1, locked: 2, unavailable: 3 };
  const preview = [...badges].sort((a, b) => rank[a.state] - rank[b.state]).slice(0, 3);
  return (
    <View style={journalLayout.stack}>
      <View style={journalLayout.row}>
        <Copy variant="section" heading>Achievements</Copy>
        <Tap accessibilityLabel="View all achievements" onPress={viewAll} style={styles.action}>
          <Copy variant="button" color={colors.spruce}>View all</Copy><Icon name="arrow" color={colors.spruce} size={17} />
        </Tap>
      </View>
      <GlassSurface style={styles.preview}>
        {preview.map((badge) => (
          <Tap key={badge.id} accessibilityLabel={accessibleLabel(badge)} onPress={() => select(badge)} style={styles.previewBadge}>
            <BadgeArt category={badge.category} mark={badge.mark} state={badge.state} size={57} />
            <Copy variant="small" style={styles.name}>{badge.title}</Copy>
            <Copy variant="small" color={badge.state === 'unlocked' ? colors.spruce : colors.muted} style={styles.caption}>
              {badge.state === 'in-progress' ? progressText(badge) : stateLabels[badge.state]}
            </Copy>
          </Tap>
        ))}
      </GlassSurface>
      {!!selected && <BadgeDetails badge={selected} close={() => select(undefined)} />}
    </View>
  );
}

export function AchievementCollection({ badges }: { badges: readonly Achievement[] }) {
  const [selected, select] = useState<Achievement>();
  const unlocked = badges.filter(({ state }) => state === 'unlocked').length;
  const available = badges.every(({ value }) => value !== undefined);
  const sections = ['unlocked', 'in-progress', 'locked', 'unavailable'] as const;
  return (
    <>
      <GlassSurface style={journalLayout.stack}>
        <Copy variant="card" heading>Your trophy case</Copy>
        <Copy variant="title">{unlocked} / {badges.length}</Copy>
        {available && <ProgressMeter label="Achievements unlocked" value={unlocked} max={badges.length} />}
        <Copy variant="small" color={colors.muted}>{available ? 'Achievements unlocked' : 'Some progress is currently unavailable.'}</Copy>
      </GlassSurface>
      {sections.map((state) => {
        const group = badges.filter((badge) => badge.state === state);
        if (!group.length) return null;
        return (
          <View key={state} style={journalLayout.stack}>
            <Copy variant="section" heading>{stateLabels[state]}</Copy>
            {group.map((badge) => (
              <Tap key={badge.id} accessibilityLabel={accessibleLabel(badge)} onPress={() => select(badge)} style={styles.row}>
                <BadgeArt category={badge.category} mark={badge.mark} state={badge.state} size={57} />
                <View style={styles.description}>
                  <Copy variant="card">{badge.title}</Copy>
                  <Copy variant="small" color={colors.muted}>{badge.requirement}</Copy>
                  {badge.state === 'in-progress' && badge.value !== undefined && <ProgressMeter label={`${badge.title} progress`} value={badge.value} max={badge.target} />}
                  <Copy variant="small" color={colors.spruce}>{progressText(badge)}</Copy>
                </View>
                <Icon name="chevron" color={colors.spruce} size={15} />
              </Tap>
            ))}
          </View>
        );
      })}
      {!!selected && <BadgeDetails badge={selected} close={() => select(undefined)} />}
    </>
  );
}

const styles = StyleSheet.create({
  action: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 4, borderRadius: 11 },
  detailArt: { alignItems: 'center', paddingVertical: 8 },
  preview: { flexDirection: 'row', alignItems: 'stretch', gap: 4, paddingHorizontal: 7, paddingVertical: 9 },
  previewBadge: { flex: 1, minWidth: 0, borderRadius: 10, alignItems: 'center', justifyContent: 'flex-start', gap: 3, paddingVertical: 4 },
  name: { textAlign: 'center', fontWeight: '700' },
  caption: { textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center', borderRadius: 16, padding: 12, backgroundColor: 'rgba(255,255,255,0.76)' },
  description: { flex: 1, gap: 4 },
});
