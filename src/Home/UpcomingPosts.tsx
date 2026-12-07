import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  Pressable,
  Image,
  ScrollView,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Modal,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';
import { useTheme, ThemeColors } from '../theme/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import API, { API_BASE_URL } from '../api/api';
import {
  getFestivalArtworkUri,
  isExcludedDashboardFestival,
  normalizeFestivalKey,
} from './festivals';
import { fetchUpcomingFestivalTemplates } from './templateApi';

type Props = {
  onBack: () => void;
  onPostPress: (festivalName?: string) => void;
};

type FestivalItem = {
  id: string;
  title: string;
  date: string;
  uri: string;
  category?: string;
};

const CLOUDINARY_BASE =
  'https://res.cloudinary.com/aeonotef/image/upload/v1795756627';
const DEFAULT_EVENT_IMAGE = `${CLOUDINARY_BASE}/bg1.jpg`;

const PURPLE = '#8000FF';
const PURPLE_DARK = '#6A0DAD';
const PURPLE_SOFT = '#F3E8FF';
const BADGE_BLUE = '#2563EB';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_GAP = 12;
const CARD_WIDTH = (SCREEN_WIDTH - 40 - GRID_GAP) / 2;

// Year list na settings (1989 thi 2050 sudhi)
const YEAR_START = 1989;
const YEAR_END = 2050;

type ScrollViewRef = React.ElementRef<typeof ScrollView>;

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const toDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
};

const formatBadge = (key: string): string => {
  const parts = key.split('-');
  return parts[2] + '-' + parts[1] + '-' + parts[0];
};

const formatLabel = (date: Date): string =>
  WEEKDAYS[date.getDay()] +
  ', ' +
  date.getDate() +
  ' ' +
  MONTHS[date.getMonth()].slice(0, 3) +
  ' ' +
  date.getFullYear();

// API response ma thi events kaadhva ane format karva
const normalizeEvents = (payload: any): FestivalItem[] => {
  const rawEvents: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.events)
    ? payload.events
    : Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.result?.events)
    ? payload.result.events
    : Array.isArray(payload?.result?.data)
    ? payload.result.data
    : Array.isArray(payload?.result)
    ? payload.result
    : Array.isArray(payload?.results)
    ? payload.results
    : [];

  return rawEvents
    .filter((event: any) => {
      const title = String(event?.name || event?.title || '').trim();
      return (
        event?.date &&
        title &&
        !isExcludedDashboardFestival(title)
      );
    })
    .map((event: any, index: number) => {
      const title = String(event.name || event.title).trim();
      let hash = 0;
      for (let i = 0; i < title.length; i++) {
        hash = (hash * 31 + title.charCodeAt(i)) % 19;
      }
      const defaultBg = `${CLOUDINARY_BASE}/bg${Math.abs(hash) + 1}.jpg`;

      return {
        id: String(event._id || event.eventKey || event.id || index),
        title,
        date: String(event.date).slice(0, 10),
        uri: event.image || event.uri || defaultBg,
        category: event.category || 'Other',
      };
    });
};

// Jun ane navi events merge karva
const mergeItems = (
  previous: FestivalItem[],
  incoming: FestivalItem[],
): FestivalItem[] => {
  const map = new Map<string, FestivalItem>();
  [...previous, ...incoming].forEach(item => {
    const key = `${normalizeFestivalKey(item.title)}-${item.date}`;
    const existing = map.get(key);
    map.set(key, existing ? { ...existing, ...item } : item);
  });
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
};

