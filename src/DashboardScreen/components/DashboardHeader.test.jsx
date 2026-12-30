/* eslint-env jest */
import React from "react";

import { act, render } from "@testing-library/react-native";

import DashboardHeader from "./DashboardHeader";

let mockAuthState = { status: "signedOut", user: null };
let mockNow = new Date(2026, 7, 13, 9, 0, 0).getTime();

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock("react-redux", () => ({
  useSelector: (selector) => selector({ auth: mockAuthState }),
}));

jest.mock("react-native-svg", () => {
  const { View } = require("react-native");
  const Stub = () => null;
  return { __esModule: true, default: View, Line: Stub };
});

jest.mock("@theme/lineHeight", () => ({
  androidLineHeight: (n) => n,
}));

jest.mock("@common/dateLocale", () => ({
  formatWeekdayLong: () => "Thursday",
  formatDayMonth: () => "August 13, 2026",
}));

jest.mock("@common/icons", () => ({
  CloseIcon: () => null,
  PersonIcon: () => null,
}));

jest.mock("@common", () => {
  const ReactModule = require("react");
  const { Text } = require("react-native");
  return {
    STRINGS: {
      GREETING_MORNING: "Good morning",
      GREETING_AFTERNOON: "Good afternoon",
      GREETING_EVENING: "Good evening",
      CLOSE: "Close",
      ACCOUNT: "Account",
      SIGN_IN: "Sign In",
      getLanguage: () => "en-US",
    },
    CustomText: ({ children }) => ReactModule.createElement(Text, null, children),
  };
});

jest.mock("../../services/dashboard", () => ({
  getNanakshahiDate: () => ({ label: "30 Sawan 558" }),
  fetchNanakshahiDate: () => Promise.resolve(null),
}));

jest.mock("../../services/dashboard/syncStatus", () => ({
  useSyncStatus: () => ({}),
  formatSyncLine: () => null,
}));

jest.mock("../../services/dashboard/useNowTick", () => ({
  useNowTick: () => mockNow,
}));

jest.mock("./dashboardTheme", () => () => ({
  mutedText: "#666",
  theme: {
    typography: {
      fonts: {
        gurbaniHeavy: "GurbaniAkharHeavy",
        balooPaajiSemiBold: "BalooPaajiSemiBold",
      },
    },
  },
  c: {
    backgroundAlt: "#f6f7f9",
    textBrand: "#113979",
    headerFg: "#113979",
  },
  layout: {
    header: { closeIconSize: 22 },
  },
  palette: {
    brandText: "#113979",
    subtleText: "#4f6389",
    headerPill: "#e8eef8",
  },
}));

const flush = () => act(() => Promise.resolve());

describe("DashboardHeader", () => {
  beforeEach(() => {
    mockAuthState = { status: "signedOut", user: null };
    mockNow = new Date(2026, 7, 13, 9, 0, 0).getTime();
  });

  it("shows morning greeting without a name when signed out", async () => {
    const { getByText } = render(<DashboardHeader />);
    await flush();

    expect(getByText("Good morning")).toBeTruthy();
    expect(getByText("Thursday · August 13, 2026 · 30 Sawan 558")).toBeTruthy();
  });

  it("greets the signed-in user by first name", async () => {
    mockAuthState = {
      status: "signedIn",
      user: { firstname: "Simran", lastname: "Kaur", email: "simran@example.com" },
    };
    mockNow = new Date(2026, 7, 13, 14, 30, 0).getTime();

    const { getByText } = render(<DashboardHeader />);
    await flush();

    expect(getByText("Good afternoon, Simran")).toBeTruthy();
    expect(getByText("S")).toBeTruthy();
  });

  it("shows evening greeting and falls back to lastname when firstname is empty", async () => {
    mockAuthState = {
      status: "signedIn",
      user: { firstname: "   ", lastname: "Singh", email: "singh@example.com" },
    };
    mockNow = new Date(2026, 7, 13, 20, 0, 0).getTime();

    const { getByText } = render(<DashboardHeader />);
    await flush();

    expect(getByText("Good evening, Singh")).toBeTruthy();
  });

  it("does not expose email in the greeting when names are missing", async () => {
    mockAuthState = {
      status: "signedIn",
      user: { firstname: "", lastname: "", email: "only@example.com" },
    };

    const { getByText, queryByText } = render(<DashboardHeader />);
    await flush();

    expect(getByText("Good morning")).toBeTruthy();
    expect(queryByText(/only@example\.com/)).toBeNull();
  });
});
