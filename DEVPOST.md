**Tracks:** CodeTheCure Winter: Patient Experience & Support (high school). FRONTIER//26: SHIP. GenHacks: Open. Solo project by Aayush Shah.

**[See the example](https://aayush10shah-tech.github.io/cold-window/#/sample/today)** (nothing to install or fill in) or **[set up your own window](https://aayush10shah-tech.github.io/cold-window/)**.

## Abstract

Oxaliplatin is a chemotherapy drug, often given for colon cancer. For days after each infusion, cold can hurt: a cold drink can make the throat feel tight, and a cold steering wheel can numb the hands. In a trial with 346 patients, 89% had sudden nerve symptoms in the first cycle. [1]

In winter, "avoid cold" is hard advice to follow, and the sources disagree on how long: five days [2], a few days [3], or "several days, or even weeks" [4].

**Cold Window turns that advice into a plan for one person.** It shows the treatment cycle as a window with one pane for each day. Frost covers the days when cold will likely hurt. One question a day, "Did cold bother you today?", makes it follow the person. Notes can make the window longer, but never shorter than the care team said.

The weather outside is a knitted scarf, one stripe per hour, with the warmest two hours marked. "Cold things" answers questions like "Can I drink this?", and says how long a drink takes to lose its chill. For helpers there is a fridge card in English and Spanish, a link, and a one-page record for the care team.

Every health tip links to its source. The app works offline, needs no account, and keeps notes on the device.

On 999 made-up patients, it warned about 91% of the cold days after day five. Repeating last cycle's length caught 45%. No patient has used it yet.

It is a planner, not medical advice.

## How it was built

TypeScript, React and Vite, with no server. The forecast comes from Open-Meteo, for a position rounded to about 7 miles. "Feels like" is the wind chill formula of the National Weather Service.

**The learning step is a Bayesian filter.** The app keeps 72 possible window lengths, from half a day to 45 days, each with a weight. From one cycle to the next the weights spread out a little, because the length can change. Then the notes sharpen them: lengths that explain the notes gain weight. The newest cycles count most, and the window shows how unsure it still is ("likely" or "maybe").

**Frost and knitting are drawn by code.** The frost grows in branches at 60 degrees, like ice, and stops where branches meet. Every picture is a knitting chart, one character for each stitch.

## How it was tested

- 999 simulated patients, whose windows followed other rules than the app's own, with a quarter of the notes missing. On days marked "likely", cold still bothered 66% of them. "Maybe" was 19%, and "probably not" was 1%. The price of caution: about two good days marked by mistake in each cycle.
- Last winter's real weather in 12 cold American cities. The warmest two hours felt 12 °F warmer than 8 am on average, and on 42% of days they did not start between noon and 3 pm.
- 48 unit tests and 11 browser checks, which run before every release: a whole cycle on a phone, offline use, one-page printing, and accessibility rules on the main screens.

## What went wrong on the way

The first version assumed that every cycle lasts longer than the one before. For simulated people whose windows stay the same, it promised too much: its "likely" days were right only half of the time. The filter replaced it.

## What's next

Let an oncology nurse read every sentence, have a medical translator check the Spanish card, and then try it with patients, with permission.

## What existed before

Work on the code started on December 19, when the build period opened. The build setup and test server come from Twenty Minutes, an earlier project by the same author. The app itself is new.

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up and demo video. The app itself uses no AI.

## Sources

1. [Pachman et al., J Clin Oncol, 2015 (N08CB)](https://doi.org/10.1200/JCO.2014.58.8533)
2. [MedlinePlus: Oxaliplatin Injection](https://medlineplus.gov/druginfo/meds/a607035.html)
3. [Oncology Nursing Society: Oxaliplatin Hates the Cold](https://www.ons.org/news-and-views/outpatient-oncology-drug-series-oxaliplatin-hates-the-cold)
4. [MD Anderson: How to cope with cold sensitivity](https://www.mdanderson.org/cancerwise/2026/03/how-to-cope-with-cold-sensitivity-due-to-chemotherapy.html)

The other sources are listed in the app under "How it works". Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).
