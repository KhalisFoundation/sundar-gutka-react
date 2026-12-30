import React, { useCallback, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { androidLineHeight } from "@theme/lineHeight";
import PropTypes from "prop-types";
import { gurmukhiToDevanagari } from "@common/gurmukhiToDevanagari";
import { CustomText, STRINGS } from "@common";
import {
  getWordOfDay,
  getUpcomingEvents,
  isBundledWord,
  isBundledEvent,
} from "../../services/dashboard";
import DashboardCard, { CARD_SHADOW_BLEED } from "./DashboardCard";
import useDashboardTheme from "./dashboardTheme";
import SectionError from "./SectionError";
import SectionLabel from "./SectionLabel";
import SkeletonBlock from "./SkeletonBlock";
import useAsyncSection from "./useAsyncSection";
import useRefetchOnReconnect from "./useRefetchOnReconnect";

// Show the next several upcoming Gurpurabs/events in the horizontal carousel
// rather than rendering the entire yearly list at once.
const UPCOMING_LIMIT = 8;

const styles = StyleSheet.create({
  wordWrap: { paddingHorizontal: 20, marginBottom: 14 },
  wordCard: { padding: 18 },
  eventsScroll: { marginTop: -CARD_SHADOW_BLEED, marginBottom: -CARD_SHADOW_BLEED + 4 },
  eventsRow: {
    paddingHorizontal: 20,
    gap: 12,
    paddingTop: CARD_SHADOW_BLEED,
    paddingBottom: CARD_SHADOW_BLEED,
  },
  eventCard: { minWidth: 168, maxWidth: 215, padding: 16 },
  errorWrap: { paddingHorizontal: 20 },
  cardTag: { fontSize: 10, fontWeight: "600", letterSpacing: 0.8, marginBottom: 6 },
  word: { fontSize: 22, lineHeight: androidLineHeight(28) },
  bigNum: { fontSize: 20, lineHeight: androidLineHeight(24) },
  translit: { fontSize: 12, marginTop: 2 },
  meaning: { fontSize: 12, marginTop: 6, lineHeight: androidLineHeight(16) },
  eventName: { fontSize: 12, fontWeight: "600", marginTop: 6, lineHeight: androidLineHeight(16) },
  skeletonInner: { gap: 8, marginTop: 4 },
  lineSkeletonWide: { width: "70%", height: 20 },
  lineSkeletonNarrow: { width: "50%", height: 14 },
  lineSkeletonBlock: { width: "100%", height: 30 },
});

const daysAwayLabel = (daysAway) => (daysAway === 1 ? STRINGS.DAY_AWAY : STRINGS.DAYS_AWAY);

const Discover = ({ refreshKey = 0 }) => {
  const { accentBlue, gold, theme, c } = useDashboardTheme();
  // Thick (bolder) Gurbani weight so the featured word carries the same visual
  // prominence a fontWeight override would have given a Latin font — already
  // the boldest Gurbani variant registered, so no further bolding is applied.
  const gurbaniFont = theme.typography.fonts.gurbaniThick;
  const numFont = theme.typography.fonts.balooPaajiSemiBold;
  // Hero values (featured word + days-away count) match the "This week" / month
  // title color exactly.
  const cardMainColor = c.textPrimary;
  const cardSecondaryColor = c.textSecondary;
  const upcomingNumColor = c.textPrimary;
  const [word, setWord] = useState(null);
  const [events, setEvents] = useState([]);

  // The word is ALWAYS shown in Gurmukhi, whatever the app language. It is a
  // Gurbani word — showing only its transliteration hides the thing being
  // taught, and the pairing with a second line is how the word is learnt.
  //
  // The second line is that word in the READER's own script: Devanagari under
  // Hindi (derived on the fly, since the feed carries only Gurmukhi + roman),
  // and the roman form everywhere else.
  const lang = STRINGS.getLanguage();
  const displayWord = word ? word.gurmukhi : "—";
  const secondLine = (() => {
    if (!word) return "";
    if (lang === "hi") return gurmukhiToDevanagari(word.gurmukhi);
    return word.transliteration ?? "";
  })();
  // Gurmukhi always, so always the Gurbani face.
  const wordFont = gurbaniFont;

  // Each subsection fetches (and can fail/retry) independently, so a broken
  // upcoming-events lookup never takes the word-of-day card down with it.
  const wordTask = useCallback(
    () => getWordOfDay().then(setWord),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refreshKey]
  );
  const wordSection = useAsyncSection(wordTask);

  // Cold-start only, deliberately NOT keyed on refreshKey — the upcoming-events
  // list changes at most daily (and has its own day-scoped cache besides), so
  // refetching on every Dashboard focus is unnecessary. Only refires if this
  // component actually unmounts and remounts (a real app cold start), not on
  // every tab switch back to Dashboard.
  const eventTask = useCallback(
    () => getUpcomingEvents().then((list) => setEvents((list ?? []).slice(0, UPCOMING_LIMIT))),
    []
  );
  const eventSection = useAsyncSection(eventTask);

  // Both services fall back to a bundled list when there is no internet, so a
  // device that was offline at mount would otherwise keep showing that fallback
  // for the whole session — Upcoming especially, since it never refetches on
  // focus. Data that came from the API or the day-scoped cache is real and is
  // left alone, so a reconnect costs nothing in the normal case.
  useRefetchOnReconnect(isBundledWord(word), wordSection.retry);
  useRefetchOnReconnect(events.length > 0 && isBundledEvent(events[0]), eventSection.retry);

  return (
    <View>
      <SectionLabel title={STRINGS.DISCOVER} />

      {/* Word of the Day */}
      <View style={styles.wordWrap}>
        <DashboardCard style={styles.wordCard}>
          <CustomText style={[styles.cardTag, { color: gold }]}>
            {STRINGS.WORD_OF_DAY.toUpperCase()}
          </CustomText>
          {wordSection.loading ? (
            <View style={styles.skeletonInner}>
              <SkeletonBlock style={styles.lineSkeletonWide} />
              <SkeletonBlock style={styles.lineSkeletonNarrow} />
              <SkeletonBlock style={styles.lineSkeletonBlock} />
            </View>
          ) : null}
          {!wordSection.loading && wordSection.error ? (
            <SectionError compact onRetry={wordSection.retry} />
          ) : null}
          {!wordSection.loading && !wordSection.error ? (
            <>
              <CustomText
                style={[
                  styles.word,
                  {
                    color: cardMainColor,
                    fontFamily: wordFont,
                    // Faux-bold to match the streak count / practice numbers.
                    textShadowColor: cardMainColor,
                    textShadowOffset: { width: 0.5, height: 0 },
                    textShadowRadius: 0.4,
                  },
                ]}
                numberOfLines={1}
              >
                {displayWord}
              </CustomText>
              <CustomText
                style={[styles.translit, { color: cardSecondaryColor }]}
                numberOfLines={1}
              >
                {/* Devanagari under Hindi, roman elsewhere. The line above is
                    always Gurmukhi, so this is never a duplicate of it. */}
                {secondLine}
              </CustomText>
              <CustomText style={[styles.meaning, { color: cardSecondaryColor }]} numberOfLines={4}>
                {word?.meaning ?? ""}
              </CustomText>
            </>
          ) : null}
        </DashboardCard>
      </View>

      {/* Upcoming Events carousel */}
      {eventSection.loading ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.eventsScroll}
          contentContainerStyle={styles.eventsRow}
        >
          {[0, 1, 2].map((idx) => (
            <DashboardCard key={idx} style={styles.eventCard}>
              <CustomText style={[styles.cardTag, { color: accentBlue }]}>
                {STRINGS.UPCOMING.toUpperCase()}
              </CustomText>
              <View style={styles.skeletonInner}>
                <SkeletonBlock style={styles.lineSkeletonWide} />
                <SkeletonBlock style={styles.lineSkeletonNarrow} />
                <SkeletonBlock style={styles.lineSkeletonBlock} />
              </View>
            </DashboardCard>
          ))}
        </ScrollView>
      ) : null}

      {!eventSection.loading && eventSection.error ? (
        <View style={styles.errorWrap}>
          <DashboardCard style={styles.wordCard}>
            <CustomText style={[styles.cardTag, { color: accentBlue }]}>
              {STRINGS.UPCOMING.toUpperCase()}
            </CustomText>
            <SectionError compact onRetry={eventSection.retry} />
          </DashboardCard>
        </View>
      ) : null}

      {!eventSection.loading && !eventSection.error && events.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.eventsScroll}
          contentContainerStyle={styles.eventsRow}
        >
          {events.map((event) => (
            <DashboardCard
              key={`${event.name}-${event.subtitle}-${event.daysAway}`}
              style={styles.eventCard}
            >
              <CustomText style={[styles.cardTag, { color: accentBlue }]}>
                {STRINGS.UPCOMING.toUpperCase()}
              </CustomText>
              <CustomText
                style={[
                  styles.bigNum,
                  {
                    color: upcomingNumColor,
                    fontFamily: numFont,
                    // Faux-bold to match the streak count / practice numbers.
                    textShadowColor: upcomingNumColor,
                    textShadowOffset: { width: 0.5, height: 0 },
                    textShadowRadius: 0.4,
                  },
                ]}
              >
                {event.daysAway === 0 ? STRINGS.EVENT_TODAY : event.daysAway}
              </CustomText>
              {event.daysAway === 0 ? null : (
                <CustomText style={[styles.translit, { color: cardSecondaryColor }]}>
                  {daysAwayLabel(event.daysAway)}
                </CustomText>
              )}
              <CustomText
                style={[styles.eventName, { color: cardMainColor }]}
                numberOfLines={3}
                ellipsizeMode="tail"
              >
                {event.name}
              </CustomText>
              {event.subtitle ? (
                <CustomText
                  style={[styles.meaning, { color: cardSecondaryColor }]}
                  numberOfLines={1}
                >
                  {event.subtitle}
                </CustomText>
              ) : null}
            </DashboardCard>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
};

Discover.propTypes = { refreshKey: PropTypes.number };

export default Discover;
