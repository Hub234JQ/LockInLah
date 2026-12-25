const categories = new Map([
  ['anime streaming', 'anime'],
  ['hentai streaming', 'hentai'],
  ['hentai reading', 'reading'],
  ['other streaming', 'hentai'],
  ['other reading', 'reading'],
  ['official stores', 'stores'],
]);

function workbookXML(zip, path) {
  const file = zip.file(path);
  if (!file) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const stream = file.internalStream('string');
    let xml = '';
    stream.on('data', chunk => {
      xml += chunk;
      if (xml.length > 500_000) {
        stream.pause();
        reject(new Error('A worksheet is too large.'));
      }
    }).on('error', reject).on('end', () => {
      if (/<!DOCTYPE/i.test(xml)) { reject(new Error('Invalid workbook data.')); return; }
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      if (doc.querySelector('parsererror')) reject(new Error('Invalid workbook data.'));
      else resolve(doc);
    }).resume();
  });
}

function textRuns(element) {
  return [...(element?.getElementsByTagName('t') || [])].map(node => node.textContent).join('');
}

function sheetRows(doc, strings) {
  return [...doc.getElementsByTagName('row')].slice(0, 500).map(row => {
    const values = new Map();
    for (const cell of row.getElementsByTagName('c')) {
      const column = cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
      if (!column) continue;
      // Excel saves a cached text value for HYPERLINK cells. Read that text without evaluating formulas.
      const raw = cell.getElementsByTagName('v')[0]?.textContent;
      const type = cell.getAttribute('t');
      const text = type === 's' ? strings[Number(raw)] : type === 'inlineStr' ? textRuns(cell) : raw;
      values.set(column, (text || '').trim());
    }
    return values;
  });
}

export async function readMediaDirectoryWorkbook(file, JSZip) {
  if (!/\.xlsx$/i.test(file.name) || file.size > 2_000_000)
    throw new Error('Choose an EverythingMoe XLSX workbook under 2 MB.');
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const shared = await workbookXML(zip, 'xl/sharedStrings.xml');
  const strings = [...(shared?.getElementsByTagName('si') || [])].map(textRuns);
  const results = {};
  const paths = Object.keys(zip.files).filter(path => /^xl\/worksheets\/sheet\d+\.xml$/.test(path)).slice(0, 8);
  for (const path of paths) {
    const rows = sheetRows(await workbookXML(zip, path), strings);
    const category = categories.get([...rows[0]?.values() || []][0]?.toLowerCase());
    if (!category) continue;
    const index = rows.findIndex(row => [...row.values()].some(value => value.toLowerCase() === 'destination url'));
    if (index < 0) continue;
    const headers = Object.fromEntries([...rows[index]].map(([column, name]) => [name.toLowerCase(), column]));
    if (!headers.site) continue;
    const seen = new Set();
    results[category] = rows.slice(index + 1).flatMap(row => {
      const name = row.get(headers.site);
      if (!name) return [];
      try {
        const url = new URL(row.get(headers['destination url']));
        if (url.protocol !== 'https:' || url.username || url.password || seen.has(url.href)) return [];
        seen.add(url.href);
        const description = row.get(headers.description);
      return [{ name: name.slice(0, 120), url: url.href, ...(description ? { description: description.slice(0, 160) } : {}) }];
      } catch { return []; }
    });
  }
  if (!Object.values(results).some(rows => rows.length))
    throw new Error('No supported streaming, reading or store links were found.');
  return results;
}
