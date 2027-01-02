// Citizenfour: a page of the public record on top of a hotel room at night, after the story told in the film of that name from 2014.
// The drawings are our own. Nobody's face is shown, and there is no seal of any agency.
// The papers on the wall quote what courts, Congress, an oversight board and the Justice Department published, word for word. Those are
// works of the US government, which have no copyright, and none of them is classified. Nothing comes from leaked papers, the press,
// the film or Snowden's own book. Three dots mark where a sentence was cut. The black bars are ours: nothing was blacked out there.
// Each was read in the document itself on January 1, 2027. Where to look:
//   2d Cir.    ACLU v. Clapper, No. 14-42, May 7, 2015: https://ww3.ca2.uscourts.gov/decisions/OPN/14-42_complete_opn.pdf
//   9th Cir.   No. 13-50572, September 2, 2020: https://cdn.ca9.uscourts.gov/datastore/opinions/2020/09/02/13-50572.pdf
//   D.C. Cir.  No. 14-5005, August 28, 2015: https://www.govinfo.gov/content/pkg/USCOURTS-caDC-14-05005/pdf/USCOURTS-caDC-14-05005-0.pdf
//   FISC       Foreign Intelligence Surveillance Court, No. BR 13-109, August 29, 2013, as the court published it:
//              https://www.fisc.uscourts.gov/sites/default/files/BR%2013-109%20Order-1.pdf
//   PCLOB      Privacy and Civil Liberties Oversight Board, Report on the Telephone Records Program, January 23, 2014, with the pages
//              as the report numbers them (4 less than the file): https://documents.pclob.gov/prod/Documents/OversightReport/
//              ec542143-1079-424a-84b3-acc354698560/215-Report_on_the_Telephone_Records_Program.pdf
//   Congress   Public Law 114-23, June 2, 2015, 129 Stat. 272: https://www.congress.gov/114/plaws/publ23/PLAW-114publ23.pdf
//   DOJ 2013   June 26, 2013: https://www.justice.gov/archives/opa/pr/justice-department-statement-request-hong-kong-edward-snowden-s-provisional-arrest
//   DOJ 2020   October 1, 2020: https://www.justice.gov/usao-edva/pr/united-states-obtains-final-judgement-and-permanent-injunction-against-edward-snowden
var ART = {
  strength: 'hotel',
  clear: true,
  solid: 1,
  pace: 15,
  font: 'courier-prime-400',
  RED: '#A3222A',
  /** [the words, those in [ ] get a black bar, who wrote them, when and on which page]. What was found against the program stands beside
   *  what was found for it, and beside what the government accuses Snowden of. */
  RECORD: [
    ['... the bulk telephone metadata program is [not authorized] by § 215.', 'ACLU v. Clapper', '2d Cir., May 7, 2015', 'page 2'],
    ['Metadata can reveal [civil, political, or religious] affiliations ...', 'ACLU v. Clapper', '2d Cir., May 7, 2015', 'page 9'],
    ['The interpretation that the government asks us to adopt [defies] any limiting principle.', 'ACLU v. Clapper', '2d Cir., May 7, 2015', 'page 74'],
    ['Such expansive development of government repositories of formerly private records would be an [unprecedented contraction] of the privacy expectations of [all Americans].', 'ACLU v. Clapper', '2d Cir., May 7, 2015', 'page 74'],
    ['Perhaps such a contraction is [required] by [national security] needs in the face of the dangers of contemporary domestic and international terrorism.', 'ACLU v. Clapper', '2d Cir., May 7, 2015', 'page 74'],
    ['But we would expect such a momentous decision to be preceded by [substantial debate], and expressed in [unmistakable language].', 'ACLU v. Clapper', '2d Cir., May 7, 2015', 'page 74'],
    ['We conclude that the government [may have violated] the Fourth Amendment and [did violate] the Foreign Intelligence Surveillance Act ...', 'No. 13-50572', '9th Cir., Sep 2, 2020', 'page 7'],
    ['... when it collected the telephony metadata of [millions of Americans] ...', 'No. 13-50572', '9th Cir., Sep 2, 2020', 'page 7'],
    ['... but suppression is [not warranted] on the facts of this case.', 'No. 13-50572', '9th Cir., Sep 2, 2020', 'page 7'],
    ['After considering these issues and several others raised by the defendants, we [affirm the convictions] in all respects.', 'No. 13-50572', '9th Cir., Sep 2, 2020', 'page 7'],
    ['... in June 2013, former National Security Agency (“NSA”) contractor [Edward Snowden] made public the [existence] of NSA data collection programs.', 'No. 13-50572', '9th Cir., Sep 2, 2020', 'page 13'],
    ['We hold that the telephony metadata collection program [exceeded the scope] of Congress’s authorization ...', 'No. 13-50572', '9th Cir., Sep 2, 2020', 'page 30'],
    ['The court [reverses] the judgment of the district court ...', 'No. 14-5005', 'D.C. Cir., Aug 28, 2015', 'page 4'],
    ['... plaintiffs lack [direct evidence] that records involving their calls have actually been collected.', 'No. 14-5005', 'D.C. Cir., Aug 28, 2015', 'page 11'],
    ['... there is [no Fourth Amendment impediment] to the collection.', 'No. BR 13-109', 'FISC, Aug 29, 2013', 'page 9'],
    ['... this Court finds that the volume of records being acquired does [not alter] this conclusion.', 'No. BR 13-109', 'FISC, Aug 29, 2013', 'page 9'],
    ['The threat of terrorism faced today by the United States is [real].', 'Oversight board', 'PCLOB, Jan 23, 2014', 'page 11'],
    ['... we have not identified [a single instance] involving a threat to the United States in which the program made a [concrete difference] in the outcome of a counterterrorism investigation.', 'Oversight board', 'PCLOB, Jan 23, 2014', 'page 11'],
    ['... the mere record of a call potentially offers a [window] into the caller’s [private affairs].', 'Oversight board', 'PCLOB, Jan 23, 2014', 'page 12'],
    ['... the agency’s incidents of non-compliance with the rules approved by the FISC have generally involved [unintentional misuse].', 'Oversight board', 'PCLOB, Jan 23, 2014', 'page 12'],
    ['The government should [end] its Section 215 bulk telephone records program.', 'Oversight board', 'PCLOB, Jan 23, 2014', 'page 16'],
    ['... I do not believe that an intelligence program or legal justification for it must necessarily be [known to the public] to be [legitimate or lawful].', 'A member’s own view', 'PCLOB, Jan 23, 2014', 'page 209'],
    ['We should not [overreact] to the crisis or unauthorized disclosure du jour, but take a [longer view].', 'A member’s own view', 'PCLOB, Jan 23, 2014', 'page 209'],
    ['No order issued under this subsection may authorize the collection of tangible things without the use of a [specific selection term] ...', 'USA FREEDOM Act', 'Congress, Jun 2, 2015', '129 Stat. 272'],
    ['On June 14, 2013, the fugitive, [Edward J. Snowden], was [charged] by complaint in the ED VA ...', 'Justice Department', 'Jun 26, 2013', 'statement'],
    ['18 U.S.C. § 793(d) (Unauthorized Disclosure of [National Defense Information])', 'Justice Department', 'on the charges', 'Jun 26, 2013'],
    ['18 U.S.C. § 641 ([Theft] of Government Property)', 'Justice Department', 'on the charges', 'Jun 26, 2013'],
    ['The U.S. is [disappointed] and disagrees with the determination by Hong Kong authorities not to honor the U.S. request for the arrest of the fugitive ...', 'Justice Department', 'Jun 26, 2013', 'statement'],
    ['... Hong Kong authorities had allowed the fugitive to [leave] Hong Kong.', 'Justice Department', 'Jun 26, 2013', 'statement'],
    ['This lawsuit is [separate] from the criminal charges brought against Snowden for his [alleged] disclosures of classified information.', 'Justice Department', 'on a lawsuit', 'Oct 1, 2020']
  ],
  LINE: 'PUBLIC RECORD',
  CLOTH: {
    red: ['#A01D26', '#2A0509', '#E0534B', '255,96,70'], blue: ['#234A78', '#060E1A', '#6C9BD0', '96,160,255'], gray: ['#5C5E63', '#111214', '#A3A6AD', '205,215,235']
  },
  TONES: { gray: 'grayscale(1)', night: 'grayscale(1) sepia(1) hue-rotate(62deg) saturate(1.7)' },

  dress(T) {
    const line = `content:"${this.LINE} // EVERYONE MAY READ THIS";display:block;color:${this.RED};font:700 11px/1.3 "Courier New",Courier,monospace;letter-spacing:.02em;text-align:center;text-shadow:none;`;
    return (T.look.marking === false || /^\/messenger/.test(location.pathname) ? '' : // a chat fills the screen exactly
       `html body .main::before{${line}padding:8px 8px 7px}html body .main .homepage-stats.homepage-stats{background:#1A1A1A!important;color:#F2EFE6!important}html body .main::after{${line}clear:both;padding:6px 8px 7px;border-top:2px solid #1A1A1A}`)
      + (T.look.marks ? '@counter-style bz-marks{system:cyclic;symbols:"(TS)" "(S)" "(C)";suffix:""}html body .main{counter-reset:bz-part}html body h2.listings-gallery-title::before{counter-increment:bz-part;content:counter(bz-part,bz-marks) " "}' : '');
  },

  still(c, w, h, s, T) {
    const chance = T.seeded(2014);
    s.ratio = Math.min(s.ratio, 1.5);
    s.wide = T.side >= 150;
    if (s.wide) {
      const x = s.x = T.side - 22;
      this.room(c, w, h, s, chance, T);
      c.save();
      c.shadowColor = 'rgba(0,0,0,.75)';
      c.shadowBlur = 26 * s.ratio;
      c.fillStyle = '#F2EFE6';
      c.fillRect(x, -40, w - 2 * x, h + 80);
      c.restore();
      this.paper(c, x, w - 2 * x, h, chance, T);
      for (const y of [0.2, 0.52, 0.84]) { // where it was in a binder
        c.fillStyle = '#0C0F16';
        T.dot(c, x + 11, T.top + (h - T.top) * y, 5.5);
        c.strokeStyle = 'rgba(0,0,0,.25)';
        c.lineWidth = 1;
        c.stroke();
      }
    } else {
      c.fillStyle = '#F2EFE6';
      c.fillRect(0, 0, w, h);
      this.paper(c, 0, w, h, chance, T);
      this.faded(c, w, h, s, chance, T);
    }
  },
  /** What a copier leaves behind: dust, streaks and a dark edge. */
  paper(c, x, wide, h, chance, T) {
    const worn = { clean: 0, worn: 2.6 }[T.look.copied] ?? 1;
    for (let i = 0; i < wide * h / 1500 * (worn || 0.3); i++) {
      c.fillStyle = `rgba(20,20,20,${0.05 + chance() * 0.16 * (worn || 1)})`;
      c.fillRect(x + chance() * wide, chance() * h, 0.5 + chance() * 0.9, 0.5 + chance() * 0.9);
    }
    if (!worn) return;
    for (let i = 0; i < 4 * worn; i++) {
      const at = x + chance() * wide, far = 1 + chance() * 5 * worn;
      c.fillStyle = T.fade(c, at, 0, at + far, 0, [[0, 'rgba(20,20,20,0)'], [0.5, `rgba(20,20,20,${0.03 + chance() * 0.035})`], [1, 'rgba(20,20,20,0)']]);
      c.fillRect(at, 0, far, h);
    }
    for (const side of [0, 1]) {
      const from = x + side * wide, to = from + (side ? -1 : 1) * 13 * worn;
      c.fillStyle = T.fade(c, from, 0, to, 0, [[0, `rgba(20,20,20,${0.16 * Math.min(worn, 1.6)})`], [1, 'rgba(20,20,20,0)']]);
      c.fillRect(Math.min(from, to), 0, 13 * worn, h);
    }
  },

  /** The room, in both margins of a wide window. */
  room(c, w, h, s, chance, T) {
    const x = s.x, tall = h - T.top, right = w - x;
    c.fillStyle = T.fade(c, 0, 0, 0, h, [[0, '#171C26'], [0.6, '#10141C'], [1, '#090B10']]);
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.016)';
    for (let i = 0; i < x; i += 26) { c.fillRect(i, 0, 12, h); c.fillRect(w - i - 12, 0, 12, h); } // wallpaper
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, h - 46, x, 46); c.fillStyle = 'rgba(190,205,235,.07)'; c.fillRect(0, h - 46, x, 1.4); // the skirting board
    const wide = Math.min(360, x - 30), high = Math.min(wide * 1.6, tall * 0.4), y = T.top + 24;
    s.window = [right + 18, y, wide, high];
    this.view(c, ...s.window, s, chance, T);
    const big = Math.min(1.5, x / 222, tall * 0.3 / 150);
    s.bed = [right + Math.min(x * 0.58, 170 * big), h - Math.max(36 * big, 64), big]; // above the site's closed trollbox
    if (T.look.cloth !== 'off') T.halo(c, s.bed[0] - 30 * big, s.bed[1] - 40 * big, 190 * big, '214,110,84', 0.16);
    this.bed(c, right, w, h, s, chance, T);
    if (T.look.cloth !== 'off') this.person(s, chance, T);
    const table = tall > 560 && this.table(c, Math.min(x, 330), h, s, chance, T);
    this.papers(x, right, y + high + 30, s.bed[1] - 168 * big, table || h - 20, s, T);
    this.grain(c, x, w, h, chance);
    s.tone = this.TONES[T.look.footage];
    if (s.tone) { c.save(); c.filter = s.tone; c.drawImage(c.canvas, 0, 0, w, h); c.restore(); } // only the room, the page on top of it keeps its color
  },
  grain(c, x, w, h, chance) {
    for (let i = 0; i < x * h / 26; i++) {
      c.fillStyle = `rgba(${chance() < 0.5 ? '255,255,255' : '0,0,0'},${chance() * 0.09})`;
      c.fillRect(chance() * x + (i % 2 ? w - x : 0), chance() * h, 1, 1);
    }
  },

  /** Where papers hang: two on the left and one on the right, as far as there is room. Each hangs by its upper edge. */
  papers(x, right, high, low, table, s, T) {
    const many = { off: 0, few: 1 }[T.look.memos] ?? 3, top = T.top + 28, half = (table - top) / 2, two = table - top > 400, far = x > 330;
    const slots = [[far ? x * 0.3 : x / 2 - 1, top, two ? half - 14 : table - top - 10, -0.04]];
    if (two) slots.push([far ? x * 0.68 : x / 2 + 3, top + half + 4, half - 14, 0.03]);
    if (low - high > 150) slots.push([right + (far ? x * 0.6 : x / 2 + 3), high, low - high, 0.028]);
    s.room = x - 20;
    s.sheets = slots.slice(0, many).map(([px, py, tall, turn], i) => ({ x: px, y: py, tall, turn, i, paper: null, next: 0 }));
  },
  /** The next passage that fits there. All of them come up once before one comes again, in another order each time. */
  deal(tall, s, T) {
    for (let k = 0; k < this.RECORD.length; k++) {
      if (!this.deck || !this.deck.length) this.deck = this.RECORD.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((one) => one[1]);
      const which = this.deck.shift(), m = this.type(this.RECORD[which], s.room, T);
      if (m.h <= tall) return this.print(m, s, T);
      this.deck.push(which); // for a larger window
    }
    return null;
  },
  /** Types a passage in lines. bars: [line, from which letter, to which, which phrase] */
  type([text, ...source], room, T) {
    const wide = Math.min(room > 310 ? 272 : 214, room), z = Math.max(0.86, wide / 200), size = 11.5 * z, line = 16.5 * z, edge = Math.max(9, wide * 0.07), font = (px) => px + 'px ' + T.font;
    const m = { w: wide, z, rows: [], bars: [], source, size, line, edge, font };
    T.stamp(4, 4, 1, (c) => { c.font = font(size); m.em = c.measureText('m').width; });
    const fits = Math.floor((wide - 2 * edge + 1) / m.em);
    let row = '', marked = false, from = -1, group = 0;
    const close = (end) => { if (from >= 0 && end > from) m.bars.push([m.rows.length, from, end, group]); from = -1; };
    for (const word of text.split(' ')) {
      const starts = word.startsWith('['), stops = word.indexOf(']'), plain = word.replace(/[[\]]/g, ''), rest = stops < 0 ? 0 : word.length - stops - 1;
      if (row && row.length + plain.length > fits) { close(row.trimEnd().length); m.rows.push(row.trimEnd()); row = ''; if (marked) from = 0; }
      if (starts) { marked = true; from = row.length; group++; }
      row += plain;
      if (stops >= 0) { close(row.length - rest); marked = false; }
      row += ' ';
    }
    close(row.trimEnd().length);
    m.rows.push(row.trimEnd());
    m.h = (m.rows.length + 2.9 + source.length * 0.78) * line;
    return m;
  },
  /** The paper as a picture, hanging from 0, 0. */
  print(m, s, T) {
    const box = [m.w + 44, m.h + 44], top = -m.h / 2, left = -m.w / 2;
    m.box = box;
    m.art = T.stamp(...box, s.ratio, (c) => {
      const chance = T.seeded(m.h * 7), typed = (row) => top + (row + 2.75) * m.line;
      c.save();
      c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 11 * s.ratio; c.shadowOffsetY = 4 * s.ratio;
      c.fillStyle = '#E1DDD0'; c.fillRect(left, top, m.w, m.h);
      c.restore();
      c.fillStyle = T.fade(c, left, top, -left, -top, [[0, 'rgba(255,255,255,.2)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(20,24,40,.26)']]);
      c.fillRect(left, top, m.w, m.h);
      for (let i = 0; i < m.w * m.h / 420; i++) { c.fillStyle = `rgba(20,20,20,${0.06 + chance() * 0.2})`; c.fillRect(left + chance() * m.w, top + chance() * m.h, 0.8, 0.8); }
      c.fillStyle = T.fade(c, 0, m.h * 0.03 - 3, 0, m.h * 0.03 + 3, [[0, 'rgba(0,0,0,0)'], [0.48, 'rgba(0,0,0,.1)'], [0.52, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]);
      c.fillRect(left, m.h * 0.03 - 3, m.w, 6); // it was folded
      c.font = m.font(m.size); c.textAlign = 'center'; c.fillStyle = this.RED;
      for (const more of [0, 0.5]) c.fillText(this.LINE, more, top + m.line * 1.25);
      c.textAlign = 'left'; c.fillStyle = '#201E1A';
      m.rows.forEach((row, i) => c.fillText(row, left + m.edge, typed(i)));
      c.font = m.font(m.size * 0.8); c.fillStyle = '#57534A';
      const foot = -top - m.line * (m.source.length * 0.78 - 0.32);
      c.fillRect(left + m.edge, foot - m.line * 0.78, m.w * 0.3, 0.8);
      m.source.forEach((row, i) => c.fillText(row, left + m.edge, foot + i * m.line * 0.78, m.w - 2 * m.edge));
      for (const side of [-1, 1]) { // tape
        c.save();
        c.translate(side * (m.w / 2 - 13 * m.z), top + 2); c.rotate(side * 0.7);
        c.fillStyle = 'rgba(206,198,168,.55)'; c.fillRect(-16 * m.z, -5.5 * m.z, 32 * m.z, 11 * m.z);
        c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-16 * m.z, -5.5 * m.z, 32 * m.z, 3);
        c.restore();
      }
    });
    m.bars = m.bars.map(([row, from, to, group], i) => ({ group, left: left + m.edge + from * m.em - 2, top: top + (row + 2.75) * m.line - m.size * 0.92, wide: (to - from) * m.em + 4, high: m.size * 1.26, up: 0, i }));
    return m;
  },

  /** The city through the window of the hotel. */
  view(c, x, y, w, h, s, chance, T, pale) {
    const sea = y + h * 0.84, look = T.look, many = { few: 0.16, many: 0.62 }[look.windows] || 0.36, fog = look.pane === 'fog' && !pale;
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    if (!pale) {
      c.fillStyle = T.fade(c, 0, y, 0, sea, [[0, '#0B1322'], [0.55, '#1E2D46'], [0.85, '#4A4A5C'], [1, '#77604F']]);
      c.fillRect(x, y, w, h);
    }
    const hill = [[x, sea]];
    for (let i = 0; i <= 24; i++) hill.push([x + i / 24 * w, sea - h * (0.26 + Math.sin(i * 0.42 + 0.6) * 0.1 + T.mottle(i * 0.35, 3) * 0.16)]);
    hill.push([x + w, sea]);
    T.shape(c, hill); c.fillStyle = pale ? 'rgba(70,74,84,.09)' : '#131C2B'; c.fill();
    if (!pale) for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(255,214,150,${chance() * 0.5})`; c.fillRect(x + chance() * w, sea - h * (0.05 + chance() * 0.25), 1, 1); }
    s.lit = [];
    const towers = [[0.32, 0.5, 9, '#1B2638', 2.6, 3.4, 0.5], [0.22, 0.74, 12, '#111A29', 3.4, 4.4, 0.85], [0.12, 0.46, 19, '#0A101B', 4.6, 5.6, 1]];
    towers.forEach(([low, tall, size, color, gx, gy, bright], layer) => {
      if (layer === 2 && pale) return;
      for (let at = x - chance() * size; at < x + w;) {
        const wide = size * (0.75 + chance() * 0.9), high = h * (low + chance() * (tall - low)), top = sea - high, kind = chance();
        c.fillStyle = pale ? `rgba(70,74,84,${0.07 + layer * 0.035})` : color;
        c.fillRect(at, top, wide, high);
        if (kind > 0.72) c.fillRect(at + wide * 0.3, top - high * 0.06, wide * 0.4, high * 0.06);
        if (kind > 0.9) { c.fillRect(at + wide / 2 - 0.6, top - high * 0.2, 1.2, high * 0.2); if (layer === 1) s.lit.push([at + wide / 2 - 1.2, top - high * 0.2 - 1, 2.4, 2.4, '255,60,50', 1, 'blink']); }
        if (!pale) { c.fillStyle = 'rgba(150,180,230,.05)'; c.fillRect(at, top, 1.2, high); }
        const tone = chance();
        for (let wy = top + gy; wy < sea - gy; wy += gy) for (let wx = at + 1.6; wx < at + wide - 1.8; wx += gx) {
          if (chance() > many * (kind < 0.2 ? 1.5 : 1)) continue;
          const seen = pale || (wx > x && wx < x + w - 33 && Math.abs(wx - x - w * 0.64 - 1) > 5);
          const light = tone < 0.62 ? '255,208,128' : tone < 0.85 ? '255,236,200' : '160,204,255', a = (0.35 + chance() * 0.65) * bright;
          if (chance() < 0.16) { if (seen) s.lit.push([wx, wy, gx * 0.56, gy * 0.5, light, a, chance() * 50]); continue; }
          c.fillStyle = pale ? `rgba(150,96,20,${a * 0.3})` : `rgba(${light},${a})`;
          c.fillRect(wx, wy, gx * 0.56, gy * 0.5);
        }
        at += wide + chance() * 2.4;
      }
      if (fog) { c.fillStyle = T.fade(c, 0, y, 0, sea, [[0, 'rgba(120,128,142,.16)'], [1, 'rgba(150,146,146,.42)']]); c.fillRect(x, y, w, h); }
    });
    if (pale) { c.restore(); return; }
    c.fillStyle = T.fade(c, 0, sea, 0, y + h, [[0, '#2B3040'], [1, '#0B111C']]);
    c.fillRect(x, sea, w, y + h - sea);
    for (let i = 0; i < w * 0.9; i++) { // the harbor
      const at = x + chance() * w, down = chance();
      c.fillStyle = `rgba(${chance() < 0.7 ? '255,200,130' : '150,195,255'},${0.34 * (1 - down) * chance()})`;
      c.fillRect(at, sea + down * h * 0.15, 2 + chance() * 5, 0.9);
    }
    s.sea = sea;
    c.fillStyle = T.fade(c, x, y, x + w, y + h, [[0, 'rgba(190,210,255,.07)'], [0.35, 'rgba(190,210,255,0)'], [0.62, 'rgba(190,210,255,.05)'], [0.66, 'rgba(190,210,255,0)']]);
    c.fillRect(x, y, w, h); // the glass
    c.restore();
    c.strokeStyle = '#05070B'; c.lineWidth = 7; c.strokeRect(x - 3, y - 3, w + 6, h + 6);
    c.strokeStyle = 'rgba(150,170,210,.16)'; c.lineWidth = 1; c.strokeRect(x - 6.5, y - 6.5, w + 13, h + 13);
    c.fillStyle = '#05070B'; c.fillRect(x + w * 0.64, y, 5, h);
    c.fillStyle = '#1B212D'; c.fillRect(x - 12, y + h + 4, w + 24, 8); c.fillStyle = 'rgba(190,205,235,.14)'; c.fillRect(x - 12, y + h + 4, w + 24, 1.2);
    for (let i = 0; i < 7; i++) { // the curtain, pulled to the right
      const at = x + w - 30 + i * 6.5, bow = Math.sin(i * 1.7) * 2;
      c.beginPath(); c.moveTo(at, y - 16); c.quadraticCurveTo(at + bow, y + h * 0.5, at + bow * 2 - 2, y + h + 26); c.lineTo(at + bow * 2 + 6, y + h + 26); c.quadraticCurveTo(at + 7 + bow, y + h * 0.5, at + 7, y - 16); c.closePath();
      c.fillStyle = T.fade(c, at, 0, at + 8, 0, [[0, '#3A4152'], [0.5, '#232937'], [1, '#12161F']]); c.fill();
    }
    c.fillStyle = '#2A303E'; c.fillRect(x - 14, y - 19, w + 28, 4);
  },

  bed(c, from, w, h, s, chance, T) {
    const [x, y, z] = s.bed, lit = T.look.cloth !== 'off', top = y - 10 * z;
    c.fillStyle = T.fade(c, from, 0, w, 0, lit ? [[0, '#3E4B62'], [0.35, '#5C6E8E'], [1, '#1C2230']] : [[0, '#20283A'], [1, '#2C3446']]);
    c.beginPath(); c.moveTo(from - 10, top + 4); c.quadraticCurveTo(x, top - 7 * z, w, top + 2); c.lineTo(w, h); c.lineTo(from - 10, h); c.closePath(); c.fill();
    for (let i = 0; i < 9; i++) { // creases in the sheet
      const at = from + chance() * (w - from), far = 20 + chance() * 60;
      c.strokeStyle = i % 2 ? 'rgba(6,8,14,.3)' : 'rgba(200,215,245,.13)'; c.lineWidth = 1 + chance() * 1.6;
      c.beginPath(); c.moveTo(at, top + 6 + chance() * 8); c.quadraticCurveTo(at + far * 0.4, top + 14 + chance() * 14, at + far, h - chance() * 14); c.stroke();
    }
    c.fillStyle = T.fade(c, 0, top + 14 * z, 0, h, [[0, 'rgba(6,8,13,0)'], [1, 'rgba(6,8,13,.72)']]);
    c.fillRect(from, top, w - from, h - top);
  },
  /** A bedside table with a lamp, and what the room service left. Gives back how high it reaches. */
  table(c, room, h, s, chance, T) {
    const wide = Math.min(room - 14, 190), x = 7 + wide / 2, z = wide / 130, top = h - 76, left = x - wide / 2, lx = left + wide * 0.27, shade = top - 50 * z;
    const shine = T.fade(c, 0, shade - 16 * z, 0, top, [[0, '#F3C987'], [0.6, '#D89A52'], [1, '#8A5A2B']]);
    T.halo(c, lx, shade + 4, 120 * z, '255,186,104', 0.2);
    c.fillStyle = T.fade(c, left, 0, left + wide, 0, [[0, '#3A2A20'], [0.5, '#2A1E18'], [1, '#17110E']]); // wood
    c.fillRect(left, top, wide, 7); c.fillRect(left + 5, top + 7, wide - 10, h - top);
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(left + 5, top + 7, wide - 10, 4); c.fillRect(left + 11, top + 17, wide - 22, 1); c.fillRect(left + 11, top + 46, wide - 22, 1);
    c.fillStyle = 'rgba(255,205,140,.3)'; c.fillRect(left, top, wide * 0.62, 1.2);
    c.fillStyle = '#9A7B4C'; T.dot(c, x, top + 32, 2.4);
    c.strokeStyle = '#0A0C11'; c.lineWidth = 1.5; // its cable, down the wall behind the table
    c.beginPath(); c.moveTo(lx, top - 1); c.bezierCurveTo(lx + 16 * z, top - 4, lx - 26 * z, top - 2, left - 4, top + 10); c.stroke();
    c.fillStyle = '#6E5636'; c.fillRect(lx - 1.6 * z, shade, 3.2 * z, top - shade); c.beginPath(); c.ellipse(lx, top - 1, 10 * z, 2.6 * z, 0, 0, T.TAU); c.fill();
    c.fillStyle = shine; T.shape(c, [[lx - 11 * z, shade - 16 * z], [lx + 11 * z, shade - 16 * z], [lx + 19 * z, shade + 12 * z], [lx - 19 * z, shade + 12 * z]]); c.fill();
    c.fillStyle = 'rgba(255,240,205,.45)'; T.shape(c, [[lx - 6 * z, shade - 16 * z], [lx + 3 * z, shade - 16 * z], [lx + 6 * z, shade + 12 * z], [lx - 11 * z, shade + 12 * z]]); c.fill();
    const tx = left + wide * 0.68; // a tray with a cover on the plate, and a glass
    c.fillStyle = '#4B515C'; c.beginPath(); c.ellipse(tx, top - 1.5, 31 * z, 3.4 * z, 0, 0, T.TAU); c.fill();
    c.fillStyle = T.fade(c, tx - 20 * z, 0, tx + 20 * z, 0, [[0, '#F0D2A6'], [0.18, '#B9BCC4'], [0.5, '#7A808C'], [1, '#353A45']]);
    c.beginPath(); c.ellipse(tx - 4 * z, top - 4 * z, 19 * z, 14 * z, 0, Math.PI, T.TAU); c.fill(); T.dot(c, tx - 4 * z, top - 19 * z, 2 * z);
    c.fillStyle = 'rgba(190,205,230,.22)'; c.fillRect(tx + 18 * z, top - 19 * z, 8 * z, 16 * z); c.fillStyle = 'rgba(225,235,250,.5)'; c.fillRect(tx + 18 * z, top - 19 * z, 1, 16 * z); c.fillRect(tx + 18 * z, top - 19 * z, 8 * z, 1);
    c.save(); // the key card, over the edge
    c.translate(left + wide * 0.46, top + 4); c.rotate(0.24);
    c.fillStyle = '#D9D4C6'; c.fillRect(-7 * z, -5 * z, 14 * z, 9 * z); c.fillStyle = this.RED; c.fillRect(-7 * z, -2.5 * z, 14 * z, 2 * z);
    c.restore();
    return shade - 26 * z;
  },
  /** Someone who sits bent over a laptop, all covered by a blanket: you can tell only by how the cloth falls. Three pictures of it,
   *  which differ a little where the hands are, and one of the light that shines through. */
  person(s, chance, T) {
    const [, , z] = s.bed, [main, dark, high, glow] = this.CLOTH[T.look.cloth] || this.CLOTH.red, W = 270, H = 200;
    const outline = (c, k) => {
      c.beginPath();
      c.moveTo(-112, 5);
      c.bezierCurveTo(-106, -2, -101, -10, -99, -24); // up the back of the screen
      c.bezierCurveTo(-97, -36, -95, -46, -91, -52 - k);
      c.bezierCurveTo(-87, -57, -79, -55, -70, -54 + k); // over its edge, and hanging from there to the head
      c.bezierCurveTo(-56, -52 + k * 1.4, -44, -60, -35, -78);
      c.bezierCurveTo(-30, -89, -31, -100, -28, -111); // the head, bent down
      c.bezierCurveTo(-24, -130, -9, -141, 9, -139);
      c.bezierCurveTo(26, -137, 36, -124, 37, -109);
      c.bezierCurveTo(38, -101, 45, -97, 56, -92); // the neck, the shoulder, the back
      c.bezierCurveTo(77, -83, 91, -61, 96, -38);
      c.bezierCurveTo(99, -21, 108, -9, 125, 0);
      c.bezierCurveTo(134, 5, 127, 9, 112, 6); // the hem, in folds on the bed
      c.bezierCurveTo(98, 12, 88, 4, 72, 9); c.bezierCurveTo(56, 14, 46, 5, 30, 10); c.bezierCurveTo(12, 15, 0, 6, -16, 10);
      c.bezierCurveTo(-32, 14, -44, 6, -58, 10); c.bezierCurveTo(-72, 13, -84, 6, -96, 9); c.bezierCurveTo(-106, 11, -118, 9, -112, 5);
      c.closePath();
    };
    const place = (c) => { c.translate(-4, H / 2 - 24); c.lineJoin = c.lineCap = 'round'; };
    const fold = (c, [x0, y0, x1, y1, x2, y2], wide, color) => { // runs out to nothing at both ends
      const nx = y2 - y0, ny = x0 - x2, d = Math.hypot(nx, ny) || 1, ox = nx / d * wide, oy = ny / d * wide;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1 - ox, y1 - oy, x2, y2); c.quadraticCurveTo(x1 + ox, y1 + oy, x0, y0);
      c.fillStyle = color; c.fill();
    };
    const folds = (k) => [
      [-28, -98, -52, -58 + k, -88, -52, 4], [-26, -90, -50, -46 + k * 2, -86, -38, 5], [-20, -82, -44, -36 - k, -70, -6, 5], // pulled tight between head and screen
      [-91, -52, -100, -24, -104, 6, 4], [-85, -52, -88, -24, -86, 8, 5], [-76, -53, -72, -22 + k, -66, 9, 5], [-64, -52, -54, -26 - k, -44, 8, 4], // down from its edge
      [32, -104, 8, -84, -24, -88, 5], [36, -100, 14, -72, -14, -74, 4], // around the neck
      [30, -84, 2, -58 + k, -16, 8, 6], [34, -84, 14, -46, 8, 10, 6], [40, -86, 34, -44, 32, 8, 7], [46, -88, 54, -46, 54, 9, 7], [54, -88, 76, -50, 74, 7, 6], [62, -86, 90, -48, 92, 7, 6], [70, -78, 98, -34, 114, 4, 5], // from the shoulder
      [24, -70, -8, -42 + k * 2, -40, -24 + k * 2, 5] // along the arm
    ];
    const through = (c, k, a, b) => { for (const [x0, y0, x1, y1, x2, y2, wide] of folds(k)) { c.globalAlpha = a; fold(c, [x0, y0, x1 + wide * 0.9, y1, x2 + wide * 0.5, y2], wide, dark); if (b) { c.globalAlpha = b; fold(c, [x0, y0, x1 - wide * 0.8, y1, x2 - wide * 0.5, y2], wide * 0.6, high); } } c.globalAlpha = 1; };
    s.person = [0, 1.3, -1.1].map((k) => T.stamp(W * z, H * z, s.ratio, (c) => {
      c.scale(z, z); place(c);
      c.save(); // what it throws on the bed
      c.filter = `blur(${4 * z * s.ratio}px)`; c.fillStyle = 'rgba(4,5,9,.7)'; c.beginPath(); c.ellipse(14, 8, 118, 6, 0, 0, T.TAU); c.fill();
      c.restore();
      c.save();
      outline(c, k); c.fillStyle = T.fade(c, -100, -30, 106, -70, [[0, main], [0.42, main], [0.74, T.blend(main, dark, 0.55)], [1, dark]]); c.fill();
      c.clip();
      const round = (x, y, r, color, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
      round(-6, -118, 34, high, 0.32); round(44, -76, 40, high, 0.2); round(-82, -50, 22, high, 0.3); // head, shoulder and screen, where the cloth bulges
      c.filter = `blur(${1.5 * z * s.ratio}px)`;
      through(c, k, 0.66, 0.28);
      c.filter = `blur(${5 * z * s.ratio}px)`; c.strokeStyle = dark; c.lineWidth = 9; c.globalAlpha = 0.6;
      c.beginPath(); c.moveTo(-112, 10); c.quadraticCurveTo(0, 16, 125, 8); c.stroke();
      c.restore();
      c.save(); // the window lights its back
      outline(c, k); c.clip(); c.strokeStyle = 'rgba(168,190,235,.5)'; c.lineWidth = 2.2; c.filter = `blur(${0.8 * z * s.ratio}px)`;
      c.beginPath(); c.moveTo(12, -139); c.bezierCurveTo(28, -136, 36, -124, 37, -109); c.bezierCurveTo(38, -101, 45, -97, 56, -92); c.bezierCurveTo(77, -83, 91, -61, 96, -38); c.bezierCurveTo(99, -21, 108, -9, 125, 0); c.stroke();
      c.restore();
    }, true));
    s.glow = T.stamp(W * z, H * z, s.ratio, (c) => {
      c.scale(z, z); place(c);
      c.save(); // a thin line of it on the sheet, where the cloth does not lie flat
      c.filter = `blur(${1.1 * z * s.ratio}px)`; c.strokeStyle = 'rgba(255,214,176,.95)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(-108, 10.5); c.bezierCurveTo(-96, 12, -84, 8, -72, 13); c.bezierCurveTo(-58, 13, -46, 8.5, -32, 14); c.bezierCurveTo(-22, 13.500, -12, 12, -4, 10.5); c.stroke();
      c.filter = 'none'; c.translate(-58, 13); c.scale(1, 0.16); T.halo(c, 0, 0, 66, '255,170,120', 0.55);
      c.restore();
      c.save(); // and through the cloth, which stays dark where it lies double
      outline(c, 0); c.clip();
      T.halo(c, -62, -28, 62, glow, 0.95); T.halo(c, -40, -52, 52, glow, 0.5); T.halo(c, -22, -92, 30, glow, 0.36);
      c.globalCompositeOperation = 'destination-out'; c.filter = `blur(${1.6 * z * s.ratio}px)`;
      through(c, 0, 0.55, 0);
      c.strokeStyle = '#000'; c.globalAlpha = 0.5; c.lineWidth = 3; c.beginPath(); c.moveTo(-91, -50); c.lineTo(-84, 0); c.lineTo(-38, 1); c.stroke(); // the laptop itself, seen against its light
      c.restore();
    }, true);
  },

  /** A phone has no margins, so the city is only a pale print along the lower edge, with the blanket in front of it. */
  faded(c, w, h, s, chance, T) {
    const high = Math.min(132, (T.floor - T.top) * 0.2), y = T.floor - high;
    this.view(c, 0, y, w, high * 1.19, s, chance, T, true);
    if (T.look.cloth === 'off') return;
    const z = Math.min(0.66, high / 190);
    s.bed = [w - 96 * z, T.floor - 7, z];
    this.person(s, chance, T);
  },

  move(c, w, h, t, s, T) {
    const look = T.look, pale = s.wide ? 1 : 0;
    c.canvas.style.filter = s.tone || '';
    for (const [x, y, wide, high, color, a, own] of s.lit) {
      if (own === 'blink' ? t % 2.4 > 1.2 : Math.sin(t * 0.11 + own) + Math.sin(t * 0.047 + own * 3) < 0) continue;
      c.fillStyle = pale ? `rgba(${color},${a})` : `rgba(150,96,20,${a * 0.34})`;
      c.fillRect(x, y, wide, high);
    }
    if (s.wide) this.outside(c, t, s, T);
    if (s.wide && look.passing !== false) this.headlights(c, h, t, s, T);
    if (s.bed && s.person) this.types(c, t, s, T);
    if (s.sheets) s.sheets.forEach((sheet) => this.hang(c, sheet, t, h, s, T));
    if (s.wide) for (const x of [0, w - s.x]) { c.save(); c.beginPath(); c.rect(x, 0, s.x, h); c.clip(); c.translate(x, 0); T.dust(c, s.x, h, Math.floor(t * 7) + (x ? 500 : 0), 'rgba(210,220,240,.5)'); c.restore(); }
  },
  /** A ferry, and rain that runs down the glass. */
  outside(c, t, s, T) {
    const [x, y, w, h] = s.window;
    c.save();
    c.beginPath(); c.rect(x, y, w - 30, h); c.clip();
    const at = x + w + 30 - (t * 3.2) % (w + 90), low = s.sea + h * 0.055;
    c.fillStyle = '#05080E'; T.shape(c, [[at - 15, low], [at + 15, low], [at + 12, low + 4], [at - 12, low + 4]]); c.fill(); c.fillRect(at - 9, low - 5, 18, 5);
    c.fillStyle = 'rgba(255,226,160,.95)'; for (let i = 0; i < 6; i++) c.fillRect(at - 8 + i * 2.9, low - 3.6, 1.7, 1.7);
    c.fillStyle = 'rgba(255,214,140,.25)'; for (let i = 0; i < 4; i++) c.fillRect(at - 8 + Math.sin(t * 2 + i) * 1.5, low + 5.5 + i * 2, 16 - i * 3, 0.9);
    if (T.look.pane === 'rain') {
      const chance = T.seeded(7);
      for (let i = 0; i < 46; i++) {
        const own = chance(), speed = 0.05 + chance() * 0.16, go = (own + t * speed) % 1, dx = x + chance() * w + Math.sin(go * 9 + i) * 2, dy = y + (go + Math.sin(go * 24 + i) * 0.02) * h * 1.1, long = 5 + chance() * 16;
        c.strokeStyle = `rgba(185,205,240,${0.16 + own * 0.25})`; c.lineWidth = 1;
        c.beginPath(); c.moveTo(dx, dy - long); c.lineTo(dx, dy); c.stroke();
        c.fillStyle = 'rgba(215,228,250,.6)'; T.dot(c, dx, dy, 1.3);
      }
    }
    c.fillStyle = '#05070B'; c.fillRect(x + w * 0.64, y, 5, h);
    c.restore();
  },
  /** The light of a car that turns the corner, with the cross of the window in it, goes over the left wall. */
  headlights(c, h, t, s, T) {
    const part = (t + 9) % 17 / 5;
    if (part > 1) return;
    s.beam ??= T.stamp(150, 300, 1, (g) => { // soft edges, as far from the window as this wall is
      g.filter = 'blur(7px)'; g.fillStyle = 'rgba(255,228,184,1)';
      for (const [x, y, w, tall] of [[-52, -124, 62, 104], [18, -124, 32, 104], [-52, -10, 62, 118], [18, -10, 32, 118]]) g.fillRect(x, y, w, tall);
    }, true);
    const ease = part * part * (3 - 2 * part), a = Math.sin(part * Math.PI) ** 1.5 * 0.13, tall = (h - T.top) * 0.66, wide = tall * 0.5 * (0.7 + ease * 0.7);
    c.save();
    c.beginPath(); c.rect(0, 0, s.x, h); c.clip();
    c.globalAlpha = a;
    c.transform(1, (0.5 - ease) * 0.12, (0.5 - ease) * 0.5, 1, -wide * 0.6 + ease * (s.x + wide * 1.2), T.top + tall * 0.62);
    c.drawImage(s.beam, -wide / 2, -tall / 2, wide, tall);
    c.restore();
  },
  /** It breathes, and while it types the cloth twitches a little over the hands. */
  types(c, t, s, T) {
    const [x, y, z] = s.bed, W = 270 * z, H = 200 * z, wild = { still: 0, wild: 2.2 }[T.look.laptop] ?? 1, beat = Math.floor(t * 7), own = T.seeded(beat);
    const typing = Math.sin(t * 0.43) + Math.sin(t * 0.17 + 2) > -0.5, k = typing && own() < 0.6 ? 1 + Math.floor(own() * 2) : 0, breath = Math.sin(t * 1.4) * 0.006;
    const flick = T.seeded(Math.floor(t * 1.7) + 3)(), a = Math.max(0.3, Math.min(1, 0.92 - flick * 0.26 * wild - (own() > 0.82 ? 0.16 * wild : 0)));
    c.save();
    c.translate(x, y); c.scale(1 - breath * 0.5, 1 + breath);
    const put = (stamp) => c.drawImage(stamp, -W / 2 + 4 * z, -H + 24 * z, W, H), pale = s.wide ? 1 : 0.2;
    c.globalAlpha = pale; put(s.person[k]);
    c.globalAlpha = pale * a; put(s.glow);
    c.restore();
  },
  /** A paper hangs for a while, then it drops and another one is put up, one at a time and never while you are at it. */
  hang(c, p, t, h, s, T) {
    const how = T.look.bars, still = T.look.move === false, stay = how === 'often' ? 20 : 45, turns = s.sheets.length;
    if (!T.font) return; // not first in one font and then in another
    if (!p.paper) {
      p.paper = this.deal(p.tall, s, T);
      if (!p.paper) return;
      p.since = p.fresh ? t : t - 9; p.fresh = true;
      p.next = p.since + (p.next ? stay : stay * (p.i + 1) / turns + 9); // not all at once
    }
    const m = p.paper, age = t - p.since, left = p.next - t, over = this.at(p, T), cos = Math.cos(p.turn), sin = Math.sin(p.turn);
    if (over) p.next = Math.max(p.next, t + 5); // someone reads it
    if (left < 0 && !still) { p.paper = null; return; }
    const come = still ? 1 : Math.min(1, age / 0.5), go = still || left > 0.7 ? 0 : 1 - left / 0.7;
    c.save();
    c.translate(p.x + go * go * 14, p.y + (1 - come) * -18 + go * go * 120); c.rotate(p.turn + go * 0.2 - (1 - come) * 0.06); // it hangs from its upper edge
    c.globalAlpha = come * (1 - go);
    c.drawImage(m.art, -m.box[0] / 2, -22, ...m.box);
    c.translate(0, m.h / 2);
    const under = over && m.bars.find((b) => over[0] > b.left - 3 && over[0] < b.left + b.wide + 3 && over[1] > b.top - 2 && over[1] < b.top + b.high + 2);
    if (how !== 'off') for (const b of m.bars) this.bar(c, b, still ? 99 : age, under && under.group === b.group, how, T); // a phrase on two lines lifts as one
    c.restore();
  },
  /** Where on the paper a finger or the mouse is, or nothing. A tap counts for some seconds. */
  at(p, T) {
    if (!T.finger || performance.now() - T.finger[2] > 7000) return null;
    const dx = T.finger[0] - p.x, dy = T.finger[1] - p.y, u = dx * Math.cos(p.turn) + dy * Math.sin(p.turn), v = dy * Math.cos(p.turn) - dx * Math.sin(p.turn);
    return Math.abs(u) < p.paper.w / 2 + 4 && v > -4 && v < p.paper.h + 4 ? [u, v - p.paper.h / 2] : null;
  },
  /** A bar slides over its words soon after the paper is up, one after the other. Under a finger it lifts. */
  bar(c, b, age, held, how, T) {
    const begin = how === 'still' ? -9 : 1.6 + b.i * (how === 'often' ? 0.5 : 0.9), to = Math.min(1, (age - begin) / 0.45);
    if (to <= 0) return;
    b.up += ((held ? 1 : 0) - b.up) * 0.3;
    const up = b.up < 0.02 ? 0 : b.up, chance = T.seeded(b.i + Math.round(b.wide)), l = b.left, r = b.left + to * b.wide, y = b.top, d = b.high;
    c.save();
    if (up) { c.fillStyle = `rgba(255,214,90,${0.5 * up})`; c.fillRect(b.left, y, b.wide, d); c.translate(b.left, y + d); c.rotate(-0.34 * up); c.translate(-b.left, -y - d - 5 * up); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8 * up; c.shadowOffsetY = 4 * up; }
    c.fillStyle = '#0D0D0E';
    T.shape(c, [[l - chance() * 2, y + chance()], [(l + r) / 2, y + chance() * 1.4 - 0.7], [r + chance() * 2, y + chance() * 1.6], [r + chance() * 2.4, y + d * 0.55], [r - chance() * 1.5, y + d - chance()], [(l + r) / 2, y + d + chance() * 1.4 - 0.7], [l + chance() * 1.5, y + d - chance() * 1.4], [l - chance() * 2.4, y + d * 0.4]]);
    c.fill();
    c.restore();
  }
};
