import { useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors, radius, spacing } from '../theme';
import type { MuscleGroup } from '../types';
import { muscleTierColors } from '../data/muscle-progress';
import type { MuscleProgress } from '../data/muscle-progress';

type BodySide = 'front' | 'back';

interface MuscleRegion {
  muscle: MuscleGroup;
  d: string;
  id: string;
}

const frontRegions: MuscleRegion[] = [
  { id: 'shoulder-left', muscle: 'Shoulders', d: 'M129 99 C117 96 107 105 105 117 C103 129 111 140 125 144 C137 145 148 135 151 123 C153 112 144 102 129 99 Z' },
  { id: 'shoulder-right', muscle: 'Shoulders', d: 'M231 99 C243 96 253 105 255 117 C257 129 249 140 235 144 C223 145 212 135 209 123 C207 112 216 102 231 99 Z' },
  { id: 'chest-left', muscle: 'Chest', d: 'M133 111 C146 105 165 108 178 119 L178 164 C164 169 144 163 131 151 C124 140 124 121 133 111 Z' },
  { id: 'chest-right', muscle: 'Chest', d: 'M227 111 C214 105 195 108 182 119 L182 164 C196 169 216 163 229 151 C236 140 236 121 227 111 Z' },
  { id: 'biceps-left', muscle: 'Biceps', d: 'M99 143 C107 135 118 139 122 149 C125 161 119 181 113 196 C108 207 98 211 91 204 C85 197 88 184 91 171 C94 159 94 149 99 143 Z' },
  { id: 'biceps-right', muscle: 'Biceps', d: 'M261 143 C253 135 242 139 238 149 C235 161 241 181 247 196 C252 207 262 211 269 204 C275 197 272 184 269 171 C266 159 266 149 261 143 Z' },
  { id: 'forearm-left', muscle: 'Forearms', d: 'M85 218 C94 215 102 220 103 231 C103 246 96 270 90 286 C85 298 76 302 69 295 C63 288 68 272 71 258 C75 242 76 225 85 218 Z' },
  { id: 'forearm-right', muscle: 'Forearms', d: 'M275 218 C266 215 258 220 257 231 C257 246 264 270 270 286 C275 298 284 302 291 295 C297 288 292 272 289 258 C285 242 284 225 275 218 Z' },
  { id: 'abs', muscle: 'Abs', d: 'M160 169 C166 166 174 166 178 170 L178 188 C174 192 166 192 160 188 Z M182 170 C186 166 194 166 200 169 L200 188 C194 192 186 192 182 188 Z M160 194 C166 191 174 191 178 195 L178 214 C174 218 166 218 160 214 Z M182 195 C186 191 194 191 200 194 L200 214 C194 218 186 218 182 214 Z M162 220 C167 217 173 217 178 220 L178 238 C173 241 167 241 162 238 Z M182 220 C187 217 193 217 198 220 L198 238 C193 241 187 241 182 238 Z' },
  { id: 'obliques-left', muscle: 'Obliques', d: 'M132 164 C141 169 151 171 157 174 L157 224 C151 238 143 247 136 250 C130 238 129 219 127 200 C126 184 128 172 132 164 Z' },
  { id: 'obliques-right', muscle: 'Obliques', d: 'M228 164 C219 169 209 171 203 174 L203 224 C209 238 217 247 224 250 C230 238 231 219 233 200 C234 184 232 172 228 164 Z' },
  { id: 'hip-flexor-left', muscle: 'Hip flexors', d: 'M143 247 C151 242 164 243 176 248 L176 276 C164 282 151 279 142 270 Z' },
  { id: 'hip-flexor-right', muscle: 'Hip flexors', d: 'M217 247 C209 242 196 243 184 248 L184 276 C196 282 209 279 218 270 Z' },
  { id: 'quadriceps-left', muscle: 'Quadriceps', d: 'M147 287 C155 282 168 285 176 291 L176 324 C173 348 170 377 166 406 C164 420 158 429 151 423 C143 412 140 387 139 360 C137 333 138 302 147 287 Z' },
  { id: 'quadriceps-right', muscle: 'Quadriceps', d: 'M213 287 C205 282 192 285 184 291 L184 324 C187 348 190 377 194 406 C196 420 202 429 209 423 C217 412 220 387 221 360 C223 333 222 302 213 287 Z' },
  { id: 'calf-left', muscle: 'Calves', d: 'M151 430 C158 425 166 428 170 437 C174 450 170 470 167 488 C165 503 166 520 161 528 C156 536 147 531 146 519 C144 500 144 481 143 464 C142 449 143 437 151 430 Z' },
  { id: 'calf-right', muscle: 'Calves', d: 'M209 430 C202 425 194 428 190 437 C186 450 190 470 193 488 C195 503 194 520 199 528 C204 536 213 531 214 519 C216 500 216 481 217 464 C218 449 217 437 209 430 Z' },
];

