import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { useTheme, colors as themeColors } from '../../context/ThemeContext';

// The Health Log mark. Same shapes as brand/mark-on-light.svg and mark-on-dark.svg.
export function Logo({ size }: { size: number }) {
  const { isDark } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="21 21 66 66" accessibilityLabel="Health Log logo">
      <Path
        d="M54 27.5A26.5 26.5 0 1 1 27.5 54"
        fill="none"
        stroke={isDark ? '#FFFFFF' : themeColors.primary.main}
        strokeWidth={7}
        strokeLinecap="round"
      />
      <Path
        transform="translate(54 55) scale(0.66)"
        d="M0 22C-9 14-24 4-24-9C-24-17-18-22-11.5-22C-6.5-22-2-19.5 0-15.5C2-19.5 6.5-22 11.5-22C18-22 24-17 24-9C24 4 9 14 0 22Z"
        fill={isDark ? themeColors.secondary.main : themeColors.secondary.dark}
      />
    </Svg>
  );
}
