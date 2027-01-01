import type { JSX } from "solid-js";
import { createStore } from "solid-js/store";
import { render } from "solid-js/web";

import {
  type RemoteTrackPublication,
  RemoteAudioTrack,
  Track,
} from "livekit-client";
import type { TrackReferenceOrPlaceholder } from "solid-livekit-components";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

/**
 * jsdom has no media tracks, so this is just enough for LiveKit
 */
class FakeMediaTrack extends EventTarget {
  kind = "audio";
  readyState = "live";
  stop() {}
}

/**
 * Same for streams
 */
class FakeMediaStream extends EventTarget {
  getTracks = () => [];
  getAudioTracks = () => [];
  getVideoTracks = () => [];
  addTrack() {}
  removeTrack() {}
}

// LiveKit looks these up to pick the audio output, jsdom has neither
window.isSecureContext = true;
Object.defineProperty(navigator, "mediaDevices", {
  value: Object.assign(new EventTarget(), { enumerateDevices: async () => [] }),
});

let dispose: (() => void) | undefined;

const [settings, setSettings] = createStore({
  micOn: false,
  deafen: false,
  outputVolume: 1,
  screenShareMuted: true,
  screenShareVolume: 1,
  getUserMuted: () => false,
  getUserVolume: () => 1,
  getScreenShareMuted: () => settings.screenShareMuted,
  getScreenShareVolume: () => settings.screenShareVolume,
});

vi.mock("@revolt/client", () => ({ useSound: () => ({ playSound() {} }) }));
vi.mock("@revolt/common", () => ({
  useDevice: () => ({ setWakeLocked() {}, releaseWakeLock() {} }),
}));
vi.mock("@revolt/modal", () => ({ useModals: () => ({ openModal() {} }) }));
vi.mock("@revolt/state", () => ({ useState: () => ({ voice: settings }) }));
vi.mock("@revolt/instance", () => ({
  useInstance: () => ({
    config: {
      features: {
        livekit: { nodes: [{ name: "node", public_url: "wss://node" }] },
      },
    },
    limits: () => ({}),
  }),
}));
vi.mock("@revolt/ui/components/features/voice/callCard/VoiceCallCard", () => ({
  VoiceCallCardContext: (props: { children: JSX.Element }) => (
    <>{props.children}</>
  ),
}));
vi.mock("./VoiceKeybinds", () => ({ VoiceKeybinds: () => null }));
vi.mock("../VoiceProcessor", () => ({ VoiceProcessor: class {} }));

const { useVoice, VoiceContext } = await import("../state");

/**
 * Let effects and pending promise callbacks run
 */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * The parts of a LiveKit room we need to stand in for the server
 */
type TestRoom = {
  connect: () => Promise<void>;
  emit: (event: string) => void;
  setAndEmitConnectionState: (state: string) => void;
  getOrCreateParticipant: (
    identity: string,
    info: unknown,
  ) => TrackReferenceOrPlaceholder["participant"];
  engine: {
    client: {
      sendUpdateSubscription: (update: {
        trackSids: string[];
        subscribe: boolean;
      }) => void;
      sendUpdateTrackSettings: (update: {
        trackSids: string[];
        disabled: boolean;
      }) => void;
    };
  };
};

/**
 * Join a call where Bob is sharing their screen with audio
 */
