import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/journal/Icon';
import { Copy } from '@/components/journal/Primitives';
import { black, lime, useColors } from '@/components/journal/tokens';
import { characters, type Character } from './identity';

const artwork: Record<Character, number> = {
  Duo: require('@/assets/images/reppop-duo.png'),
  Ace: require('@/assets/images/characters/ace.png'),
  Ember: require('@/assets/images/characters/ember.png'),
  Neon: require('@/assets/images/characters/neon.png'),
  Ronin: require('@/assets/images/characters/ronin.png'),
  Peach: require('@/assets/images/characters/peach.png'),
  Tempo: require('@/assets/images/characters/tempo.png'),
  Blaze: require('@/assets/images/characters/blaze.png'),
  Luna: require('@/assets/images/characters/luna.png'),
  Volt: require('@/assets/images/characters/volt.png'),
  Sage: require('@/assets/images/characters/sage.png'),
  Dash: require('@/assets/images/characters/dash.png'),
  Goku: require('@/assets/images/characters/goku.png'),
  Naruto: require('@/assets/images/characters/naruto.png'),
  Asta: require('@/assets/images/characters/asta.png'),
};

export function PassPortrait({ character = 'Duo' }: { character?: Character }) {
  return (
    <Image
      source={artwork[character]}
      accessible
      accessibilityLabel={character + ' portrait'}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      contentPosition={character === 'Duo' ? 'top center' : { top: '12%', left: '50%' }}
    />
  );
}

export function CharacterPicker({
  character = 'Duo',
  onChange,
}: {
  character?: Character;
  onChange: (value: Character) => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      <View style={styles.row}>
        <Copy variant="button">ID card character</Copy>
        <Copy variant="small" color={colors.muted}>
          {character}
        </Copy>
      </View>
      <View style={styles.preview}>
        <PassPortrait character={character} />
      </View>
      <View style={styles.grid}>
        {characters.map((item) => {
          const selected = character === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityLabel={'Choose ' + item}
              accessibilityState={{ selected }}
              onPress={() => onChange(item)}
              style={({ pressed }) => [
                styles.tile,
                {
                  borderColor: selected ? colors.spruce : colors.line,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Image
                source={artwork[item]}
                aria-hidden
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                contentPosition="top center"
              />
              {selected && (
                <View style={styles.check}>
                  <Icon name="check" size={15} color={lime} />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  preview: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 310,
    aspectRatio: 1.72,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: lime,
    borderColor: black,
    borderWidth: 2,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  tile: {
    backgroundColor: lime,
    width: '17.8%',
    aspectRatio: 1,
    minWidth: 44,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
  },
  check: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    borderRadius: 11,
    width: 21,
    height: 21,
    backgroundColor: black,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
