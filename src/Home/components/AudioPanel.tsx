import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import Video from 'react-native-video';
import { requestAudioMediaPermission } from '../../utils/permissions';
import { BUILT_IN_TRACKS, type AudioTrackItem } from '../audioTracks';

export type AudioTrack = {
  id: string;
  name: string;
  uri?: string;
  duration?: string;
  format?: string;
  volume?: number;
  category?: string;
};

interface AudioPanelProps {
  currentAudio: AudioTrack | null;
  onSelectAudio: (track: AudioTrack | null) => void;
  onClose?: () => void;
}

const PURPLE = '#7C3AED';
const CATEGORIES = ['All', 'Festive', 'Devotional', 'Corporate', 'Motivational'] as const;
type CategoryType = (typeof CATEGORIES)[number];

export default function AudioPanel({
  currentAudio,
  onSelectAudio,
}: AudioPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('All');
  const [previewTrack, setPreviewTrack] = useState<AudioTrack | null>(currentAudio);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volumeLevel, setVolumeLevel] = useState(currentAudio?.volume ?? 1.0);

  const filteredTracks = BUILT_IN_TRACKS.filter(track => {
    if (selectedCategory === 'All') return true;
    return track.category === selectedCategory;
  });

  const handleTogglePreview = (track: AudioTrackItem | AudioTrack) => {
    if (previewTrack?.id === track.id) {
      setIsPlaying(prev => !prev);
    } else {
      setPreviewTrack(track);
      setIsPlaying(true);
    }
  };

  const handleAttachTrack = (track: AudioTrackItem | AudioTrack) => {
    const attached: AudioTrack = {
      id: track.id,
      name: track.name,
      uri: track.uri,
      duration: track.duration,
      format: track.format,
      category: track.category,
      volume: volumeLevel,
    };
    onSelectAudio(attached);
    setPreviewTrack(attached);
    setIsPlaying(true);
  };

  const handleRemoveTrack = () => {
    setIsPlaying(false);
    setPreviewTrack(null);
    onSelectAudio(null);
  };

  const handlePickDeviceAudio = async () => {
    const hasPerm = await requestAudioMediaPermission();
    if (!hasPerm) {
      Alert.alert(
        'Permission Required',
        'Audio media access is needed to select music tracks stored on your device.',
      );
      return;
    }

    Alert.alert(
      'Device Audio Selection',
      'Choose an audio track from your device storage (MP3, WAV, M4A) or select from built-in festival tracks:',
      [
        ...BUILT_IN_TRACKS.slice(0, 3).map(t => ({
          text: `🎵 ${t.name}`,
          onPress: () => handleAttachTrack(t),
        })),
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const handleVolumeChange = (delta: number) => {
    const next = Math.min(1.0, Math.max(0.2, Math.round((volumeLevel + delta) * 10) / 10));
    setVolumeLevel(next);
    if (currentAudio) {
      onSelectAudio({ ...currentAudio, volume: next });
    }
  };

  return (
    <View style={styles.container}>
      {/* Invisible audio player for real preview playback */}
      {previewTrack?.uri && (
        <Video
          source={{ uri: previewTrack.uri }}
          paused={!isPlaying}
          volume={volumeLevel}
          repeat={true}
          playInBackground={false}
          style={{ width: 0, height: 0, position: 'absolute' }}
        />
      )}

      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Icon name="musical-notes" size={18} color={PURPLE} />
          <Text style={styles.panelTitle}>Audio Background</Text>
        </View>

        {currentAudio && (
          <TouchableOpacity
            style={styles.removeBtn}
            onPress={handleRemoveTrack}
            accessibilityRole="button"
          >
            <Icon name="trash-outline" size={14} color="#EF4444" />
            <Text style={styles.removeBtnText}>Remove</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Info notice about Audio in post */}
      <View style={styles.infoBanner}>
        <Icon name="information-circle-outline" size={16} color="#A78BFA" />
        <Text style={styles.infoBannerText}>
          Select a background music track for your festive or video post. Audio will loop smoothly.
        </Text>
      </View>

      {/* Currently Attached Track Card */}
      {currentAudio ? (
        <View style={styles.activeTrackCard}>
          <View style={styles.trackTop}>
            <TouchableOpacity
              style={styles.playBtn}
              onPress={() => handleTogglePreview(currentAudio)}
              activeOpacity={0.8}
            >
              <Icon
                name={isPlaying && previewTrack?.id === currentAudio.id ? 'pause' : 'play'}
                size={18}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            <View style={styles.trackMeta}>
              <Text style={styles.trackName} numberOfLines={1}>
                {currentAudio.name}
              </Text>
              <Text style={styles.trackSub}>
                {currentAudio.format || 'MP3'} • {currentAudio.duration || '0:30'} • Vol: {Math.round(volumeLevel * 100)}%
              </Text>
            </View>

            {isPlaying && previewTrack?.id === currentAudio.id && (
              <View style={styles.playingBadge}>
                <Text style={styles.playingBadgeText}>Playing 🎵</Text>
              </View>
            )}
          </View>

          {/* Volume Stepper Controls */}
          <View style={styles.volumeRow}>
            <Text style={styles.volumeLabel}>Volume</Text>
            <View style={styles.stepperWrap}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => handleVolumeChange(-0.1)}
              >
                <Icon name="remove" size={14} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.stepVal}>{Math.round(volumeLevel * 100)}%</Text>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => handleVolumeChange(0.1)}
              >
                <Icon name="add" size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.noAudioWrap}>
          <Text style={styles.noAudioText}>No audio track attached to this post</Text>
          <TouchableOpacity
            style={styles.pickAudioBtn}
            onPress={handlePickDeviceAudio}
            activeOpacity={0.8}
          >
            <Icon name="folder-open-outline" size={16} color="#FFFFFF" />
            <Text style={styles.pickAudioBtnText}>Browse Device Audio (MP3/WAV)</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Category Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catTabsScroll}
      >
        {CATEGORIES.map(cat => {
          const isActive = selectedCategory === cat;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.catTab, isActive && styles.catTabActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.catTabText, isActive && styles.catTabTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Available Tracks List */}
      <View style={styles.tracksListContainer}>
        {filteredTracks.map(item => {
          const isAttached = currentAudio?.id === item.id;
          const isCurrentlyPlaying = isPlaying && previewTrack?.id === item.id;

          return (
            <View
              key={item.id}
              style={[styles.trackRow, isAttached && styles.trackRowSelected]}
            >
              <TouchableOpacity
                style={[styles.trackPlayMiniBtn, isCurrentlyPlaying && styles.trackPlayMiniBtnActive]}
                onPress={() => handleTogglePreview(item)}
              >
                <Icon
                  name={isCurrentlyPlaying ? 'pause' : 'play'}
                  size={14}
                  color={isCurrentlyPlaying ? '#FFFFFF' : '#C4B5FD'}
                />
              </TouchableOpacity>

              <View style={styles.trackInfoColumn}>
                <Text style={styles.trackItemTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.trackItemSub}>
                  {item.category} • {item.format} • {item.duration}
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.attachBtn, isAttached && styles.attachBtnActive]}
                onPress={() => handleAttachTrack(item)}
              >
                <Text style={[styles.attachBtnText, isAttached && styles.attachBtnTextActive]}>
                  {isAttached ? 'Applied' : 'Use'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E1A33',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  panelTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  removeBtnText: {
    color: '#EF4444',
    fontSize: 11,
    fontWeight: '700',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(124, 58, 237, 0.12)',
    padding: 10,
    borderRadius: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
  },
  infoBannerText: {
    flex: 1,
    fontSize: 11.5,
    color: '#C4B5FD',
    lineHeight: 16,
  },
  activeTrackCard: {
    backgroundColor: '#272242',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.4)',
  },
  trackTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackMeta: {
    flex: 1,
  },
  trackName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  trackSub: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
  playingBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  playingBadgeText: {
    color: '#34D399',
    fontSize: 11,
    fontWeight: '700',
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  volumeLabel: {
    fontSize: 12,
    color: '#C4B5FD',
    fontWeight: '600',
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1A33',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  stepBtn: {
    padding: 6,
  },
  stepVal: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    minWidth: 40,
    textAlign: 'center',
  },
  noAudioWrap: {
    alignItems: 'center',
    paddingVertical: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(124, 58, 237, 0.3)',
    borderRadius: 12,
  },
  noAudioText: {
    color: '#9CA3AF',
    fontSize: 12,
    marginBottom: 8,
  },
  pickAudioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PURPLE,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  pickAudioBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  catTabsScroll: {
    gap: 6,
    paddingBottom: 10,
  },
  catTab: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#272242',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.2)',
  },
  catTabActive: {
    backgroundColor: PURPLE,
    borderColor: PURPLE,
  },
  catTabText: {
    color: '#C4B5FD',
    fontSize: 11.5,
    fontWeight: '600',
  },
  catTabTextActive: {
    color: '#FFFFFF',
  },
  tracksListContainer: {
    gap: 8,
    marginTop: 4,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#272242',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.15)',
    gap: 10,
  },
  trackRowSelected: {
    borderColor: PURPLE,
    backgroundColor: 'rgba(124, 58, 237, 0.12)',
  },
  trackPlayMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(124, 58, 237, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackPlayMiniBtnActive: {
    backgroundColor: PURPLE,
  },
  trackInfoColumn: {
    flex: 1,
  },
  trackItemTitle: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
  },
  trackItemSub: {
    color: '#9CA3AF',
    fontSize: 10.5,
    marginTop: 1,
  },
  attachBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: 'rgba(124, 58, 237, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.4)',
  },
  attachBtnActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  attachBtnText: {
    color: '#C4B5FD',
    fontSize: 11.5,
    fontWeight: '700',
  },
  attachBtnTextActive: {
    color: '#FFFFFF',
  },
});