const backRegions: MuscleRegion[] = [
  { id: 'shoulder-left', muscle: 'Shoulders', d: 'M129 99 C117 96 107 105 105 117 C103 129 111 140 125 144 C137 145 148 135 151 123 C153 112 144 102 129 99 Z' },
  { id: 'shoulder-right', muscle: 'Shoulders', d: 'M231 99 C243 96 253 105 255 117 C257 129 249 140 235 144 C223 145 212 135 209 123 C207 112 216 102 231 99 Z' },
  { id: 'upper-back-left', muscle: 'Upper back', d: 'M159 101 C165 96 173 94 178 94 L178 153 C166 157 153 151 148 140 C143 127 148 109 159 101 Z' },
  { id: 'upper-back-right', muscle: 'Upper back', d: 'M201 101 C195 96 187 94 182 94 L182 153 C194 157 207 151 212 140 C217 127 212 109 201 101 Z' },
  { id: 'triceps-left', muscle: 'Triceps', d: 'M99 143 C107 135 118 139 122 149 C125 161 119 181 113 196 C108 207 98 211 91 204 C85 197 88 184 91 171 C94 159 94 149 99 143 Z' },
  { id: 'triceps-right', muscle: 'Triceps', d: 'M261 143 C253 135 242 139 238 149 C235 161 241 181 247 196 C252 207 262 211 269 204 C275 197 272 184 269 171 C266 159 266 149 261 143 Z' },
  { id: 'forearm-left', muscle: 'Forearms', d: 'M85 218 C94 215 102 220 103 231 C103 246 96 270 90 286 C85 298 76 302 69 295 C63 288 68 272 71 258 C75 242 76 225 85 218 Z' },
  { id: 'forearm-right', muscle: 'Forearms', d: 'M275 218 C266 215 258 220 257 231 C257 246 264 270 270 286 C275 298 284 302 291 295 C297 288 292 272 289 258 C285 242 284 225 275 218 Z' },
  { id: 'lats-left', muscle: 'Lats', d: 'M143 145 C151 151 164 155 178 156 L178 231 C166 239 151 233 142 218 C133 200 132 175 143 145 Z' },
  { id: 'lats-right', muscle: 'Lats', d: 'M217 145 C209 151 196 155 182 156 L182 231 C194 239 209 233 218 218 C227 200 228 175 217 145 Z' },
  { id: 'spine', muscle: 'Spine', d: 'M176 96 C178 94 182 94 184 96 L186 242 C184 248 176 248 174 242 Z' },
  { id: 'glutes-left', muscle: 'Glutes', d: 'M143 249 C152 241 167 242 178 248 L178 290 C166 297 151 293 143 283 C137 273 137 258 143 249 Z' },
  { id: 'glutes-right', muscle: 'Glutes', d: 'M217 249 C208 241 193 242 182 248 L182 290 C194 297 209 293 217 283 C223 273 223 258 217 249 Z' },
  { id: 'hamstrings-left', muscle: 'Hamstrings', d: 'M147 295 C157 290 169 294 176 300 L174 344 C171 372 168 399 164 420 C161 432 153 435 148 424 C140 403 139 373 139 347 C139 326 140 307 147 295 Z' },
  { id: 'hamstrings-right', muscle: 'Hamstrings', d: 'M213 295 C203 290 191 294 184 300 L186 344 C189 372 192 399 196 420 C199 432 207 435 212 424 C220 403 221 373 221 347 C221 326 220 307 213 295 Z' },
  { id: 'calf-left', muscle: 'Calves', d: 'M151 430 C158 425 166 428 170 437 C174 450 170 470 167 488 C165 503 166 520 161 528 C156 536 147 531 146 519 C144 500 144 481 143 464 C142 449 143 437 151 430 Z' },
  { id: 'calf-right', muscle: 'Calves', d: 'M209 430 C202 425 194 428 190 437 C186 450 190 470 193 488 C195 503 194 520 199 528 C204 536 213 531 214 519 C216 500 216 481 217 464 C218 449 217 437 209 430 Z' },
];

