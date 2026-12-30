/* eslint-env jest */
import React from "react";

import { act, render } from "@testing-library/react-native";

import Discover from "./Discover";

const mockGetWordOfDay = jest.fn();
const mockGetUpcomingEvents = jest.fn();
const mockUseRefetchOnReconnect = jest.fn();
let mockLang = "en-US";

jest.mock("@theme/lineHeight", () => ({
  androidLineHeight: (n) => n,
}));

jest.mock("@common/gurmukhiToDevanagari", () => ({
  gurmukhiToDevanagari: (s) => `DEV(${s})`,
}));

jest.mock("@common", () => {
  const ReactModule = require("react");
  const { Text } = require("react-native");
  return {
    STRINGS: {
      DISCOVER: "Discover",
      WORD_OF_DAY: "Word of the Day",
      UPCOMING: "Upcoming",
      DAY_AWAY: "day away",
      DAYS_AWAY: "days away",
      EVENT_TODAY: "Today",
      getLanguage: () => mockLang,
    },
    CustomText: ({ children }) => ReactModule.createElement(Text, null, children),
    logMessage: jest.fn(),
    logNetworkError: jest.fn(),
  };
});

jest.mock("../../services/dashboard", () => ({
  getWordOfDay: (...args) => mockGetWordOfDay(...args),
  getUpcomingEvents: (...args) => mockGetUpcomingEvents(...args),
  isBundledWord: (w) => Boolean(w && w.bundled),
  isBundledEvent: (e) => Boolean(e && e.bundled),
}));

jest.mock("./DashboardCard", () => {
  const ReactModule = require("react");
  const { View } = require("react-native");
  const Card = ({ children }) => ReactModule.createElement(View, null, children);
  Card.CARD_SHADOW_BLEED = 32;
  return { __esModule: true, default: Card, CARD_SHADOW_BLEED: 32 };
});

jest.mock("./dashboardTheme", () => () => ({
  accentBlue: "#113979",
  gold: "#d49b35",
  theme: {
    typography: {
      fonts: {
        gurbaniThick: "GurbaniThick",
        balooPaajiSemiBold: "BalooPaajiSemiBold",
      },
    },
  },
  c: {
    textPrimary: "#111111",
    textSecondary: "#666666",
  },
}));

jest.mock("./SectionLabel", () => {
  const ReactModule = require("react");
  const { Text } = require("react-native");
  return ({ title }) => ReactModule.createElement(Text, null, title);
});

jest.mock("./SkeletonBlock", () => () => null);

jest.mock("./SectionError", () => {
  const ReactModule = require("react");
  const { Text } = require("react-native");
  return () => ReactModule.createElement(Text, null, "SECTION_ERROR");
});

jest.mock(
  "./useRefetchOnReconnect",
  () =>
    (...args) =>
      mockUseRefetchOnReconnect(...args)
);

const flush = () => act(() => Promise.resolve());

describe("Discover", () => {
  beforeEach(() => {
    mockLang = "en-US";
    mockGetWordOfDay.mockReset();
    mockGetUpcomingEvents.mockReset();
    mockUseRefetchOnReconnect.mockReset();
    mockGetWordOfDay.mockResolvedValue({
      gurmukhi: "ਨਦਰਿ",
      transliteration: "nadar",
      meaning: "The glance of grace.",
    });
  });

  it("renders multiple upcoming events (up to 8) alongside Word of the Day", async () => {
    const tenEvents = Array.from({ length: 10 }, (_, i) => ({
      name: `Event ${i + 1}`,
      subtitle: `${i + 1} Chet`,
      daysAway: i,
      bundled: false,
    }));
    mockGetUpcomingEvents.mockResolvedValue(tenEvents);

    const { getAllByText, getByText, queryByText } = render(<Discover />);
    await flush();
    await flush();

    expect(getByText("ਨਦਰਿ")).toBeTruthy();
    expect(getByText("nadar")).toBeTruthy();
    expect(getByText("Today")).toBeTruthy();
    expect(getByText("day away")).toBeTruthy();
    expect(getAllByText("days away")).toHaveLength(6);
    expect(getByText("Event 1")).toBeTruthy();
    expect(getByText("Event 8")).toBeTruthy();
    expect(queryByText("Event 9")).toBeNull();
    expect(queryByText("Event 10")).toBeNull();
  });

  it("derives Devanagari transliteration for Hindi without duplicating Gurmukhi", async () => {
    mockLang = "hi";
    mockGetUpcomingEvents.mockResolvedValue([
      { name: "Vaisakhi", subtitle: "01 Vaisakh", daysAway: 5, bundled: false },
    ]);

    const { getByText } = render(<Discover />);
    await flush();
    await flush();

    expect(getByText("ਨਦਰਿ")).toBeTruthy();
    expect(getByText("DEV(ਨਦਰਿ)")).toBeTruthy();
  });

  it("watches reconnect when events come from the bundled offline list", async () => {
    mockGetUpcomingEvents.mockResolvedValue([
      { name: "Offline Event", subtitle: "01 Chet", daysAway: 3, bundled: true },
    ]);

    render(<Discover />);
    await flush();
    await flush();

    expect(mockUseRefetchOnReconnect).toHaveBeenCalledWith(true, expect.any(Function));
  });

  it("shows SectionError for upcoming events without hiding Word of the Day", async () => {
    mockGetUpcomingEvents.mockRejectedValue(new Error("boom"));

    const { getByText } = render(<Discover />);
    await flush();
    await flush();

    expect(getByText("ਨਦਰਿ")).toBeTruthy();
    expect(getByText("SECTION_ERROR")).toBeTruthy();
  });
});