const joinWithShare = async () => {
  let voice!: ReturnType<typeof useVoice>;
  const Grab = () => {
    voice = useVoice();
    return null;
  };
  dispose = render(
    () => (
      <VoiceContext>
        <Grab />
      </VoiceContext>
    ),
    document.body,
  );

  const joining = voice.connect(
    { id: "a", havePermission: () => true } as never,
    { url: "wss://a", token: "a" },
  );
  const room = voice.room() as unknown as TestRoom;
  room.connect = async () => {
    room.setAndEmitConnectionState("connected");
    room.emit("connected");
  };
  await joining;

  // what the server was last told about the audio, forgotten on unsubscribe
  const server: { disabled?: boolean } = {};
  room.engine.client.sendUpdateSubscription = ({ trackSids, subscribe }) => {
    if (trackSids[0] !== "audio") return;
    if (!subscribe) delete server.disabled;
    // the track itself comes and goes a bit later
    queueMicrotask(() => {
      if (!subscribe) audio().setTrack(undefined);
      else if (!audio().track)
        audio().setTrack(
          new RemoteAudioTrack(
            new FakeMediaTrack() as never,
            "audio",
            {} as never,
          ),
        );
    });
  };
  room.engine.client.sendUpdateTrackSettings = ({ trackSids, disabled }) => {
    if (trackSids[0] === "audio") server.disabled = disabled;
  };

  const bob = {
    sid: "PA_bob",
    identity: "bob",
    version: 1,
    dataTracks: [],
    tracks: [
      { sid: "video", type: 1, source: 3, muted: false },
      { sid: "audio", type: 0, source: 4, muted: false },
    ],
  };
  const participant = room.getOrCreateParticipant("bob", bob);
  const audio = () =>
    participant.getTrackPublication(
      Track.Source.ScreenShareAudio,
    ) as RemoteTrackPublication;
  await settle();

  return {
    voice,
    server,
    audio,
    share: {
      participant,
      publication: participant.getTrackPublication(Track.Source.ScreenShare),
      source: Track.Source.ScreenShare,
    } as TrackReferenceOrPlaceholder,
  };
};

/**
 * Watch, stop watching for a bit, then start again
 */
const stopAndResume = async ({
  voice,
  audio,
  share,
}: Awaited<ReturnType<typeof joinWithShare>>) => {
  voice.watchStream(share);
  await settle();
  expect(audio().track).toBeDefined();

  voice.stopStream(share);
  await settle();
  expect(audio().isDesired).toBe(false);
  expect(audio().track).toBeUndefined();

  voice.watchStream(share);
  await settle();
  expect(audio().isDesired).toBe(true);
};

describe("RoomAudioManager: watching a screen share", () => {
  beforeEach(() => {
    vi.stubGlobal("MediaStream", FakeMediaStream);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response())),
    );
    vi.spyOn(console, "info").mockImplementation(() => {});
    // jsdom can't play audio
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
  });

  afterEach(() => {
    dispose?.();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("a share has no sound until we watch it", async () => {
    setSettings({ screenShareMuted: false, screenShareVolume: 1 });
    const call = await joinWithShare();
    expect(call.audio().track).toBeUndefined();
    expect(document.querySelectorAll("audio")).toHaveLength(0);

    call.voice.watchStream(call.share);
    await settle();

    expect(call.audio().track).toBeDefined();
    expect(document.querySelectorAll("audio")).toHaveLength(1);
  });

  test("a muted share stays muted and keeps its volume", async () => {
    setSettings({ screenShareMuted: true, screenShareVolume: 0.5 });
    const call = await joinWithShare();

    await stopAndResume(call);

    expect(call.server.disabled).toBe(true);
    expect((call.audio().track as RemoteAudioTrack).getVolume()).toBe(0.5);
  });

  test("an unmuted share comes back with sound at its volume", async () => {
    setSettings({ screenShareMuted: false, screenShareVolume: 0.5 });
    const call = await joinWithShare();

    await stopAndResume(call);

    expect(call.audio().isEnabled).toBe(true);
    expect((call.audio().track as RemoteAudioTrack).getVolume()).toBe(0.5);
  });

  test("settings changed while stopped apply after resuming", async () => {
    setSettings({ screenShareMuted: false, screenShareVolume: 1 });
    const call = await joinWithShare();

    call.voice.watchStream(call.share);
    await settle();
    call.voice.stopStream(call.share);
    setSettings({ screenShareMuted: true, screenShareVolume: 0.2 });
    call.voice.watchStream(call.share);
    await settle();

    expect(call.server.disabled).toBe(true);
    expect((call.audio().track as RemoteAudioTrack).getVolume()).toBe(0.2);
  });
});
