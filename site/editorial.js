/* Reviewed overlays keep the generated source intact and corrections traceable. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.AtlasEditorial = api; api.correct(root.SANGUO_DATA); }
})(globalThis, function () {
  const correction = {
    canonical: 'e363', duplicate: 'e365', chapter: 101,
    paragraphs: ['c101-p003', 'c101-p025', 'c101-p029', 'c101-p035'],
    note: '纪年据本回第3段“建兴九年”；第35段才转入三年后的建兴十二年。小说称“剑阁木门道”，图上木门道为今地参考，两者不可视为精确的古道定位。',
  };
  function correct(data) {
    if (!data || data.editorialRevision === '2026-12-16') return data;
    data.events = data.events.filter(e => e.id !== correction.duplicate);
    const event = data.events.find(e => e.id === correction.canonical);
    if (event) {
      event.editorialNote = correction.note;
      event.sourceParagraph = 'c101-p029';
    }
    const coronation=data.events.find(e=>e.id==='e247');
    if(coronation){
      // Chapter 73, paragraph 5 explicitly names Mianyang. The atlas has only a regional anchor.
      coronation.locationId='hanzhong';
      coronation.summary='建安二十四年秋七月，刘备在沔阳登坛，受贺为汉中王，立刘禅为王世子，封赏群臣。图上借汉中示意沔阳一带。';
      coronation.editorialNote='底本第七十三回第五段写「築壇於沔陽」。本站旧索引作成都，现改用汉中示意。';
      coronation.sourceParagraph='c073-p005';
    }
    data.eventAliases = { ...data.eventAliases, [correction.duplicate]: correction.canonical };
    data.stats.eventCount = data.events.length;
    for (const n of [1, 2, 3]) data.stats.byImportance[n] = data.events.filter(e => e.importance === n).length;
    for (const l of data.locations) l.eventCount = data.events.filter(e => e.locationId === l.id).length;
    data.editorialRevision = '2026-12-16';
    return data;
  }
  function chapterEvents(events, links, chapter, scope = 'chapter', currentIds = []) {
    const current = new Set(currentIds);
    return events.filter(e => links[e.id]?.chapters.includes(chapter) && (scope !== 'map' || current.has(e.id)));
  }
  const notes = [
    [5, '十常侍', '本段列出张让等十人，写他们结党与受皇帝宠信。后文的朝廷冲突，要连着这一层权力关系读。', '十常侍'],
    [8, '黄巾', '原文先写“裹黄巾”，再以“黄巾”称起事者；这里由服饰标志引出群体名称。', '裹黃巾'],
    [10, '玄德', '刘备的字。后文写“玄德”，仍指这里出场的刘备。', '姓劉，名備，字玄德'],
    [12, '翼德', '张飞的字。本段由他自报姓名；“张飞”和“翼德”指同一个人。', '名飛，字翼德'],
    [13, '雲長', '关羽后来使用的字，本段先交代其原字寿长。之后的“关公”“云长”都要联系关羽来读。', '後改雲長'],
    [30, '白身', '这里指尚无官职。董卓先问三人的官职，听到“白身”便怠慢他们，解释了张飞接下来的愤怒。', '白身'],
  ].map(([paragraph, term, body, quote], i) => ({ id: 'opening-note-' + (i + 1), chapter: 1, paragraph, paragraphId: `c001-p${String(paragraph).padStart(3, '0')}`, term, body, quote, kind: '随文理解', by: '本站编注' }));
  return { correct, correction, chapterEvents, notes };
});
