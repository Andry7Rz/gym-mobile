import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { useSettingsStore } from '../../store/settings.store';
import { useThemeColors, useThemeStore } from '../../store/theme.store';

/**
 * Símbolo geométrico minimalista de marca GymLab (SVG limpio, sin dependencias externas).
 */
export function GymLabMark({ size = 34 }: { size?: number }) {
  const themeColors = useThemeColors();

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        backgroundColor: themeColors.accent,
      }}
      className="items-center justify-center"
    >
      <Svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none">
        {/* Barra geométrica limpia con discos proporcionados */}
        <Rect
          x="2.2"
          y="7"
          width="3.2"
          height="10"
          rx="1.2"
          fill={themeColors.accentForeground}
        />
        <Rect
          x="18.6"
          y="7"
          width="3.2"
          height="10"
          rx="1.2"
          fill={themeColors.accentForeground}
        />
        <Rect
          x="6.4"
          y="9"
          width="2.1"
          height="6"
          rx="0.9"
          fill={themeColors.accentForeground}
          opacity={0.85}
        />
        <Rect
          x="15.5"
          y="9"
          width="2.1"
          height="6"
          rx="0.9"
          fill={themeColors.accentForeground}
          opacity={0.85}
        />
        <Rect
          x="8.5"
          y="10.9"
          width="7"
          height="2.2"
          rx="1.1"
          fill={themeColors.accentForeground}
        />
      </Svg>
    </View>
  );
}

type HeroProps = {
  size?: number;
};

/**
 * Ilustración vectorial atlética propia (SVG) para la pantalla de Bienvenida.
 * Muestra una figura atlética en press/arranque de barra sobre la cabeza rodeada
 * por aros geométricos concéntricos y arcos de progreso que se adaptan al tema activo.
 */
