import React from 'react';
import { View, Text } from 'react-native';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import { COLORS, TYPE, SPACE, RADIUS, SHADOWS, ANIM, GRADIENTS } from '@/constants/design';
import { CheckIn } from '@/types';
import { SectionHeader } from './Layout';

interface StreakCalendarProps {
  checkins: CheckIn[];
  quitDate: string;
}

export function StreakCalendar({ checkins, quitDate }: StreakCalendarProps) {
  const today = new Date();
  const startDate = new Date(quitDate);
  const weeks = 13; // Show last 13 weeks

  // Build grid data
  const grid: {
    date: Date;
    hasCheckin: boolean;
    isFuture: boolean;
    isQuitDay: boolean;
    isToday: boolean;
    isActive: boolean;
    intensity: number; // 0-3 for color intensity
  }[][] = [];

  const start = new Date(today);
  start.setDate(start.getDate() - (weeks * 7) + 1);
  start.setDate(start.getDate() - start.getDay());

  const checkinDates = new Set(checkins.map(c => c.date));
  const quitDateStr = new Date(quitDate).toISOString().split('T')[0];
  const todayStr = today.toISOString().split('T')[0];

  // Build mood intensity map
  const moodMap = new Map<string, number>();
  for (const c of checkins) {
    moodMap.set(c.date, c.mood || 3);
  }

  for (let w = 0; w < weeks; w++) {
    const week: typeof grid[0] = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setDate(date.getDate() + (w * 7) + d);
      const dateStr = date.toISOString().split('T')[0];

      const hasCheckin = checkinDates.has(dateStr);
      const isFuture = dateStr > todayStr;
      const isQuitDay = dateStr === quitDateStr;
      const isToday = dateStr === todayStr;
      const isAfterQuit = date >= startDate && !isFuture;

      // Intensity: 0 = none, 1 = low, 2 = medium, 3 = high
      let intensity = 0;
      if (isAfterQuit) {
        intensity = hasCheckin ? Math.min(3, Math.ceil((moodMap.get(dateStr) || 3) * 0.6)) : 1;
      }

      week.push({
        date,
        hasCheckin,
        isFuture,
        isQuitDay,
        isToday,
        isActive: isAfterQuit,
        intensity,
      });
    }
    grid.push(week);
  }

  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const getColor = (day: typeof grid[0][0]): string => {
    if (day.isFuture) return 'transparent';
    if (day.isQuitDay) return COLORS.secondary;
    if (day.isToday) return COLORS.primary;
    if (!day.isActive) return COLORS.white10;

    const colors = [
      COLORS.white10,           // intensity 0
      'rgba(0,255,135,0.2)',    // intensity 1
      'rgba(0,255,135,0.45)',   // intensity 2
      'rgba(0,255,135,0.75)',   // intensity 3
    ];
    return colors[day.intensity] || COLORS.white10;
  };

  const totalActiveDays = grid.flat().filter(d => d.isActive).length;
  const totalCheckins = checkins.length;
  const checkinRate = totalActiveDays > 0
    ? Math.round((totalCheckins / totalActiveDays) * 100)
    : 0;

  return (
    <Animated.View entering={FadeInUp.delay(300).duration(500)}>
      <SectionHeader
        title="📅 Activity Calendar"
        subtitle={`${checkinRate}% check-in rate over ${weeks} weeks`}
      />

      <View
        style={{
          backgroundColor: COLORS.glassLight,
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: COLORS.white10,
        }}
        accessibilityRole="summary"
        accessibilityLabel={`Activity calendar. ${checkinRate}% check-in rate over ${weeks} weeks. ${totalCheckins} total check-ins.`}
      >
        {/* Day labels */}
        <View style={{ flexDirection: 'row', marginBottom: 6, paddingLeft: 2 }}>
          {dayLabels.map((label, i) => (
            <Text
              key={i}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: 10,
                color: COLORS.white30,
                fontWeight: '700',
                letterSpacing: 1,
              }}
            >
              {label}
            </Text>
          ))}
        </View>

        {/* Grid */}
        <View style={{ gap: 3 }}>
          {grid.map((week, wi) => (
            <View key={wi} style={{ flexDirection: 'row', gap: 3 }}>
              {week.map((day, di) => (
                <Animated.View
                  key={di}
                  entering={FadeIn.delay(wi * 20 + di * 10).duration(200)}
                  style={{
                    flex: 1,
                    aspectRatio: 1,
                    borderRadius: 4,
                    backgroundColor: getColor(day),
                    opacity: day.isFuture ? 0.15 : 1,
                    borderWidth: day.isToday ? 1.5 : 0,
                    borderColor: day.isToday ? COLORS.primary : 'transparent',
                  }}
                />
              ))}
            </View>
          ))}
        </View>

        {/* Legend */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 14 }}>
          <LegendItem color={COLORS.white10} label="Inactive" opacity={0.3} />
          <LegendItem color="rgba(0,255,135,0.2)" label="Low" />
          <LegendItem color="rgba(0,255,135,0.45)" label="Med" />
          <LegendItem color="rgba(0,255,135,0.75)" label="High" />
          <LegendItem color={COLORS.secondary} label="Quit Day" />
        </View>
      </View>
    </Animated.View>
  );
}

function LegendItem({ color, label, opacity = 1 }: { color: string; label: string; opacity?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 3,
          backgroundColor: color,
          opacity,
        }}
      />
      <Text style={{ fontSize: 10, color: COLORS.white30, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}
