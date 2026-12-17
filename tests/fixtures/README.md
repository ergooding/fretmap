# Guitar Pro test files

Tiny songs written for these tests (no one else's music): `highway-demo.gp5` (8 bars in A minor, two tracks, a repeat,
the Riff and Lick markers, bends, a slide, hammer-ons and pull-offs, palm mutes, vibrato and a tie) and `test-riff`
in .gp3, .gp4 and .gp5 (the same 4 bars in each format; the `-repeat` copies repeat bars 1–2 and change the tempo to
120 at bar 3); `test-riff-500.gp5` is `test-riff.gp5` saved as Guitar Pro 5.00 with its last byte (the last bar's line
break) cut off, as real 5.00 files can end. They were made with PyGuitarPro, and their readings were checked against alphaTab's reader beat for beat.

`test-riff.gpx` (Guitar Pro 6 layout) and `test-riff.gp` (Guitar Pro 7 layout) hold the music of `test-riff-repeat.gp5`, and
`gpif-extras.gp` is written by hand (drop D with a capo, triplets, dotted and double-dotted notes, a 6/8 bar with its tempo in
dotted quarters, endings 1 and 2, a grace note, a tie, two voices, a chord name, a bass with a second staff, drums). All three
are made by `node tests/fixtures/make-gpif.js` and were checked against alphaTab's reader beat for beat.
