/* Meteorolojiden gelen DOCX, XLSX veya TXT dosyasını okuyup kanvaslara yazar */
'use strict';

const Meteo = {
  CODES: {
    A: 'gunesli', AB: 'az-bulutlu', PB: 'parcali-bulutlu', CB: 'bulutlu',
    SIS: 'sisli', PUS: 'sisli', DMN: 'sisli',
    HY: 'yagmurlu', Y: 'yagmurlu', KY: 'yagmurlu',
    HSY: 'saganak', SY: 'saganak', KSY: 'saganak', MSY: 'saganak',
    GSY: 'gok-gurultulu', KGSY: 'gok-gurultulu',
    KKY: 'karla-karisik', HKY: 'karli', K: 'karli', YKY: 'karli', R: 'ruzgarli'
  },
  /* Programdaki ad -> dosyadaki ad */
  ALIASES: { KAHRAMANMARAS: 'KMARAS' },

  key(name) {
    const plain = String(name || '').toLocaleUpperCase('tr').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z]/g, '');
    return this.ALIASES[plain] || plain;
  },

  isoDate(value) {
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    const m = String(value).trim().match(/^(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})$/);
    return m ? `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
  },

  /* Satırlar: başlıkta tarihler; her şehirde ad + (kod, en düşük, en yüksek) x gün */
  parse(rows) {
    const at = rows.findIndex(r => this.key(r[0]) === 'MERKEZLER');
    if (at < 0) throw new Error('"Merkezler" başlık satırı bulunamadı.');
    const dates = rows[at].map(v => this.isoDate(v)).filter(Boolean);
    if (!dates.length) throw new Error('Başlık satırında tarih bulunamadı.');

    const cities = new Map(), unknown = new Set();
    for (const row of rows.slice(at + 1)) {
      const days = [];
      for (let n = 0; n < dates.length; n++) {
        const [code, low, high] = [1, 2, 3].map(i => String(row[n * 3 + i] ?? '').trim());
        if (!code || low === '' || high === '' || isNaN(low) || isNaN(high)) break;
        const condition = this.CODES[code.toUpperCase()];
        if (!condition) unknown.add(code);
        days.push({ date: dates[n], condition, low: Number(low), high: Number(high) });
      }
      if (days.length) cities.set(this.key(row[0]), days);
    }
    if (!cities.size) throw new Error('Dosyada şehir verisi bulunamadı.');
    return { cities, dates, unknown: [...unknown] };
  },

  async read(file) {
    const type = file.name.split('.').pop().toLowerCase();
    if (type === 'txt') {
      const text = await file.text();
      return this.parse(text.split(/\r?\n/).map(line => line.split(/[,;\t]/)));
    }
    if (type === 'xlsx') {
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(await file.arrayBuffer());
      const rows = [];
      book.worksheets[0].eachRow(row => rows.push(Array.from({ length: row.cellCount }, (_, i) => {
        const cell = row.getCell(i + 1);
        return cell.value instanceof Date ? cell.value : cell.text.trim();
      })));
      return this.parse(rows);
    }
    if (type === 'docx') return this.parse(await this.docxRows(await file.arrayBuffer()));
    throw new Error('Yalnızca .docx, .xlsx veya .txt yükleyin.');
  },

  /* DOCX bir ZIP'tir: word/document.xml açılır, tablo satırları okunur */
  async docxRows(buffer) {
    const view = new DataView(buffer), bytes = new Uint8Array(buffer);
    let end = buffer.byteLength - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) throw new Error('DOCX dosyası bozuk.');
    let p = view.getUint32(end + 16, true);
    for (let n = view.getUint16(end + 10, true); n > 0; n--) {
      const nameLength = view.getUint16(p + 28, true);
      const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLength));
      if (name === 'word/document.xml') {
        const local = view.getUint32(p + 42, true);
        const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        let data = new Blob([bytes.subarray(start, start + view.getUint32(p + 20, true))]);
        if (view.getUint16(p + 10, true) === 8) {
          data = await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
        }
        const xml = new DOMParser().parseFromString(await data.text(), 'application/xml');
        const all = (node, tag) => [...node.getElementsByTagName('w:' + tag)];
        return all(xml, 'tr').filter(tr => !all(tr, 'tbl').length).map(tr =>
          all(tr, 'tc').map(tc => all(tc, 't').map(t => t.textContent).join('').trim()));
      }
      p += 46 + nameLength + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
    }
    throw new Error('DOCX içinde belge bulunamadı.');
  },

  /* İlk gün: bugün + offset; dosyada o tarih yoksa dosyanın ilk günü */
  apply(project, data, offset) {
    const wanted = new Date();
    wanted.setDate(wanted.getDate() + offset);
    const start = Math.max(0, data.dates.indexOf(wanted.toLocaleDateString('sv-SE')));
    const missing = new Set();
    let updated = 0;
    const write = (target, day, extra) => {
      const { condition, ...rest } = day;
      Object.assign(target, rest, condition && { condition }, extra);
    };

    for (const s of project.scenes) {
      if (s.template === 'single') {
        const days = data.cities.get(this.key(s.city));
        if (!days?.[start]) { missing.add(s.city); continue; }
        s.days.forEach((row, i) => { if (days[start + i]) write(row, days[start + i]); });
        updated++;
      } else {
        for (const row of s.rows) {
          const days = data.cities.get(this.key(row.name));
          if (!days?.[start + 1]) { missing.add(row.name); continue; }
          const { date, ...today } = days[start];
          write(row, today, { next: days[start + 1].high });
          s.date1 = date;
          s.date2 = days[start + 1].date;
          updated++;
        }
      }
    }
    return { updated, missing: [...missing], date: data.dates[start] };
  }
};
