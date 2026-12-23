// ELA lesson map for grades 6–8 (LEARNING_ENGINE_SPEC.md section 7.2). Each entry is one lesson.
// IDs start with "e" so they never clash with math skill IDs ("6.ratios").
//
// `type` is the content router (spec section 2): word work teaches morphemes as facts plus a
// procedure (break the word into parts); reading is concept work inside a topic set; sentence
// combining is a procedure. `prereqs` and `next` link lessons into progressions, so the engine can
// add just-in-time mini-lessons and grade-ahead Challenge items.

export type ElaStrand = "word" | "reading" | "sentence" | "writing" | "literature" | "language";
export type ElaType = "procedure" | "fact" | "concept" | "judgment";

export interface ElaSkill {
  id: string;
  grade: 6 | 7 | 8;
  strand: ElaStrand;
  kind: "word_work" | "reading" | "sentence" | "writing" | "literature" | "language";
  type: ElaType;
  name: string;
  /** Common Core codes. */
  standard: string;
  /** What the lesson covers, for the writer. */
  brief: string;
  prereqs: string[];
  /** Reading only: the topic set and the passage's place in it. */
  set?: { id: string; title: string; subject: "science" | "history" | "arts"; order: number; structure: string };
  /** Literature only: the unit, the text's form and its literary focus. */
  unit?: { id: string; title: string; order: number; form: "story" | "poem" | "drama" | "myth" | "fable"; focus: string };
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

const CORE: ElaSkill[] = [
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

/** Writing lessons (SRSD strategy instruction, spec 7.2), building from paragraphs to full essays. */
const write = (grade: 6 | 7 | 8, slug: string, name: string, standard: string, brief: string, prereqs: string[] = []): ElaSkill => ({
  id: `e${grade}.${slug}`, grade, strand: "writing", kind: "writing", type: "judgment", name, standard, brief, prereqs,
});
/** A literature unit: five linked original texts, each with one literary focus. */
const unit = (grade: 6 | 7 | 8, unitSlug: string, title: string, standard: string,
  texts: [slug: string, name: string, form: "story" | "poem" | "drama" | "myth" | "fable", focus: string, brief: string][]): ElaSkill[] =>
  texts.map(([slug, name, form, focus, brief], i) => ({
    id: `e${grade}.${unitSlug}-${slug}`, grade, strand: "literature", kind: "literature", type: "judgment", name,
    standard, brief, prereqs: i === 0 ? [] : [`e${grade}.${unitSlug}-${texts[i - 1][0]}`],
    unit: { id: `e${grade}.${unitSlug}`, title, order: i + 1, form, focus },
  }));

const WRITING: ElaSkill[] = [
  // Grade 6
  write(6, "write-plan", "Plan before you write", "W.6.4, W.6.5", "POW: Pick my idea, Organize my notes, Write and say more. Brainstorm, sort notes into a simple organizer, then draft from the notes."),
  write(6, "write-opinion-paragraph", "An opinion paragraph with TREE", "W.6.1a, W.6.1b", "TREE: Topic sentence (claim), Reasons (2–3), Explain each reason, Ending. Prompt: should our school have a longer recess?", ["e6.write-plan"]),
  write(6, "write-evidence", "Choosing strong evidence", "W.6.1b, W.6.9", "Pick relevant, specific evidence (facts, examples, numbers) for a reason; reject evidence that is off topic or only opinion.", ["e6.write-opinion-paragraph"]),
  write(6, "write-argument-essay", "A five-paragraph argument", "W.6.1, W.6.4", "Introduction with claim, two body paragraphs each with a reason and evidence, a conclusion; transitions between paragraphs.", ["e6.write-evidence"]),
  write(6, "write-info-paragraph", "An informational paragraph with TIDE", "W.6.2a, W.6.2b", "TIDE: Topic, Important ideas, Details, Ending. Explain a topic from the volcano or ocean passages using facts and definitions.", ["e6.write-plan"]),
  write(6, "write-info-essay", "An informational essay", "W.6.2, W.6.4", "Organize facts into sections with a clear introduction, body paragraphs grouped by idea, precise vocabulary and a conclusion.", ["e6.write-info-paragraph"]),
  write(6, "write-summary", "Writing a summary", "RI.6.2, W.6.9", "Summarization rules: delete small details, group similar ideas, find or write the main-idea sentence, keep it short and in your own words.", ["e6.write-info-paragraph"]),
  write(6, "write-narrative-scene", "A narrative scene with dialogue", "W.6.3b, W.6.3d", "Show a moment with action, dialogue (punctuated correctly) and sensory details instead of telling.", ["e6.write-plan"]),
  write(6, "write-narrative-story", "A short story from beginning to end", "W.6.3, W.6.3c", "Story map: character, setting, problem, events in order with transitions, solution; an ending that wraps up the problem.", ["e6.write-narrative-scene"]),
  write(6, "write-revise", "Revising with ARMS", "W.6.5", "ARMS: Add, Remove, Move, Substitute. Revise a draft for clarity and detail before editing for mistakes.", ["e6.write-opinion-paragraph"]),
  // Grade 7
  write(7, "write-counterclaim", "Answering the other side", "W.7.1a, W.7.1b", "Acknowledge an opposing claim fairly, then answer it with a reason and evidence (a rebuttal).", ["e6.write-argument-essay"]),
  write(7, "write-cite-sources", "Quoting and paraphrasing sources", "W.7.8, W.7.1b", "Introduce a quotation, quote exactly, explain it; paraphrase in your own words; name the source.", ["e7.write-counterclaim"]),
  write(7, "write-argument-essay", "A multi-paragraph argument with a counterclaim", "W.7.1, W.7.4", "Claim, reasons with cited evidence, a counterclaim paragraph with rebuttal, a conclusion that follows from the argument.", ["e7.write-cite-sources"]),
  write(7, "write-compare-essay", "A compare-and-contrast essay", "W.7.2a, W.7.2c", "Point-by-point or block organization, comparison transitions, a thesis that says what the comparison shows.", ["e6.write-info-essay"]),
  write(7, "write-cause-effect", "A cause-and-effect explanation", "W.7.2, W.7.2c", "Explain a chain of causes and effects with clear transitions (as a result, therefore) using a science or history topic.", ["e7.write-compare-essay"]),
  write(7, "write-introductions", "Hooks and introductions", "W.7.2a, W.7.1a", "Hook (question, surprising fact, short scene), background, and a clear thesis; avoid announcing (“In this essay I will…”).", ["e6.write-argument-essay"]),
  write(7, "write-conclusions", "Strong conclusions", "W.7.1e, W.7.2f", "Restate the thesis in new words, sum up the key points, and leave the reader with a so-what.", ["e7.write-introductions"]),
  write(7, "write-research-notes", "Research notes in your own words", "W.7.7, W.7.8", "Take notes from a source as phrases, sort them by subtopic, track sources, avoid copying.", ["e7.write-cite-sources"]),
  write(7, "write-narrative-pacing", "Pacing a narrative", "W.7.3b, W.7.3c", "Slow down the important moment with detail and dialogue; speed through travel and waiting with summary and transitions.", ["e6.write-narrative-story"]),
  write(7, "write-formal-style", "Formal style for essays", "W.7.1d, W.7.2e", "Formal vs. informal language: no slang, precise words, third person where it fits, consistent tone.", ["e7.write-argument-essay"]),
  // Grade 8
  write(8, "write-evaluate-evidence", "Judging evidence and sources", "W.8.8, RI.8.8", "Decide whether evidence is relevant, sufficient and from a credible source; spot weak or irrelevant support.", ["e7.write-argument-essay"]),
  write(8, "write-argument-essay", "An argument essay with rebuttal", "W.8.1, W.8.4", "Claim distinguished from alternate claims, logically ordered reasons, credible evidence, counterclaim and rebuttal, formal conclusion.", ["e8.write-evaluate-evidence"]),
  write(8, "write-literary-analysis", "A literary analysis paragraph", "W.8.9a, RL.8.1", "Claim about a character or theme, a quotation as evidence, explanation of how the quotation supports the claim (CEI: claim, evidence, interpretation).", ["e7.write-cite-sources"]),
  write(8, "write-explanatory-sources", "An explanatory essay from sources", "W.8.2, W.8.8", "Synthesize information from two short sources into one organized explanation with citations and domain vocabulary.", ["e7.write-research-notes"]),
  write(8, "write-narrative-pov", "Point of view and flashback in narrative", "W.8.3a, W.8.3c", "Choose a narrator and keep the point of view steady; use a flashback signaled by transitions and verb tense.", ["e7.write-narrative-pacing"]),
  write(8, "write-synthesis", "Combining ideas from several sources", "W.8.7, W.8.8", "Find where sources agree and differ, organize by idea not by source, cite each one.", ["e8.write-explanatory-sources"]),
  write(8, "write-word-choice", "Precise words and tone", "W.8.2d, L.8.3", "Replace vague words with precise ones; match connotation and tone to purpose and audience.", ["e7.write-formal-style"]),
  write(8, "write-data", "Writing about data", "W.8.2b, RI.8.7", "Explain what a chart or table shows: name the trend, cite specific numbers, explain why it matters.", ["e8.write-explanatory-sources"]),
  write(8, "write-timed-essay", "Planning a timed essay", "W.8.4, W.8.10", "Read the prompt, underline the task, plan in five minutes, draft, and save time to reread; a full on-demand argument.", ["e8.write-argument-essay"]),
  write(8, "write-revise-edit", "Revising and editing for clarity", "W.8.5, L.8.3", "Revise for organization and concision, then edit for grammar, punctuation and spelling with a checklist.", ["e8.write-word-choice"]),
];

const LITERATURE: ElaSkill[] = [
  ...unit(6, "myths-fables", "Myths, Fables and Folktales", "RL.6.1, RL.6.2, RL.6.3", [
    ["fox-crow", "The Fox and the Crow, retold", "fable", "theme", "An original retelling of a fable about flattery; finding the lesson (theme) from what characters do and what happens."],
    ["why-tides", "Why the Sea Rises and Falls", "myth", "plot", "An original pourquoi tale explaining tides; plot: conflict, rising action, climax, resolution."],
    ["clever-weaver", "The Clever Weaver", "story", "character", "An original folktale where a poor weaver outwits a greedy king; character traits shown through actions and words."],
    ["star-river", "The Girl Who Crossed the Star River", "myth", "setting", "An original myth set in the night sky; how setting shapes what happens."],
    ["two-builders", "The Two Builders", "fable", "theme", "Two friends build houses, one hurried and one careful; comparing how two stories share a theme."],
  ]),
  ...unit(6, "poems-senses", "Poems of the Senses", "RL.6.4, RL.6.5, L.6.5a", [
    ["morning-market", "Morning Market", "poem", "figurative_language", "An original free-verse poem full of sensory images; imagery and similes."],
    ["thunder-drum", "Thunder Drum", "poem", "figurative_language", "An original poem using personification and onomatopoeia about a storm."],
    ["grandmother-hands", "My Grandmother's Hands", "poem", "mood_tone", "An original poem about a grandmother; how word choice creates a warm mood."],
    ["four-seasons-haiku", "Four Seasons in Haiku", "poem", "poetic_form", "Four original haiku; syllable pattern, a single image, a seasonal word."],
    ["lighthouse-keeper", "The Lighthouse Keeper's Night", "poem", "poetic_form", "An original rhyming narrative poem in stanzas; rhyme scheme, rhythm and how stanzas move the story."],
  ]),
  ...unit(7, "turning-points", "Turning Points", "RL.7.1, RL.7.2, RL.7.3", [
    ["tryouts", "Tryouts", "story", "character", "An original story: a student who freezes at basketball tryouts and how she changes; dynamic characters."],
    ["the-letter", "The Letter in the Attic", "story", "plot", "An original mystery-style story about a family letter; how events build suspense to a climax."],
    ["new-town", "New Town, Old Bike", "story", "point_of_view", "An original story told in first person by a boy who moves; what the narrator knows and doesn't."],
    ["science-fair", "The Science Fair Mix-Up", "drama", "dialogue", "An original one-scene play; how dialogue and stage directions reveal character and move the plot."],
    ["the-orchard", "The Orchard After the Storm", "story", "theme", "An original story about neighbors rebuilding; developing a theme over the course of a text."],
  ]),
  ...unit(7, "poems-voices", "Poems in Many Voices", "RL.7.4, RL.7.5, L.7.5a", [
    ["city-song", "City Song", "poem", "figurative_language", "An original poem with metaphors for a busy city."],
    ["the-runner", "The Runner", "poem", "poetic_form", "An original poem whose line breaks and repetition create rhythm and speed."],
    ["old-dog", "Ode to an Old Dog", "poem", "poetic_form", "An original ode; the ode form and its tone of praise."],
    ["two-voices", "Mountain and River: A Poem for Two Voices", "poem", "point_of_view", "An original poem for two voices; how two speakers' viewpoints contrast."],
    ["the-bridge", "The Bridge", "poem", "mood_tone", "An original poem that shifts mood from fear to hope; how word choice and imagery change tone."],
  ]),
  ...unit(8, "courage", "Stories of Courage", "RL.8.1, RL.8.2, RL.8.3", [
    ["the-flood", "The Night of the Flood", "story", "plot", "An original story of a family during a river flood; how dialogue and incidents propel action and reveal decisions."],
    ["the-debate", "The Debate", "story", "character", "An original story: a shy student argues for something she believes; how characters change through conflict."],
    ["dramatic-irony", "The Surprise Party", "drama", "point_of_view", "An original short play where the audience knows something the characters don't; dramatic irony."],
    ["the-mentor", "The Mentor", "story", "theme", "An original story about an old woodworker and a teen apprentice; theme developed through characters and setting."],
    ["frontier-diary", "A Frontier Diary", "story", "point_of_view", "Original diary entries of a fictional pioneer girl in 1850s Oregon; first-person point of view and historical setting (facts must be accurate)."],
  ]),
  ...unit(8, "poems-craft", "The Poet's Craft", "RL.8.4, RL.8.5, L.8.5a", [
    ["sonnet-sea", "Sonnet for the Sea", "poem", "poetic_form", "An original 14-line sonnet; rhyme scheme, iambic rhythm and the turn."],
    ["free-verse-city", "Night Shift", "poem", "figurative_language", "An original free-verse poem with extended metaphor."],
    ["ballad", "The Ballad of the Lost Lantern", "poem", "poetic_form", "An original ballad in quatrains that tells a story; refrain and rhyme."],
    ["allusion", "Goliath's Shadow", "poem", "figurative_language", "An original poem built on an allusion to David and Goliath; how allusion adds meaning."],
    ["compare-poems", "Two Poems About Home", "poem", "theme", "Two short original poems about home with different tones; comparing how form and word choice shape meaning."],
  ]),
];

/** Grammar, usage, punctuation and vocabulary skills, taught in use rather than by drills. */
const language = (grade: 6 | 7 | 8, slug: string, name: string, standard: string, brief: string, prereqs: string[] = []): ElaSkill => ({
  id: `e${grade}.lang-${slug}`, grade, strand: "language", kind: "language", type: "procedure", name, standard, brief,
  // A bare name is a lesson in the same grade; a full id ("e6.lang-clauses") links to another grade
  prereqs: prereqs.map((p) => (/^e[678]\./.test(p) ? p : `e${grade}.lang-${p}`)),
});

const LANGUAGE: ElaSkill[] = [
  // Sentences
  language(6, "subjects-predicates", "Subjects and predicates", "L.6.1", "Every sentence has a who or what (subject) and what it does or is (predicate); find the main noun and verb."),
  language(6, "four-kinds", "Four kinds of sentences", "L.6.1, L.6.2", "Statements, questions, commands (understood you) and exclamations; choosing one for effect and ending it correctly.", ["subjects-predicates"]),
  language(6, "compound-parts", "Compound subjects and predicates", "L.6.1", "Two subjects or two verbs sharing one sentence; no comma between two verbs.", ["subjects-predicates"]),
  language(6, "fragments", "Fixing sentence fragments", "L.6.1", "Spot a missing subject, missing verb or a stranded dependent clause, and fix it.", ["subjects-predicates"]),
  language(6, "run-ons", "Fixing run-on sentences", "L.6.1, L.6.2", "Run-ons and comma splices, and three fixes: a period, a semicolon, or a comma plus a joining word.", ["fragments"]),
  language(6, "clauses", "Independent and dependent clauses", "L.6.1", "Which clause can stand alone; simple, compound and complex sentences.", ["run-ons"]),
  // Nouns
  language(6, "nouns", "Common, proper and collective nouns", "L.6.1, L.6.2", "Specific nouns make writing clearer; when nouns are capitalized; team, flock, class."),
  language(6, "plurals", "Forming plural nouns", "L.6.2b", "-s, -es, y to ies, f to ves, irregular plurals and nouns that don't change.", ["nouns"]),
  language(6, "possessive-nouns", "Possessive nouns", "L.6.2", "Singular and plural possessives (the dog's, the dogs', the children's); plural or possessive?", ["plurals"]),
  // Verbs
  language(6, "action-linking", "Action, linking and helping verbs", "L.6.1", "Strong action verbs, linking verbs that connect the subject to a description, helping verbs in verb phrases.", ["subjects-predicates"]),
  language(6, "objects-complements", "Direct objects, indirect objects and complements", "L.6.1", "Who or what receives the action; nouns and adjectives after linking verbs.", ["action-linking"]),
  language(6, "tenses", "Past, present and future", "L.6.1", "Choosing a tense and keeping it steady through a paragraph.", ["action-linking"]),
  language(6, "irregular-verbs", "Irregular verbs", "L.6.1", "Went/gone, saw/seen, brought, broke/broken: past forms and the forms used with have.", ["tenses"]),
  language(6, "perfect-tenses", "Perfect tenses", "L.6.1", "Have, has and had plus a past participle to show which event came first.", ["irregular-verbs"]),
  language(6, "agreement", "Subject-verb agreement", "L.6.1", "Singular and plural subjects and verbs; ignoring words that come between them.", ["tenses"]),
  language(6, "tricky-agreement", "Tricky agreement", "L.6.1", "Compound subjects with and/or, there is/there are, each and everyone, collective nouns.", ["agreement"]),
  language(6, "confusing-verbs", "Confusing verb pairs", "L.6.1", "Lie/lay, sit/set, rise/raise, let/leave, teach/learn, can/may.", ["irregular-verbs"]),
  // Pronouns
  language(6, "pronoun-case", "Subject and object pronouns", "L.6.1a", "I/me, he/him, they/them, who/whom; compound subjects and objects (Sam and I, Sam and me).", ["subjects-predicates"]),
  language(6, "possessive-pronouns", "Possessive pronouns", "L.6.1a", "Its/it's, their/they're/there, your/you're, whose/who's.", ["pronoun-case"]),
  language(6, "intensive-reflexive", "Myself, yourself, themselves", "L.6.1b", "Reflexive and intensive pronouns, and when myself is wrong.", ["pronoun-case"]),
  language(6, "antecedents", "Pronouns that match", "L.6.1", "Pronoun-antecedent agreement in number, including everyone and each, and singular they.", ["pronoun-case"]),
  language(6, "pronoun-shifts", "Pronoun shifts", "L.6.1c", "Fixing jumps from I to you or from a student to they in one piece.", ["antecedents"]),
  language(6, "vague-pronouns", "Vague pronouns", "L.6.1d", "Fixing it, they, this and she when a reader can't tell who or what is meant.", ["antecedents"]),
  // Modifiers and connectors
  language(6, "adjectives", "Adjectives and articles", "L.6.1", "Precise adjectives, a/an/the, proper adjectives, and the natural order of adjectives.", ["nouns"]),
  language(6, "adverbs", "Adverbs", "L.6.1", "How, when, where and how much; adverb or adjective; good/well and bad/badly.", ["adjectives"]),
  language(6, "comparing", "Comparing with adjectives and adverbs", "L.6.1", "-er/-est, more/most, better/best, worse/worst; no double comparisons.", ["adverbs"]),
  language(6, "negatives", "Double negatives", "L.6.1", "One negative word is enough: no, not, never, hardly, nothing.", ["adverbs"]),
  language(6, "prepositional-phrases", "Prepositional phrases", "L.6.1", "Phrases that show place, time and direction, and putting them next to what they describe.", ["adjectives"]),
  language(6, "misplaced-modifiers", "Misplaced modifiers", "L.6.1", "Moving a phrase or a word like only so the sentence says what you mean.", ["prepositional-phrases"]),
  language(6, "conjunctions-interjections", "Conjunctions and interjections", "L.6.1, L.6.2", "Joining words, pairs (either/or, both/and) and punctuating interjections.", ["compound-parts"]),
  // Capitalization, punctuation and spelling
  language(6, "capitalization", "Capital letters", "L.6.2", "Names, places, titles of people, nationalities, languages, first words and quotations; what not to capitalize.", ["nouns"]),
  language(6, "commas-series", "Commas in lists, dates and addresses", "L.6.2", "Commas in a series, between equal adjectives, in dates, addresses and letters."),
  language(6, "commas-introductory", "Commas after openers", "L.6.2", "Commas after introductory words, phrases and clauses, and around names of people being spoken to.", ["commas-series"]),
  language(6, "extra-information", "Commas, parentheses and dashes", "L.6.2a", "Setting off extra information with commas, parentheses or dashes, and how each feels to a reader.", ["commas-introductory"]),
  language(6, "semicolons-colons", "Semicolons and colons", "L.6.2", "A semicolon between two related sentences; a colon before a list or explanation after a complete sentence.", ["run-ons"]),
  language(6, "dialogue", "Punctuating dialogue", "L.6.2", "Quotation marks, commas, end marks and new paragraphs for each speaker; direct and indirect quotations.", ["capitalization"]),
  language(6, "titles", "Writing titles", "L.6.2", "Italics or underlining for books and movies, quotation marks for short stories, poems and songs; capitals in titles.", ["capitalization"]),
  language(6, "apostrophes", "Contractions and apostrophes", "L.6.2", "Where the apostrophe goes in contractions, possessives, and never in ordinary plurals.", ["possessive-nouns"]),
  language(6, "homophones", "Words that sound alike", "L.6.2b", "To/too/two, then/than, affect/effect, accept/except, hear/here, passed/past."),
  language(6, "spelling", "Spelling rules that work", "L.6.2b", "Doubling the final consonant, dropping silent e, changing y to i, and ie or ei.", ["plurals"]),
  // Vocabulary and style
  language(6, "similes-idioms", "Figurative language in your writing", "L.6.5a", "Similes, metaphors, personification and idioms: what they mean and writing fresh ones."),
  language(6, "word-relationships", "Synonyms, antonyms and analogies", "L.6.5b", "Using relationships between words (cause/effect, part/whole, item/category) to understand each word."),
  language(6, "connotation", "Shades of meaning", "L.6.5c", "Stingy, thrifty, economical: words with similar meanings and different feelings.", ["word-relationships"]),
  language(6, "dictionary", "Using a dictionary and thesaurus", "L.6.4c, L.6.4d", "Finding pronunciation, part of speech and the right meaning; choosing a synonym that fits."),
  language(6, "formal-informal", "Formal and informal English", "L.6.1e, L.6.3b", "Matching word choice to the reader: a text to a friend, an email to a teacher, an essay.", ["connotation"]),
  language(6, "sentence-variety", "Varying your sentences", "L.6.3a", "Changing sentence lengths and openings so a paragraph sounds smooth.", ["clauses", "prepositional-phrases"]),
  // Grade 7: phrases and clauses
  language(7, "phrases-clauses", "Phrase or clause?", "L.7.1a", "A clause has a subject and a verb; a phrase doesn't. What each one adds to a sentence.", ["e6.lang-clauses"]),
  language(7, "prepositional-jobs", "Prepositional phrases at work", "L.7.1a", "The same kind of phrase can describe a noun (the book on the shelf) or a verb (ran across the field); stacking phrases without confusing the reader.", ["phrases-clauses", "e6.lang-prepositional-phrases"]),
  language(7, "appositives", "Appositives", "L.7.1a, L.7.2", "Renaming a noun right beside it; commas when the name is extra, none when it is needed to know which one.", ["phrases-clauses"]),
  language(7, "adjective-clauses", "Clauses that describe nouns", "L.7.1a", "Who, whom, whose, which and that clauses, placed right after the noun they describe.", ["phrases-clauses"]),
  language(7, "adverb-clauses", "Clauses that tell when, why and how", "L.7.1a", "After, because, unless, although, if: the relationship each one shows, and the comma when the clause comes first.", ["phrases-clauses"]),
  language(7, "noun-clauses", "Clauses that act as nouns", "L.7.1a", "What she said, that he won, why it broke: clauses used as subjects and objects.", ["adjective-clauses"]),
  language(7, "essential-clauses", "That or which?", "L.7.1a, L.7.2", "Needed and extra clauses: no commas around information that tells which one, commas around information that could be lifted out.", ["adjective-clauses"]),
  language(7, "sentence-structures", "Simple, compound, complex, compound-complex", "L.7.1b", "Naming the four sentence structures by counting clauses, and choosing one that fits the idea.", ["adverb-clauses", "adjective-clauses"]),
  language(7, "dangling-modifiers", "Dangling modifiers", "L.7.1c", "Opening phrases that describe the wrong thing (Walking home, the rain started) and two ways to fix them.", ["phrases-clauses", "e6.lang-misplaced-modifiers"]),
  language(7, "two-way-modifiers", "Modifiers that point two ways", "L.7.1c", "A modifier between two things it could describe (Students who practice often improve); moving it so there is one meaning.", ["dangling-modifiers"]),
  // Grade 7: joining sentences
  language(7, "conjunctive-adverbs", "However, therefore, meanwhile", "L.7.1, L.7.2", "Joining two sentences with a semicolon and a word such as however; why a comma alone makes a comma splice; however in the middle of a sentence.", ["sentence-structures", "e6.lang-semicolons-colons"]),
  language(7, "long-run-ons", "Run-ons in longer sentences", "L.7.1", "Finding where one complete thought ends in a long sentence, and choosing the best of several fixes.", ["conjunctive-adverbs", "e6.lang-run-ons"]),
  language(7, "paired-conjunctions", "Not only… but also", "L.7.1", "Either/or, neither/nor, both/and, not only/but also: matching forms on both sides and the verb that follows.", ["e6.lang-conjunctions-interjections"]),
  // Grade 7: verbs and agreement
  language(7, "progressive-tenses", "Actions in progress", "L.7.1", "Is running, was running, will be running: when an ongoing form is clearer than a plain tense.", ["e6.lang-perfect-tenses"]),
  language(7, "tense-shifts", "When to shift tenses", "L.7.1", "Fixing accidental tense shifts, and shifting on purpose to show an earlier or later time.", ["progressive-tenses"]),
  language(7, "literary-present", "Writing about books in the present tense", "L.7.1, W.7.9a", "Events in a story are discussed in present tense (Maya decides); real history stays in past tense.", ["tense-shifts"]),
  language(7, "agreement-interrupters", "Agreement in long sentences", "L.7.1", "Matching the verb to its subject when phrases and clauses come between them, or when the subject comes after the verb.", ["phrases-clauses", "e6.lang-tricky-agreement"]),
  language(7, "agreement-indefinite", "All, some, none, each, few", "L.7.1", "Indefinite pronouns that are always singular, always plural, or depend on the noun that follows of.", ["agreement-interrupters"]),
  language(7, "strong-verbs", "Verbs that carry the sentence", "L.7.3a", "Replacing weak verbs and hidden verbs (made a decision, gave an explanation) with one exact verb.", ["e6.lang-action-linking"]),
  // Grade 7: pronouns
  language(7, "who-whom", "Who or whom?", "L.7.1", "Who does the action, whom receives it; the he/him test, in questions and clauses.", ["adjective-clauses", "e6.lang-pronoun-case"]),
  language(7, "pronouns-comparisons", "Pronouns after than and as", "L.7.1", "Taller than I (am), and pronouns beside a noun (we students, us students); finish the missing words to choose.", ["e6.lang-pronoun-case"]),
  // Grade 7: punctuation and spelling
  language(7, "coordinate-adjectives", "Commas between adjectives", "L.7.2a", "A comma between equal adjectives (a long, tiring day) but not in a big red barn: the and test and the swap test.", ["e6.lang-commas-series"]),
  language(7, "too-many-commas", "Commas that don't belong", "L.7.2", "No comma between a subject and its verb, between two verbs, or before a needed clause.", ["essential-clauses"]),
  language(7, "quoting-sources", "Punctuating quotations from a text", "L.7.2, W.7.8", "Fitting a quotation into your own sentence with a comma, a colon or no mark at all; where periods and commas go.", ["e6.lang-dialogue"]),
  language(7, "hyphens", "Hyphens", "L.7.2", "Compound adjectives before a noun (a well-known singer), numbers and fractions, and none after -ly words.", ["coordinate-adjectives"]),
  language(7, "capitals-tricky", "Tricky capital letters", "L.7.2", "Seasons, school subjects, directions and regions, family names, and titles before and after a name.", ["e6.lang-capitalization"]),
  language(7, "spelling-tricky", "Words people often misspell", "L.7.2b", "Definitely, separate, necessary, occurred, rhythm, government: seeing the word parts and making a memory hook.", ["e6.lang-spelling"]),
  language(7, "mixed-up-words", "More mixed-up words", "L.7.2b", "Lose/loose, principal/principle, complement/compliment, stationary/stationery, farther/further, fewer/less.", ["e6.lang-homophones"]),
  // Grade 7: vocabulary and style
  language(7, "context-clues", "Four kinds of context clues", "L.7.4a, L.7.4d", "Definition, example, contrast and cause-and-effect clues; checking a guess in the sentence and a dictionary."),
  language(7, "multiple-meanings", "Words with many meanings", "L.7.4a, L.7.4c", "Charge, draft, current, issue: using the sentence and a dictionary entry to pick the right meaning.", ["context-clues"]),
  language(7, "allusions", "Allusions", "L.7.5a", "References to myths, the Bible and well-known stories (an Achilles heel, a good Samaritan) and what each one adds.", ["e6.lang-similes-idioms"]),
  language(7, "analogies", "Analogies", "L.7.5b", "Synonym, antonym, part/whole, function and degree relationships; building a bridge sentence to solve one.", ["e6.lang-word-relationships"]),
  language(7, "connotation", "Words that lean positive or negative", "L.7.5c", "Refined, polite, diplomatic, condescending: choosing by feeling and strength, and spotting loaded words.", ["e6.lang-connotation"]),
  language(7, "precise-words", "Precise and concise wording", "L.7.3a", "One exact word in place of several vague ones; cutting very, really, there is and repeated ideas.", ["strong-verbs"]),
  language(7, "academic-words", "Words for discussing texts", "L.7.6, W.7.2d", "Claim, evidence, imply, convey, perspective, contrast: using academic words correctly in sentences.", ["context-clues"]),
  language(7, "sentence-rhythm", "Long and short sentences", "L.7.3a", "Mixing the four sentence structures so a paragraph has rhythm and one idea stands out.", ["sentence-structures", "e6.lang-sentence-variety"]),
  // Grade 8: verbals
  language(8, "participles", "Participles as adjectives", "L.8.1a", "Verb forms that describe nouns (a cracked window, the barking dog) and the phrases built from them.", ["e7.lang-dangling-modifiers"]),
  language(8, "gerunds", "Gerunds", "L.8.1a", "An -ing verb form used as a noun: subject, object, or after a preposition; gerund or participle?", ["participles"]),
  language(8, "infinitives", "Infinitives", "L.8.1a", "To plus a verb used as a noun, adjective or adverb; to as a preposition is different.", ["gerunds"]),
  language(8, "verbals-in-writing", "Choosing among verbals", "L.8.1a, L.8.3", "Telling the three verbals apart and using them to join ideas and vary openings.", ["infinitives"]),
  // Grade 8: voice and mood
  language(8, "active-voice", "Active voice for clear writing", "L.8.1b, L.8.3a", "Finding who does the action and making that the subject; what readers lose when the doer is missing.", ["e7.lang-strong-verbs"]),
  language(8, "passive-purpose", "When passive voice works", "L.8.1b, L.8.3a", "Using passive voice when the doer is unknown or the receiver matters most, as in science reports.", ["active-voice"]),
  language(8, "mood-basics", "Statements, commands and questions as moods", "L.8.1c", "Indicative, imperative and interrogative moods, and what each asks of a reader.", ["e6.lang-four-kinds"]),
  language(8, "conditional", "If, would, could, might", "L.8.1c, L.8.3a", "The conditional mood: real and imagined possibilities, and no would in the if part.", ["mood-basics"]),
  language(8, "subjunctive", "If I were you", "L.8.1c, L.8.3a", "The subjunctive for wishes, things that aren't true, and demands (I suggest that he arrive early).", ["conditional"]),
  language(8, "voice-mood-shifts", "Shifts in voice and mood", "L.8.1d", "Fixing sentences that jump from active to passive or from a command to a statement.", ["subjunctive", "passive-purpose"]),
  language(8, "tense-sequence", "Keeping time straight", "L.8.1", "Combining past, past perfect and future-in-the-past (said she would) in one passage.", ["e7.lang-tense-shifts"]),
  // Grade 8: sentence craft
  language(8, "parallel-lists", "Parallel lists and pairs", "L.8.1, L.8.3", "Same grammatical form in series, pairs and headings; hearing the item that doesn't match.", ["infinitives", "e7.lang-paired-conjunctions"]),
  language(8, "faulty-comparisons", "Complete and logical comparisons", "L.8.1", "Comparing like things (Ohio's winters and Texas's, not Ohio's winters and Texas); any other, than and as.", ["parallel-lists"]),
  language(8, "sentence-boundaries", "Fragments and run-ons in real drafts", "L.8.1", "Long fragments, comma splices and fused sentences in one draft, and when a fragment works on purpose in a story.", ["e7.lang-long-run-ons"]),
  language(8, "subordination", "Main ideas and supporting ideas", "L.8.3, W.8.2c", "Putting the important idea in the independent clause and the background in a dependent one.", ["e7.lang-sentence-structures"]),
  language(8, "emphasis", "Placing words for emphasis", "L.8.3", "Ending on the strongest word, using a short sentence after long ones, and repeating on purpose.", ["subordination"]),
  language(8, "agreement-review", "Agreement that fools good writers", "L.8.1", "One of the students who…, the number of/a number of, titles, amounts and collective nouns.", ["e7.lang-agreement-indefinite"]),
  language(8, "clear-pronouns", "Clear pronouns in complex sentences", "L.8.1", "Fixing unclear which, this and they in longer writing, and keeping person steady.", ["e7.lang-who-whom", "e6.lang-vague-pronouns"]),
  // Grade 8: punctuation and spelling
  language(8, "commas-pause", "Commas for a pause", "L.8.2a", "Commas for interrupters, contrast (not the red one), direct address and tag questions.", ["e7.lang-too-many-commas"]),
  language(8, "dashes", "Dashes", "L.8.2a", "A dash for a sudden break or emphasis, a pair for an interruption, and how it differs from a hyphen, commas and parentheses.", ["commas-pause", "e6.lang-extra-information"]),
  language(8, "ellipses", "Ellipses", "L.8.2a, L.8.2b", "Three dots for a pause or trailing thought, and to show words left out of a quotation.", ["dashes"]),
  language(8, "fair-quoting", "Leaving words out fairly", "L.8.2b, W.8.8", "Shortening a quotation with an ellipsis and brackets without changing what the author meant.", ["ellipses", "e7.lang-quoting-sources"]),
  language(8, "semicolon-lists", "Semicolons in complicated lists", "L.8.2", "Semicolons between items that already contain commas, and a review of semicolon or colon.", ["e7.lang-conjunctive-adverbs"]),
  language(8, "spelling-families", "Spelling by word families", "L.8.2c", "Sign/signal, compete/competition, muscle/muscular: a related word reveals a silent or unclear letter.", ["e7.lang-spelling-tricky"]),
  language(8, "usage-traps", "Usage traps", "L.8.1, L.8.2c", "Imply/infer, among/between, allusion/illusion, elicit/illicit, disinterested/uninterested, would have (not would of).", ["e7.lang-mixed-up-words"]),
  // Grade 8: vocabulary and style
  language(8, "verbal-irony", "Verbal irony", "L.8.5a", "Saying one thing and meaning another; how context signals irony, and irony versus a lie.", ["e7.lang-allusions"]),
  language(8, "puns", "Puns and wordplay", "L.8.5a", "Jokes built on double meanings and sound-alikes, and explaining both meanings.", ["verbal-irony"]),
  language(8, "extended-metaphors", "Metaphors that keep going", "L.8.5a", "Carrying one comparison through a paragraph and avoiding mixed metaphors.", ["e6.lang-similes-idioms"]),
  language(8, "word-relationships", "How words shed light on each other", "L.8.5b", "Using contrasts, degrees and categories between words to sharpen the meaning of each.", ["e7.lang-analogies"]),
  language(8, "connotation", "Denotation and connotation in arguments", "L.8.5c", "Bullheaded, willful, firm, persistent, resolute: how writers steer readers by choosing among near-synonyms.", ["e7.lang-connotation"]),
  language(8, "loaded-language", "Loaded and fair language", "L.8.5c, RI.8.6", "Spotting exaggeration, name-calling and slanted words, and rewriting them fairly.", ["connotation"]),
  language(8, "context-research", "Unknown words in hard texts", "L.8.4a, L.8.4c, L.8.4d", "Combining context, word parts and a dictionary, including the word's origin, to confirm a meaning.", ["e7.lang-context-clues"]),
  language(8, "academic-verbs", "Verbs for explaining evidence", "L.8.6, W.8.2d", "Suggests, demonstrates, refutes, acknowledges, emphasizes: choosing a verb that says what the evidence does.", ["e7.lang-academic-words"]),
  language(8, "wordy-nouns", "Turning nouns back into verbs", "L.8.3, W.8.2d", "The investigation of the cause was done by… becomes They investigated…: finding actions hidden in nouns.", ["active-voice"]),
  language(8, "tone-audience", "Matching tone to audience", "L.8.3, W.8.1d", "Rewriting one message for a friend, a principal and a newspaper; keeping a formal tone from start to finish.", ["connotation", "e6.lang-formal-informal"]),
  language(8, "editing-checklist", "Editing like a professional", "L.8.1, L.8.2, W.8.5", "Separate passes for sentences, verbs, pronouns, punctuation and spelling in one draft.", ["sentence-boundaries", "voice-mood-shifts"]),
];

/** More topic sets and literature units for each grade. */
const MORE_READING: ElaSkill[] = [
  ...set(6, "solar-system", "Exploring the Solar System", "science", "RI.6.1, RI.6.2, RI.6.4, RI.6.5", [
    ["neighborhood", "Our cosmic neighborhood", "description", "The Sun, the eight planets, dwarf planets, asteroids and comets, and how far apart they are."],
    ["rocky-gas", "Rocky worlds and giants", "compare_contrast", "The four rocky planets vs. the gas and ice giants: size, surface, moons, rings."],
    ["seasons", "Why Earth has seasons", "cause_effect", "Earth's tilt, direct and slanted sunlight, day length; seasons aren't caused by distance from the Sun."],
    ["moon-landing", "The Eagle lands", "narrative", "Apollo 11, July 1969: the landing, Armstrong, Aldrin and Collins."],
    ["rover", "Landing a rover on Mars", "sequence", "How Curiosity landed in August 2012: heat shield, parachute, rockets, sky crane."],
  ]),
  ...set(6, "ancient-greece", "Life in Ancient Greece", "history", "RI.6.1, RI.6.2, RI.6.3, RI.6.5", [
    ["mountains-sea", "Mountains, islands and the sea", "cause_effect", "How Greece's geography led to separate city-states, sailing and trade."],
    ["athens-sparta", "Athens and Sparta", "compare_contrast", "Government, education, daily life, and the roles of women and enslaved people."],
    ["democracy", "A day at the Assembly", "sequence", "How citizens of Athens met, debated and voted, and who was left out."],
    ["olympics", "The first Olympic Games", "description", "Olympia, the events, the athletes, the truce, and olive wreaths."],
    ["marathon", "The run from Marathon", "narrative", "The battle of 490 BCE and the legend of the runner; what is history and what is legend."],
  ]),
  ...set(6, "animal-survival", "How Animals Survive", "science", "RI.6.1, RI.6.2, RI.6.4, RI.6.5", [
    ["adaptations", "Built to survive", "description", "Physical and behavioral adaptations: camouflage, beaks, blubber, playing dead."],
    ["migration", "The monarch's long journey", "sequence", "The yearly migration of eastern monarch butterflies across several generations."],
    ["hibernate-migrate", "Sleep or travel?", "compare_contrast", "Hibernation and migration as two answers to winter."],
    ["wolves", "When wolves returned to Yellowstone", "cause_effect", "The 1995 reintroduction and its effects on elk and plants; scientists still debate how large the effects were."],
    ["condor", "Saving the California condor", "problem_solution", "Down to 27 birds in 1987; captive breeding, release and the danger of lead."],
  ]),
  ...set(6, "instruments", "The Science and Story of Music", "arts", "RI.6.1, RI.6.2, RI.6.3, RI.6.5", [
    ["families", "Families of the orchestra", "description", "Strings, woodwinds, brass and percussion, and how each makes sound."],
    ["pitch", "Why some notes are high", "cause_effect", "Length, tightness and thickness change how fast something vibrates."],
    ["piano-harpsichord", "The harpsichord and the piano", "compare_contrast", "Plucked strings vs. hammers; Bartolomeo Cristofori's invention around 1700."],
    ["violin", "How a violin is made", "sequence", "Choosing wood, carving, bending ribs, gluing, varnishing, adding strings."],
    ["beethoven", "Beethoven keeps composing", "narrative", "Beethoven loses his hearing and still writes the Ninth Symphony, first performed in Vienna in 1824."],
  ]),
  ...unit(6, "growing-up", "Stories of Growing Up", "RL.6.1, RL.6.2, RL.6.3, RL.6.6", [
    ["the-promise", "The Promise", "story", "character", "An original story: a boy promises to care for a neighbor's garden and nearly forgets; how a character responds and changes."],
    ["lost-map", "The Lost Trail Map", "story", "plot", "An original adventure on a class hike; problem, rising action, climax and resolution."],
    ["both-sides", "Both Sides of the Fence", "story", "point_of_view", "One argument told first by one friend, then the other; how the narrator shapes what we know."],
    ["snow-day", "The Longest Snow Day", "story", "setting", "An original story in which a snowed-in apartment building brings neighbors together."],
    ["second-violin", "Second Violin", "story", "theme", "An original story about a girl who wants the solo; theme grows from her choices."],
  ]),
  ...unit(6, "on-stage", "On Stage: Reading Plays", "RL.6.1, RL.6.3, RL.6.5", [
    ["bake-sale", "The Great Bake Sale", "drama", "dialogue", "An original comic scene; cast list, stage directions, and what dialogue reveals."],
    ["lost-dog", "Lost Dog", "drama", "character", "An original scene; learning about characters from what they say and do."],
    ["time-capsule", "The Time Capsule", "drama", "plot", "An original short play in two scenes; how each scene moves the plot."],
    ["lighthouse", "The Light Goes Out", "drama", "mood_tone", "An original scene in a lighthouse during a storm; how sound, light and words build mood."],
    ["town-meeting", "The Town Meeting", "drama", "theme", "An original scene in which a town decides what to do with an empty lot; finding the theme."],
  ]),
  // ---------- Grade 7 ----------
  ...set(7, "restless-earth", "The Restless Earth", "science", "RI.7.1, RI.7.2, RI.7.4, RI.7.5", [
    ["wegener", "The man who moved continents", "narrative", "Alfred Wegener proposes continental drift in 1912; matching fossils and coastlines; why most geologists rejected it during his lifetime."],
    ["plates", "Earth's moving plates", "description", "Crust and upper mantle broken into plates, how slowly they move, and the three kinds of boundaries."],
    ["earthquakes", "Why the ground shakes", "cause_effect", "Stress builds along a fault, rock slips, seismic waves spread; undersea quakes and tsunamis."],
    ["mountains-trenches", "Mountains and trenches", "compare_contrast", "Two continents colliding (the Himalayas) vs. an ocean plate sinking (deep-sea trenches)."],
    ["safe-buildings", "Buildings that ride out earthquakes", "problem_solution", "Why stiff, brittle buildings fail; base isolators, cross-bracing, dampers and early warnings."],
  ]),
  ...set(7, "silk-road", "Along the Silk Road", "history", "RI.7.1, RI.7.3, RI.7.5, RI.7.6", [
    ["routes", "A web of roads", "description", "Not one road but many linked routes from China to the Mediterranean; oasis towns, and most traders covering one stretch."],
    ["silk", "From silkworm to silk", "sequence", "Eggs, mulberry leaves, cocoons, unwinding the thread and weaving; how long China guarded the method."],
    ["desert", "Crossing the Taklamakan", "problem_solution", "Heat, cold, sandstorms and thirst; Bactrian camels, caravans, oases and caravanserais."],
    ["land-sea", "Camels or ships?", "compare_contrast", "Overland caravans vs. Indian Ocean ships using the monsoon winds: speed, cargo, danger and cost."],
    ["ideas", "More than silk", "cause_effect", "How trade spread religions, papermaking, foods, inventions and also disease."],
  ]),
  ...set(7, "ecosystems", "Webs of Life", "science", "RI.7.1, RI.7.2, RI.7.4, RI.7.5", [
    ["food-web", "Who eats whom", "description", "Producers, consumers and decomposers, and how energy shrinks from one level to the next."],
    ["fallen-log", "The second life of a fallen log", "sequence", "How insects, fungi and bacteria break down a tree over many years and return nutrients to the soil."],
    ["sea-otters", "Otters, urchins and kelp", "cause_effect", "How losing and regaining sea otters changes kelp forests; keystone species."],
    ["two-forests", "Tropical and temperate rain forests", "compare_contrast", "Temperature, rainfall, plants, soil and layers, such as the Amazon and Washington's Hoh Rain Forest."],
    ["invaders", "Stopping unwelcome species", "problem_solution", "Zebra mussels in the Great Lakes: how they arrived, the harm they cause, and boat cleaning and ballast water rules."],
  ]),
  ...set(7, "renaissance-art", "Art of the Renaissance", "arts", "RI.7.1, RI.7.3, RI.7.5, RI.7.6", [
    ["patrons", "The families who paid for art", "cause_effect", "How wealth from trade and banking in Florence, patrons such as the Medici, and the Church led to a burst of art."],
    ["perspective", "Making flat walls look deep", "problem_solution", "Brunelleschi's experiments and Alberti's book; the horizon line and vanishing point."],
    ["fresco", "Painting on wet plaster", "sequence", "Preparing the wall, transferring the drawing, one day's patch of plaster at a time."],
    ["sistine", "Four years on a scaffold", "narrative", "Michelangelo paints the Sistine Chapel ceiling, 1508–1512, standing rather than lying down."],
    ["leonardo-michelangelo", "Leonardo and Michelangelo", "compare_contrast", "Their training, interests, working habits and famous works."],
  ]),
  ...unit(7, "myths-legends", "Myths and Legends Reimagined", "RL.7.1, RL.7.2, RL.7.3", [
    ["bridge-spirit", "The Spirit of the Stone Bridge", "myth", "theme", "An original legend about a bridge that asks each traveler for a truth; theme built from repeated events."],
    ["sun-seeds", "The Seeds of the Sun", "myth", "character", "An original myth about a patient sister and an impatient brother who bring light to a dark valley; motives and consequences."],
    ["two-kings", "The Two Kings and the River", "fable", "point_of_view", "An original fable in which two rulers tell opposite versions of one quarrel; comparing viewpoints."],
    ["winter-gate", "The Winter Gate", "myth", "setting", "An original legend in a frozen mountain pass; how setting creates the conflict and shapes the choices."],
    ["last-dragon", "The Last Dragon of Hollow Hill", "story", "mood_tone", "An original legend about a village that fears an old dragon; how word choice shifts the mood from fear to tenderness."],
  ]),
  ...unit(7, "mysteries", "Clues and Mysteries", "RL.7.1, RL.7.3, RL.7.4, RL.7.6", [
    ["missing-trophy", "The Missing Trophy", "story", "plot", "An original school mystery; clues, a red herring and the solution."],
    ["night-at-museum", "Footsteps in Gallery Nine", "story", "setting", "An original story during a supervised class sleepover at a museum; how place and time of night build suspense."],
    ["unreliable", "What I Definitely Did Not Do", "story", "point_of_view", "An original comic story whose narrator leaves things out; noticing what a narrator won't admit."],
    ["the-interview", "The Interview", "drama", "dialogue", "An original one-scene play: a student reporter questions three witnesses about a ruined mural; what each line reveals or hides."],
    ["riddle-poem", "The Clockmaker's Riddle", "poem", "figurative_language", "An original rhyming riddle poem whose metaphors are clues to an object."],
  ]),
  // ---------- Grade 8 ----------
  ...set(8, "stars", "Reading the Stars", "science", "RI.8.1, RI.8.2, RI.8.4, RI.8.5", [
    ["light-years", "Looking back in time", "description", "Light-years, how far the nearest stars and galaxies are, and why we see distant objects as they used to be."],
    ["star-life", "The life of a star", "sequence", "Nebula, protostar, main sequence, red giant, and white dwarf or supernova, depending on mass."],
    ["black-holes", "When gravity wins", "cause_effect", "How the collapse of a massive star makes a black hole, and its effects on nearby gas, light and time."],
    ["hubble-fix", "Fixing Hubble's blurry vision", "problem_solution", "The flawed mirror found after the 1990 launch and the December 1993 astronaut repair mission."],
    ["hubble-webb", "Hubble and Webb", "compare_contrast", "Orbit, mirror size, kinds of light each sees, and what each does best."],
  ]),
  ...set(8, "civil-rights", "The Struggle for Civil Rights", "history", "RI.8.1, RI.8.3, RI.8.6, RI.8.9", [
    ["plessy-brown", "Two Supreme Court cases", "compare_contrast", "Plessy v. Ferguson (1896) and Brown v. Board of Education (1954): the facts, the reasoning and the results."],
    ["bus-boycott", "381 days in Montgomery", "cause_effect", "Rosa Parks's arrest in December 1955, the boycott, carpools, Browder v. Gayle and the end of bus segregation in the city."],
    ["little-rock", "Nine students and a school", "narrative", "Little Rock Central High School, September 1957: the nine students, the crowd, the governor and the federal troops. Told with respect and without slurs."],
    ["sit-ins", "Planning a sit-in", "sequence", "How students in Greensboro and Nashville trained, sat, stayed peaceful and won change in 1960."],
    ["voting", "The right to vote", "problem_solution", "Literacy tests and poll taxes, the Selma marches of 1965 and the Voting Rights Act."],
  ]),
  ...set(8, "energy", "Powering the Future", "science", "RI.8.1, RI.8.2, RI.8.4, RI.8.8", [
    ["greenhouse", "How the greenhouse effect works", "cause_effect", "How certain gases trap heat, why Earth needs some, and what happens as burning fossil fuels adds more. Science only, no politics."],
    ["wind-turbine", "Inside a wind turbine", "description", "Blades, rotor, gearbox, generator and tower, and where turbines work best."],
    ["solar-cell", "From sunlight to electricity", "sequence", "How light frees electrons in a silicon cell, and the path from panel to inverter to home."],
    ["renewable", "Renewable and nonrenewable energy", "compare_contrast", "Supply, cost, reliability, pollution and land use, with fair treatment of the advantages of each."],
    ["storage", "Saving energy for later", "problem_solution", "The Sun sets and wind calms; batteries, pumped-storage hydropower and connected grids, and the limits of each."],
  ]),
  ...set(8, "photography", "How Photography Changed What We See", "arts", "RI.8.1, RI.8.3, RI.8.5, RI.8.7", [
    ["camera-obscura", "The dark room", "description", "How a pinhole projects an upside-down image, and how artists and scientists used the camera obscura."],
    ["darkroom", "Developing a photograph", "sequence", "Exposing black-and-white film, then developer, stop bath, fixer, washing and printing."],
    ["film-digital", "Film and digital cameras", "compare_contrast", "Silver crystals vs. a sensor's pixels: cost, speed, editing, storage and trust."],
    ["lange", "Dorothea Lange stops the car", "narrative", "How Lange took the photograph known as Migrant Mother in Nipomo, California, in 1936, and Florence Owens Thompson's own view of it."],
    ["yellowstone", "Pictures that helped make a park", "cause_effect", "William Henry Jackson's 1871 photographs and Thomas Moran's paintings help persuade Congress to protect Yellowstone in 1872."],
  ]),
  ...unit(8, "looking-ahead", "Looking Ahead: Science Fiction", "RL.8.1, RL.8.2, RL.8.3, RL.8.4", [
    ["garden-ship", "The Gardener of Deck Twelve", "story", "setting", "An original story on a generation ship where one garden is failing; how an invented setting creates the conflict."],
    ["robot-tutor", "A Question for Unit Nine", "story", "character", "An original story about a girl and a household robot that starts asking questions; how dialogue reveals character."],
    ["memory-shop", "The Memory Shop", "story", "theme", "An original story in which people can trade away memories; theme developed through a hard choice."],
    ["first-signal", "First Signal", "drama", "plot", "An original two-scene play at a radio telescope when a pattern arrives; tension, turning point and resolution."],
    ["letter-to-mars", "Letter to a Town on Mars", "poem", "mood_tone", "An original free-verse poem from someone on Earth to a friend on Mars; how details create longing and hope."],
  ]),
  ...unit(8, "old-stories-new", "Old Stories, New Voices", "RL.8.1, RL.8.5, RL.8.6, RL.8.9", [
    ["icarus-sister", "The Sister of Icarus", "myth", "point_of_view", "An original retelling of the Icarus myth by an invented sister; what a new narrator changes."],
    ["prodigal", "The Long Road Home", "story", "theme", "An original modern story that echoes the parable of the prodigal son (Luke 15:11–32); how a new story draws on an old one."],
    ["tortoise-rematch", "The Rematch", "fable", "mood_tone", "An original sequel to The Tortoise and the Hare; how humor and irony create the tone."],
    ["trial-of-wolf", "The Trial of the Wolf", "drama", "dialogue", "An original courtroom comedy with a fairy-tale wolf; how questions and answers reveal bias and dramatic irony."],
    ["penelope", "Penelope at the Loom", "poem", "figurative_language", "An original poem in Penelope's voice as she weaves and unweaves; weaving as an extended metaphor."],
  ]),
];

export const ELA_SKILLS: ElaSkill[] = [...CORE, ...WRITING, ...LITERATURE, ...LANGUAGE, ...MORE_READING];

export const ELA_SKILLS_BY_ID: Record<string, ElaSkill> = Object.fromEntries(ELA_SKILLS.map((s) => [s.id, s]));

export const getElaSkill = (id: string): ElaSkill | undefined => ELA_SKILLS_BY_ID[id];

/** Next-grade lessons that build on a lesson (for Challenge items and acceleration). */
export function elaNextGrade(id: string): string[] {
  const s = ELA_SKILLS_BY_ID[id];
  if (!s) return [];
  return ELA_SKILLS.filter((n) => n.grade === s.grade + 1 && n.prereqs.includes(id)).map((n) => n.id);
}
