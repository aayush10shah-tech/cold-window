# Explain the code

A guide for talking about this project. It takes about ten minutes to read. Each part names the file, so you can open it and follow along.

## In one minute

Oxaliplatin is a chemotherapy drug. For days after each infusion, cold hurts. Hospitals tell patients "avoid cold", but not for how long *for them*, and not which hour of a January day is the least bad. Cold Window answers both. It learns from one question a day, reads the hourly weather, and shows the result as a window: frost on the panes of the days when cold is likely to hurt.

There is no server, no account and no AI inside. It is a web page that works offline.

## The words

- **Infusion**: the day of the chemotherapy. The app calls it day 0.
- **Cycle**: from one infusion to the next, usually 14 or 21 days.
- **Care team's days**: how long the hospital said to avoid cold. Five, unless the person enters another number.
- **Window**: the days when cold is likely to bother.
- **Cold line**: the temperature below which hours outside are marked blue.

## How it learns (`src/engine/outlook.ts`)

This is the heart of the project, so know this part best.

1. **The question.** Each evening: did cold bother you today? No, a little, a lot. From a cycle of answers the app takes two numbers: the last day it bothered, and the first day after that when it was fine. The true length lies between them.
2. **The belief.** The app keeps a list of 72 possible lengths, from half a day to 45 days. Each has a weight: how believable it is. Before any notes the weights sit around 3 days and spread wide, because hospitals say "a day or two" early on and the trial saw the worst around day 3.
3. **The next cycle.** Length changes from cycle to cycle, so every weight is smeared out a little to its neighbors. The function is `move`.
4. **The notes.** Each length is asked: if you were true, how likely would these notes be? Lengths that explain the notes gain weight. The function is `explains`.
5. **The answer.** For each day of the cycle, add up the weights of all lengths that reach that day. That is the chance that cold still bothers. At 50% or more the app says "likely", from 10% it says "maybe".

This is called a Bayesian filter. The same idea tracks a phone's position from noisy GPS: predict, then correct.

**Why not just take the average?** Because lengths change over the treatment. The filter leans on the latest cycles, and it knows how unsure it is. With one cycle of notes the "maybe" days reach far. With five they shrink.

**Why six versions at once?** Some people's cycles are very regular, others jump. The app runs six kinds of people side by side and trusts the ones that predicted the earlier notes better.

## The rule that never bends

*The app can add caution by itself. It never takes any away.*

- `frame` in `outlook.ts`: the window is never shorter than the care team's days, whatever the notes say.
- `coldLine` in `line.ts`: if warm air bothers someone, the line goes up at once. If colder air was fine three times, the app asks before it lowers the line.

## The weather (`src/engine/weather.ts`)

- It asks Open-Meteo for 14 days back and 16 days ahead. The position is rounded to 0.1 degrees first.
- "Feels like" is the wind chill formula of the National Weather Service. It only counts at 50 °F or colder with wind above 3 mph. Their own example, 0 °F with 15 mph feels like −19 °F, is one of the unit tests.
- `warmest` looks for the best two hours in a row and goes by the colder of the two.
- In the example, Friday is warmest in the *morning*. By 5 pm it feels like −6 °F. That is real weather from Minneapolis, January 16, 2026, and it is why an hourly view is worth having.

## The counter (`src/engine/warmup.ts`)

How long until a glass of water from the fridge is no longer cold? The drink takes in heat from the air and from the walls of the room. Both have textbook formulas. The code moves forward in steps of ten seconds until the drink is within 5 °F of the room. A glass takes about three hours.

That leads to something useful: milk would also need three hours, but food from the fridge may only stand out for two (FDA). So the app says: do not wait for it, warm it up.

## The pictures

- **Frost** (`src/ui/Frost.tsx`): ice crystals branch at 60 degrees. Every branch grows one step at a time, all together, and stops when it meets another one. The middle stays open for the numbers, as if someone had wiped it.
- **Knitting** (`src/ui/knit.tsx`): one stitch is two small leaves. Every picture is a chart of letters, one letter for each stitch, the way knitting patterns are written down.

## How it was checked

- **48 unit tests** for the engine, such as days across a leap year, and that the chance never rises from one day to the next.
- **11 browser checks** use the finished app like a person: set up, answer for ten days, start the next cycle, go offline, print, send a helper link. One of them runs accessibility rules on every screen at two sizes.
- **999 made-up patients** (`scripts/validate.ts`). Their windows were made by three rules that are not the app's own. The window warned about 91% of their cold days after day 5. Always saying "as long as last time" warned about 45%.

## Questions a judge may ask

**Did real patients use it?** No. The numbers come from made-up patients and from real weather. The next step would be to show it to an oncology nurse, and then to patients, with permission.

**Is this medical advice?** No. It repeats what hospitals publish, with a link next to each sentence, and it puts the care team's number first. It never says that cold is safe.

**What if the window is wrong?** If cold bothers longer than expected, the person writes it down and the frost stays. If it is shorter than expected, the app still keeps the care team's days. The worst case is some extra days with gloves.

**Why no AI inside?** The question has a small, exact answer. A formula that can be checked is better here than a model that cannot. It also means nothing has to be sent anywhere.

**What did AI do, and what did you do?** Claude Code proposed the idea, wrote the code and the tests, and drafted the write-up and the video. Say in your own words what you did: choosing this idea, deciding what the app must never do, trying it out, and what you changed.

**What was the hardest part?** Honest answer from the build: the first way of learning assumed that each cycle gets longer. On made-up patients whose windows stay the same, its "likely" days were wrong half of the time. The filter replaced it. "Likely" now means 66%.

**What would you do next?** Let an oncology nurse read every sentence. Have the Spanish card checked. Add more languages. Let people write in how fast their own kitchen warms a drink.
