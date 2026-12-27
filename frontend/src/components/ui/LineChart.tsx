import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';

interface LineChartProps {
  // One list of values per line, oldest first. All lists have the same length.
  series: { label: string; color: string; values: number[] }[];
  startLabel: string;
  endLabel: string;
}

const HEIGHT = 160;
const PADDING = 8;

export function LineChart({ series, startLabel, endLabel }: LineChartProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);

  const all = series.flatMap((s) => s.values);
  const max = Math.max(...all);
  const min = Math.min(...all);
  const range = max - min || 1;
  const count = series[0].values.length;

  const x = (index: number) =>
    count === 1 ? width / 2 : PADDING + (index / (count - 1)) * (width - PADDING * 2);
  const y = (value: number) =>
    max === min ? HEIGHT / 2 : PADDING + ((max - value) / range) * (HEIGHT - PADDING * 2);

  return (
    <View>
      <View style={styles.row}>
        <View style={styles.axis}>
          <Text variant="labelSmall" style={{ color: colors.textMuted }}>
            {max.toLocaleString()}
          </Text>
          {max !== min && (
            <Text variant="labelSmall" style={{ color: colors.textMuted }}>
              {min.toLocaleString()}
            </Text>
          )}
        </View>
        <View style={styles.plot} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 && (
            <Svg width={width} height={HEIGHT}>
              {[max, min].map((value, i) => (
                <Line
                  key={i}
                  x1={0}
                  x2={width}
                  y1={y(value)}
                  y2={y(value)}
                  stroke={colors.divider}
                  strokeWidth={1}
                />
              ))}
              {series.map((s) => (
                <Polyline
                  key={s.label}
                  points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                />
              ))}
              {series.flatMap((s) =>
                s.values.map((v, i) => (
                  <Circle key={`${s.label}-${i}`} cx={x(i)} cy={y(v)} r={3} fill={s.color} />
                ))
              )}
            </Svg>
          )}
        </View>
      </View>
      <View style={styles.dates}>
        <Text variant="labelSmall" style={{ color: colors.textMuted }}>
          {startLabel}
        </Text>
        {endLabel !== startLabel && (
          <Text variant="labelSmall" style={{ color: colors.textMuted }}>
            {endLabel}
          </Text>
        )}
      </View>
      {series.length > 1 && (
        <View style={styles.legend}>
          {series.map((s) => (
            <View key={s.label} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: s.color }]} />
              <Text variant="labelSmall" style={{ color: colors.textSecondary }}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  axis: {
    minWidth: 32,
    marginRight: 8,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  plot: {
    flex: 1,
    height: HEIGHT,
  },
  dates: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginLeft: 40,
    marginTop: 4,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
});
