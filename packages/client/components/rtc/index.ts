import { getVirtmic } from "./virtualMic";

export { useVoice, VoiceContext } from "./state";

export {
  isDoubleClickJoinAvailable,
  shouldJoinOnDoubleClick,
} from "./doubleClickJoin";

export { InRoom } from "./components/InRoom";
export { RoomAudioManager } from "./components/RoomAudioManager";
export {
  type NativeVoiceKeys,
  type NativeVoiceKeyStatus,
  nativeVoiceKeys,
} from "./nativeVoiceKeys";
export { stoatSinkName } from "./virtualMic";

if (
  typeof window !== "undefined" &&
  typeof navigator?.mediaDevices?.getDisplayMedia === "function"
) {
  const originalMediaCall = navigator.mediaDevices.getDisplayMedia;

  navigator.mediaDevices.getDisplayMedia = async function (opts) {
    // Hard overwrite the track constraints so that we -never ever- get a track
    // that is over 720p when requesting a new video track
    if (opts && opts.video && typeof opts.video === "object") {
      opts.video = {
        ...opts.video,
        frameRate: { ideal: 5, max: 5 },
        width: { ideal: 640, max: 640 },
        height: { ideal: 480, max: 480 },
      };
    }

    const stream: MediaStream = await originalMediaCall.call(this, opts);

    let isWayland = false;
    if (window.native?.isWayland) {
      try {
        isWayland = await window.native.isWayland();
      } catch {
        isWayland = false;
      }
    }

    if (opts && opts.audio && isWayland) {
      const id = await getVirtmic();

      console.debug("Virt mic acquired:", id);

      if (id) {
        const audio = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: {
              exact: id,
            },
            autoGainControl: false,
            echoCancellation: false,
            noiseSuppression: false,
            channelCount: 2,
            sampleRate: 48000,
            sampleSize: 16,
          },
        });

        stream.getAudioTracks().forEach((t) => stream.removeTrack(t));
        stream.addTrack(audio.getAudioTracks()[0]);
      }
    }

    return stream;
  };
}