function uniqueMuscles(regions: MuscleRegion[]): MuscleGroup[] {
  return [...new Set(regions.map((region) => region.muscle))];
}

function BodySilhouette({ side }: { side: BodySide }) {
  return (
    <G pointerEvents="none">
      <Ellipse cx="180" cy="45" rx="26" ry="34" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".6" strokeWidth="1.4" />
      <Path d="M171 73 C171 82 168 88 160 93 L200 93 C192 88 189 82 189 73 Z" fill="url(#bodySurface)" stroke="#57636E" strokeOpacity=".5" strokeWidth="1.2" />
      <Path d="M157 87 C147 89 137 94 124 98 C112 102 106 112 108 125 C111 146 118 172 124 194 C129 218 131 239 134 258 C136 276 148 289 160 298 L200 298 C212 289 224 276 226 258 C229 239 231 218 236 194 C242 172 249 146 252 125 C254 112 248 102 236 98 C223 94 213 89 203 87 C194 94 187 97 180 97 C173 97 166 94 157 87 Z" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".72" strokeWidth="1.6" />
      <Path d="M121 100 C107 97 97 105 92 120 C86 139 80 164 74 185 C69 204 74 218 87 224 C99 230 111 223 117 207 C125 186 132 162 137 144 C141 126 139 108 121 100 Z" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".65" strokeWidth="1.5" />
      <Path d="M239 100 C253 97 263 105 268 120 C274 139 280 164 286 185 C291 204 286 218 273 224 C261 230 249 223 243 207 C235 186 228 162 223 144 C219 126 221 108 239 100 Z" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".65" strokeWidth="1.5" />
      <Path d="M87 222 C97 219 105 225 105 237 C105 253 98 276 91 294 C86 306 77 312 69 305 C61 298 66 281 70 263 C74 246 76 228 87 222 Z" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".65" strokeWidth="1.5" />
      <Path d="M273 222 C263 219 255 225 255 237 C255 253 262 276 269 294 C274 306 283 312 291 305 C299 298 294 281 290 263 C286 246 284 228 273 222 Z" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".65" strokeWidth="1.5" />
      <Path d="M72 298 C66 305 67 316 72 326 C76 335 83 343 89 348 C96 345 99 338 96 330 L89 301 Z M288 298 C294 305 293 316 288 326 C284 335 277 343 271 348 C264 345 261 338 264 330 L271 301 Z" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".55" strokeWidth="1.3" />
      <Path d="M137 264 C146 270 158 274 174 276 L176 299 C173 318 170 349 167 379 C164 409 160 429 158 450 C156 468 158 494 160 518 C161 533 159 544 153 550 L129 553 C124 550 128 541 132 533 C139 519 140 493 139 473 C137 447 133 423 132 401 C130 373 130 347 133 323 C134 301 135 281 137 264 Z" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".67" strokeWidth="1.5" />
      <Path d="M223 264 C214 270 202 274 186 276 L184 299 C187 318 190 349 193 379 C196 409 200 429 202 450 C204 468 202 494 200 518 C199 533 201 544 207 550 L231 553 C236 550 232 541 228 533 C221 519 220 493 221 473 C223 447 227 423 228 401 C230 373 230 347 227 323 C226 301 225 281 223 264 Z" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".67" strokeWidth="1.5" />
      <Path d="M153 548 C146 549 136 551 129 555 C123 558 122 565 127 568 L172 568 C178 565 178 560 174 555 L164 548 Z M207 548 C214 549 224 551 231 555 C237 558 238 565 233 568 L188 568 C182 565 182 560 186 555 L196 548 Z" fill="url(#bodySurface)" stroke="#65717B" strokeOpacity=".55" strokeWidth="1.3" />
      <Path d="M120 102 C137 108 148 108 158 100 M240 102 C223 108 212 108 202 100 M139 214 C149 222 163 225 176 223 M221 214 C211 222 197 225 184 223" fill="none" stroke="#A2AFBA" strokeOpacity=".16" strokeWidth="2" strokeLinecap="round" />
      {side === 'front' ? (
        <Path d="M180 106 L180 266 M160 191 C171 195 189 195 200 191 M159 217 C171 221 189 221 201 217 M142 278 C155 283 166 283 176 280 M218 278 C205 283 194 283 184 280" fill="none" stroke="#0C131B" strokeOpacity=".48" strokeWidth="1.2" strokeLinecap="round" />
      ) : (
        <Path d="M180 98 L180 292 M152 163 C160 177 166 191 169 213 M208 163 C200 177 194 191 191 213 M143 284 C154 291 167 294 178 293 M217 284 C206 291 193 294 182 293" fill="none" stroke="#0C131B" strokeOpacity=".55" strokeWidth="1.3" strokeLinecap="round" />
      )}
    </G>
  );
}

