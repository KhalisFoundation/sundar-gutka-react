import { act, renderHook } from "@testing-library/react-native";
import useAutopilotControl from "./useAutopilotControl";

let mockOnRow;
jest.mock("./useAutopilot", () => ({
  __esModule: true,
  default: (on, baniId, length, onRow) => {
    mockOnRow = onRow;
    return { status: "off", progress: 0 };
  },
  micAllowed: async () => true,
  modelReady: async () => true,
}));
jest.mock("react-native-device-info", () => ({ getTotalMemorySync: () => 4e9 }));
jest.mock("react-redux", () => ({ useSelector: () => "MEDIUM" }));
jest.mock("@common", () => ({ STRINGS: {} }));

describe("Autopilot's marks on the reader's page", () => {
  const post = jest.fn();
  const marks = { seq: 7, next: 8 };
  const reader = (over) => ({
    navigation: { addListener: () => () => {} },
    webViewRef: { current: { postMessage: (m) => post(JSON.parse(m)) } },
    baniId: 4,
    pageLoads: 1,
    ...over,
  });
  const start = async () => {
    const props = reader();
    const hook = renderHook((p) => useAutopilotControl(p), { initialProps: props });
    await act(() => hook.result.current.toggle());
    act(() => mockOnRow(marks));
    post.mockClear();
    return { ...hook, props };
  };

  it("are put back when the page loads again (paragraph mode, font size, theme)", async () => {
    const { rerender, props } = await start();
    rerender({ ...props, pageLoads: 2 });
    expect(post.mock.calls).toEqual([[{ autopilot: marks }]]);
  });

  it("go when Autopilot is switched off, and a later page load does not bring them back", async () => {
    const { result, rerender, props } = await start();
    await act(() => result.current.toggle());
    expect(post.mock.calls).toEqual([[{ autopilot: null }]]);
    rerender({ ...props, pageLoads: 2 });
    expect(post).toHaveBeenCalledTimes(1);
  });
});
