import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, Easing, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as FeatherIcons from 'react-native-feather';
import { C, G, R } from './theme';

/**
 * SVG icons (react-native-feather) — rendered as vector shapes, NOT fonts, so
 * they always show in any build. Names map our Ionicons-style keys to Feather.
 */
const ICONS = {
  home: 'Home',
  'chatbubble-ellipses': 'MessageCircle',
  sparkles: 'Zap',
  'sparkles-outline': 'Zap',
  person: 'User',
  mic: 'Mic',
  radio: 'Radio',
  'radio-outline': 'Radio',
  'create-outline': 'Edit3',
  pencil: 'Edit2',
  'chevron-forward': 'ChevronRight',
  'chevron-back': 'ChevronLeft',
  'chevron-down': 'ChevronDown',
  close: 'X',
  stop: 'Square',
  'arrow-up': 'ArrowUp',
  add: 'Plus',
  'trash-outline': 'Trash2',
  search: 'Search',
  call: 'Phone',
  cash: 'DollarSign',
  calendar: 'Calendar',
  'calendar-outline': 'Calendar',
  apps: 'Grid',
  alarm: 'Clock',
  navigate: 'Navigation',
  'logo-youtube': 'Youtube',
  'logo-whatsapp': 'MessageCircle',
  'language-outline': 'Globe',
  'bulb-outline': 'Zap',
  'help-circle-outline': 'HelpCircle',
  'document-text-outline': 'FileText',
  'information-circle': 'Info',
  'shield-checkmark': 'Shield',
  options: 'Sliders',
  'lock-closed': 'Lock',
  'arrow-forward-circle': 'ArrowRightCircle',
  checkmark: 'Check',
  'checkmark-circle': 'CheckCircle',
  'keyboard-outline': 'Type',
  camera: 'Camera',
  image: 'Image',
  eye: 'Eye'
};

/** Unified icon helper (SVG-based). `set` is ignored, kept for compatibility. */
export function Icon({ name, size = 22, color = C.text, style }) {
  const Cmp = FeatherIcons[ICONS[name] || 'Circle'] || FeatherIcons.Circle;
  return <Cmp width={size} height={size} color={color} strokeWidth={2} style={style} />;
}

/**
 * Glossy 3D AI orb with soft outer glow. Use `hero` for the big animated version.
 */
export function Orb({ size = 36, hero = false, style }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
      ])
    ).start();
    if (hero) {
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: true })).start();
    }
  }, [pulse, spin, hero]);

  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [hero ? 0.5 : 0.35, hero ? 0.85 : 0.6] });
  const coreScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      {/* outer glow */}
      <Animated.View style={{ position: 'absolute', width: size * 1.5, height: size * 1.5, borderRadius: size, backgroundColor: C.violet, opacity: glowOpacity, transform: [{ scale: glowScale }] }} />
      {/* core sphere */}
      <Animated.View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', transform: [{ scale: coreScale }] }}>
        <LinearGradient colors={G.orb} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* rotating sheen for hero */}
        <Animated.View style={{ position: 'absolute', top: -size * 0.3, left: -size * 0.3, width: size * 1.6, height: size * 1.6, transform: [{ rotate }] }}>
          <LinearGradient colors={['rgba(255,255,255,0.0)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0.0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
        {/* bottom inner shadow for 3D depth */}
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(5,2,15,0.55)']} start={{ x: 0.5, y: 0.35 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* top-left gloss highlight */}
        <View style={{ position: 'absolute', top: size * 0.12, left: size * 0.16, width: size * 0.3, height: size * 0.22, borderRadius: size, backgroundColor: 'rgba(255,255,255,0.55)', transform: [{ rotate: '-20deg' }] }} />
      </Animated.View>
    </View>
  );
}

/** Frosted glass card. */
export function GlassCard({ children, style, strong }) {
  return (
    <View style={[styles.glass, strong && styles.glassStrong, style]}>
      {children}
    </View>
  );
}