export function AthleticHeroIllustration({ size = 276 }: HeroProps) {
  const themeColors = useThemeColors();
  const mode = useThemeStore((s) => s.mode);
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);

  const ringPulse = useSharedValue(1);
  const athleteEntrance = useSharedValue(reduceMotion ? 1 : 0);
  const athleteLift = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      ringPulse.value = 1;
      athleteEntrance.value = 1;
      athleteLift.value = 0;
      return;
    }

    athleteEntrance.value = withTiming(1, {
      duration: 520,
      easing: Easing.out(Easing.cubic),
    });

    ringPulse.value = withRepeat(
      withSequence(
        withTiming(1.035, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );

    athleteLift.value = withRepeat(
      withSequence(
        withTiming(-3.5, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [athleteEntrance, athleteLift, reduceMotion, ringPulse]);

  const animatedRingsStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringPulse.value }],
    opacity: 0.4 + athleteEntrance.value * 0.6,
  }));

  const animatedFigureStyle = useAnimatedStyle(() => ({
    opacity: athleteEntrance.value,
    transform: [
      { translateY: (1 - athleteEntrance.value) * 10 + athleteLift.value },
    ],
  }));

  const accent = themeColors.accent;
  const fg = themeColors.textPrimary;
  const muted = themeColors.textSecondary;
  const card = themeColors.card;
  const border = themeColors.border;
  const softFillOpacity = mode === 'dark' ? 0.14 : 0.09;
  const subtleRingOpacity = mode === 'dark' ? 0.24 : 0.18;

  return (
    <View
      style={{ width: size, height: size }}
      className="items-center justify-center"
      accessibilityLabel="Ilustración atlética de entrenamiento GymLab"
    >
      {/* Capa 1: Aros geométricos concéntricos y arcos de progreso con pulso sutil */}
      <Animated.View
        style={[{ position: 'absolute', width: size, height: size }, animatedRingsStyle]}
      >
        <Svg width={size} height={size} viewBox="0 0 300 300" fill="none">
          {/* Halo ambiental sutil del tema */}
          <Circle cx="150" cy="152" r="126" fill={accent} opacity={softFillOpacity * 0.6} />
          <Circle cx="150" cy="152" r="96" fill={card} opacity={mode === 'dark' ? 0.62 : 0.78} />

          {/* Aros concéntricos finos */}
          <Circle
            cx="150"
            cy="152"
            r="134"
            stroke={border}
            strokeWidth="1.25"
            strokeDasharray="4 6"
          />
          <Circle
            cx="150"
            cy="152"
            r="112"
            stroke={accent}
            strokeWidth="1.25"
            opacity={subtleRingOpacity}
          />
          <Circle
            cx="150"
            cy="152"
            r="86"
            stroke={border}
            strokeWidth="1.25"
            opacity={0.9}
          />

          {/* Arco principal de progreso (superior derecha -> abajo) */}
          <Path
            d="M 150 32 A 120 120 0 0 1 259 201"
            stroke={accent}
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity={0.9}
          />

          {/* Arco secundario de equilibrio (izquierda) */}
          <Path
            d="M 48 214 A 120 120 0 0 1 66 66"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
            opacity={0.34}
          />

          {/* Arco interno sutil */}
          <Path
            d="M 96 76 A 92 92 0 0 1 218 88"
            stroke={muted}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity={0.28}
          />

          {/* Marcadores de precisión cardinales */}
          <Circle cx="150" cy="32" r="3.5" fill={accent} />
          <Circle cx="259" cy="201" r="3" fill={accent} opacity={0.85} />
          <Circle cx="48" cy="214" r="2.5" fill={accent} opacity={0.45} />
        </Svg>
      </Animated.View>

      {/* Capa 2: Figura atlética protagonista (levantamiento de barra sobre la cabeza) */}
      <Animated.View
        style={[{ position: 'absolute', width: size, height: size }, animatedFigureStyle]}
      >
        <Svg width={size} height={size} viewBox="0 0 300 300" fill="none">
          {/* Línea de suelo / plataforma minimalista */}
          <Line
            x1="88"
            y1="234"
            x2="212"
            y2="234"
            stroke={border}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Line
            x1="118"
            y1="234"
            x2="182"
            y2="234"
            stroke={accent}
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity={0.65}
          />

          {/* Líneas cinéticas de empuje sobre los discos */}
          <Path
            d="M 60 66 Q 66 56 76 56"
            stroke={accent}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity={0.55}
          />
          <Path
            d="M 240 66 Q 234 56 224 56"
            stroke={accent}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity={0.55}
          />

          {/* Barra olímpica horizontal */}
          <Line
            x1="46"
            y1="82"
            x2="254"
            y2="82"
            stroke={fg}
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Discos izquierdos */}
          <Rect x="54" y="62" width="12" height="40" rx="5" fill={accent} />
          <Rect x="69" y="68" width="8" height="28" rx="3.5" fill={fg} />
          <Rect x="47" y="74" width="5" height="16" rx="2" fill={muted} opacity={0.75} />

          {/* Discos derechos */}
          <Rect x="234" y="62" width="12" height="40" rx="5" fill={accent} />
          <Rect x="223" y="68" width="8" height="28" rx="3.5" fill={fg} />
          <Rect x="248" y="74" width="5" height="16" rx="2" fill={muted} opacity={0.75} />

          {/* Silueta atlética moderna y proporcionada */}
          <G>
            {/* Cabeza */}
            <Circle cx="150" cy="107" r="13.5" fill={fg} />

            {/* Brazos extendidos sosteniendo la barra en bloqueo firme */}
            <Path
              d="M 107 84 L 116 121 Q 119 131 130 132"
              stroke={fg}
              strokeWidth="10.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M 193 84 L 184 121 Q 181 131 170 132"
              stroke={fg}
              strokeWidth="10.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Torso atlético en V */}
            <Path
              d="M 129 128 C 127 126 173 126 171 128 L 164 176 C 163 181 157 183 150 183 C 143 183 137 181 136 176 Z"
              fill={fg}
            />

            {/* Detalle de acento deportivo en el pecho / cinturón */}
            <Path
              d="M 136 145 L 150 151 L 164 145"
              stroke={accent}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Rect
              x="136.5"
              y="173"
              width="27"
              height="4.5"
              rx="2.25"
              fill={accent}
            />

            {/* Pierna izquierda en postura atlética firme */}
            <Path
              d="M 141 180 L 128 205 L 116 229"
              stroke={fg}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Pierna derecha en postura atlética firme */}
            <Path
              d="M 159 180 L 172 205 L 184 229"
              stroke={fg}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Agarre / muñequeras sutiles con el color de acento */}
            <Circle cx="107" cy="82" r="4.8" fill={accent} />
            <Circle cx="193" cy="82" r="4.8" fill={accent} />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}
