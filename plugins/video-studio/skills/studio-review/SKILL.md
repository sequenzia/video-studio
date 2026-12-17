---
name: studio-review
description: "Review an exported Video Studio MP4, inspect samples and check timing, dimensions, audio and visual consistency."
---

# Video review

Use the trusted [Video Studio CLI](../video-studio/SKILL.md). For an existing local export, run `review /absolute/path/to/movie.mp4` from a writable review folder. The default local tools sample frames and measure audio. Do not pass files into any upload-capable tools without user authorization. Never publish a draft.

Inspect the contact sheet, the source frames at suspicious moments and report.json. Check start and end poses, cuts, readability at native size, accidental changes of scale, missing assets, discontinuities and unintended silence. Compare with review/timeline.json when available. For a second pass extract denser samples with FFmpeg around problematic timestamps. A clean probe does not establish that the content is correct. Compare evidence with the user's actual material and distinguish samples from continuous review.

If the user authorizes uploading the chosen movie for audiovisual review, use the host Video Understanding tool when available. Inspect speech and motion together over relevant time ranges. Never claim to have listened unless you could inspect audio. For a review-only request, report findings with timestamps. When producing an export, fix material issues in editable sources, rebuild, then recheck the encoded output.
