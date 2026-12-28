/* global BigInt */
import RNFS from "react-native-fs";
import { rowMarks } from "./autopilotText";
import { Infer } from "./engine/infer";
import pace from "./engine/pace";
import VOCAB from "./engine/vocab";
import { modelReady } from "./useAutopilot";

jest.mock("react-native-fs", () => ({
  CachesDirectoryPath: "/files",
  DocumentDirectoryPath: "/files",
  exists: jest.fn(),
  stat: jest.fn(),
  readDir: jest.fn(),
  unlink: jest.fn(() => Promise.resolve()),
}));
jest.mock("@common", () => ({ logError: jest.fn(), constant: {} }));
jest.mock("@sayem314/react-native-keep-awake", () => ({}));
jest.mock("../database/connect", () => jest.fn());

const MODEL = "autopilot-zipformer-v1-stream.int8.onnx";
const onPhone = (sizes) => {
  RNFS.exists.mockImplementation(async (p) => p.slice("/files/".length) in sizes);
  RNFS.stat.mockImplementation(async (p) => ({
    size: sizes[p.slice("/files/".length)],
  }));
  RNFS.readDir.mockResolvedValue(
    Object.keys(sizes).map((name) => ({ name, path: `/files/${name}` }))
  );
};
const removed = () => RNFS.unlink.mock.calls.map(([p]) => p).sort();

describe("the model file", () => {
  beforeEach(() => RNFS.unlink.mockClear());

  it("is kept when it is complete", async () => {
    onPhone({ [MODEL]: 70623989 });
    expect(await modelReady()).toBe(true);
    expect(removed()).toEqual([]);
  });

  it("is not ready with an earlier model on the phone, which is removed with partial files", async () => {
    onPhone({
      "autopilot-model.int8.onnx": 184311219,
      "autopilot-model.int8.onnx.1700000000000.part": 5,
      [`${MODEL}.1700000000001.part`]: 7,
      "autopilot-test.wav": 9,
      "gutka.db": 11,
    });
    expect(await modelReady()).toBe(false);
    expect(removed()).toEqual([
      "/files/autopilot-model.int8.onnx",
      "/files/autopilot-model.int8.onnx.1700000000000.part",
      `/files/${MODEL}.1700000000001.part`,
    ]);
  });

  it("is removed when it is not the whole model", async () => {
    onPhone({ [MODEL]: 1000 });
    expect(await modelReady()).toBe(false);
    expect(removed()).toEqual([`/files/${MODEL}`]);
  });
});

describe("the speech model's shim", () => {
  const C = VOCAB.length;
  // A stand-in session: hears letter 5 in row 0 of each piece, and counts the pieces in its state.
  const fakeSession = () => ({
    inputMetadata: [
      { name: "x", type: "float32", shape: ["N", 77, 80] },
      { name: "processed_lens", type: "int64", shape: ["N"] },
    ],
    release: jest.fn(),
    run: jest.fn(async (feeds, fetches) => {
      const data = new Float32Array(16 * C).fill(-20);
      for (let r = 0; r < 16; r += 1) data[r * C + (r === 0 ? 5 : 0)] = 0;
      return {
        ctc_log_probs: { data, dims: [1, 16, C] },
        ...(fetches.length > 1 && {
          new_processed_lens: {
            data: [feeds.processed_lens.data[0] + BigInt(1)],
          },
        }),
      };
    }),
  });
  const ort = {
    Tensor: class {
      constructor(type, data, dims) {
        Object.assign(this, { type, data, dims });
      }
    },
  };

  it("hears each piece once, hands its state on, and looks at the newest piece early", async () => {
    const sess = fakeSession();
    const infer = new Infer(sess, ort);
    const chunk = () => new Float32Array(2048).fill(0.01);
    let out;
    /* eslint-disable no-await-in-loop */
    for (let k = 0; k < 16; k += 1) {
      const pcm = chunk();
      infer.hear(pcm, pcm);
      if (k % 2) out = await infer.emissions(new Float32Array(Math.min(4 * 16000, (k + 1) * 2048)));
    }
    /* eslint-enable no-await-in-loop */
    const finished = sess.run.mock.calls.filter(([, fetches]) => fetches.length > 1);
    expect(finished.map(([feeds]) => Number(feeds.processed_lens.data[0]))).toEqual([0, 1]);
    expect(sess.run.mock.calls.length).toBeGreaterThan(finished.length);
    // Heard letters, written with the model's own list: one at each piece, the third one early.
    expect(infer.decode(infer.greedy(out))).toBe(VOCAB[5].repeat(3));
  });

  it("listens less often on a slower phone", () => {
    const settle = (ms) => {
      for (let i = 0; i < 60; i += 1) pace.notePass(ms);
      return pace.hopS("bani", 0.25);
    };
    expect(settle(40)).toBe(0.25);
    expect(settle(130)).toBe(0.5);
    expect(settle(200)).toBe(1);
    expect(settle(40)).toBe(0.25);
  });
});

describe("the marks on the page", () => {
  const line = (verseId, seq, text) => ({ verseId, seq, text });

  it("pair each row with the one read after it: headings count, ornaments do not", () => {
    // Placeholder letters, not Gurbani.
    const lines = [line(11, 1, "ਕ"), line(12, 2, "❁"), line(13, 3, "ਖ"), line(14, 4, "ਗ")];
    expect(rowMarks(lines)).toEqual({
      11: { seq: 1, next: 3 },
      12: { seq: 2, next: 3 },
      13: { seq: 3, next: 4 },
      14: { seq: 4, next: null },
    });
  });
});