/** Gradient pill/circle button with optional icon + label. */
export function GradientButton({ onPress, colors = G.brand, style, children, disabled, radius = R.md }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88} disabled={disabled} style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {children}
    </TouchableOpacity>
  );
}

/** Small rounded chip (suggestions). */
export function Chip({ label, onPress, icon, iconSet }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={styles.chip}>
      {icon ? <Icon set={iconSet} name={icon} size={15} color={C.violetLite} style={{ marginRight: 6 }} /> : null}
      <Text style={styles.chipText}>{label}</Text>
    </TouchableOpacity>
  );
}

/** Circular avatar with initials + gradient ring. */
export function Avatar({ name = '', size = 44 }) {
  const initials = name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'U';
  return (
    <LinearGradient colors={G.orbRing} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size - 4, height: size - 4, borderRadius: size, backgroundColor: C.bg2, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.text, fontWeight: '800', fontSize: size * 0.34 }}>{initials}</Text>
      </View>
    </LinearGradient>
  );
}

/** Animated "thinking" dots. */
export function TypingDots() {
  const dots = [useRef(new Animated.Value(0.3)).current, useRef(new Animated.Value(0.3)).current, useRef(new Animated.Value(0.3)).current];
  useEffect(() => {
    const anims = dots.map((d, i) =>
      Animated.loop(Animated.sequence([
        Animated.delay(i * 150),
        Animated.timing(d, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(d, { toValue: 0.3, duration: 400, useNativeDriver: true })
      ]))
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, []);
  return (
    <View style={styles.typing}>
      {dots.map((d, i) => <Animated.View key={i} style={[styles.dot, { opacity: d, transform: [{ scale: d }] }]} />)}
    </View>
  );
}

/** Glass bottom navigation with an elevated center mic. */
export function BottomNav({ tab, onTab, onMic }) {
  const Item = ({ id, icon, iconSet, label }) => {
    const active = tab === id;
    return (
      <Pressable onPress={() => onTab(id)} style={styles.navItem}>
        <Icon set={iconSet} name={icon} size={23} color={active ? C.violetLite : C.textFaint} />
        <Text style={[styles.navLabel, { color: active ? C.violetLite : C.textFaint }]}>{label}</Text>
        {active ? <View style={styles.navDot} /> : <View style={{ height: 4 }} />}
      </Pressable>
    );
  };
  return (
    <View style={styles.navWrap}>
      <View style={styles.nav}>
        <Item id="home" icon="home" label="Home" />
        <Item id="chat" icon="chatbubble-ellipses" label="Chat" />
        <View style={{ width: 64 }} />
        <Item id="memory" icon="sparkles" label="Memory" />
        <Item id="profile" icon="person" label="Profile" />
      </View>
      <TouchableOpacity activeOpacity={0.9} onPress={onMic} style={styles.micFab}>
        <LinearGradient colors={G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.micFabInner}>
          <Icon name="mic" size={26} color={C.white} />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  glass: { backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, borderRadius: R.lg },
  glassStrong: { backgroundColor: C.cardStrong, borderColor: C.cardBorderStrong },
  chip: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, paddingHorizontal: 14, paddingVertical: 9, borderRadius: R.pill },
  chipText: { color: C.textDim, fontSize: 13.5, fontWeight: '600' },
  typing: { flexDirection: 'row', gap: 5, paddingVertical: 4, paddingHorizontal: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.violetLite },

  navWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  nav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(16,11,28,0.92)', borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder,
    paddingHorizontal: 18, paddingTop: 10, paddingBottom: 26, width: '100%'
  },
  navItem: { alignItems: 'center', justifyContent: 'center', width: 60 },
  navLabel: { fontSize: 10.5, marginTop: 3, fontWeight: '600' },
  navDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.violetLite, marginTop: 3 },
  micFab: { position: 'absolute', top: -22, alignSelf: 'center' },
  micFabInner: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: C.bg0 }
});
