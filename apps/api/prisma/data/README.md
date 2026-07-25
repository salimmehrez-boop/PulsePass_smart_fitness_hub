# PulsePass gym market snapshot

`gym-market-verified.json` is the application seed snapshot derived from:

- Workbook: `Case Study V2 - Gym Market Database Updated.xlsx`
- Sheet: `Gym Database`
- Source records: 297
- Selected records: 54
- Selection rule: Google Maps verified, with a stable PulsePass location ID,
  name, city, address, latitude, and longitude
- Source verification date: 18 July 2026

The JSON metadata includes the source workbook SHA-256 digest and the source row
for every record so that each facility remains traceable to the Excel database.

## Commercial interpretation

These records are verified market leads, not confirmed PulsePass partners. The
pilot seed creates a demonstration catalog from them, with simulated open slots.
`PP-GYM-0005` (PLAY FITNESS) is assigned to the gym demonstration account only
to validate the owner portal and data isolation.

Before a facility can be activated in production, PulsePass must confirm the
commercial agreement, entrance price, availability, operational contact, and
data publication consent with the gym.
