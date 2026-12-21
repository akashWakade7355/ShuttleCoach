import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

type Props = {
  light: SharedValue<number>;
  pitch: SharedValue<number>;
  reverse?: boolean;
};

export function CardFoil({ light, pitch, reverse }: Props) {
  // Keep the bright band on the card even when roll and pitch add together.
  const reflection = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.tanh(light.value * 1.35 + pitch.value * 0.38) * 94 - 19 },
      { rotateZ: `${24 + pitch.value * 10}deg` },
    ],
  }));

  return (
    <View pointerEvents="none" aria-hidden style={[styles.mask, reverse && styles.subtle]}>
      <Animated.View style={[styles.band, reflection]}>
        <LinearGradient
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
          colors={['#725CFF00', '#9063FF50', '#31CDFF64', '#68FFDD44', '#FFEF822B',
            '#FF74C959', '#FFFFFF85', '#FFFFFF15', '#81EEFF00', '#B882FF30', '#84FBFF00']}
          locations={[0, 0.18, 0.31, 0.43, 0.51, 0.6, 0.65, 0.7, 0.78, 0.86, 1]}
        />
        <View style={styles.glint} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  mask: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderRadius: 17, zIndex: 2, opacity: 0.36 },
  subtle: { opacity: 0.18 },
  band: { position: 'absolute', top: '-45%', height: '190%', width: 186, left: '50%', marginLeft: -93 },
  glint: { position: 'absolute', left: 150, width: 2, top: 0, bottom: 0, backgroundColor: '#FFFFFF42' },
});
