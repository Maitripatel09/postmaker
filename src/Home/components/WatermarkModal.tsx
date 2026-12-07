import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
  Dimensions,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import { launchImageLibrary } from 'react-native-image-picker';
import { requestImageMediaPermission } from '../../utils/permissions';

export type WatermarkPosition =
  | 'center'
  | 'bottom_right'
  | 'bottom_left'
  | 'top_right'
  | 'top_left';

export type WatermarkConfig = {
  enabled: boolean;
  type: 'text' | 'image';
  text: string;
  fontSize: number;
  color: string;
  opacity: number;
  position: WatermarkPosition;
  rotation: number;
  isTiled: boolean;
  imageUri: string | null;
};

interface WatermarkModalProps {
  visible: boolean;
  onClose: () => void;
  config: WatermarkConfig;
  onChangeConfig: (changes: Partial<WatermarkConfig>) => void;
  defaultLogoUri?: string | null;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const PURPLE = '#7C3AED';

const WATERMARK_COLORS = [
  '#FFFFFF',
  '#F59E0B',
  '#000000',
  '#7C3AED',
  '#EF4444',
  '#3B82F6',
  '#10B981',
];

const POSITIONS: { id: WatermarkPosition; label: string }[] = [
  { id: 'center', label: 'Center' },
  { id: 'bottom_right', label: 'Bottom Right' },
  { id: 'bottom_left', label: 'Bottom Left' },
  { id: 'top_right', label: 'Top Right' },
  { id: 'top_left', label: 'Top Left' },
];

const ROTATIONS = [
  { label: '0°', value: 0 },
  { label: '-18°', value: -18 },
  { label: '-45°', value: -45 },
  { label: '18°', value: 18 },
  { label: '45°', value: 45 },
];

const OPACITIES = [
  { label: '15%', value: 0.15 },
  { label: '30%', value: 0.3 },
  { label: '50%', value: 0.5 },
  { label: '70%', value: 0.7 },
  { label: '100%', value: 1.0 },
];

export default function WatermarkModal({
  visible,
  onClose,
  config,
  onChangeConfig,
  defaultLogoUri,
}: WatermarkModalProps) {
  const pickWatermarkImage = async () => {
    const hasPerm = await requestImageMediaPermission();
    if (!hasPerm) return;

    try {
      const res = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      if (res.didCancel || res.errorCode) return;
      const uri = res.assets?.[0]?.uri;
      if (uri) {
        onChangeConfig({ imageUri: uri, type: 'image', enabled: true });
      }
    } catch { }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Icon name="color-fill" size={20} color={PURPLE} />
              <Text style={styles.headerTitle}>Watermark Editor</Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Icon name="close" size={22} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Master Toggle */}
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Enable Watermark</Text>
              <Switch
                value={config.enabled}
                onValueChange={val => onChangeConfig({ enabled: val })}
                trackColor={{ false: '#374151', true: PURPLE }}
                thumbColor="#FFFFFF"
              />
            </View>

            {config.enabled && (
              <>
                {/* Type Selector (Text vs Image) */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Watermark Type</Text>
                  <View style={styles.segmentRow}>
                    <TouchableOpacity
                      style={[
                        styles.segmentBtn,
                        config.type === 'text' && styles.segmentBtnActive,
                      ]}
                      onPress={() => onChangeConfig({ type: 'text' })}
                    >
                      <Icon
                        name="text"
                        size={15}
                        color={config.type === 'text' ? '#FFFFFF' : '#9CA3AF'}
                      />
                      <Text
                        style={[
                          styles.segmentText,
                          config.type === 'text' && styles.segmentTextActive,
                        ]}
                      >
                        Text Watermark
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.segmentBtn,
                        config.type === 'image' && styles.segmentBtnActive,
                      ]}
                      onPress={() => onChangeConfig({ type: 'image' })}
                    >
                      <Icon
                        name="image"
                        size={15}
                        color={config.type === 'image' ? '#FFFFFF' : '#9CA3AF'}
                      />
                      <Text
                        style={[
                          styles.segmentText,
                          config.type === 'image' && styles.segmentTextActive,
                        ]}
                      >
                        Logo / Image
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* TEXT WATERMARK OPTIONS */}
                {config.type === 'text' ? (
                  <>
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Watermark Text</Text>
                      <TextInput
                        style={styles.input}
                        value={config.text}
                        onChangeText={t => onChangeConfig({ text: t })}
                        placeholder="Enter watermark text (e.g. My Brand)"
                        placeholderTextColor="#6B7280"
                      />
                    </View>

                    {/* Font Size */}
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Font Size ({config.fontSize}px)</Text>
                      <View style={styles.chipsRow}>
                        {[14, 18, 22, 26, 32].map(sz => (
                          <TouchableOpacity
                            key={sz}
                            style={[
                              styles.chip,
                              config.fontSize === sz && styles.chipActive,
                            ]}
                            onPress={() => onChangeConfig({ fontSize: sz })}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                config.fontSize === sz && styles.chipTextActive,
                              ]}
                            >
                              {sz}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    {/* Color */}
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Text Color</Text>
                      <View style={styles.colorRow}>
                        {WATERMARK_COLORS.map(c => (
                          <TouchableOpacity
                            key={c}
                            style={[
                              styles.colorCircle,
                              { backgroundColor: c },
                              config.color === c && styles.colorCircleActive,
                            ]}
                            onPress={() => onChangeConfig({ color: c })}
                          />
                        ))}
                      </View>
                    </View>
                  </>
                ) : (
                  /* IMAGE WATERMARK OPTIONS */
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Watermark Source</Text>
                    <View style={styles.btnRow}>
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={pickWatermarkImage}
                      >
                        <Icon name="cloud-upload-outline" size={16} color="#FFFFFF" />
                        <Text style={styles.actionBtnText}>
                          {config.imageUri ? 'Change Image' : 'Upload Image'}
                        </Text>
                      </TouchableOpacity>

                      {defaultLogoUri && (
                        <TouchableOpacity
                          style={styles.secondaryBtn}
                          onPress={() =>
                            onChangeConfig({ imageUri: defaultLogoUri })
                          }
                        >
                          <Icon name="business-outline" size={16} color="#C4B5FD" />
                          <Text style={styles.secondaryBtnText}>Use Logo</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                )}

                {/* Opacity Selection */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>
                    Opacity ({Math.round(config.opacity * 100)}%)
                  </Text>
                  <View style={styles.chipsRow}>
                    {OPACITIES.map(op => (
                      <TouchableOpacity
                        key={op.label}
                        style={[
                          styles.chip,
                          config.opacity === op.value && styles.chipActive,
                        ]}
                        onPress={() => onChangeConfig({ opacity: op.value })}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            config.opacity === op.value && styles.chipTextActive,
                          ]}
                        >
                          {op.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Rotation Selection */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Rotation</Text>
                  <View style={styles.chipsRow}>
                    {ROTATIONS.map(rot => (
                      <TouchableOpacity
                        key={rot.label}
                        style={[
                          styles.chip,
                          config.rotation === rot.value && styles.chipActive,
                        ]}
                        onPress={() => onChangeConfig({ rotation: rot.value })}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            config.rotation === rot.value && styles.chipTextActive,
                          ]}
                        >
                          {rot.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Position Selection */}
                {!config.isTiled && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Position</Text>
                    <View style={styles.chipsRow}>
                      {POSITIONS.map(pos => (
                        <TouchableOpacity
                          key={pos.id}
                          style={[
                            styles.chip,
                            config.position === pos.id && styles.chipActive,
                          ]}
                          onPress={() => onChangeConfig({ position: pos.id })}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              config.position === pos.id && styles.chipTextActive,
                            ]}
                          >
                            {pos.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {/* Tile / Grid Repeat Switch */}
                <View style={styles.switchRow}>
                  <View>
                    <Text style={styles.switchLabel}>Repeat Across Canvas</Text>
                    <Text style={styles.switchSubLabel}>
                      Creates a repeating diagonal watermark pattern
                    </Text>
                  </View>
                  <Switch
                    value={config.isTiled}
                    onValueChange={val => onChangeConfig({ isTiled: val })}
                    trackColor={{ false: '#374151', true: PURPLE }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </>
            )}
          </ScrollView>

          {/* Footer Action */}
          <View style={styles.footer}>
            {config.enabled && (
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={() => {
                  onChangeConfig({ enabled: false });
                  onClose();
                }}
              >
                <Icon name="trash-outline" size={16} color="#EF4444" />
                <Text style={styles.removeBtnText}>Remove</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.applyBtn} onPress={onClose}>
              <Text style={styles.applyBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#181528',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    maxHeight: SCREEN_HEIGHT * 0.78,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  scroll: {
    maxHeight: SCREEN_HEIGHT * 0.58,
  },
  scrollContent: {
    paddingBottom: 16,
    gap: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#231F38',
    padding: 12,
    borderRadius: 12,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  switchSubLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#D1D5DB',
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: '#231F38',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: PURPLE,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: '#231F38',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#231F38',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  chipActive: {
    backgroundColor: PURPLE,
    borderColor: PURPLE,
  },
  chipText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
  },
  colorCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorCircleActive: {
    borderColor: PURPLE,
    transform: [{ scale: 1.15 }],
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: PURPLE,
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.4)',
  },
  secondaryBtnText: {
    color: '#C4B5FD',
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  removeBtnText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '700',
  },
  applyBtn: {
    flex: 1,
    backgroundColor: PURPLE,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
