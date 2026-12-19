// Interpretations and prompts are paraphrased from the supplied deck reference.
import type { DeckManifest, MidnightGuidebook, OracleGuide } from '../types/tarot'

export const midnightDeck: DeckManifest = {
  id: 'midnight', name: 'Midnight Oracle', cardBack: 'back.svg',
  cards: [
    {
      "id": "midnight-1",
      "name": "Wings of Ruin",
      "arcana": "oracle",
      "number": 1
    },
    {
      "id": "midnight-2",
      "name": "The Ascending Flame",
      "arcana": "oracle",
      "number": 2
    },
    {
      "id": "midnight-3",
      "name": "The Veil of Resilience",
      "arcana": "oracle",
      "number": 3
    },
    {
      "id": "midnight-4",
      "name": "The Crimson Sentinel",
      "arcana": "oracle",
      "number": 4
    },
    {
      "id": "midnight-5",
      "name": "Watcher in the Shadows",
      "arcana": "oracle",
      "number": 5
    },
    {
      "id": "midnight-6",
      "name": "The Fractured Mind",
      "arcana": "oracle",
      "number": 6
    },
    {
      "id": "midnight-7",
      "name": "The Blooming Decay",
      "arcana": "oracle",
      "number": 7
    },
    {
      "id": "midnight-8",
      "name": "The Silent Knight",
      "arcana": "oracle",
      "number": 8
    },
    {
      "id": "midnight-9",
      "name": "The Cosmic Flow",
      "arcana": "oracle",
      "number": 9
    },
    {
      "id": "midnight-10",
      "name": "The Mask of Truth",
      "arcana": "oracle",
      "number": 10
    },
    {
      "id": "midnight-11",
      "name": "The Harbinger",
      "arcana": "oracle",
      "number": 11
    },
    {
      "id": "midnight-12",
      "name": "The Guardian of Grace",
      "arcana": "oracle",
      "number": 12
    },
    {
      "id": "midnight-13",
      "name": "The Bloom of Mortality",
      "arcana": "oracle",
      "number": 13
    },
    {
      "id": "midnight-14",
      "name": "The Eternal Serpent",
      "arcana": "oracle",
      "number": 14
    },
    {
      "id": "midnight-15",
      "name": "The Fire Warden",
      "arcana": "oracle",
      "number": 15
    },
    {
      "id": "midnight-16",
      "name": "The Abyssal Architect",
      "arcana": "oracle",
      "number": 16
    },
    {
      "id": "midnight-17",
      "name": "The Eternal Bloom",
      "arcana": "oracle",
      "number": 17
    },
    {
      "id": "midnight-18",
      "name": "The Abyssal Beast",
      "arcana": "oracle",
      "number": 18
    },
    {
      "id": "midnight-19",
      "name": "Fractured Bloom",
      "arcana": "oracle",
      "number": 19
    },
    {
      "id": "midnight-20",
      "name": "The Shrouded Keeper",
      "arcana": "oracle",
      "number": 20
    },
    {
      "id": "midnight-21",
      "name": "The Enchantress",
      "arcana": "oracle",
      "number": 21
    },
    {
      "id": "midnight-22",
      "name": "The Enlightenment",
      "arcana": "oracle",
      "number": 22
    },
    {
      "id": "midnight-23",
      "name": "The Release",
      "arcana": "oracle",
      "number": 23
    },
    {
      "id": "midnight-24",
      "name": "The Titan",
      "arcana": "oracle",
      "number": 24
    },
    {
      "id": "midnight-25",
      "name": "Requiem of Roses",
      "arcana": "oracle",
      "number": 25
    },
    {
      "id": "midnight-26",
      "name": "The Sovereign's Oath",
      "arcana": "oracle",
      "number": 26
    },
    {
      "id": "midnight-27",
      "name": "The Watchful Eye",
      "arcana": "oracle",
      "number": 27
    },
    {
      "id": "midnight-28",
      "name": "The Fractured Veil",
      "arcana": "oracle",
      "number": 28
    },
    {
      "id": "midnight-29",
      "name": "The Abyssal Whisper",
      "arcana": "oracle",
      "number": 29
    },
    {
      "id": "midnight-30",
      "name": "Serpent's Embrace",
      "arcana": "oracle",
      "number": 30
    },
    {
      "id": "midnight-31",
      "name": "The Ascendant Warlord",
      "arcana": "oracle",
      "number": 31
    },
    {
      "id": "midnight-32",
      "name": "The Abyssal Dream",
      "arcana": "oracle",
      "number": 32
    },
    {
      "id": "midnight-33",
      "name": "Root of Creation",
      "arcana": "oracle",
      "number": 33
    },
    {
      "id": "midnight-34",
      "name": "The Timeless Bloom",
      "arcana": "oracle",
      "number": 34
    },
    {
      "id": "midnight-35",
      "name": "The Guardian Flame",
      "arcana": "oracle",
      "number": 35
    },
    {
      "id": "midnight-36",
      "name": "The Warden of Shadows",
      "arcana": "oracle",
      "number": 36
    },
    {
      "id": "midnight-37",
      "name": "The Withering Sage",
      "arcana": "oracle",
      "number": 37
    },
    {
      "id": "midnight-38",
      "name": "The Crimson Prophet",
      "arcana": "oracle",
      "number": 38
    },
    {
      "id": "midnight-39",
      "name": "The Infernal Ascent",
      "arcana": "oracle",
      "number": 39
    },
    {
      "id": "midnight-40",
      "name": "Veil of Despair",
      "arcana": "oracle",
      "number": 40
    },
    {
      "id": "midnight-41",
      "name": "Path of Serenity",
      "arcana": "oracle",
      "number": 41
    },
    {
      "id": "midnight-42",
      "name": "Crowned Ascension",
      "arcana": "oracle",
      "number": 42
    },
    {
      "id": "midnight-43",
      "name": "Infernal Pact",
      "arcana": "oracle",
      "number": 43
    },
    {
      "id": "midnight-44",
      "name": "Thorned Redemption",
      "arcana": "oracle",
      "number": 44
    },
    {
      "id": "midnight-45",
      "name": "The Sentinel",
      "arcana": "oracle",
      "number": 45
    },
    {
      "id": "midnight-46",
      "name": "The Infernal Warden",
      "arcana": "oracle",
      "number": 46
    },
    {
      "id": "midnight-47",
      "name": "The Blooming Veil",
      "arcana": "oracle",
      "number": 47
    },
    {
      "id": "midnight-48",
      "name": "The Radiant Decay",
      "arcana": "oracle",
      "number": 48
    },
    {
      "id": "midnight-49",
      "name": "The Ascendant",
      "arcana": "oracle",
      "number": 49
    },
    {
      "id": "midnight-50",
      "name": "The Bleeding Roots",
      "arcana": "oracle",
      "number": 50
    }
  ],
}

