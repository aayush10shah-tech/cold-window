# Cold Window

**Plan the days after oxaliplatin chemotherapy, when cold can hurt.**

[Open the app](https://aayush10shah-tech.github.io/cold-window/) · [See the example](https://aayush10shah-tech.github.io/cold-window/#/sample/today) · [Watch the film (2:32)](https://youtu.be/zo4qTfH52G8) · Made for the CodeTheCure Winter Hackathon, track 1: Patient Experience & Support

![The Today screen: a window with one frosted pane for each day that cold is likely to hurt](docs/screenshots/01-today.png)

## The problem

Oxaliplatin is a chemotherapy drug, often given for colon cancer. For days after each infusion, cold can hurt. A cold drink can make the throat feel tight. A steering wheel can sting.

- In a trial with 346 patients, 89% had at least one sudden nerve symptom in the first cycle. 71% were sensitive to touching cold things, 71% to swallowing them. ([Pachman et al., 2015](https://doi.org/10.1200/JCO.2014.58.8533))
- [MedlinePlus](https://medlineplus.gov/druginfo/meds/a607035.html) says to avoid cold for five days after each dose. [MD Anderson](https://www.mdanderson.org/cancerwise/2026/03/how-to-cope-with-cold-sensitivity-due-to-chemotherapy.html) says it can last a day or two at first, and later several days or even weeks.

Patients get a sheet of paper that says "avoid cold". In January, in Minneapolis, with a job and a fridge, that leaves the real questions open. Which days? Which hour is the least bad for going out? When can I drink this? How long will it last for me?

## What it does

- **The window.** One pane for each day of the cycle. Frost covers the days when cold is likely to hurt. It starts from what hospitals publish, and one question a day ("Did cold bother you today?") makes it follow the person.
- **The scarf.** The day outside, hour by hour, as a knitted scarf. It names the warmest two hours. Last winter in 12 cold American cities, those felt 12 °F warmer than 8 am on average, and on 42% of the days they were not in the afternoon.
- **Cold things.** Can I drink this? Can I reach into the fridge? Short answers with their sources, and how long a drink takes to lose its chill on the counter.
- **For other people.** A fridge card in English and Spanish, a link for whoever shops or drives, a calendar file, and a one-page record for the care team.

It works offline. There is no account and no server. The app itself uses no AI.

## Safety

The app plans. It does not diagnose, and it never suggests changing a treatment.

- **It can add caution by itself. It never takes any away.** The notes can make the window longer than the care team's days, never shorter. The temperature line rises when warmer air bothers someone, and only drops when they say so.
- Every health statement links to the page it comes from. All pages were read on December 19, 2026.
- When to call is on every screen: trouble breathing, a fever of 100.4 °F (38 °C) or higher, numbness that does not stop.

## Does the window fit?

No patient has used it during treatment yet. It was tested on 999 made-up patients whose real window was known, with a quarter of their notes missing. Their windows followed other rules than the app's own. From the third cycle on, for the days after day 5:

| Rule | Cold days it warned about | Good days marked by mistake, per cycle |
|---|---|---|
| Five days for everyone | 0% | 0.0 |
| As long as last time | 45% | 0.3 |
| Cold Window: likely | 43% | 0.2 |
| Cold Window: likely or maybe | 91% | 1.9 |

On days marked "likely", cold still bothered 66% of them. For "maybe" it was 19%, for "probably not" 1%. [How it was tested](docs/VALIDATION.md), and what that does not show.

## Privacy

Two things leave the device: the name of a town, when someone looks it up, and its position rounded to 0.1 degrees (about 7 miles). Both go to [Open-Meteo](https://open-meteo.com/), a free weather service. The page's security policy blocks every other address. Infusions, notes and names stay in the browser.

## Run it

```
npm ci --ignore-scripts
npm run dev        # work on it
npm test           # 48 unit tests
npm run build
npm run e2e        # 11 checks of the finished app in Chrome
npm run validate   # the made-up patients and last winter's weather
```

## Where things are

| Folder | What is in it |
|---|---|
| `src/engine/` | Everything that decides something, without any screen: days, cycles, the model (`outlook.ts`), weather, the cold line, warming times, tips with their sources, calendar file, helper link |
| `src/screens/`, `src/ui/` | The screens, the frost (`Frost.tsx`) and the knitting (`knit.tsx`), both drawn by code |
| `scripts/` | Browser checks, validation, icons |
| `docs/` | [Explain the code](docs/EXPLAIN_THE_CODE.md), [Validation](docs/VALIDATION.md), last winter's weather |

## What was there before

Started on December 19, 2026, when the hackathon opened. The build setup (Vite configuration, the GitHub workflow, the small test server and the way the browser checks are written) comes from Twenty Minutes, an earlier project by the same author. The idea was planned before the start. All code of the app is new.

## AI statement

This project was made by Aayush Shah with the assistance of Claude Code. Claude was used to propose the idea, write the code and test features, and draft the write-up and demo video. The Spanish fridge card was also written with its help, and no medical translator has checked it yet. The app itself uses no AI.

## Credits

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0). Typeface: Atkinson Hyperlegible Next by the Braille Institute (OFL). Code: MIT license.

Cold Window is not medical advice. What the care team says comes first.
