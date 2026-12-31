/* eslint-env jest */
import { setTextAlignment } from "./actions";
import * as actionTypes from "./actions/actionTypes";
import constant from "./constant";
import rootReducer from "./reducer";

jest.mock("./firebase/analytics", () => ({
  trackSettingEvent: jest.fn(),
  trackBaniArtistDefault: jest.fn(),
}));

describe("textAlignment reducer", () => {
  it("defaults to LEFT", () => {
    const state = rootReducer(undefined, { type: "@@INIT" });
    expect(state.textAlignment).toBe(constant.LEFT);
  });

  it("updates to CENTER and RIGHT", () => {
    let state = rootReducer(undefined, { type: "@@INIT" });
    state = rootReducer(state, setTextAlignment("CENTER"));
    expect(state.textAlignment).toBe("CENTER");
    state = rootReducer(state, setTextAlignment("RIGHT"));
    expect(state.textAlignment).toBe("RIGHT");
  });

  it("falls back to LEFT for invalid or missing payloads", () => {
    let state = rootReducer(undefined, { type: "@@INIT" });
    state = rootReducer(state, setTextAlignment("INVALID"));
    expect(state.textAlignment).toBe("LEFT");
    state = rootReducer(state, { type: actionTypes.SET_TEXT_ALIGNMENT });
    expect(state.textAlignment).toBe("LEFT");
  });

  it("rehydrates a legacy persisted state without textAlignment", () => {
    const legacy = rootReducer({ fontSize: "SMALL" }, { type: "@@redux/INIT" });
    expect(legacy.textAlignment).toBe("LEFT");
  });
});
