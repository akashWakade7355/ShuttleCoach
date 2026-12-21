import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Button, Chips, Copy, Tap } from '@/components/journal/Primitives';
import { useColors, createThemeStyles, type } from '@/components/journal/tokens';
import { avatars, experiences, hands, validName, type Identity } from './identity';
import { CharacterPicker } from './CharacterPicker';
import { PassportSheet, ProfileAvatar } from './PassportVisuals';

export function EditIdentity({ identity, close, save, error }: {
  identity: Identity; close: () => void; save: (identity: Identity) => Promise<boolean | undefined>; error: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
  const [draft, setDraft] = useState(identity);
  const [saving, setSaving] = useState(false);
  const valid = validName(draft.name);

  async function submit() {
    setSaving(true);
    try { if (await save(draft)) close(); }
    finally { setSaving(false); }
  }

  return (
    <PassportSheet title="Edit profile" onClose={() => { if (!saving) close(); }}>
      <Copy color={colors.muted}>Your display name and preferences are saved on this device.</Copy>
      <Copy variant="button">Display name</Copy>
      <TextInput accessibilityLabel="Display name" value={draft.name} autoCapitalize="words" autoCorrect={false}
        placeholder="Add a name" placeholderTextColor={colors.quiet} style={styles.input}
        onChangeText={(name) => setDraft((current) => ({ ...current, name }))} />
      <Copy variant="small" color={valid ? colors.muted : colors.error}>
        {valid ? 'Optional · up to 32 characters' : 'Use up to 32 characters on one line.'}
      </Copy>
      <CharacterPicker character={draft.character} onChange={(character) => setDraft((current) => ({ ...current, character }))} />
      <Copy variant="button">Avatar badge</Copy>
      <View style={styles.avatars}>
        {avatars.map((avatar) => (
          <Tap key={avatar} accessibilityLabel={`Avatar: ${avatar}`} selected={draft.avatar === avatar} style={[styles.choice, draft.avatar === avatar && styles.choiceSelected]}
            onPress={() => setDraft((current) => ({ ...current, avatar }))}>
            <ProfileAvatar identity={{ ...draft, avatar }} compact />
            <Copy variant="small" style={styles.avatarText}>{avatar}</Copy>
          </Tap>
        ))}
      </View>
      <Copy variant="button">Dominant hand</Copy>
      <Chips options={['Not set', ...hands]} value={draft.hand ?? 'Not set'} label="Dominant hand" format={(value) => value}
        onChange={(value) => setDraft((current) => ({ ...current, hand: value === 'Not set' ? undefined : value }))} />
      <Copy variant="button">Self-reported experience</Copy>
      <Chips options={['Not set', ...experiences]} value={draft.experience ?? 'Not set'} label="Experience" format={(value) => value}
        onChange={(value) => setDraft((current) => ({ ...current, experience: value === 'Not set' ? undefined : value }))} />
      {error && <Copy color={colors.error}>Could not save your profile. Try saving again.</Copy>}
      <View style={styles.actions}>
        <Button label="Cancel" secondary onPress={close} disabled={saving} style={styles.action} />
        <Button label={saving ? 'Saving…' : 'Save profile'} disabled={!valid || saving} onPress={() => void submit()} style={styles.action} />
      </View>
    </PassportSheet>
  );
}

const useStyles = createThemeStyles((colors) => StyleSheet.create({
  input: { ...type.body, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 13,
    minHeight: 52, paddingHorizontal: 12, paddingVertical: 8, color: colors.ink },
  avatars: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  choice: { flexGrow: 1, borderRadius: 13, alignItems: 'center', paddingHorizontal: 4, paddingVertical: 5, gap: 4, backgroundColor: colors.paper },
  choiceSelected: { backgroundColor: colors.selected, borderColor: colors.spruce },
  avatarText: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  action: { flex: 1 },
}));
