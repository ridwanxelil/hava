/* Open-Meteo'dan tahminleri çeker ve kanvaslara yazar */
'use strict';

const WMO = {
  0: 'gunesli', 1: 'az-bulutlu', 2: 'parcali-bulutlu', 3: 'bulutlu', 45: 'sisli', 48: 'sisli',
  51: 'yagmurlu', 53: 'yagmurlu', 55: 'yagmurlu', 56: 'karla-karisik', 57: 'karla-karisik',
  61: 'yagmurlu', 63: 'yagmurlu', 65: 'yagmurlu', 66: 'karla-karisik', 67: 'karla-karisik',
  71: 'karli', 73: 'karli', 75: 'karli', 77: 'karli',
  80: 'saganak', 81: 'saganak', 82: 'gok-gurultulu', 85: 'karla-karisik', 86: 'karla-karisik',
  95: 'gok-gurultulu', 96: 'gok-gurultulu', 99: 'gok-gurultulu'
};

const Weather = {
  cityKey: name => String(name || '').trim().toLocaleUpperCase('tr'),

  allCities() {
    return [...METRO_CITIES, ...REGIONS.flatMap(r => r.cities)];
  },

  /* Tek istekle bütün şehirler: ad -> gün listesi */
  async fetchAll() {
    const cities = this.allCities();
    const url = 'https://api.open-meteo.com/v1/forecast'
      + '?latitude=' + cities.map(c => c[1]).join(',')
      + '&longitude=' + cities.map(c => c[2]).join(',')
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=8&timezone=auto';
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error('Sunucu yanıtı ' + res.status);
    const json = [await res.json()].flat();
    if (json.length !== cities.length) throw new Error('Eksik veri geldi');

    return new Map(cities.map(([name], i) => {
      const d = json[i].daily;
      return [this.cityKey(name), d.time.map((date, n) => ({
        date,
        condition: WMO[d.weather_code[n]] || 'parcali-bulutlu',
        high: Math.round(d.temperature_2m_max[n]),
        low: Math.round(d.temperature_2m_min[n])
      }))];
    }));
  },

  /* offset: 0 = ilk gün bugün, 1 = ilk gün yarın. Listede olmayan şehirlere dokunulmaz. */
  apply(project, data, offset) {
    for (const s of project.scenes) {
      if (s.template === 'single') {
        const forecast = data.get(this.cityKey(s.city));
        if (!forecast) continue;
        s.days.forEach((row, i) => {
          const { date, condition, high, low } = forecast[i + offset];
          Object.assign(row, { date, condition, high, low });
        });
      } else {
        for (const row of s.rows) {
          const forecast = data.get(this.cityKey(row.name));
          if (!forecast) continue;
          const today = forecast[offset], tomorrow = forecast[offset + 1];
          Object.assign(row, { condition: today.condition, high: today.high, low: today.low, next: tomorrow.high });
          s.date1 = today.date;
          s.date2 = tomorrow.date;
        }
      }
    }
  }
};