export function MuscleMap({
  progress,
  selected,
  onSelect,
}: {
  progress: MuscleProgress[];
  selected: MuscleGroup;
  onSelect: (muscle: MuscleGroup) => void;
}) {
  const [side, setSide] = useState<BodySide>('front');
  const [zoom, setZoom] = useState(1);
  const [opacity] = useState(() => new Animated.Value(1));
  const regions = side === 'front' ? frontRegions : backRegions;
  const visibleMuscles = uniqueMuscles(regions);
  const progressByMuscle = new Map(progress.map((item) => [item.muscle, item]));

  function switchSide(nextSide: BodySide) {
    if (nextSide === side) return;
    Animated.timing(opacity, {
      toValue: 0.2,
      duration: 100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setSide(nextSide);
      onSelect(nextSide === 'back' ? 'Upper back' : 'Chest');
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });
  }

  const zoomStep = (step: number) => {
    setZoom((current) => Math.max(0.9, Math.min(1.2, Number((current + step).toFixed(2)))));
  };

  return (
    <View style={styles.mapSurface}>
      <View style={styles.mapHeader}>
        <View style={styles.headerCopy}>
          <Text style={styles.mapTitle}>Muscle map</Text>
          <Text style={styles.mapSubtitle}>Select a muscle to explore its training</Text>
        </View>
        <View style={styles.zoomControls}>
          <Pressable accessibilityRole="button" accessibilityLabel="Zoom out" accessibilityState={{ disabled: zoom <= 0.9 }} disabled={zoom <= 0.9} onPress={() => zoomStep(-0.1)} style={styles.zoomButton}>
            <Text style={[styles.zoomText, zoom <= 0.9 && styles.controlDisabled]}>−</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Zoom in" accessibilityState={{ disabled: zoom >= 1.2 }} disabled={zoom >= 1.2} onPress={() => zoomStep(0.1)} style={styles.zoomButton}>
            <Text style={[styles.zoomText, zoom >= 1.2 && styles.controlDisabled]}>+</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.sideSwitch}>
        {(['front', 'back'] as BodySide[]).map((item) => (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityLabel={`${item} anatomical view`}
            accessibilityState={{ selected: side === item }}
            onPress={() => switchSide(item)}
            style={[styles.sideButton, side === item && styles.sideButtonSelected]}
          >
            <Text style={[styles.sideLabel, side === item && styles.sideLabelSelected]}>
              {item === 'front' ? 'Front' : 'Back'}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.figureStage}>
        <Animated.View style={[styles.figure, { opacity, transform: [{ scale: zoom }] }]}>
          <Svg width="100%" height="100%" viewBox="0 0 360 580" preserveAspectRatio="xMidYMid meet">
            <Defs>
              <LinearGradient id="bodySurface" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#374550" />
                <Stop offset=".48" stopColor="#26333E" />
                <Stop offset="1" stopColor="#17212B" />
              </LinearGradient>
            </Defs>
            <BodySilhouette side={side} />
            <G>
              {regions.map((region) => {
                const item = progressByMuscle.get(region.muscle);
                const isSelected = selected === region.muscle;
                const tint = item?.activatedRecently
                  ? colors.muscleActivation
                  : item
                    ? muscleTierColors[item.tier]
                    : muscleTierColors.Beginner;
                return (
                  <G key={`${side}-${region.id}`}>
                    {item?.activatedRecently ? (
                      <Path d={region.d} fill="none" stroke={colors.muscleActivation} strokeWidth="9" strokeOpacity=".3" strokeLinejoin="round" pointerEvents="none" />
                    ) : null}
                    <Path
                      d={region.d}
                      fill={tint}
                      fillOpacity={item?.activatedRecently ? 0.96 : 0.76}
                      stroke={isSelected ? '#F7FBFF' : '#101821'}
                      strokeWidth={isSelected ? 2.8 : 2}
                      strokeLinejoin="round"
                      accessibilityLabel={`${region.muscle}, ${item?.tier ?? 'Beginner'}${item?.activatedRecently ? ', trained in the last seven days' : ''}${isSelected ? ', selected' : ''}`}
                      testID={`muscle-region-${side}-${region.id}`}
                      onPress={() => onSelect(region.muscle)}
                    />
                  </G>
                );
              })}
            </G>
          </Svg>
        </Animated.View>
        <Text style={styles.orientation}>{side === 'front' ? 'ANTERIOR' : 'POSTERIOR'}</Text>
      </View>

      <View style={styles.activationLegend}>
        <View style={styles.activationDot} />
        <Text style={styles.activationText}>Bright red marks training logged in the last 7 days</Text>
      </View>
      <View style={styles.tierLegend}>
        {Object.entries(muscleTierColors).map(([tier, tint]) => (
          <View key={tier} style={styles.tierLegendItem}>
            <View style={[styles.tierDot, { backgroundColor: tint }]} />
            <Text style={styles.tierLegendText}>{tier}</Text>
          </View>
        ))}
      </View>
      <View style={styles.muscleChips}>
        {visibleMuscles.map((muscle) => {
          const item = progressByMuscle.get(muscle);
          const active = selected === muscle;
          const tint = item?.activatedRecently ? colors.muscleActivation : muscleTierColors[item?.tier ?? 'Beginner'];
          return (
            <Pressable
              key={muscle}
              accessibilityRole="button"
              accessibilityLabel={`Select ${muscle}${item?.activatedRecently ? ', trained in the last seven days' : ''}`}
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(muscle)}
              style={[styles.muscleChip, active && styles.muscleChipSelected]}
            >
              <View style={[styles.chipDot, { backgroundColor: tint }]} />
              <Text style={[styles.muscleChipText, active && styles.muscleChipTextSelected]}>
                {muscle}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.illustrationNote}>
        Select either view or a label to see logged sets, history, trends, and matching exercises.
        This training illustration is not a 3D scan or a measure of muscle size.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mapSurface: {
    backgroundColor: '#0D141C',
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerCopy: { flex: 1, minWidth: 0 },
  mapTitle: { color: colors.text, fontSize: 19, fontWeight: '700' },
  mapSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 3 },
  zoomControls: { flexDirection: 'row', gap: 6 },
  zoomButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.raised,
    borderRadius: radius.sm,
    borderColor: colors.line,
    borderWidth: 1,
  },
  zoomText: { color: colors.text, fontSize: 22 },
  controlDisabled: { color: colors.subtle },
  sideSwitch: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: colors.background,
    padding: 4,
    borderRadius: radius.sm,
    gap: 3,
  },
  sideButton: {
    minWidth: 82,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
  },
  sideButtonSelected: { backgroundColor: colors.accentDim },
  sideLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  sideLabelSelected: { color: colors.accent },
  figureStage: {
    height: 470,
    overflow: 'hidden',
    borderRadius: radius.md,
    backgroundColor: '#080E14',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#1D2A35',
    borderWidth: 1,
  },
  figure: { width: '100%', height: '100%', maxWidth: 390 },
  orientation: {
    position: 'absolute',
    top: 12,
    color: colors.muted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  activationLegend: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  activationDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.muscleActivation,
  },
  activationText: { flex: 1, color: colors.muted, fontSize: 11, lineHeight: 16 },
  tierLegend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 9 },
  tierLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tierDot: { width: 8, height: 8, borderRadius: 4 },
  tierLegendText: { color: colors.muted, fontSize: 10 },
  muscleChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  muscleChip: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
  },
  muscleChipSelected: { borderColor: colors.accent, backgroundColor: colors.accentDim },
  chipDot: { height: 8, width: 8, borderRadius: 4 },
  muscleChipText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  muscleChipTextSelected: { color: colors.accent },
  illustrationNote: { color: colors.subtle, fontSize: 11, lineHeight: 16 },
});
