import { templeStage } from './scenes/temple.js';
import { destructionStage } from './scenes/destruction.js';
import { domeStage } from './scenes/dome.js';

const standingCity = ['lateMount', 'prayerNotes', 'landmarks', 'cityFabric'];
const cityWithCandle = [...standingCity, 'cemetery', 'russian', 'oldCity', 'lane', 'mughrabi', 'hurva'];
const historicCity = [...cityWithCandle, 'magdalene'];
const ascension = [...historicCity, 'augusta', 'dormition'];
const campus = [...ascension, 'estate'];
const basilica = [...campus, 'basilica'];

const streetViews = ['aerial2026', 'jaffaMarket', 'jaffaSigns', 'chainMarket', 'galiciaStairs', 'saintJamesGate', 'misgav', 'damascus', 'eliaCircle', 'jerichoCircle', 'sepulchre', 'deirRoof', 'copticCisternEntrance', 'copticCisternRoom', 'redeemerEntrance', 'redeemerTower', 'hurvaPlaza', 'wall2026','wilsonHall', 'sanctuary2026', 'rock2026', 'cemetery', 'gethsemane', 'ascension', 'scopus2026'];

export const events = {
  burials: {
    date: 'First Temple period', tick: 'Iron Age', title: 'Burials on the Mount of Olives',
    summary: 'Rock-cut graves on the slopes above the Kidron Valley',
    defaultView: 'tombs', views: ['tombs', 'landscape'], layers: ['burialCaves'], platform: false,
  },
  temple: {
    ...templeStage, tick: '18 BCE', chapter: 'temple', layers: ['burialCaves'],
    views: [...templeStage.views, 'foundations'],
  },
  destruction: {
    ...destructionStage, tick: '70', chapter: 'destruction', layers: ['burialCaves'],
    views: [...destructionStage.views, 'foundations'],
  },
  dome: {
    ...domeStage, tick: '691–715', chapter: 'dome', layers: ['burialCaves'],
    views: [...domeStage.views, 'foundations'],
  },
  cemetery: {
    date: '14th century CE', tick: '1300s', title: 'Mount of Olives Jewish Cemetery',
    summary: 'An older burial landscape becomes a major Jewish cemetery',
    defaultView: 'cemetery', views: ['cemetery', 'mount', 'rock2026', 'landscape'], shrineFinish: 'medieval', layers: ['burialCaves', 'cemetery', 'lateMount'],
  },
  russian: {
    date: '1886', tick: '1886', title: 'Russian Church of the Ascension',
    summary: 'The church is consecrated beside the pale bell tower known as the Russian Candle',
    defaultView: 'russian', views: ['russian', 'ascension', 'wall', 'quarters', 'rock2026', 'cemetery'], layers: cityWithCandle,
  },
  magdalene: {
    date: '1888', tick: '1888', title: 'Church of St. Mary Magdalene',
    summary: 'The Russian Orthodox church opens on the slope above Gethsemane',
    defaultView: 'magdalene', views: ['magdalene', 'gethsemane', 'ascension', 'wall', 'quarters', 'rock2026', 'cemetery'],
    layers: historicCity,
  },
  augusta: {
    date: '1910', tick: '1910', title: 'Augusta Victoria Church of the Ascension',
    summary: 'The German Protestant church and landmark bell tower are dedicated on the northern ridge',
    defaultView: 'augusta', views: ['augusta', 'ascension', 'russian', 'gethsemane', 'wall', 'quarters', 'rock2026'], layers: ascension,
  },
  cornerstones: {
    date: 'July 1918', tick: '1918', title: 'Hebrew University cornerstones',
    summary: 'The founding ceremony takes place on the Gray Hill estate at Mount Scopus',
    defaultView: 'scopus', views: ['scopus', 'gethsemane', 'ascension', 'wall', 'quarters', 'rock2026', 'cemetery'], layers: campus,
  },
  nations: {
    date: '1924', tick: '1924', title: 'Church of All Nations',
    summary: 'Antonio Barluzzi’s basilica is consecrated at Gethsemane',
    defaultView: 'nations', views: ['nations', 'gethsemane', 'ascension', 'scopus', 'wall', 'quarters', 'rock2026', 'cemetery'], layers: basilica,
  },
  university: {
    date: 'April 1925', tick: '1925', title: 'Hebrew University opens',
    summary: 'The Mount Scopus campus is inaugurated in an open-air ceremony',
    defaultView: 'scopus', views: ['scopus', 'gethsemane', 'ascension', 'quarters', 'wall', 'rock2026', 'cemetery'], layers: [...basilica, 'opening'],
  },
  plaza: {
    date: 'After June 1967', tick: '1967+', title: 'Western Wall Plaza',
    summary: 'The plaza takes shape where the Mughrabi Quarter was demolished in June 1967',
    defaultView: 'wall', views: ['wall', 'quarters', 'mount', 'rock2026', 'cemetery', 'gethsemane', 'ascension', 'scopus', 'foundations'],
    shrineFinish: 'gold',
    layers: [...standingCity, 'cemetery', 'russian', 'augusta', 'magdalene', 'basilica', 'oldCity', 'plaza', 'estate', 'dormition'],
  },
  streets: {
    date: '2011–2025', tick: '2011', title: 'Old City streets',
    summary: 'A shared reconstruction of the modern streets and gates',
    defaultView: 'aerial2026',
    views: streetViews,
    shrineFinish: 'gold',
    layers: [...standingCity, 'modern', 'plaza', 'russian', 'augusta', 'magdalene', 'basilica', 'hurva', 'dormition'],
    instant: true,
  },
  modern: {
    date: '2026', tick: '2026', title: 'Jerusalem in 2026',
    summary: 'The Old City, Western Wall Plaza, Mount of Olives, and Mount Scopus today',
    defaultView: 'aerial2026',
    views: streetViews.filter(name=>!['misgav','eliaCircle','rock2026','cemetery','ascension','scopus2026'].includes(name)),
    shrineFinish: 'gold',
    layers: [...standingCity, 'modern', 'plaza', 'russian', 'augusta', 'magdalene', 'basilica', 'hurva', 'dormition', 'scopusTower'],
    instant: true,
  },
};
