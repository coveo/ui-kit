---
'@coveo/quantic': patch
---

`QuanticGeneratedAnswer` now shows its "no answer" card with the same spacing as the generated answer card. With a custom `no-answer-message` slot, the header divider spans the full width of the card instead of being inset. In both the manual generation mode and with a custom message, the title and the message have the same padding as the title and the answer of the generated answer card.

With `collapsible` enabled, the "no answer" message is no longer faded out and cut off when it follows a long, collapsed answer.
