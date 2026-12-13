# Summer 2027 trip picker: setup

The page at `/trips/summer-2027/` holds no trip data. Everything (households,
beaches, rooms, prices, answers) lives in Supabase, in a private `trip27`
schema the public API can't read. The page reaches it only through two
functions, `trip27_board` and `trip27_vote`, which check a household's link key.

1. Run `schema.sql` in the Supabase SQL editor.
2. Run the private seed (kept out of this public repo) to load the beaches,
   rooms and prices. It ends by printing each household's key.
3. Put the project URL and anon (publishable) key in `../config.js`.
4. Open `https://johnnies.life/trips/summer-2027/#k=<your key>`. As host you
   get a **Links** button that copies each household's private link.

Prices and host notes are only ever returned for the host's key.
