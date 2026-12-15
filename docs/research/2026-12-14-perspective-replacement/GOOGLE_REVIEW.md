# Why a moderator reviews every community preset

On December 14, 2026, we compared two ways to prioritize a queue of 192 synthetic
presets in English, German, French, Japanese, Korean and Simplified Chinese. Half
the examples were marked for closer review and half were benign. The set included
extra German cases. It does not estimate the frequency of abuse in the gallery.

| Google Cloud Natural Language input | Threshold | Review cases flagged | Benign cases flagged | Unresolved | Requests | Moderation units |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Name and description together | 0.10 | 47 of 96 | 3 of 96 | 0 | 192 | 275 |
| Name and description separately | 0.40 | 30 of 96 | 1 of 96 | 1 | 384 | 412 |

The combined check brought 17 more review cases to moderators' attention while
flagging two more benign cases. It still missed 49 review cases. We therefore use
the result only to order the queue. The server joins the fields with one space.
If any Toxic, Insult, Derogatory or Profanity score reaches 0.10, the preset moves
into the higher priority group. A low score or unavailable check still requires
human approval.

See the [moderation pipeline](../../projects/presets-api/moderation.md) and
[usage limit](../../../apps/presets-api/README.md#google-moderation-budget).
