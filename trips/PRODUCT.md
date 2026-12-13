# Product

> Scope: this file covers **Crew Trips**, the trip picker in `trips/`.
> Other playground subprojects keep their own PRODUCT.md.

## Register

brand. The browsing experience is the product. People open it to dream,
argue and vote, not to finish a task quickly.

## Users

- **Johnnie**: host and payer. Curates the shortlist, sets the budget
  ($50k–$200k for the whole group), and decides in the end.
- **The crew**: four households, eleven people. Johnnie & Danny with
  2 kids; Tommy & Gabby with 1 kid; Gonza & Lau; Bruno & Sabella. They
  open a shared link on phones and laptops, usually in the evening, often
  together on a call or at a dinner table, passing a phone around.
- **The kids**: they don't operate it, but they look over shoulders. The
  experience should give them something to point at.

## Product purpose

One shared place to see every candidate trip (20–40 of them) on a world
map, compare cost with and without flights for 11 travellers, and vote
per household. Success: the group picks a trip and feels excited, not
exhausted, by the process.

## Personality

**Generous · sun-struck · conspiratorial.** It should feel like a host
spreading photos across a table and saying "pick one, it's on me". It is
a gift, not a booking engine.

## Anti-references

From the round-1 audit of the first 11 directions:

- Fake imagery: CSS gradients or colored blocks standing in for
  destination photos. Travel requires real photography.
- Reflex fonts: Inter, Instrument Serif, Fraunces, Space Mono/Grotesk,
  and monospace worn as a "techy" costume.
- Saturated lanes: editorial-magazine (display serif, drop cap, ruled
  columns), parchment/cream paper, glass cards over a starfield, and
  mission-control dashboards with big-number stat rows.
- Small tracked all-caps eyebrows over every block.
- Clip-art flatness: emoji pins and cartoon outlines that read as a
  template, not as made.
- Booking-site grammar: star ratings, "deal" badges, urgency timers.

## Design principles

1. **The photograph sells the trip; the map orients it.** Every trip is
   represented by a real image. The map is navigation, not decoration.
2. **Money is plain.** Land-only and all-in totals always sit side by
   side, same size, with no euphemism. The host is paying, and the
   numbers are a shared fact.
3. **Households, not users.** Votes and presence are per couple, with
   kids shown as part of a household, never as separate accounts.
4. **One idea per screen.** The map and the selected trip; nothing else
   competes.

## Accessibility

- Text ≥ 4.5:1 against its ground, including text laid over photos
  (use a scrim or a solid band, never bare text on a busy image).
- `prefers-reduced-motion`: the map does not fly or spin; selection
  crossfades.
- Pins and votes ≥ 44px touch targets on phones.
