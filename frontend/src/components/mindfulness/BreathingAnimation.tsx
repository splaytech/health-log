import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, ViewStyle } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { useTheme, colors as themeColors } from '../../context/ThemeContext';

export type BreathingPattern = 'relaxing' | 'energizing' | 'balancing' | 'calming';

type BreathPhase = 'inhale' | 'hold1' | 'exhale' | 'hold2';

interface BreathingConfig {
  name: string;
  inhale: number; // seconds
  hold1: number; // hold after inhale
  exhale: number;
  hold2: number; // hold after exhale
  description: string;
}

const BREATHING_PATTERNS: Record<BreathingPattern, BreathingConfig> = {
  relaxing: {
    name: 'Relaxing Breath',
    inhale: 4,
    hold1: 7,
    exhale: 8,
    hold2: 0,
    description: '4-7-8 breathing for deep relaxation',
  },
  energizing: {
    name: 'Energizing Breath',
    inhale: 4,
    hold1: 4,
    exhale: 4,
    hold2: 0,
    description: 'Equal inhale, hold and exhale',
  },
  balancing: {
    name: 'Box Breathing',
    inhale: 4,
    hold1: 4,
    exhale: 4,
    hold2: 4,
    description: 'Four equal steps for balance and focus',
  },
  calming: {
    name: 'Calming Breath',
    inhale: 4,
    hold1: 2,
    exhale: 6,
    hold2: 0,
    description: 'Extended exhale for calming',
  },
};

const PHASES: BreathPhase[] = ['inhale', 'hold1', 'exhale', 'hold2'];

const PHASE_TEXT: Record<BreathPhase, string> = {
  inhale: 'Breathe In',
  hold1: 'Hold',
  exhale: 'Breathe Out',
  hold2: 'Hold',
};

// Where a session is after a number of whole seconds
function getPosition(config: BreathingConfig, elapsed: number) {
  const cycleLength = PHASES.reduce((sum, phase) => sum + config[phase], 0);
  let secondsIntoCycle = elapsed % cycleLength;
  let phase: BreathPhase = 'inhale';
  for (phase of PHASES) {
    if (secondsIntoCycle < config[phase]) break;
    secondsIntoCycle -= config[phase];
  }
  return {
    phase,
    phaseTimeRemaining: config[phase] - secondsIntoCycle,
    cycleCount: Math.floor(elapsed / cycleLength),
  };
}

interface BreathingAnimationProps {
  pattern?: BreathingPattern;
  duration?: number; // total session duration in minutes
  style?: ViewStyle;
}

