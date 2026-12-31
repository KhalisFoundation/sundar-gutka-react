/* eslint-env jest */
import React from "react";

import { fireEvent, render, screen } from "@testing-library/react-native";

import TextAlignment from "./textAlignment";

const mockDispatch = jest.fn();

jest.mock("react-redux", () => ({
  useSelector: (selector) => selector({ textAlignment: "LEFT" }),
  useDispatch: () => mockDispatch,
}));

jest.mock("@common", () => ({
  STRINGS: {
    text_alignment: "Text Alignment",
    left: "Left",
    center: "Center",
    right: "Right",
  },
  constant: {
    LEFT: "LEFT",
  },
}));

jest.mock("@common/actions", () => ({
  setTextAlignment: (value) => ({ type: "SET_TEXT_ALIGNMENT", value }),
}));

jest.mock("./comon", () => {
  const React2 = require("react");
  const { Pressable, Text, View } = require("react-native");

  const ListItemComponent = ({ title, value, actionConstant }) => (
    <View>
      <Text>{title}</Text>
      <Text>{actionConstant.find((item) => item.key === value)?.title}</Text>
    </View>
  );

  const BottomSheetComponent = ({ actionConstant, action }) => (
    <View>
      {actionConstant.map((item) =>
        React2.createElement(
          Pressable,
          {
            key: item.key,
            testID: `alignment-${item.key}`,
            onPress: () => mockDispatch(action(item.key)),
          },
          React2.createElement(Text, null, item.title)
        )
      )}
    </View>
  );

  return { ListItemComponent, BottomSheetComponent };
});

beforeEach(() => mockDispatch.mockClear());

describe("TextAlignment Settings component", () => {
  it("renders the current label", () => {
    render(<TextAlignment />);
    expect(screen.getByText("Text Alignment")).toBeTruthy();
    expect(screen.getAllByText("Left").length).toBeGreaterThan(0);
  });

  it("dispatches CENTER when selected", () => {
    render(<TextAlignment />);
    fireEvent.press(screen.getByTestId("alignment-CENTER"));
    expect(mockDispatch).toHaveBeenCalledWith({
      type: "SET_TEXT_ALIGNMENT",
      value: "CENTER",
    });
  });
});