export default function UpcomingScreen({ onBack, onPostPress }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const styles = useMemo(
    () => createStyles(colors, insets.top),
    [colors, insets.top],
  );

  const today = useMemo(() => startOfDay(new Date()), []);
  const todayKey = toDateKey(today);

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [tempDate, setTempDate] = useState<Date>(today);
  const [visibleMonth, setVisibleMonth] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );

  const [yearPickerVisible, setYearPickerVisible] = useState(false);

  const [calendarVisible, setCalendarVisible] = useState(false);
  const [festivalItems, setFestivalItems] = useState<FestivalItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [calendarError, setCalendarError] = useState('');
  const festivalArtworkRef = useRef(new Map<string, string>());

  // Use matching festival templates only as artwork for calendar events.
  useEffect(() => {
    let mounted = true;
    fetchUpcomingFestivalTemplates(730, 'en')
      .then(groups => {
        if (!mounted || !Array.isArray(groups)) return;
        const artwork = new Map<string, string>();
        groups.forEach(group => {
          const festivalKey = normalizeFestivalKey(
            group.name,
            group.festivalKey,
          );
          const uri = getFestivalArtworkUri(group.name, group.templates);
          if (festivalKey && group.date && uri) {
            artwork.set(`${festivalKey}-${group.date}`, uri);
          }
        });
        festivalArtworkRef.current = artwork;
        setFestivalItems(previous =>
          previous.map(item => ({
            ...item,
            uri:
              artwork.get(`${normalizeFestivalKey(item.title)}-${item.date}`) ||
              item.uri,
          })),
        );
      })
      .catch(err => {
        console.warn(
          '[UpcomingPosts] fetchUpcomingFestivalTemplates error:',
          err,
        );
      });

    return () => {
      mounted = false;
    };
  }, []);

  const loadedYearsRef = useRef<Set<number>>(new Set());
  const yearScrollRef = useRef<ScrollViewRef>(null);

  const fetchYear = useCallback(async (year: number) => {
    if (loadedYearsRef.current.has(year)) {
      return;
    }
    loadedYearsRef.current.add(year);

    try {
      setLoading(true);
      setCalendarError('');

      const response = await API.get(`/api/calendar/year/${year}`);
      const formatted = normalizeEvents(response.data).map(item => ({
        ...item,
        uri:
          festivalArtworkRef.current.get(
            `${normalizeFestivalKey(item.title)}-${item.date}`,
          ) || item.uri,
      }));

      setFestivalItems(previous => mergeItems(previous, formatted));
    } catch (error: any) {
      loadedYearsRef.current.delete(year);

      console.log(
        'Calendar fetch error:',
        error?.response?.data || error?.message || error,
      );

      setCalendarError(
        error?.response?.data?.message ||
          'Unable to load calendar events. Check your internet connection and backend server.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const currentYear = new Date().getFullYear();
    fetchYear(currentYear);
    fetchYear(currentYear + 1);
  }, [fetchYear]);

  const visibleYear = visibleMonth.getFullYear();
  useEffect(() => {
    fetchYear(visibleYear);
  }, [visibleYear, fetchYear]);

  const eventDateKeys = useMemo(
    () => new Set(festivalItems.map(item => item.date)),
    [festivalItems],
  );

  const filteredItems = useMemo(() => {
    if (selectedDate) {
      const key = toDateKey(selectedDate);
      return festivalItems.filter(item => item.date === key);
    }
    return festivalItems.filter(item => item.date >= todayKey);
  }, [selectedDate, festivalItems, todayKey]);

  const calendarDays = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const numberOfDays = new Date(year, month + 1, 0).getDate();

    const days: Array<number | null> = [];

    for (let i = 0; i < firstWeekday; i++) {
      days.push(null);
    }

    for (let day = 1; day <= numberOfDays; day++) {
      days.push(day);
    }

    while (days.length % 7 !== 0) {
      days.push(null);
    }

    return days;
  }, [visibleMonth]);

  // Year dropdown na options (1989 thi 2050)
  const yearOptions = useMemo(() => {
    const list: number[] = [];
    for (let y = YEAR_START; y <= YEAR_END; y++) {
      list.push(y);
    }
    return list;
  }, []);

  const openCalendar = () => {
    const base = selectedDate || today;
    setTempDate(base);
    setVisibleMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setYearPickerVisible(false);
    setCalendarVisible(true);
  };

  const changeMonth = (amount: number) => {
    setVisibleMonth(
      previous =>
        new Date(previous.getFullYear(), previous.getMonth() + amount, 1),
    );
  };

  const pickYear = (year: number) => {
    setVisibleMonth(prev => {
      const next = new Date(year, prev.getMonth(), 1);

      setTempDate(current => {
        const lastDay = new Date(year, current.getMonth() + 1, 0).getDate();
        const day = Math.min(current.getDate(), lastDay);
        return new Date(year, current.getMonth(), day);
      });

      return next;
    });

    setYearPickerVisible(false);
  };

  const openYearPicker = () => {
    setYearPickerVisible(true);
    setTimeout(() => {
      const index = yearOptions.indexOf(visibleMonth.getFullYear());
      if (index >= 0 && yearScrollRef.current) {
        yearScrollRef.current.scrollTo({
          y: Math.max(0, index * 44 - 88),
          animated: false,
        });
      }
    }, 100);
  };

  const pickDay = (day: number) => {
    setTempDate(
      new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day),
    );
  };

  const confirmDate = () => {
    setSelectedDate(startOfDay(tempDate));
    setCalendarVisible(false);
    setYearPickerVisible(false);
  };

  const cancelDate = () => {
    setCalendarVisible(false);
    setYearPickerVisible(false);
  };

  const clearFilter = () => {
    setSelectedDate(null);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Icon name="chevron-back" size={23} color={colors.text} />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={styles.title}>Upcoming Posts</Text>
          <Text style={styles.headerSubtitle}>Plan your content calendar</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.dateCard}>
          <View style={styles.dateHeading}>
            <View style={styles.calendarIcon}>
              <Icon name="calendar-outline" size={24} color={PURPLE} />
            </View>

            <View style={styles.dateHeadingText}>
              <Text style={styles.dateLabel}>
                {selectedDate
                  ? toDateKey(selectedDate) === todayKey
                    ? 'Today (Filtered)'
                    : 'Selected date'
                  : 'Showing All Upcoming'}
              </Text>

              <Text style={styles.dateValue}>
                {selectedDate ? formatLabel(selectedDate) : 'All Future Events'}
              </Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={openCalendar}
              accessibilityRole="button"
              accessibilityLabel="Choose date"
              style={({ pressed }) => [
                styles.pickerButton,
                pressed && styles.pressed,
              ]}
            >
              <Icon name="calendar-outline" size={19} color={PURPLE} />
              <Text style={styles.pickerButtonText}>
                {selectedDate ? 'Change Date' : 'Filter by Date'}
              </Text>
              <Icon name="chevron-forward" size={19} color={PURPLE} />
            </Pressable>

            {selectedDate && (
              <Pressable
                onPress={clearFilter}
                accessibilityRole="button"
                accessibilityLabel="Clear date filter"
                style={({ pressed }) => [
                  styles.clearButton,
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="close" size={18} color="#FFFFFF" />
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>
            {selectedDate
              ? toDateKey(selectedDate) === todayKey
                ? "Today's Events"
                : `Events on ${selectedDate.getDate()} ${MONTHS[
                    selectedDate.getMonth()
                  ].slice(0, 3)} ${selectedDate.getFullYear()}`
              : 'All Upcoming Festivals & Posts'}
          </Text>
        </View>

        {loading && festivalItems.length === 0 ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="small" color={PURPLE} />
            <Text style={styles.loaderText}>Loading events...</Text>
          </View>
        ) : filteredItems.length > 0 ? (
          <View style={styles.grid}>
            {filteredItems.map(item => (
              <Pressable
                key={item.id + '-' + item.date}
                onPress={() => onPostPress(item.title)}
                accessibilityRole="button"
                accessibilityLabel={'Create post: ' + item.title}
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.imageWrap}>
                  <Image
                    source={{ uri: item.uri }}
                    style={styles.image}
                    resizeMode="cover"
                  />

                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {formatBadge(item.date)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.cardTitle} numberOfLines={2}>
                  {item.title}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : (
          !calendarError && (
            <Text style={styles.noEventsText}>
              {selectedDate
                ? 'No festivals or events on this date.'
                : 'No upcoming events found.'}
            </Text>
          )
        )}

        {calendarError ? (
          <Text style={styles.errorText}>{calendarError}</Text>
        ) : null}
      </ScrollView>

      <Modal
        visible={calendarVisible}
        transparent
        animationType="fade"
        onRequestClose={cancelDate}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerCard}>
            <View style={styles.pickerHeader}>
              <Pressable
                onPress={openYearPicker}
                accessibilityRole="button"
                accessibilityLabel="Select year"
                hitSlop={8}
                style={styles.yearButton}
              >
                <Text style={styles.pickerYear}>
                  {visibleMonth.getFullYear()}
                </Text>
                <Icon name="chevron-down" size={14} color="#E9D5FF" />
              </Pressable>

              <Text style={styles.pickerDate}>
                {WEEKDAYS[tempDate.getDay()]}, {tempDate.getDate()}{' '}
                {MONTHS[tempDate.getMonth()].slice(0, 3)}
              </Text>
            </View>

            <View style={styles.pickerBody}>
              <View style={styles.monthHeader}>
                <Pressable
                  onPress={() => changeMonth(-1)}
                  style={styles.monthArrow}
                  accessibilityRole="button"
                  accessibilityLabel="Previous month"
                >
                  <Icon name="chevron-back" size={20} color={colors.text} />
                </Pressable>

                <Text style={styles.monthTitle}>
                  {MONTHS[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}
                </Text>

                <Pressable
                  onPress={() => changeMonth(1)}
                  style={styles.monthArrow}
                  accessibilityRole="button"
                  accessibilityLabel="Next month"
                >
                  <Icon name="chevron-forward" size={20} color={colors.text} />
                </Pressable>
              </View>

              <View style={styles.calendarGrid}>
                {WEEKDAYS.map(day => (
                  <View key={day} style={styles.weekdayCell}>
                    <Text style={styles.weekdayText}>{day.charAt(0)}</Text>
                  </View>
                ))}

                {calendarDays.map((day, index) => {
                  if (day === null) {
                    return (
                      <View key={'empty-' + index} style={styles.dayCell} />
                    );
                  }

                  const dayDate = new Date(
                    visibleMonth.getFullYear(),
                    visibleMonth.getMonth(),
                    day,
                  );
                  const dayKey = toDateKey(dayDate);
                  const isSelected = dayKey === toDateKey(tempDate);
                  const isToday = dayKey === todayKey;
                  const hasEvent = eventDateKeys.has(dayKey);

                  return (
                    <Pressable
                      key={'calendar-day-' + index}
                      onPress={() => pickDay(day)}
                      style={styles.dayCell}
                      accessibilityRole="button"
                    >
                      <View
                        style={[
                          styles.dayCircle,
                          isSelected && styles.selectedDayCircle,
                          isToday && !isSelected && styles.todayCircle,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            isSelected && styles.selectedDayText,
                          ]}
                        >
                          {day}
                        </Text>
                      </View>

                      {hasEvent && (
                        <View
                          style={[
                            styles.eventDot,
                            isSelected && styles.selectedEventDot,
                          ]}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={styles.legendDot} />
                  <Text style={styles.legendText}>Events</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={styles.todayLegendDot} />
                  <Text style={styles.legendText}>Today</Text>
                </View>
              </View>
            </View>

            <View style={styles.pickerFooter}>
              <Pressable
                onPress={cancelDate}
                style={styles.pickerActionBtn}
                accessibilityRole="button"
              >
                <Text style={styles.pickerActionText}>CANCEL</Text>
              </Pressable>

              <Pressable
                onPress={confirmDate}
                style={styles.pickerActionBtn}
                accessibilityRole="button"
              >
                <Text style={styles.pickerActionText}>OK</Text>
              </Pressable>
            </View>

            {yearPickerVisible && (
              <View style={styles.yearDropdownOverlay}>
                <Pressable
                  style={StyleSheet.absoluteFill}
                  onPress={() => setYearPickerVisible(false)}
                />
                <View style={styles.yearDropdownCard}>
                  <ScrollView
                    ref={yearScrollRef}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.yearListContent}
                  >
                    {yearOptions.map(year => {
                      const isSelected = year === visibleMonth.getFullYear();
                      return (
                        <Pressable
                          key={'year-' + year}
                          onPress={() => pickYear(year)}
                          style={({ pressed }) => [
                            styles.yearListItem,
                            isSelected && styles.yearListItemSelected,
                            pressed && styles.yearListItemPressed,
                          ]}
                        >
                          <View style={styles.yearListCheckWrap}>
                            {isSelected && (
                              <Icon
                                name="checkmark"
                                size={20}
                                color={colors.text}
                              />
                            )}
                          </View>
                          <Text
                            style={[
                              styles.yearListText,
                              isSelected && styles.yearListTextSelected,
                            ]}
                          >
                            {year}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function createStyles(c: ThemeColors, topInset: number) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.screen,
      paddingTop: topInset + 12,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 20,
      marginBottom: 22,
    },
    backBtn: {
      width: 42,
      height: 42,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.iconBg,
    },
    headerText: {
      flex: 1,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: c.text,
    },
    headerSubtitle: {
      marginTop: 3,
      fontSize: 12,
      color: c.subText,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 40,
    },
    pressed: {
      opacity: 0.75,
    },
    dateCard: {
      padding: 18,
      borderRadius: 19,
      backgroundColor: PURPLE_SOFT,
    },
    dateHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 15,
    },
    calendarIcon: {
      width: 47,
      height: 47,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FFFFFF',
    },
    dateHeadingText: {
      flex: 1,
    },
    dateLabel: {
      fontSize: 12,
      color: c.subText,
    },
    dateValue: {
      marginTop: 5,
      fontSize: 19,
      fontWeight: '800',
      color: PURPLE_DARK,
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    pickerButton: {
      flex: 1,
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: '#FFFFFF',
    },
    pickerButtonText: {
      flex: 1,
      fontSize: 14,
      fontWeight: '700',
      color: PURPLE_DARK,
    },
    clearButton: {
      width: 48,
      height: 48,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: PURPLE,
    },
    sectionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 27,
      marginBottom: 15,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: c.text,
    },
    loaderBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 20,
      gap: 10,
    },
    loaderText: {
      fontSize: 13,
      color: c.subText,
    },
    noEventsText: {
      fontSize: 14,
      color: c.subText,
      textAlign: 'center',
      marginTop: 20,
    },
    errorText: {
      fontSize: 13,
      color: '#DC2626',
      textAlign: 'center',
      marginTop: 10,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
    },
    card: {
      width: CARD_WIDTH,
      marginBottom: GRID_GAP + 4,
    },
    imageWrap: {
      width: CARD_WIDTH,
      height: CARD_WIDTH * 0.95,
      borderRadius: 13,
      overflow: 'hidden',
      backgroundColor: c.iconBg,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    badge: {
      position: 'absolute',
      top: 8,
      right: 8,
      borderRadius: 5,
      paddingHorizontal: 6,
      paddingVertical: 4,
      backgroundColor: BADGE_BLUE,
    },
    badgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    cardTitle: {
      marginTop: 8,
      fontSize: 12,
      fontWeight: '600',
      color: c.text,
      textAlign: 'center',
      lineHeight: 17,
    },

    modalOverlay: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    pickerCard: {
      width: '100%',
      maxWidth: 330,
      borderRadius: 8,
      backgroundColor: c.screen,
      position: 'relative',
    },
    pickerHeader: {
      backgroundColor: PURPLE,
      paddingHorizontal: 24,
      paddingTop: 22,
      paddingBottom: 18,
      borderTopLeftRadius: 8,
      borderTopRightRadius: 8,
    },

    yearButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      alignSelf: 'flex-start',
    },
    pickerYear: {
      fontSize: 14,
      color: '#E9D5FF',
    },
    pickerDate: {
      marginTop: 6,
      fontSize: 30,
      fontWeight: '600',
      color: '#FFFFFF',
    },

    pickerBody: {
      paddingHorizontal: 12,
      paddingTop: 12,
      paddingBottom: 4,
    },
    monthHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    monthArrow: {
      width: 36,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 18,
    },
    monthTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: c.text,
    },
    calendarGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    weekdayCell: {
      width: '14.2857%',
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
    weekdayText: {
      fontSize: 12,
      color: c.subText,
    },
    dayCell: {
      width: '14.2857%',
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    selectedDayCircle: {
      backgroundColor: PURPLE,
      borderRadius: 18, // Circle mate
    },
    todayCircle: {
      borderWidth: 1,
      borderColor: PURPLE,
      borderRadius: 18, // Perfect Circle mate
    },
    dayText: {
      fontSize: 13,
      color: c.text,
    },
    selectedDayText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    eventDot: {
      position: 'absolute',
      bottom: 4,
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: PURPLE,
    },
    selectedEventDot: {
      backgroundColor: '#FFFFFF',
    },
    legendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 17,
      marginTop: 10,
      marginBottom: 6,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    legendDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: PURPLE,
    },
    todayLegendDot: {
      width: 9,
      height: 9,
      borderRadius: 5,
      borderWidth: 1,
      borderColor: PURPLE,
    },
    legendText: {
      fontSize: 11,
      color: c.subText,
    },
    pickerFooter: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 4,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderBottomLeftRadius: 8,
      borderBottomRightRadius: 8,
    },
    pickerActionBtn: {
      paddingVertical: 10,
      paddingHorizontal: 12,
    },
    pickerActionText: {
      fontSize: 13,
      fontWeight: '700',
      color: PURPLE,
      letterSpacing: 0.5,
    },

    yearDropdownOverlay: {
      ...StyleSheet.absoluteFill,
      zIndex: 10,
    },
    yearDropdownCard: {
      position: 'absolute',
      top: 48,
      left: 16,
      width: 120,
      maxHeight: 260,
      backgroundColor: '#FFFFFF',
      borderRadius: 6,
      elevation: 8,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 6,
      overflow: 'hidden',
    },
    yearListContent: {
      paddingVertical: 4,
    },
    yearListItem: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 44,
      paddingRight: 12,
    },
    yearListItemSelected: {
      backgroundColor: '#EBF3FD',
    },
    yearListItemPressed: {
      backgroundColor: '#F0F0F0',
    },
    yearListCheckWrap: {
      width: 32,
      alignItems: 'center',
      justifyContent: 'center',
    },
    yearListText: {
      fontSize: 16,
      color: '#333333',
    },
    yearListTextSelected: {
      fontWeight: '600',
      color: '#1E1E1E',
    },
  });
}
