---
name: studio-audio
description: "Prepare local Kokoro voiceover, time audio, mix local tracks, or plan explicitly authorized ElevenLabs narration in Video Studio."
---

# Audio production

Use the trusted [Video Studio wrapper](../video-studio/SKILL.md) and [project fields](../../PROJECT.md). Choose recorded speech, local Kokoro or silence by intent. For long scripts, use one natural phrase or short paragraph per scene. Read pronunciations aloud when supported. Keep display copy distinct from the spoken text. Verify timing and regenerate scene captions after revisions.

Use `voices` and `build --provider kokoro --voice af_heart`. To keep a selection, set voice in studio.json. A command-line override applies once. Never store an API key or approval code in a project. A request for premium quality alone authorizes no remote work.

For ElevenLabs obtain a voice ID, never a token in chat. Run `plan --provider elevenlabs --voice ID`. Share the proposed text or point to its reviewable source, the provider, uncached scenes, request count and characters. Only after explicit authorization to send those lines and spend credits, run `build --provider elevenlabs --voice ID --approve CODE` using the identical voice/model options. The code binds the plan, it is not consent. Never automatically retry a failed request. Check usage before a retry. Never switch providers to work around a failure. No API call is needed for cached clips.

Use licensed local music and effects. Set gain so dialogue is clear. Beat timing uses a supplied BPM. It does not detect irregular tempo. Inspect actual audio and video together when authorized. Local volume measurement alone cannot assess pronunciation, balance or lip sync.
