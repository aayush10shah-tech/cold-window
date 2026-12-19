# What was tested, and how

Made by `npm run validate`. The same seed gives the same numbers every time.

## The window, on 999 made-up patients

No patient has used the app during treatment yet. These are simulated people whose real window is known, so the app's answer can be checked. Each has 12 cycles of 14 days. They come in three kinds, and none of them follows the app's own formula:

- **steady**: every cycle adds a fixed number of days
- **jump**: cycles 2 to 12 are twice as long as the first, as severity was in the N08CB trial
- **erratic**: every cycle is drawn anew, so there is no pattern to learn

A quarter of all notes are missing at random. From the third cycle on, the app makes its window on the infusion day, from the notes of earlier cycles only. The table looks at the days after day 5, because the app always keeps the five days of the care team.

| Rule | Cold days it warned about | Good days marked by mistake, per cycle |
|---|---|---|
| Five days for everyone | 0% | 0.0 |
| As long as last time | 45% | 0.3 |
| Cold Window: likely | 43% | 0.2 |
| Cold Window: likely or maybe | 91% | 1.9 |

How often cold really bothered, by what the window said: likely 66%, maybe 19%, probably not 1%.

Cold days after day 5 that the window (likely or maybe) warned about, by kind: steady 95%, jump 99%, erratic 81%.

What this does not show: that real people write notes as these do, or that real windows behave like any of the three kinds.

## The hours, on last winter's real weather

Hourly weather from December 1, 2025 to February 28, 2026 in 12 American cities (1,080 days), from Open-Meteo. "Feels like" is the wind chill of the National Weather Service. The gain compares the colder hour of the warmest two-hour stretch between 7 am and 10 pm with 8 am.

| City | Warmest two hours against 8 am | Days when they were not between noon and 5 pm |
|---|---|---|
| Minneapolis | 10.4° F warmer | 47% |
| Chicago | 10.0° F warmer | 37% |
| Detroit | 10.0° F warmer | 50% |
| Cleveland | 6.8° F warmer | 61% |
| Buffalo | 7.0° F warmer | 60% |
| Boston | 12.1° F warmer | 22% |
| Pittsburgh | 11.1° F warmer | 43% |
| Denver | 24.6° F warmer | 9% |
| Milwaukee | 9.4° F warmer | 44% |
| Omaha | 16.9° F warmer | 23% |
| Burlington | 9.1° F warmer | 52% |
| Fargo | 11.5° F warmer | 57% |
| **All** | **11.6° F warmer** | **42%** |

## The counter

The warming times come from textbook formulas for still air (Churchill and Chu) and for heat from the walls (Stefan-Boltzmann). The unit tests check that the heat flow is in the usual range of 9 to 11 W per square meter and degree, and that the result agrees with the simple exponential curve within 8%. No kitchen has been measured.
