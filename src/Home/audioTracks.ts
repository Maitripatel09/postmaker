export interface AudioTrackItem {
  id: string;
  name: string;
  category: 'Festive' | 'Devotional' | 'Corporate' | 'Motivational';
  duration: string;
  format: 'MP3' | 'WAV' | 'M4A';
  uri: string;
  volume: number;
}

export const BUILT_IN_TRACKS: AudioTrackItem[] = [
  // Festive & Celebration
  {
    id: 'festive_dhol',
    name: 'Festive Dhol & Celebrations',
    category: 'Festive',
    duration: '0:35',
    format: 'MP3',
    uri: 'https://cdn.pixabay.com/download/audio/2022/05/16/audio_db6591201e.mp3?filename=celebration-111175.mp3',
    volume: 1.0,
  },
  {
    id: 'diwali_shehnai',
    name: 'Diwali Shehnai & Joy',
    category: 'Festive',
    duration: '0:42',
    format: 'MP3',
    uri: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=indian-instrumental-festive.mp3',
    volume: 1.0,
  },
  {
    id: 'festive_sparkle',
    name: 'Festive Sparkle Beats',
    category: 'Festive',
    duration: '0:28',
    format: 'WAV',
    uri: 'https://cdn.pixabay.com/download/audio/2021/08/04/audio_12b0c7443c.mp3?filename=happy-bells.mp3',
    volume: 0.9,
  },

  // Devotional & Spiritual
  {
    id: 'devotional_flute',
    name: 'Divine Flute & Morning Chimes',
    category: 'Devotional',
    duration: '0:45',
    format: 'MP3',
    uri: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8b0e8b1b8.mp3?filename=meditation-flute.mp3',
    volume: 0.85,
  },
  {
    id: 'temple_bells',
    name: 'Temple Aarti & Sacred Bells',
    category: 'Devotional',
    duration: '0:30',
    format: 'MP3',
    uri: 'https://cdn.pixabay.com/download/audio/2021/09/06/audio_9b61d2d3cb.mp3?filename=temple-bells.mp3',
    volume: 1.0,
  },
  {
    id: 'morning_mantra',
    name: 'Morning Peace & Tanpura',
    category: 'Devotional',
    duration: '0:50',
    format: 'MP3',
    uri: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=spiritual-peace.mp3',
    volume: 0.9,
  },

  // Corporate & Business
  {
    id: 'corporate_inspire',
    name: 'Inspiring Corporate Ambient',
    category: 'Corporate',
    duration: '0:40',
    format: 'MP3',
    uri: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_243468ca82.mp3?filename=corporate-ambient.mp3',
    volume: 0.9,
  },
  {
    id: 'tech_modern',
    name: 'Modern Tech Presentation',
    category: 'Corporate',
    duration: '0:33',
    format: 'MP3',
    uri: 'https://cdn.pixabay.com/download/audio/2022/11/06/audio_c95a230722.mp3?filename=corporate-tech.mp3',
    volume: 1.0,
  },

  // Motivational & Uplifting
  {
    id: 'morning_motivation',
    name: 'Morning Energy & Chimes',
    category: 'Motivational',
    duration: '0:30',
    format: 'MP3',
    uri: 'https://cdn.pixabay.com/download/audio/2022/03/10/audio_c3527e30eb.mp3?filename=morning-sunshine.mp3',
    volume: 0.95,
  },
  {
    id: 'success_march',
    name: 'Uplifting Success Beats',
    category: 'Motivational',
    duration: '0:38',
    format: 'MP3',
    uri: 'https://cdn.pixabay.com/download/audio/2022/01/26/audio_d0c6ff1e01.mp3?filename=success-story.mp3',
    volume: 1.0,
  },
];
