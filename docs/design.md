# INFLUENZA · Design notes

[Live calendar](https://neu-blush.vercel.app/) · [Data and calculations](../README.md#data-sources--methodology)

## What can you see in January?

A straight timeline puts January 2016 twelve positions away from January 2017. On the spiral they sit next to each other. Start at the top and follow the dots clockwise to read a year. Read outwards within one slice to compare the same month across years.

The project began at HfG Schwäbisch Gmünd in 2024. The December 2026 edition keeps the original country colours and the calendar. It adds a way to ask which countries recorded their annual highs in the same month.

## Three steps into the data

1. **Opening.** The coloured dots stand alone. Colour strength carries no numerical meaning here. A click or tap anywhere on the page, or Enter on the opening button, reveals the calendar.
2. **Calendar.** The twelve dividers, labels and legend appear. The colours now show relative intensity. Select a dot to pin an observation, a month to follow it across years, or a country to filter. The centre opens the figures for that selection.
3. **Compare.** The timeline and four views appear on request. Try Shared peaks, then Show on chart. In January 2017, Japan, North Korea, Germany and Iceland each reached their highest monthly detection count of that calendar year. The countries had very different totals. This comparison concerns timing.

## Grid and type

The chart uses an 800 × 800 SVG coordinate system. Each month occupies 30°. Six 5° positions place the countries in a fixed clockwise order. The radius increases smoothly through each year. Filtering dims the other positions, so the same observation stays on the same turn.

| Country | Colour | Hex |
| --- | --- | --- |
| Japan | Red | `#FF383A` |
| North Korea | Turquoise | `#00BCAD` |
| Germany | Yellow | `#FFCF00` |
| Iceland | Violet | `#8142EA` |
| United Arab Emirates | Blue | `#148AFF` |
| Iran | Orange | `#FF792E` |

Geist uses tabular figures to keep values aligned. On wide screens the header and legend frame the centred calendar. A phone in portrait has three countries per row and two comparison modes per row. Below 481 pixels the timeline wraps after six years. In short landscape windows at least 540 pixels wide, the chart sits to the left of the controls.

## Reading small marks

On a phone, choose a month label and tap the centre to read every matching observation without aiming at an individual dot. The narrow layout groups the fields for each country and month into two columns. A dash means an unavailable value. On the calendar, a hollow dot means a reported zero and a gap means no usable report for that view.

To compare a range, drag from one year to another. With a keyboard, select a year and extend with Shift and the arrow keys. Escape releases a selection, closes Compare or returns to the opening. The reveal honours reduced motion.

## What intensity means

In Seasonal intensity, each country has its own maximum across the entire snapshot. Positive values use a square-root opacity scale to preserve differences at the low end. A strong colour marks a high month for that country. Use the centre for the actual counts and coverage. Annual peaks require at least eight reported months and include ties. Test positivity uses paired counts and specimen totals, so its coverage can differ.
