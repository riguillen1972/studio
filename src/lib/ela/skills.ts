// ELA lesson map for grades 6–8 (LEARNING_ENGINE_SPEC.md section 7.2). Each entry is one lesson.
// IDs start with "e" so they never clash with math skill IDs ("6.ratios").
//
// `type` is the content router (spec section 2): word work teaches morphemes as facts plus a
// procedure (break the word into parts); reading is concept work inside a topic set; sentence
// combining is a procedure. `prereqs` and `next` link lessons into progressions, so the engine can
// add just-in-time mini-lessons and grade-ahead Challenge items.

export type ElaStrand = "word" | "reading" | "sentence";
export type ElaType = "procedure" | "fact" | "concept" | "judgment";

export interface ElaSkill {
  id: string;
  grade: 6 | 7 | 8;
  strand: ElaStrand;
  kind: "word_work" | "reading" | "sentence";
  type: ElaType;
  name: string;
  /** Common Core codes. */
  standard: string;
  /** What the lesson covers, for the writer. */
  brief: string;
  prereqs: string[];
  /** Reading only: the topic set and the passage's place in it. */
  set?: { id: string; title: string; subject: "science" | "history" | "arts"; order: number; structure: string };
}

const word = (grade: 6 | 7 | 8, slug: string, name: string, brief: string, prereqs: string[] = []): ElaSkill => ({
  id: `e${grade}.${slug}`, grade, strand: "word", kind: "word_work", type: "procedure", name,
  standard: `L.${grade}.4b`, brief, prereqs,
});
const sentence = (grade: 6 | 7 | 8, slug: string, name: string, standard: string, brief: string, prereqs: string[] = []): ElaSkill => ({
  id: `e${grade}.${slug}`, grade, strand: "sentence", kind: "sentence", type: "procedure", name, standard, brief, prereqs,
});
/** A topic set: five linked passages, read in order. */
const set = (grade: 6 | 7 | 8, setSlug: string, title: string, subject: "science" | "history" | "arts", standard: string,
  passages: [slug: string, name: string, structure: string, brief: string][]): ElaSkill[] =>
  passages.map(([slug, name, structure, brief], i) => ({
    id: `e${grade}.${setSlug}-${slug}`, grade, strand: "reading", kind: "reading", type: "concept", name,
    standard, brief, prereqs: i === 0 ? [] : [`e${grade}.${setSlug}-${passages[i - 1][0]}`],
    set: { id: `e${grade}.${setSlug}`, title, subject, order: i + 1, structure },
  }));

