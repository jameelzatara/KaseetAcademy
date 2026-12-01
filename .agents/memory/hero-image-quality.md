---
name: Hero image quality
description: Preserve homepage cover clarity without reverting homepage memory safeguards.
---
The user wants the main homepage cover clear on phone, iPad, and laptop. Generate derivatives from the clean-screen original, not from compressed derivatives, and keep this cover out of the generic low-resolution mobile image policy.

**Why:** A 600px-wide full-frame image is visibly soft when object-fit cover scales it to a tall phone viewport. Further compression of an existing WebP compounds the loss.

**How to apply:** Account for both viewport height and width plus pixel density when selecting hero sources. Keep the existing photo, crop positioning, and dark overlay. Do not rerun generic homepage image optimization in a way that overwrites the hero's higher-quality variants.

Short-wait screenshots may capture the background before the App Storage redirect and image decode finish. A blank early screenshot alone does not prove a broken image: confirm the image response and completed decode before changing layout.
