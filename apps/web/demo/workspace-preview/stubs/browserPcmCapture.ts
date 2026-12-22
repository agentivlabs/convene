import type {
  PreparedVoiceTranscription,
  VoiceInputFailure,
  VoiceRecorder,
  VoiceTranscriptionOptions,
} from "@t3tools/client-runtime/voice-input";

const unavailable = () =>
  Promise.reject(new Error("Voice capture is unavailable in the offline preview."));

export function createBrowserPcmCapture(
  _input: {
    readonly getMicrophoneId: () => string | Promise<string>;
    readonly onLevel: (level: number) => void;
    readonly onError: (failure: VoiceInputFailure) => void;
  },
  _prepare: (
    options: VoiceTranscriptionOptions,
    canStream: () => boolean,
    recording: Promise<void>,
  ) => Promise<PreparedVoiceTranscription>,
) {
  const recorder: VoiceRecorder = {
    uri: null,
    prepareToRecordAsync: unavailable,
    record: () => {},
    stop: async () => {},
  };

  return {
    recorder,
    cancelRecording: () => {},
    deleteRecording: (_uri: string) => {},
    transcriber: {
      prepare: (_options: VoiceTranscriptionOptions): Promise<PreparedVoiceTranscription> =>
        unavailable(),
    },
  };
}