export function BreathingAnimation({
  pattern = 'relaxing',
  duration = 3,
  style,
}: BreathingAnimationProps) {
  const { colors } = useTheme();
  const config = BREATHING_PATTERNS[pattern];
  const totalSeconds = duration * 60;

  const [status, setStatus] = useState<'ready' | 'active' | 'complete'>('ready');
  const [elapsed, setElapsed] = useState(0); // whole seconds
  const isActive = status === 'active';

  // Everything shown comes from the elapsed time, so there is only one timer to
  // stop and the prompts cannot drift apart.
  const { phase, phaseTimeRemaining, cycleCount } = getPosition(config, elapsed);

  const scaleAnim = useRef(new Animated.Value(0.6)).current;
  const opacityAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (!isActive) return;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      setElapsed(Math.min(seconds, totalSeconds));
      if (seconds >= totalSeconds) setStatus('complete');
    }, 200);
    return () => clearInterval(timer);
  }, [isActive, totalSeconds]);

  useEffect(() => {
    if (!isActive) {
      // Animated back, as setValue is lost while the native animation is stopping
      const rest = { duration: 300, useNativeDriver: true };
      const reset = Animated.parallel([
        Animated.timing(scaleAnim, { toValue: 0.6, ...rest }),
        Animated.timing(opacityAnim, { toValue: 0.5, ...rest }),
      ]);
      reset.start();
      return () => reset.stop();
    }
    const expanded = phase === 'inhale' || phase === 'hold1';
    const timing = { duration: config[phase] * 1000, useNativeDriver: true };
    const animation = Animated.parallel([
      Animated.timing(scaleAnim, { toValue: expanded ? 1 : 0.6, ...timing }),
      Animated.timing(opacityAnim, { toValue: expanded ? 0.8 : 0.5, ...timing }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [isActive, phase, config, scaleAnim, opacityAnim]);

  const promptText =
    status === 'complete' ? 'Well done' : isActive ? PHASE_TEXT[phase] : 'Ready';

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStart = () => {
    setElapsed(0);
    setStatus('active');
  };

  const handleStop = () => {
    setElapsed(0);
    setStatus('ready');
  };

  return (
    <View style={[styles.container, style]}>
      <Text variant="titleLarge" style={[styles.title, { color: colors.text }]}>
        {config.name}
      </Text>
      <Text
        variant="bodySmall"
        style={[styles.description, { color: colors.textSecondary }]}
      >
        {config.description}
      </Text>

      <View style={styles.animationContainer}>
        {/* Outer ring */}
        <View
          style={[
            styles.outerRing,
            { borderColor: `${themeColors.primary.main}30` },
          ]}
        />

        {/* Animated circle */}
        <Animated.View
          style={[
            styles.breathCircle,
            {
              backgroundColor: themeColors.primary.main,
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Inner glow */}
          <View style={styles.innerGlow} />
        </Animated.View>

        {/* Center text */}
        <View style={styles.centerText}>
          <Text
            variant="headlineMedium"
            style={[styles.phaseText, { color: '#FFFFFF' }]}
          >
            {promptText}
          </Text>
          {isActive && (
            <Text variant="displaySmall" style={styles.countdownText}>
              {phaseTimeRemaining}
            </Text>
          )}
        </View>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text variant="labelSmall" style={{ color: colors.textMuted }}>
            Time Left
          </Text>
          <Text variant="titleMedium" style={{ color: colors.text }}>
            {formatTime(totalSeconds - elapsed)}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text variant="labelSmall" style={{ color: colors.textMuted }}>
            Cycles
          </Text>
          <Text variant="titleMedium" style={{ color: colors.text }}>
            {cycleCount}
          </Text>
        </View>
      </View>

      {/* Pattern info */}
      <View style={[styles.patternInfo, { backgroundColor: colors.surfaceElevated }]}>
        <View style={styles.patternStep}>
          <Text variant="labelSmall" style={{ color: colors.textMuted }}>
            Inhale
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.text }}>
            {config.inhale}s
          </Text>
        </View>
        {config.hold1 > 0 && (
          <View style={styles.patternStep}>
            <Text variant="labelSmall" style={{ color: colors.textMuted }}>
              Hold
            </Text>
            <Text variant="bodyMedium" style={{ color: colors.text }}>
              {config.hold1}s
            </Text>
          </View>
        )}
        <View style={styles.patternStep}>
          <Text variant="labelSmall" style={{ color: colors.textMuted }}>
            Exhale
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.text }}>
            {config.exhale}s
          </Text>
        </View>
        {config.hold2 > 0 && (
          <View style={styles.patternStep}>
            <Text variant="labelSmall" style={{ color: colors.textMuted }}>
              Hold
            </Text>
            <Text variant="bodyMedium" style={{ color: colors.text }}>
              {config.hold2}s
            </Text>
          </View>
        )}
      </View>

      {/* Control button */}
      <Button
        mode="contained"
        onPress={isActive ? handleStop : handleStart}
        style={styles.button}
        buttonColor={isActive ? colors.surfaceElevated : themeColors.primary.main}
        textColor={isActive ? colors.text : '#FFFFFF'}
      >
        {isActive ? 'Stop' : 'Start Breathing'}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontWeight: '600',
    marginBottom: 4,
  },
  description: {
    marginBottom: 24,
    textAlign: 'center',
  },
  animationContainer: {
    width: 220,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  outerRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 2,
  },
  breathCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerGlow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  centerText: {
    position: 'absolute',
    alignItems: 'center',
  },
  phaseText: {
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  countdownText: {
    color: '#FFFFFF',
    fontWeight: '700',
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 40,
    marginBottom: 20,
  },
  stat: {
    alignItems: 'center',
  },
  patternInfo: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 16,
    gap: 20,
    marginBottom: 24,
  },
  patternStep: {
    alignItems: 'center',
  },
  button: {
    borderRadius: 24,
    paddingHorizontal: 16,
  },
});

export default BreathingAnimation;