const summaries = {
  "midnight-1": {
    "upright": "Rebuild after a painful ending.",
    "reversed": "Holding on to what has already fallen apart.",
    "reflection": "What are you ready to clear away?"
  },
  "midnight-2": {
    "upright": "Resilience grows as you meet adversity.",
    "reversed": "A pace that threatens to exhaust you.",
    "reflection": "What rhythm would make your ambition sustainable?"
  },
  "midnight-3": {
    "upright": "Past difficulties reveal strength you may not see.",
    "reversed": "A guarded exterior can become exhausting.",
    "reflection": "Where do old struggles still shape how you act?"
  },
  "midnight-4": {
    "upright": "Stay alert and protect your inner resolve.",
    "reversed": "Defenses so rigid that they shut out trust.",
    "reflection": "Is the thing you defend worth the cost?"
  },
  "midnight-5": {
    "upright": "Quiet observation reveals what others overlook.",
    "reversed": "Thinking in circles instead of taking the next step.",
    "reflection": "What has watching taught you that you can act on?"
  },
  "midnight-6": {
    "upright": "Disorder can give way to insight.",
    "reversed": "Scattered thoughts call for grounding.",
    "reflection": "What idea might emerge if you slow down?"
  },
  "midnight-7": {
    "upright": "Endings make fertile ground for new growth.",
    "reversed": "Refusing change keeps you stuck.",
    "reflection": "What can you carry forward from this ending?"
  },
  "midnight-8": {
    "upright": "Patience and quiet conviction sustain your purpose.",
    "reversed": "Indecision when the moment calls for movement.",
    "reflection": "When would acting serve you better than waiting?"
  },
  "midnight-9": {
    "upright": "Let uncertainty create room for inspiration.",
    "reversed": "A need for certainty that narrows your choices.",
    "reflection": "What opens up if you do not need the full map?"
  },
  "midnight-10": {
    "upright": "A protective persona hides part of who you are.",
    "reversed": "Believing the story you tell to avoid an uncomfortable truth.",
    "reflection": "What would honesty make possible?"
  },
  "midnight-11": {
    "upright": "An unexpected change is about to demand your attention.",
    "reversed": "Fear of disruption can make adapting harder.",
    "reflection": "What can you prepare for without needing control?"
  },
  "midnight-12": {
    "upright": "Kindness and composure can protect you.",
    "reversed": "Giving so much that you neglect your own limits.",
    "reflection": "What boundary would make your care sustainable?"
  },
  "midnight-13": {
    "upright": "Impermanence makes the present precious.",
    "reversed": "Fear of loss obscures the possibility of renewal.",
    "reflection": "What can you appreciate precisely because it will change?"
  },
  "midnight-14": {
    "upright": "Renewal comes from allowing power to change form.",
    "reversed": "Past wins crowd out the next stage of growth.",
    "reflection": "Which old success have you outgrown?"
  },
  "midnight-15": {
    "upright": "Passion can propel creative change.",
    "reversed": "Ambition without focus drains energy.",
    "reflection": "Where could you direct your effort most deliberately?"
  },
  "midnight-16": {
    "upright": "The fears and desires you avoid can become creative material.",
    "reversed": "Exploration without grounding risks overwhelm.",
    "reflection": "Which fear might become a starting point?"
  },
  "midnight-17": {
    "upright": "Use seasoned wisdom to support new growth.",
    "reversed": "Refusing to adapt can waste good potential.",
    "reflection": "What did the past teach you that helps now?"
  },
  "midnight-18": {
    "upright": "Meet an overwhelming challenge with steadiness and strength.",
    "reversed": "Fear and disorder are beginning to take over.",
    "reflection": "What helps you regain your footing under pressure?"
  },
  "midnight-19": {
    "upright": "Pain and imperfection can become sources of resilience.",
    "reversed": "Old injuries dominate when healing is resisted.",
    "reflection": "Which experience can you draw strength from now?"
  },
  "midnight-20": {
    "upright": "Solitude can protect something fragile and valuable.",
    "reversed": "Secrecy or withdrawal can become isolation.",
    "reflection": "Is keeping this to yourself helping it grow?"
  },
  "midnight-21": {
    "upright": "Charisma and instinct can steer change.",
    "reversed": "Influence turns into manipulation or entanglement.",
    "reflection": "Who is affected by how you use your influence?"
  },
  "midnight-22": {
    "upright": "Stillness makes room for clarity and inner understanding.",
    "reversed": "Outside pressure drowns out your judgment.",
    "reflection": "What do you notice once the noise falls away?"
  },
  "midnight-23": {
    "upright": "Expressing pent-up feelings can bring relief.",
    "reversed": "Bottled-up pain creates unnecessary conflict.",
    "reflection": "What feeling needs a safe outlet?"
  },
  "midnight-24": {
    "upright": "Strength comes with the responsibility to protect.",
    "reversed": "Too much responsibility, or power used without care.",
    "reflection": "Does your strength make space for others?"
  },
  "midnight-25": {
    "upright": "Honor a loss by carrying forward its lessons.",
    "reversed": "Regret or nostalgia keeps you living in the past.",
    "reflection": "How can you remember without standing still?"
  },
  "midnight-26": {
    "upright": "Lead with integrity and accept difficult responsibilities.",
    "reversed": "Control or avoidance can displace ethical judgment.",
    "reflection": "Would you stand behind this decision openly?"
  },
  "midnight-27": {
    "upright": "Awareness and instinct can show you what matters.",
    "reversed": "Fixating on small details hides the wider situation.",
    "reflection": "What becomes clear when you step back?"
  },
  "midnight-28": {
    "upright": "Vulnerability exposes realities you had not noticed.",
    "reversed": "Denial keeps what hurts or matters out of view.",
    "reflection": "What assumption is ready to be reconsidered?"
  },
  "midnight-29": {
    "upright": "Face the fears and feelings beneath your awareness.",
    "reversed": "Avoidance or dread gives those feelings more power.",
    "reflection": "What is the smallest safe step toward that fear?"
  },
  "midnight-30": {
    "upright": "A tempting desire can invite a change in identity.",
    "reversed": "An alluring pattern becomes a trap.",
    "reflection": "What would you have to shed to move differently?"
  },
  "midnight-31": {
    "upright": "Discipline turns raw force into purposeful action.",
    "reversed": "Dominance or aggression erodes judgment.",
    "reflection": "How could your strength help someone besides you?"
  },
  "midnight-32": {
    "upright": "Dreams and imagination can uncover new ideas.",
    "reversed": "Fantasy becomes a refuge from an issue that needs attention.",
    "reflection": "What does this dream illuminate, and what does it distract from?"
  },
  "midnight-33": {
    "upright": "Creative growth needs roots in who you are.",
    "reversed": "Losing touch with those roots can stall good ideas.",
    "reflection": "What keeps your ambitions grounded?"
  },
  "midnight-34": {
    "upright": "Build something lasting while accepting change.",
    "reversed": "Attachment to what was makes renewal difficult.",
    "reflection": "What is ready to thrive even as other things end?"
  },
  "midnight-35": {
    "upright": "Directed passion can protect and guide.",
    "reversed": "Anger or recklessness makes strength destructive.",
    "reflection": "Are your strongest feelings serving your purpose?"
  },
  "midnight-36": {
    "upright": "Facing what is hidden can turn fear into resolve.",
    "reversed": "Suppression makes it harder to see events clearly.",
    "reflection": "What avoided truth could clarify your next step?"
  },
  "midnight-37": {
    "upright": "Loss and transition can teach acceptance.",
    "reversed": "Regret or fear can keep an ending from teaching you anything.",
    "reflection": "What do you understand now that you did not before?"
  },
  "midnight-38": {
    "upright": "Clarity and inner conviction can guide responsible action.",
    "reversed": "Arrogance can turn a conviction into a distortion.",
    "reflection": "How can you share insight while staying humble?"
  },
  "midnight-39": {
    "upright": "Determined ambition can carry you through hard odds.",
    "reversed": "Pursuing power blindly can damage what matters.",
    "reflection": "What limit would keep this goal from costing too much?"
  },
  "midnight-40": {
    "upright": "Concealed hurt weighs on everyday life.",
    "reversed": "Naming your pain can turn it into clarity and resolve.",
    "reflection": "What has become too heavy to keep unspoken?"
  },
  "midnight-41": {
    "upright": "Moving with life’s rhythms can restore peace.",
    "reversed": "Trying to force control can create turbulence or stagnation.",
    "reflection": "Where would loosening your grip help?"
  },
  "midnight-42": {
    "upright": "Use authority with grace and sound judgment.",
    "reversed": "Pride can disconnect leadership from empathy.",
    "reflection": "What would a humble use of your influence look like?"
  },
  "midnight-43": {
    "upright": "A desire for power or forbidden knowledge tests your values.",
    "reversed": "Breaking a harmful bond restores personal choice.",
    "reflection": "Which bargain would cost more freedom than it offers?"
  },
  "midnight-44": {
    "upright": "Pain can become a teacher without defining you.",
    "reversed": "Refusing to tend a wound keeps it active.",
    "reflection": "What have you learned that will help you heal?"
  },
  "midnight-45": {
    "upright": "Watchfulness and firm boundaries can protect you during disruption.",
    "reversed": "Overprotection closes off opportunity and growth.",
    "reflection": "Which defense needs a door rather than another lock?"
  },
  "midnight-46": {
    "upright": "Give intense protective instincts a deliberate direction.",
    "reversed": "Unchecked anger or fear can turn against you.",
    "reflection": "What constructive action could carry this intensity?"
  },
  "midnight-47": {
    "upright": "Seeing past appearances creates room for renewal.",
    "reversed": "Comforting falsehoods can keep you from changing.",
    "reflection": "What reality are you ready to see clearly?"
  },
  "midnight-48": {
    "upright": "Letting something end can make space for regeneration.",
    "reversed": "Clinging to what is spent delays the next cycle.",
    "reflection": "What could grow in the space you clear?"
  },
  "midnight-49": {
    "upright": "Meet a higher goal with clarity and resolve.",
    "reversed": "Pride or aimlessness can pull you away from your purpose.",
    "reflection": "Which challenge would move you toward the life you want?"
  },
  "midnight-50": {
    "upright": "Your personal and family history can carry both hurt and strength.",
    "reversed": "Unaddressed wounds can disconnect you from your foundation.",
    "reflection": "Which part of your history is worth nurturing or healing?"
  }
}

export function getOracleGuide(id: string, guidebook?: MidnightGuidebook): OracleGuide | undefined {
  return guidebook?.cards[id] ?? (summaries as Record<string, OracleGuide | undefined>)[id]
}
