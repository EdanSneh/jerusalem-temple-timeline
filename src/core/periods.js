import { startYear, endYear, ordinal, yearAt, formatYear } from './calendar.js';

// Broad periods of local administration. See Historical notes for conventions and sources.
// A change belongs to the incoming ruler, including when it happened mid-year.
const starts = [
  [startYear, 'Canaanite city-state', '#efb369'],
  [-1450, 'Canaanite city under Egypt', '#56c3bd'],
  [-1150, 'Local Canaanite rule', '#d78783'],
  [-1000, 'Kingdom of Israel (traditional)', '#94baff'],
  [-930, 'Kingdom of Judah', '#f3cf79'],
  [-586, 'Neo-Babylonian Empire', '#d27693'],
  [-539, 'Achaemenid Persia', '#78c497'],
  [-332, 'Alexander and his successors', '#e39b5b'],
  [-301, 'Ptolemaic Egypt', '#82bfea'],
  [-200, 'Seleucid Empire', '#bd98e6'],
  [-142, 'Hasmonean Judea', '#66c9ad'],
  [-63, 'Judea under Rome', '#ed896c'],
  [-40, 'Antigonus under Parthia', '#9eb5ed'],
  [-37, 'Herodian Judea under Rome', '#f3c262'],
  [6, 'Roman province of Judea', '#cf8197'],
  [41, 'Agrippa I under Rome', '#8fd39b'],
  [44, 'Roman governors', '#de7873'],
  [66, 'Jewish revolt', '#eacd82'],
  [70, 'Roman Empire', '#d17965'],
  [324, 'Byzantine Empire', '#ae96de'],
  [614, 'Sasanian Persia', '#fcca83'],
  [629, 'Byzantine restoration', '#968bd9'],
  [638, 'Rashidun Caliphate', '#89d3b3'],
  [661, 'Umayyad Caliphate', '#f3d99f'],
  [750, 'Abbasid Caliphate', '#749ecb'],
  [878, 'Tulunid Egypt', '#d99375'],
  [905, 'Abbasid restoration', '#98ace1'],
  [935, 'Ikhshidid Egypt', '#ebad69'],
  [969, 'Fatimid Caliphate', '#6ecba1'],
  [1073, 'Seljuk Turks and Artuqids', '#b69ae8'],
  [1098, 'Fatimid restoration', '#76d4a5'],
  [1099, 'Crusader Kingdom of Jerusalem', '#f2cc72'],
  [1187, 'Ayyubid Sultanate', '#55b7ab'],
  [1229, 'Crusader rule by treaty', '#f8db89'],
  [1239, 'Ayyubids and Crusaders', '#cf90c1'],
  [1244, 'Ayyubid restoration', '#7cd1b8'],
  [1260, 'Mamluk Sultanate', '#81b9e3'],
  [1517, 'Ottoman Empire', '#e47c79'],
  [1831, 'Egypt under Muhammad Ali', '#f2d48a'],
  [1840, 'Ottoman restoration', '#ed9284'],
  [1917, 'British military administration', '#adb1ed'],
  [1920, 'British civil administration', '#6ab5d7'],
  [1948, 'Israel (west) · Jordan (east)', '#efad60'],
  [1967, 'Israeli control', '#83c7ff'],
];

export const periods = starts.map(([start, name, color], i) => {
  const end = i + 1 < starts.length ? yearAt(ordinal(starts[i + 1][0]) - 1) : endYear;
  const first = start < 0 && end > 0 ? formatYear(start) : Math.abs(start);
  const dates = start === end ? formatYear(start) : first + '–' + formatYear(end);
  return { start, end, name, color, dates: (start < -586 ? 'c. ' : '') + dates };
});

export const periodAt = year => periods.findLast(period => period.start <= year);

// Boundaries fall halfway between adjacent thumb positions, including across BCE/CE.
function boundary(year) {
  return (100 * (ordinal(year) - ordinal(startYear) - 0.5)) / (ordinal(endYear) - ordinal(startYear)) + '%';
}
export const periodTrack = 'linear-gradient(to right, ' + periods.map(({ start, color }, i) => {
  const left = i ? boundary(start) : '0%';
  const right = periods[i + 1] ? boundary(periods[i + 1].start) : '100%';
  return color + ' ' + left + ' ' + right;
}).join(', ') + ')';

export function flagsAt(year) {
  if (year < 1844) return [];
  if (year < 1917) return ['Ottoman'];
  if (year < 1948) return ['United Kingdom'];
  if (year < 1967) return ['Israel', 'Jordan'];
  return ['Israel'];
}
