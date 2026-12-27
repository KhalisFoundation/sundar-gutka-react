// Phone inference for Autopilot: the desktop engine's StreamInfer with onnxruntime-react-native in
// place of onnxruntime-node. The model (Zipformer v1, streaming) hears each piece of sound once and
// keeps its state; stream.js, the desktop file unchanged, makes the features, keeps the running output
// and answers "the last 4 s" for the follower.
const pace = require("./pace");
const { StreamHearing, sessionRunner } = require("./stream");
const VOCAB = require("./vocab");

const SR = 16000;
const BLANK = 0;
// The model pack's model.json "stream": 0.64 s a piece; the newest 3 rows wait for the sound after them.
const STREAM = { chunkFrames: 64, holdRows: 3 };

function resampleTo16k(pcm, inSr) {
  if (inSr !== SR) throw new Error("Autopilot records at 16 kHz");
  return pcm;
}

class Infer {
  constructor(sess, ort) {
    this.sess = sess;
    this.vocab = VOCAB;
    this.lastMs = 0; // wall ms of the last model pass
    this.hearing = new StreamHearing({
      ...sessionRunner(sess, ort),
      ...STREAM,
      onPass: (ms) => {
        this.lastMs = Math.round(ms);
        pace.notePass(ms);
      },
    });
  }

  static async create(modelPath) {
    const ort = require("onnxruntime-react-native"); // eslint-disable-line global-require
    // Android: two threads, for mid-range phones. iPhones keep up on one; a second would only use battery.
    const { Platform } = require("react-native"); // eslint-disable-line global-require
    const sess = await ort.InferenceSession.create(modelPath, {
      intraOpNumThreads: Platform.OS === "android" ? 2 : 1,
      interOpNumThreads: 1,
      enableCpuMemArena: false, // no pooled buffers kept between passes: far less memory held
      enableMemPattern: false,
    });
    return new Infer(sess, ort);
  }

  // Sound as it arrives (the follower calls this with every piece it gets).
  hear(pcm, samples16k) {
    this.hearing.hear(pcm, samples16k);
  }

  // The model's output for this window: { data, frames, C }.
  emissions(buf) {
    return this.hearing.window(buf);
  }

  release() {
    return this.sess.release();
  }

  // eslint-disable-next-line class-methods-use-this
  greedy({ data, frames, C }) {
    const ids = [];
    let prev = -1;
    for (let t = 0; t < frames; t += 1) {
      let best = 0;
      let bestv = -Infinity;
      const off = t * C;
      for (let c = 0; c < C; c += 1) {
        if (data[off + c] > bestv) {
          bestv = data[off + c];
          best = c;
        }
      }
      if (best !== prev && best !== BLANK) ids.push(best);
      prev = best;
    }
    return ids;
  }

  decode(ids) {
    const s = ids.map((id) => this.vocab[id]).join("");
    return s.replace(/▁/g, " ").trim();
  }
}

module.exports = { Infer, resampleTo16k, SR, BLANK };
