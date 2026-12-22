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
  prereqs: prereqs.map((p) => `e${grade}.lang-${p}`),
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
];

/** More Grade 6 topic sets and literature units. */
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
