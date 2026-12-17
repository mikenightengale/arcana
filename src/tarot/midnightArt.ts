// Original ink drawings. Each scene is designed in a 100 × 100 frame.
// Ink carries the silhouette; silver is reserved for interior details and highlights.
type Scene = readonly [ink: string, silver: string]
const scenes: readonly Scene[] = [
  // 01 · Wings of Ruin: a wing breaks into drifting embers.
  ['M17 74Q29 61 29 43Q45 32 82 15Q75 32 60 41L74 38Q67 49 51 54L63 53Q54 64 37 66L45 68Q34 77 17 74Z M74 55l9-5-3 9z M68 69l6 2-7 5z', 'M22 70Q41 54 75 21 M34 59l18-8m-8-1 18-9 M87 62l4-2m-11 9 3 3m5-23 4-4'],
  // 02 · The Ascending Flame: flame reaches above a broken stair.
  ['M50 73C27 69 29 50 39 42Q39 55 47 51Q44 37 60 16Q57 36 68 47C82 65 64 78 50 73Z', 'M16 84h20v-8h15v-9m15 9h18 M53 68Q43 64 51 52q7 9 2 16 M42 27l-6-9m41 19 7-5'],
  // 03 · The Veil of Resilience: a torn veil shelters a small star.
  ['M25 25Q50 12 76 25L70 72l-11-4-9 12-9-12-12 5Z', 'M25 25Q50 41 76 25 M35 29l3 35m27-35-3 35 M50 42l3 8 8 3-8 3-3 8-3-8-8-3 8-3z'],
  // 04 · The Crimson Sentinel: a shield planted upright.
  ['M50 19L75 30l-4 23Q67 73 50 84Q33 73 29 53l-4-23Z', 'M50 27l18 8-3 19q-4 15-15 22-11-7-15-22l-3-19z M50 39v24m-9-15h18 M19 78h13m36 0h13'],
  // 05 · Watcher in the Shadows: one eye across a dark arcade.
  ['M23 83V44C23 26 39 21 50 14C61 21 77 26 77 44V83Z M29 53Q50 35 71 53Q50 68 29 53Z', 'M18 83h64 M31 82V43q0-15 19-23q19 8 19 23v39 M29 53Q50 35 71 53Q50 68 29 53Z M50 45q-9 8 0 16q9-8 0-16Z'],
  // 06 · The Fractured Mind: a split profile and a displaced fragment.
  ['M23 71l6-10-4-11 9-20 20-7-2 16-11 8 8 12-14 7v16H23Z M57 26l18 8 7 18-13 7 5 18-21-3 7-17-10-12Z', 'M52 25l-2 14-10 8 10 13-12 7m19-37-3 14 10 13-6 13 M35 48h4m30-2h5 M50 12v6m27 5 6-4'],
  // 07 · The Blooming Decay: blooms above the bones of a fallen bough.
  ['M16 75Q40 54 48 75L78 68l7 10-17 8Q41 77 16 75Z M54 53q-14-8-3-18l5 2q2-13 9-8q8 4 4 13q10-3 10 5q-2 9-14 9Z', 'M34 76Q53 68 62 45 M48 66q-16-1-15-13q13 2 15 13 M54 56q-7-13-1-17m11 9 3-10 M21 80h23m30-1 7-4'],
  // 08 · The Silent Knight: helmet and a quiet blade.
  ['M28 68V47q0-24 22-28l14 7 9 18-7 7v21l-27 9Z M74 28l7-10v59h-7z','M30 48h30l8-7 M39 52h20l-5 7H37 M41 69q10 4 19-1 M69 65h17m-9 12v8'],
  // 09 · The Cosmic Flow: tides run through an orbital system.
  ['M16 54C37 26 82 20 86 36C91 55 55 68 26 73Q14 85 45 81Q82 78 89 61Q72 73 55 72Q89 60 91 46Q96 72 68 82Q25 99 13 81Q8 70 32 60Z M50 38a11 11 0 1 0 1 0Z', 'M15 51q32-28 66-22m-57 47q41-1 64-26 M51 46a3 3 0 1 0 1 0 M36 28v-8m-4 4h8 M77 74v10m-5-5h10'],
  // 10 · The Mask of Truth: a mask and the face beneath its crack.
  ['M24 31Q51 17 76 31l-3 27Q63 76 50 81Q35 74 26 57Z','M29 43q10-7 17 3-10 7-17-3m42 0q-10-7-17 3 10 7 17-3 M51 24l-4 15 9 9-9 11 8 10-6 10 M38 64q4-3 8 1m10 0q4-4 9-1'],
  // 11 · The Harbinger: a raven approaches across the moon.
  ['M19 58q20-22 39-14l9-13 20-1-11 10-4 12Q55 72 22 77l17-15Z M59 38Q42 18 30 20l10 21Z', 'M18 60q18-10 35-9m-22 19 23-14 M70 36h2 M49 21q26-13 38 9m-4 21q-8 15-29 17 M15 81h23'],
  // 12 · The Guardian of Grace: a lantern cupped in two hands.
  ['M39 31h22l5 44H34Z M13 72q9-8 18 0l8 10H24Z M87 72q-9-8-18 0l-8 10h15Z', 'M35 36h30m-28 33h26 M44 31v-6q6-9 12 0v6 M50 62q-9-4 0-17q9 12 0 17Z M16 70l11 5m57-5-11 5'],
  // 13 · The Bloom of Mortality: an hourglass spills a seed.
  ['M29 22h42v9Q67 44 54 49Q68 57 70 72v7H30v-7Q32 57 46 49Q33 44 29 31Z', 'M26 22h48m-48 57h48 M35 75q15-17 30 0 M50 69V57m0 7q7-3 9-9m-9 6q-8-1-10-7 M39 36h22'],
  // 14 · The Eternal Serpent: the ouroboros bites its own tail.
  ['M70 24Q40 8 23 33Q7 61 33 79Q57 96 80 74Q94 57 84 35L72 42Q79 57 70 66Q55 82 40 69Q24 58 33 42Q42 27 65 35l-5-6 14-3Z', 'M67 22l12 5-14 8-5-5m12-3h1 M25 38l7 4m-10 8 8 2m-6 9 8-1m-2 11 8-5m2 13 4-7m8 10v-7m11 5-3-7m12 1-5-6m11-3-6-4'],
  // 15 · The Fire Warden: a contained brazier rather than a wildfire.
  ['M26 59h48L63 74H37Z M47 58Q32 53 40 38q1 7 6 6 2-15 14-22-3 11 3 20 9 12-9 16Z', 'M25 60h50 M37 68h26 M42 75l-4 11m20-11 4 11m-31 0h38 M31 49l-5-6m47 6 6-6'],
  // 16 · The Abyssal Architect: nested stairs disappear into a doorway.
  ['M16 81V38l34-21 34 21v43H16Z M28 78V41l22-14 22 14v37Z M40 75V45l10-8 10 8v30Z', 'M16 81V38l34-21 34 21v43H16Z M28 75V41l22-14 22 14v34 M40 70V45l10-8 10 8v25 M22 80l20-8h17m-31 10 20-6h17'],
  // 17 · The Eternal Bloom: flower, rings and roots.
  ['M49 57C22 53 28 36 39 36C31 20 49 11 53 27C69 16 78 33 66 42C78 55 61 63 49 57Z', 'M51 43v35 M51 71l-14 11m14-10 15 11m-15-9v13 M51 44a7 7 0 1 0 0-.1 M52 64q-13-2-14-10q10 0 14 10m0 2q11-8 19-4-5 9-19 8'],
  // 18 · The Abyssal Beast: a horned silhouette rises above the undertow.
  ['M23 64L18 25l20 19 12-9 12 9 20-19-5 39-13 13-14-5-14 5Z','M15 83q11-9 23 0t24 0t24 0 M20 88q11-7 22 0t22 0t22 0 M31 57l12 3-5 5z M69 57l-12 3 5 5z M46 69l4-4 4 4'],
  // 19 · Fractured Bloom: a plant grows along a split vessel.
  ['M31 56h39l-8 25H39Z M52 54q-16-2-16-13q10-3 15 7q0-19 12-19q8 12-11 25Z', 'M31 56h39 M54 57l-9 9 8 4-7 11 M52 54V34m2 7 14-10m-17-4-5-9m-5 14-11-4'],
  // 20 · The Shrouded Keeper: a key guarded by a hanging cloak.
  ['M21 81Q27 64 30 39q4-20 20-26q15 6 20 26q3 25 9 42L62 75l-12 7-12-7Z', 'M36 43q3-17 14-23q11 6 14 23l-7 5H43z M48 57a5 5 0 1 0 0-.1 m5 0h13v7m-5-7v4 M33 67l-4 7m38-7 4 7'],
  // 21 · The Enchantress: a ribbon twines around a poised hand.
  ['M27 78l9-16 2-23q2-10 6-2l2 11 7-24q4-8 7-1l-2 19 10-13q6-5 7 1L65 49l10-5q9-1 5 5L64 61 53 79Z', 'M18 45q21-13 42-3t23-7Q85 19 69 17 M16 64q12-5 29 6t37 1 M46 49l-2 10 M52 72l9-13'],
  // 22 · The Enlightenment: an open aperture and a single star.
  ['M27 81V42q0-20 23-26q23 6 23 26v39Z M50 26l5 17 17 7-17 5-5 17-5-17-17-5 17-7Z', 'M20 82h60 M34 79V44q0-14 16-22q16 8 16 22v35 M50 32v34m-16-16h32 M21 37l-8-6m66 6 8-6'],
  // 23 · The Release: an unlatched birdcage and two marks in flight.
  ['M25 77V48q0-21 20-23q20 2 20 23v29Z M65 49l16-9v27l-16 10Z', 'M22 78h45m-35-4V47q0-8 6-14m6 41V31m10 43V39 M65 49l16-9v27l-16 10 M59 20q7-5 11 2q1-7 9-10 M70 30q5-4 9 0q1-5 7-6'],
  // 24 · The Titan: a monolith bears a celestial weight.
  ['M19 83l14-12 4-24 13-7 13 7 4 24 14 12Z M50 14a19 19 0 1 0 0 38a19 19 0 0 0 0-38Z', 'M29 83l13-13 2-18m27 31-13-13-2-18 M32 31q18 10 36 0 M50 16v22m-8-12 8-7 8 7'],
  // 25 · Requiem of Roses: a rose hangs from a memorial stone.
  ['M22 80V40Q22 27 39 22q17 5 17 18v40Z M69 49q-15 0-14-12q6-7 12-3q2-11 10-8q9 6 4 14q-1 10-12 9Z', 'M16 80h56 M28 72V40q0-9 11-13q11 4 11 13v32 M32 54h15m-15 7h12 M72 40q-3 23-19 36m12-17 10 1m-12 4-5-7'],
  // 26 · The Sovereign’s Oath: balance, crown and a vertical blade.
  ['M32 24l5 15h26l5-15-10 6-8-10-8 10Z M46 39h8v39l-4 7-4-7Z', 'M31 41h38 M50 47l-23 4m23-4 23 4 M27 51l-9 16h18z M73 51l-9 16h18z M17 67q10 13 20 0m26 0q10 13 20 0'],
  // 27 · The Watchful Eye: clear vision framed by a navigational ring.
  ['M14 52Q50 23 86 52Q50 82 14 52Z M50 35a17 17 0 1 0 .1 0Z', 'M14 52Q50 23 86 52Q50 82 14 52Z M49 48a4 4 0 1 0 .1 0 M50 20v9m0 45v9 M22 28l6 7m49-7-6 7m-49 40 6-7m49 7-6-7'],
  // 28 · The Fractured Veil: two portions of a torn curtain.
  ['M21 22h57L67 38l6 8-22 12 5 11-17 13-12-8 7-24Z M79 48l-2 30-16 6-1-10 14-16Z', 'M17 23h66 M32 27l7 16-4 19m34-36-14 12 5 9-18 11 5 9-10 10 M78 56l-9 21'],
  // 29 · The Abyssal Whisper: a shell at the lip of dark waves.
  ['M27 61q-2-26 21-34q24-9 32 12q8 20-15 29q-17 9-27-3z M18 77q14-8 29 0t31 0l6 8H16Z', 'M30 59q6-21 25-23q17-1 17 12q-2 13-16 12-10 0-10-9 0-7 8-8q9 0 7 7 M29 62l-10-5m5-4-9-8'],
  // 30 · Serpent’s Embrace: the serpent knots around a thorned stem.
  ['M31 71q-11-12 11-22q23-10 15-17q-8-7-18 9l-9-5q12-22 31-14q19 9 2 23q-9 8-24 14q-7 5 3 10q8 2 16-7l10 5Q50 92 31 71Z M64 57l14-5-3 15-11 1Z', 'M52 84V17 M52 41l-9-4m9 15 11 2 M32 37l8 5m22 21 7 4 M72 57l2 1'],
  // 31 · The Ascendant Warlord: a standard above a stepped ridge.
  ['M49 18h31l-9 11 10 11H49Z M19 81l15-23 10 7 10-20 12 18 14 2 8 16Z', 'M49 16v47 M56 24h16 M16 83h74 M35 63l8 7 11-15 11 12m1 2 12 4'],
  // 32 · The Abyssal Dream: an open door in a wave under a tilted moon.
  ['M34 75V37l18-9 19 10v39Z M53 42l11-5v36l-11-5Z M22 20a15 15 0 0 0 24 13a16 16 0 1 1-24-13Z', 'M12 78q18-11 38 0t39 0 M19 85q18-6 31 0t33 0 M35 76V37l17-9 19 10 M60 56h1 M77 24v9m-4-4h8'],
  // 33 · Root of Creation: seed, canopy and a deep branching root.
  ['M48 56q-25-10-22-26q17-7 26 16q1-24 21-26q6 20-18 35Z M47 62h8l7 19-11-5-14 10z', 'M51 71V45m0 5L33 35m18 18 15-25 M51 67l-23 9m22-5 21 9m-21-6-7 12 M16 62h67'],
  // 34 · The Timeless Bloom: a flower breaks through an hourglass.
  ['M29 22h42v7q-3 14-16 19q13 8 16 22v9H29v-9q2-13 16-22q-13-7-16-19Z M62 41q-12-11-4-17q6-5 11 3q7-8 12-2q7 9-9 18Z', 'M25 22h49m-49 57h49 M50 69q3-20 20-34 M53 59l-11-7m12 4 10 2 M65 49l6 6-5 6 M36 72l7-6m16 6 6-1'],
  // 35 · The Guardian Flame: a taper in a shield of rays.
  ['M50 19L73 32l-4 25q-5 17-19 26Q36 74 31 57l-4-25Z M43 52h14v21H43Z M51 48q-10-1-2-17q9 11 2 17Z', 'M42 52h16m-7-6q2 6 0 10 M35 36l15-10 15 10 M24 22l-7-7m59 7 7-7 M18 56h7m50 0h7'],
  // 36 · The Warden of Shadows: a barred threshold and the lantern beyond.
  ['M23 82V44q0-18 27-27q27 9 27 27v38Z M45 47h11l4 20H41Z', 'M19 83h62 M32 77V43q1-9 5-13m13 47V24m18 53V43q-1-9-5-13 M29 45h42 M44 49h13m-15 14h17 M48 54l4 6'],
  // 37 · The Withering Sage: a bare branch over a closed book.
  ['M20 67q19-7 30 2q13-10 30-2v13q-15-4-30 4q-15-8-30-4Z M47 62l1-16-15-13 18 8 9-18-6 21 14-4-14 11-2 12Z', 'M24 72q14-4 26 3q12-8 26-3 M50 70v12 M34 33l-4-10m30 0 6-5m2 22 9-4m-30-6-3-9'],
  // 38 · The Crimson Prophet: a burning comet reflected in a basin.
  ['M21 62h58Q68 79 50 82Q32 79 21 62Z M66 23q13-2 10 11-7 12-23 13Q57 29 66 23Z', 'M21 62h58m-43 6h28 M45 79v6m-10 1h30 M62 30L33 48m26-9-13 14m13-29-17 5 M48 59l6-6 6 6'],
  // 39 · The Infernal Ascent: a precarious stair climbs above fire.
  ['M20 78V64h14V51h13V39h13V27h14V16h9v62Z M14 85l6-16 10 9 10-13 8 15 13-5 7 10Z', 'M20 63h15V50h13V38h13V26h14V15h9 M57 81h30 M12 52l6-9m6 4 2-9m52-5 5 5'],
  // 40 · Veil of Despair: tear falling through a slit in a veil.
  ['M18 28l64-6-9 51-15-5-8 13-11-12-15 7Z M49 40q17 19 0 23q-16-4 0-23Z', 'M18 28q30 15 64-6 M28 35l4 31m37-35-3 30 M49 42q14 17 0 21q-14-4 0-21Z'],
  // 41 · Path of Serenity: the stepping stones follow a quiet stream.
  ['M17 37l19-16 17 17 12-12 20 16Z M16 62q20-21 38-5q11 10 33-4q-12 28-36 14q-16-9-35 14Z', 'M19 44h62 M23 82q12-9 22-8m8-4 11 1m7-5 10-5 M42 29a8 8 0 1 1 16-2 M23 57l10-4m37 25 10-4'],
  // 42 · Crowned Ascension: a crown lifted above an arch.
  ['M27 34l8 23h29l9-23-15 8-8-15-9 15Z M30 82V71q0-13 20-20q20 7 20 20v11Z', 'M34 52h32 M39 82V70q0-8 11-13q11 5 11 13v12 M50 12v10m-5-5h10 M20 48l6 1m54-1-6 1'],
  // 43 · Infernal Pact: two hands joined by a binding thread.
  ['M14 42l17-6 12 11 10-3 11 7-6 11-18 6-11-8-15 1Z M86 42l-17-6-10 9-10-2-11 9 7 10 15 6 11-8 15 1Z', 'M22 39l8 23m48-23-8 23 M32 50l13 11 17-13 M59 64q22 9 9 17q-17 9-26-7l-3-8 M50 30v-9m-5 4h10'],
  // 44 · Thorned Redemption: a thorn ring sends up one new shoot.
  ['M50 27a24 24 0 1 0 0 48a24 24 0 1 0 0-48Z M46 52q-8-18 8-25q1-11 12-12q6 16-16 36Z', 'M50 27a24 24 0 1 0 0 48a24 24 0 1 0 0-48Z M44 61q6-19 18-37 M25 48l-9-4m12 21-6 9m23 1-2 9m23-16 8 7m0-26 10-2 M32 33l-6-8'],
  // 45 · The Sentinel: a watchtower with a steady lamp.
  ['M35 80l4-31-7-5V30h9v7h7v-7h7v7h7v-7h8v14l-9 5 6 31Z', 'M29 82h43 M39 50h22 M47 53h8v13h-8z M24 51l-8-3m60 3 8-3 M25 67h6m38 0h6'],
  // 46 · The Infernal Warden: a horned gate grips a caged flame.
  ['M20 80V49l13-13-7-16 20 9h8l20-9-7 16 13 13v31Z M50 67q-12-5 0-26q12 21 0 26Z', 'M29 79V52l14-13h14l14 13v27 M18 82h64 M40 55v17m20-17v17 M50 65q-8-5 0-21q8 16 0 21Z'],
  // 47 · The Blooming Veil: petals peel back from a bright seed.
  ['M50 67q-20-4-30-26q19-3 28 13q-18-26 2-39q17 12 4 39q8-17 26-16Q68 64 50 67Z', 'M50 45v39 M49 63q-12-3-23-17m24 16q12-4 22-16 M50 24q7 8 0 17q-7-9 0-17Z M32 75l-4 5m42-5 4 5'],
  // 48 · The Radiant Decay: a disc sets over a crumbling stone arch.
  ['M29 74V49q3-23 21-27q21 6 22 27v11l-11-4-1-8q-2-12-10-14q-8 3-10 14v26Z M56 74h18l8 9H53Z M71 65l8-1-4 7z', 'M14 63h12m48 0h12 M50 14V8m-31 24-7-6m68 6 7-6 M31 55l7-3m22-5 9-7 M22 82h56 M41 61q9 8 18 0'],
  // 49 · The Ascendant: a bright figure reaches through a lower ring.
  ['M49 30a7 7 0 1 0 .1 0Z M44 43l-19-11 6 17 14 8-5 23 10-9 10 9-5-23 14-8 6-17-19 11Z', 'M50 13v8m-4-4h8 M22 59q2 19 28 21q24-2 28-21 M16 54l6 5 5-5m46 0 5 5 6-5 M48 52h4'],
  // 50 · The Bleeding Roots: an old stump with roots beneath the horizon.
  ['M35 58l7-16-5-18 13 9 12-13-3 24 8 14Z M44 59h10l5 11 21 7-2 6-22-5-5 10-7-9-22 6-2-4 21-13Z', 'M16 58h69 M50 35v33m0 0-11 9m12-6 13 7 M37 24l-8-7m33 3 8-5 M48 83l-3 6m28-11 9 3'],
]

export function midnightScene(id: string): Scene | undefined {
  const match = /^midnight-([1-9][0-9]*)$/.exec(id)
  return match ? scenes[Number(match[1]) - 1] : undefined
}