export const ELA_SKILLS: ElaSkill[] = [
  // ---------- Grade 6 ----------
  word(6, "roots-carry-throw-pull", "Roots: port, ject, tract, rupt", "Latin roots port (carry), ject (throw), tract (pull), rupt (break): transport, eject, tractor, erupt, interrupt."),
  word(6, "roots-see-say-write", "Roots: spect, vis, dict, scrib", "Latin roots spect (look), vis/vid (see), dict (say), scrib/script (write): inspect, visible, predict, describe, manuscript."),
  word(6, "prefixes-not", "Prefixes that mean not", "un-, in-/im-/il-/ir-, dis-, non-: unfair, impossible, illegal, irregular, disagree, nonfiction. When in- changes spelling.", ["e6.roots-carry-throw-pull"]),
  word(6, "prefixes-time-place", "Prefixes for time and place", "pre- (before), post- (after), re- (again/back), sub- (under), inter- (between): preview, postpone, rebuild, submarine, interstate.", ["e6.prefixes-not"]),
  word(6, "number-prefixes", "Number prefixes", "uni-/mono- (one), bi- (two), tri- (three), cent- (hundred), multi- (many): unicycle, monorail, bilingual, tripod, century, multicolored."),
  word(6, "greek-sound-light-far", "Greek roots: graph, phon, tele, photo, scope", "graph (write/draw), phon (sound), tele (far), photo (light), scope (look at): telephone, photograph, microscope, telescope, phonics.", ["e6.roots-see-say-write"]),
  word(6, "suffixes-nouns", "Suffixes that make nouns", "-tion/-sion, -ment, -ness, -ity turn verbs and adjectives into nouns: eruption, movement, kindness, ability. Spelling changes.", ["e6.roots-carry-throw-pull"]),
  word(6, "suffixes-adjectives", "Suffixes that make adjectives", "-ous, -ful, -less, -able/-ible, -ive: dangerous, hopeful, careless, readable, visible, active.", ["e6.suffixes-nouns"]),

  ...set(6, "volcanoes", "Volcanoes and the Ring of Fire", "science", "RI.6.1, RI.6.2, RI.6.4, RI.6.5", [
    ["what-is", "What is a volcano?", "description", "Parts of a volcano (magma chamber, vent, crater, lava), active/dormant/extinct."],
    ["eruption", "How an eruption happens", "sequence", "Magma rises, pressure and gas build, the eruption, lava and ash, cooling into new rock."],
    ["types", "Shield and composite volcanoes", "compare_contrast", "Mauna Loa vs. Mount Fuji: shape, lava type, how they erupt."],
    ["st-helens", "Mount St. Helens, 1980", "cause_effect", "The bulge, the landslide, the sideways blast, the effects on forests, rivers and wildlife, and the recovery."],
    ["living-near", "Living near volcanoes", "problem_solution", "Why people live near volcanoes (rich soil, geothermal power) and how scientists warn them (seismometers, gas sensors, evacuation plans)."],
  ]),
  ...set(6, "nile", "Ancient Egypt and the Nile", "history", "RI.6.1, RI.6.2, RI.6.3, RI.6.5", [
    ["gift", "The gift of the Nile", "description", "The river, the desert, the black soil, papyrus, why Egypt grew along the Nile."],
    ["flood-year", "The flood calendar", "sequence", "Flooding, growing and harvest seasons; nilometers; planning the year around the river."],
    ["two-lands", "Upper and Lower Egypt", "compare_contrast", "The two kingdoms, their crowns and symbols, and how Narmer joined them."],
    ["pyramids", "How the pyramids were built", "problem_solution", "Moving huge stones, ramps, organized paid work crews, measuring and planning."],
    ["rosetta", "Cracking the code of the Rosetta Stone", "narrative", "Finding the stone, three scripts, Champollion's breakthrough, what it unlocked."],
  ]),
  ...set(6, "messages", "Sending Messages Across the World", "history", "RI.6.1, RI.6.3, RI.6.5, RI.6.6", [
    ["printing-press", "Gutenberg's printing press", "cause_effect", "Movable type, faster books, cheaper Bibles and books, more people learning to read."],
    ["telegraph", "The telegraph and Morse code", "sequence", "How a telegraph sends a message: key, electric pulses, wire, sounder; dots and dashes."],
    ["telephone", "Telegraph or telephone?", "compare_contrast", "What each could do, who could use it, how they changed daily life."],
    ["radio", "Radio waves without wires", "description", "What radio waves are, transmitters and receivers, early radio broadcasts."],
    ["internet", "Keeping messages safe online", "problem_solution", "Messages broken into packets, lost packets resent, passwords and encryption protecting them."],
  ]),
  ...set(6, "oceans", "Exploring the Ocean", "science", "RI.6.1, RI.6.2, RI.6.4, RI.6.5", [
    ["zones", "Layers of the ocean", "description", "Sunlight, twilight and midnight zones: light, temperature, pressure, who lives there."],
    ["tides", "Why tides rise and fall", "cause_effect", "The Moon's pull, two bulges, high and low tide twice a day, spring and neap tides."],
    ["reefs", "Coral reefs and kelp forests", "compare_contrast", "Where each grows, what builds them, the animals they shelter."],
    ["deep-dive", "The deepest dive", "narrative", "The 1960 Trieste dive to the Challenger Deep and what the explorers saw."],
    ["plastic", "Cleaning up ocean plastic", "problem_solution", "How plastic reaches the ocean, why it harms animals, and cleanup and prevention ideas."],
  ]),

  sentence(6, "combine-and-but-so", "Combining with and, but and so", "L.6.3a, W.6.2c", "Join two short sentences with a comma and and/but/so, choosing the word that shows the relationship."),
  sentence(6, "combine-because-although", "Combining with because, although and when", "L.6.3a, L.6.1", "Join with a subordinating word that shows cause, contrast or time; comma rule when the clause comes first.", ["e6.combine-and-but-so"]),
  sentence(6, "combine-who-which", "Combining with who and which", "L.6.3a, L.6.1", "Embed one sentence inside another with a who/which clause; commas around extra information.", ["e6.combine-because-although"]),
  sentence(6, "combine-adjectives", "Combining by moving describing words", "L.6.3a", "Fold an adjective or prepositional phrase from one sentence into another instead of repeating the noun.", ["e6.combine-and-but-so"]),

  // ---------- Grade 7 ----------
  word(7, "greek-life-earth-study", "Greek roots: bio, geo, logy, chron", "bio (life), geo (earth), -logy (study of), chron (time), meter (measure): biology, geography, chronological, thermometer.", ["e6.greek-sound-light-far"]),
  word(7, "roots-water-heat", "Roots: hydr, aqua, therm, dyn", "hydr/aqua (water), therm (heat), dyn (power), electr: hydrant, aquarium, thermal, dynamite.", ["e7.greek-life-earth-study"]),
  word(7, "roots-hear-call-turn", "Roots: aud, voc, vert, mit", "aud (hear), voc/vok (call, voice), vert/vers (turn), mit/miss (send): audience, vocal, revoke, reverse, transmit.", ["e6.roots-see-say-write"]),
  word(7, "roots-build-shape-break", "Roots: struct, form, fract, cap", "struct (build), form (shape), fract/frag (break), cap/capt (take): construct, transform, fraction, fragile, capture.", ["e6.roots-carry-throw-pull"]),
  word(7, "roots-believe-true", "Roots: cred, fid, ver, jud", "cred (believe), fid (trust), ver (true), jud (judge): credible, confide, verify, prejudice.", ["e7.roots-hear-call-turn"]),
  word(7, "prefixes-against-for", "Prefixes: anti-, contra-, pro-, counter-", "Against and for: antibiotic, contradict, proactive, counterattack.", ["e6.prefixes-time-place"]),
  word(7, "prefixes-across-between", "Prefixes: trans-, inter-, intra-, circum-", "trans (across), inter (between), intra (within), circum (around): transport, international, intramural, circumference.", ["e6.prefixes-time-place"]),
  word(7, "suffixes-people-verbs", "Suffixes: -ist, -ian, -ize, -ify", "People who do something and suffixes that make verbs: scientist, historian, organize, simplify.", ["e6.suffixes-adjectives"]),

  ...set(7, "body-defenses", "How Your Body Fights Germs", "science", "RI.7.1, RI.7.2, RI.7.4, RI.7.5", [
    ["barriers", "Your body's first walls", "description", "Skin, mucus, tears, stomach acid as barriers."],
    ["white-cells", "White blood cells on patrol", "sequence", "How white blood cells find, surround and destroy germs; fever and swelling."],
    ["bacteria-virus", "Bacteria or virus?", "compare_contrast", "Size, how they reproduce, how they make us sick, why antibiotics work on one and not the other."],
    ["vaccines", "How vaccines teach the body", "cause_effect", "Memory cells, antibodies, why a vaccine prevents serious illness."],
    ["handwashing", "The doctor who said wash your hands", "problem_solution", "Semmelweis, childbed fever, handwashing with chlorinated water, and why it took years to catch on."],
  ]),
  ...set(7, "rome-engineering", "Engineering Ancient Rome", "history", "RI.7.1, RI.7.3, RI.7.5, RI.7.6", [
    ["roads", "All roads lead to Rome", "description", "Layers of a Roman road, milestones, why roads held the empire together."],
    ["aqueducts", "Bringing water to the city", "problem_solution", "How aqueducts carried water downhill for miles using gentle slopes and arches."],
    ["concrete", "Roman concrete that lasts", "cause_effect", "Volcanic ash, lime and seawater; why some Roman harbors still stand."],
    ["colosseum", "Building the Colosseum", "sequence", "Draining the lake, foundations, arches, seating, the awning."],
    ["arch-vs-beam", "The arch and the beam", "compare_contrast", "How each carries weight, what each can span, where Romans used arches."],
  ]),
  ...set(7, "weather", "Wild Weather", "science", "RI.7.1, RI.7.2, RI.7.4, RI.7.5", [
    ["air-masses", "When air masses meet", "cause_effect", "Warm and cold fronts and the weather they bring."],
    ["hurricanes", "Inside a hurricane", "description", "Eye, eyewall, rain bands, storm surge, categories."],
    ["tornado-hurricane", "Tornadoes and hurricanes", "compare_contrast", "Size, where they form, how long they last, warning time."],
    ["forecasting", "How a forecast is made", "sequence", "Weather stations, balloons, satellites, computer models, the forecaster's judgment."],
    ["storm-ready", "Getting storm-ready", "problem_solution", "Warnings vs. watches, safe rooms, emergency kits, community sirens."],
  ]),
  ...set(7, "recorded-sound", "The Story of Recorded Sound", "arts", "RI.7.1, RI.7.3, RI.7.5, RI.7.6", [
    ["phonograph", "Edison's talking machine", "narrative", "Edison records \"Mary had a little lamb\" on tinfoil in 1877."],
    ["how-sound", "How sound is recorded", "sequence", "Vibrations, a needle cutting grooves, playing the grooves back."],
    ["vinyl-digital", "Records and digital files", "compare_contrast", "Grooves vs. numbers, sound quality, wear, sharing."],
    ["radio-music", "Radio brings music home", "cause_effect", "Radio broadcasts spread music styles and made performers famous nationwide."],
    ["preserving", "Saving old recordings", "problem_solution", "Wax cylinders crack and tapes fade; libraries digitize them."],
  ]),

  sentence(7, "combine-clauses", "Combining with dependent clauses", "L.7.1b, L.7.3a", "Choose among simple, compound, complex and compound-complex sentences to show how ideas relate.", ["e6.combine-who-which"]),
  sentence(7, "transitions", "Transitions between sentences", "W.7.2c, L.7.3a", "However, as a result, for example, in addition: connecting ideas across sentences with the right transition and punctuation.", ["e7.combine-clauses"]),
  sentence(7, "combine-phrases", "Combining with -ing and -ed phrases", "L.7.1a, L.7.3a", "Fold an action into another sentence with a participial phrase, and avoid dangling modifiers.", ["e7.combine-clauses"]),
  sentence(7, "cut-wordiness", "Cutting extra words", "L.7.3a", "Combine and trim so every word does a job: remove repeats and empty phrases.", ["e7.transitions"]),

  // ---------- Grade 8 ----------
  word(8, "roots-good-bad", "Roots: bene, mal, path, phil", "bene (good), mal (bad), path (feeling, disease), phil (love): benefit, malfunction, sympathy, philosophy.", ["e7.roots-believe-true"]),
  word(8, "roots-go-yield", "Roots: ced/ceed/cess, grad/gress, vent", "Going and coming: proceed, recess, gradual, progress, prevent, convention.", ["e7.prefixes-across-between"]),
  word(8, "roots-body-change", "Greek roots: morph, phys, psych, gen", "morph (shape), phys (nature, body), psych (mind), gen (birth, kind): metamorphosis, physical, psychology, genetic.", ["e7.greek-life-earth-study"]),
  word(8, "roots-law-rule", "Roots: leg, jur, cracy, arch", "leg (law), jur/jus (law, right), -cracy (rule by), arch (ruler): legislate, jury, justice, democracy, monarchy.", ["e7.roots-believe-true"]),
  word(8, "roots-hand-foot-head", "Roots: man, ped/pod, cap/capit, corp", "man (hand), ped/pod (foot), capit (head), corp (body): manual, pedestrian, capital, corporation.", ["e7.roots-build-shape-break"]),
  word(8, "prefixes-amount", "Prefixes: semi-, hemi-, poly-, omni-, equi-", "Half, many, all, equal: semicircle, hemisphere, polygon, omnivore, equilateral.", ["e6.number-prefixes"]),
  word(8, "academic-words", "Academic words from roots", "analyze, evaluate, synthesize, infer, hypothesis, significant: break academic words into parts.", ["e8.roots-body-change"]),
  word(8, "suffixes-review", "Suffixes change the job of a word", "Same root, different suffix: produce/production/productive/productivity; choosing the right form in a sentence.", ["e7.suffixes-people-verbs"]),

  ...set(8, "electricity", "The Race to Light the World", "history", "RI.8.1, RI.8.3, RI.8.5, RI.8.6", [
    ["light-bulb", "Finding a filament that lasts", "problem_solution", "Edison's team tests thousands of materials; carbonized bamboo burns for over 1,000 hours."],
    ["ac-dc", "Direct and alternating current", "compare_contrast", "Edison's DC and Tesla and Westinghouse's AC: how far each travels, transformers."],
    ["power-grid", "From the power plant to your outlet", "sequence", "Generator, step-up transformer, high-voltage lines, substation, step-down transformer, home."],
    ["niagara", "Lighting Buffalo from Niagara Falls", "narrative", "The 1896 Niagara Falls power plant sends AC power to Buffalo."],
    ["electric-life", "How electricity changed daily life", "cause_effect", "Longer workdays, factories, appliances, cities at night."],
  ]),
  ...set(8, "constitution", "Building the Constitution", "history", "RI.8.1, RI.8.2, RI.8.5, RI.8.6", [
    ["articles", "A government too weak", "problem_solution", "Problems under the Articles of Confederation and the call for a convention."],
    ["convention", "The summer in Philadelphia", "sequence", "May to September 1787: debates, compromises, signing."],
    ["compromise", "Big states and small states", "compare_contrast", "The Virginia and New Jersey plans and the Great Compromise."],
    ["branches", "Three branches, checks and balances", "description", "Legislative, executive, judicial, and how each checks the others."],
    ["bill-of-rights", "Why the Bill of Rights was added", "cause_effect", "Fears of a strong government led to ten amendments protecting rights."],
  ]),
  ...set(8, "heredity", "Traits and Heredity", "science", "RI.8.1, RI.8.2, RI.8.4, RI.8.5", [
    ["mendel", "Mendel's pea plants", "narrative", "Gregor Mendel's experiments in his monastery garden."],
    ["genes", "Genes, chromosomes and DNA", "description", "Where genes are and what they do."],
    ["dominant", "Dominant and recessive traits", "compare_contrast", "How a hidden trait can skip a generation; Punnett squares."],
    ["mutations", "When genes change", "cause_effect", "Mutations: harmful, helpful and neutral, and how they arise."],
    ["inherited-traits", "Inherited or learned?", "compare_contrast", "Traits from parents vs. skills learned during life."],
  ]),
  ...set(8, "industrial", "The Industrial Revolution", "history", "RI.8.1, RI.8.3, RI.8.5, RI.8.6", [
    ["steam", "The power of steam", "cause_effect", "Watt's improved steam engine powers factories, trains and ships."],
    ["factory", "From workshop to factory", "compare_contrast", "Making cloth by hand at home vs. in a mill."],
    ["assembly-line", "The moving assembly line", "sequence", "How Ford's line built a car step by step, and the time it saved."],
    ["child-labor", "Children at work", "problem_solution", "Children in mills and mines, reformers, photographs by Lewis Hine, and labor laws."],
    ["cities", "Cities that grew overnight", "description", "Crowded neighborhoods, new transit, parks and public water."],
  ]),

  sentence(8, "active-passive", "Active and passive sentences", "L.8.1b, L.8.3a", "When to use active or passive voice, and combining sentences without switching voice by accident.", ["e7.combine-phrases"]),
  sentence(8, "parallel", "Combining with parallel structure", "L.8.1, L.8.3a", "Lists and pairs in the same grammatical form: not only… but also, either… or.", ["e7.combine-clauses"]),
  sentence(8, "appositives-absolutes", "Appositives and absolute phrases", "L.8.3a", "Rename a noun with an appositive; add a detail with an absolute phrase (Her hands shaking, she…).", ["e8.parallel"]),
  sentence(8, "varied-sentences", "Varying sentence beginnings and length", "L.8.3a, W.8.3d", "Revise a paragraph by combining and varying openings for style.", ["e8.appositives-absolutes"]),
];

export const ELA_SKILLS_BY_ID: Record<string, ElaSkill> = Object.fromEntries(ELA_SKILLS.map((s) => [s.id, s]));

export const getElaSkill = (id: string): ElaSkill | undefined => ELA_SKILLS_BY_ID[id];

/** Next-grade lessons that build on a lesson (for Challenge items and acceleration). */
export function elaNextGrade(id: string): string[] {
  const s = ELA_SKILLS_BY_ID[id];
  if (!s) return [];
  return ELA_SKILLS.filter((n) => n.grade === s.grade + 1 && n.prereqs.includes(id)).map((n) => n.id);
}
