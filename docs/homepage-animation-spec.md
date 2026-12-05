# Homepage motion and interaction specification

This specification records the motion and interactions observed in the supplied
Fika homepage video and the adaptations used for Golden Crust. Content,
availability, prices, and ordering behavior remain Golden Crust-owned.

## Section sequence

1. Hero and fixed navigation
2. Daily bake availability
3. Sticky bakery process
4. Menu preview
5. Coffee and brew guide
6. Cake ordering
7. Bakery statistics
8. Shop locations
9. Customer notes
10. Weekend bakery box
11. Journal
12. FAQ
13. Footer

## Motion and interaction

| Area | Observed behavior | Golden Crust implementation |
| --- | --- | --- |
| Navigation | Header remains fixed; hovering Menu opens its dropdown. | Existing fixed nav, hover dropdown, mobile menu and cart are preserved. |
| Hero | Large headline and bakery image are visible on arrival. The headline changes from “Baked at five” to “Gone by noon.” | Existing image/headline entrance is preserved; those two brand-adapted lines crossfade vertically every 20 seconds. Reduced-motion users keep the first line. |
| Daily bake | Arrival-time rail can be dragged; the time and remaining products update, with unavailable products visually dimmed. | Existing accessible slider, live inventory and animated product cards are preserved. |
| Bakery process | Process content stays pinned while scrolling; clock, active step, copy and image change through the sequence. | Existing four-step sticky desktop timeline and stacked mobile timeline are preserved. |
| Menu | Hovering a product highlights its row and changes the large plate preview. | Existing hover/focus preview, category tabs, links and add-to-box behavior are preserved. |
| Coffee | Dark section pairs coffee photography and product details with a working brew guide. | Existing image reveal, product links and slider calculator are preserved. |
| Cakes | Selecting a cake updates the image; size, flavour and message controls update the order summary. | Existing selection transitions, builder and order handoff are preserved. |
| Statistics | Counters animate when the section enters view. | Existing viewport-triggered count-up values are preserved. |
| Locations | Map pins select a shop; location cards appear below. | Existing pin/card selection, opening status and directions are preserved. |
| Customer notes | Paper-like review cards enter the page and can be dragged; product details sit in a small paper strip. | Review cards retain their staggered reveal and constrained drag. When a review is linked to a product, its image and name appear in the note footer. |
| Bakery box | Products can be added to the box and collection options selected. | Existing cart, quantity, branch and pickup controls are preserved. |
| Journal | Editorial story images/cards reveal as they enter view; image hover zooms. | Existing article cards, image reveal and links are preserved. |
| FAQ | Category filters and expandable questions respond to selection. | Existing category tabs and multi-open accordion are preserved. |
| Footer | Oversized wordmark resolves into view as the footer appears. | The wordmark rises and fades in alongside a floating transparent croissant cutout; reduced-motion preferences disable both entrances. |

Section transitions are driven by normal page scrolling, with the bakery process
as the only scroll-pinned sequence. No additional sticky sections or hover
effects are introduced.
