// ===== OCR TIMETABLE SCANNER =====
// Uses Tesseract.js to read image text, then parses it into structured schedule slots

let ocrParsedSchedule = {}; // { Monday: [{time, room, type}], ... }

// ---- Modal Controls ----
function openOcrModal() {
  document.getElementById('ocrModal').classList.remove('hidden');
  resetOcrModal();
}

function closeOcrModal() {
  document.getElementById('ocrModal').classList.add('hidden');
}

function resetOcrModal() {
  document.getElementById('ocrDropZone').classList.remove('hidden');
  document.getElementById('ocrPreviewArea').classList.add('hidden');
  document.getElementById('ocrProgress').classList.add('hidden');
  document.getElementById('ocrResult').classList.add('hidden');
  document.getElementById('ocrFileInput').value = '';
  document.getElementById('ocrProgressFill').style.width = '0%';
  ocrParsedSchedule = {};
}

// ---- Drag & Drop ----
function ocrDragOver(e) {
  e.preventDefault();
  document.getElementById('ocrDropZone').style.borderColor = 'var(--primary)';
}

function ocrDrop(e) {
  e.preventDefault();
  document.getElementById('ocrDropZone').style.borderColor = '';
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) processOcrFile(file);
}

function ocrFileSelected(e) {
  const file = e.target.files[0];
  if (file) processOcrFile(file);
}

// ---- Main OCR Pipeline ----
async function processOcrFile(file) {
  // Show preview
  const reader = new FileReader();
  reader.onload = async (ev) => {
    const imgSrc = ev.target.result;
    document.getElementById('ocrPreviewImg').src = imgSrc;
    document.getElementById('ocrDropZone').classList.add('hidden');
    document.getElementById('ocrPreviewArea').classList.remove('hidden');
    document.getElementById('ocrProgress').classList.remove('hidden');

    try {
      const text = await runTesseract(imgSrc);
      const parsed = parseTimetableText(text);
      showOcrResult(parsed, text);
    } catch (err) {
      showOcrError('OCR failed: ' + err.message);
    }
  };
  reader.readAsDataURL(file);
}

// ---- Tesseract OCR ----
async function runTesseract(imgSrc) {
  setOcrStatus('Loading OCR engine...', 5);

  const worker = await Tesseract.createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        const pct = Math.round(m.progress * 80) + 10;
        setOcrStatus(`Reading image... ${pct}%`, pct);
      } else if (m.status === 'loading tesseract core') {
        setOcrStatus('Loading OCR engine...', 8);
      } else if (m.status === 'initializing tesseract') {
        setOcrStatus('Initializing...', 12);
      } else if (m.status === 'loading language traineddata') {
        setOcrStatus('Loading language model...', 18);
      }
    }
  });

  setOcrStatus('Scanning image...', 20);
  const result = await worker.recognize(imgSrc);
  await worker.terminate();
  setOcrStatus('Parsing timetable...', 95);
  return result.data.text;
}

function setOcrStatus(msg, pct) {
  document.getElementById('ocrStatusText').textContent = msg;
  document.getElementById('ocrProgressFill').style.width = pct + '%';
}

// ---- Smart Timetable Parser ----
function parseTimetableText(rawText) {
  const schedule = {};
  days.forEach(d => schedule[d] = []);

  const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 1);

  // Patterns
  const timePattern = /(\d{1,2}[:.]\d{2}\s*(?:AM|PM|am|pm)?)\s*[-–—to]+\s*(\d{1,2}[:.]\d{2}\s*(?:AM|PM|am|pm)?)/i;
  const dayPattern  = /\b(mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/i;
  const roomPattern = /\b(room|lab|hall|cabin|lec|lecture|seminar|tutorial|class|cr|lr|sr|mr)\s*[-:]?\s*([A-Z0-9\-\/]+)/i;
  const typePattern = /\b(lab|practical|seminar|tutorial|available|free|office\s*hour|lecture|lec)\b/i;

  const dayMap = {
    mon: 'Monday', monday: 'Monday',
    tue: 'Tuesday', tuesday: 'Tuesday',
    wed: 'Wednesday', wednesday: 'Wednesday',
    thu: 'Thursday', thursday: 'Thursday',
    fri: 'Friday', friday: 'Friday',
    sat: 'Saturday', saturday: 'Saturday',
    sun: 'Sunday', sunday: 'Sunday',
  };

  // Strategy 1: Line-by-line parsing
  // Each line may contain day + time + room info
  let currentDay = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const combined = (lines[i - 1] || '') + ' ' + line + ' ' + (lines[i + 1] || '');

    // Detect day header
    const dayMatch = line.match(dayPattern);
    if (dayMatch) {
      const key = dayMatch[1].toLowerCase().slice(0, 3);
      currentDay = dayMap[key] || dayMap[dayMatch[1].toLowerCase()] || null;
    }

    // Detect time range
    const timeMatch = line.match(timePattern) || combined.match(timePattern);
    if (!timeMatch) continue;

    const timeStr = normalizeTime(timeMatch[1]) + ' - ' + normalizeTime(timeMatch[2]);

    // Detect room
    let room = 'TBD';
    const roomMatch = line.match(roomPattern) || combined.match(roomPattern);
    if (roomMatch) {
      room = (roomMatch[1] + ' ' + roomMatch[2]).trim();
      room = room.charAt(0).toUpperCase() + room.slice(1);
    } else {
      // Try to grab any alphanumeric token that looks like a room code
      const tokens = line.replace(timePattern, '').split(/\s+/);
      const roomToken = tokens.find(t => /^[A-Z]{1,3}[-]?\d{2,4}$/i.test(t));
      if (roomToken) room = roomToken.toUpperCase();
    }

    // Detect type
    let type = 'lecture';
    const typeMatch = (line + ' ' + combined).match(typePattern);
    if (typeMatch) {
      const t = typeMatch[1].toLowerCase();
      if (t.includes('lab') || t.includes('practical')) type = 'lecture';
      else if (t.includes('seminar')) type = 'seminar';
      else if (t.includes('available') || t.includes('free') || t.includes('office')) type = 'available';
      else if (t.includes('tutorial')) type = 'available';
    }

    // Determine which day this slot belongs to
    let targetDay = currentDay;
    if (!targetDay) {
      // Try to find day in same line or nearby
      const nearbyDay = combined.match(dayPattern);
      if (nearbyDay) {
        const k = nearbyDay[1].toLowerCase().slice(0, 3);
        targetDay = dayMap[k] || dayMap[nearbyDay[1].toLowerCase()];
      }
    }

    if (targetDay && days.includes(targetDay)) {
      // Avoid duplicates
      const exists = schedule[targetDay].some(s => s.time === timeStr);
      if (!exists) {
        schedule[targetDay].push({ time: timeStr, room, type });
      }
    }
  }

  // Strategy 2: Table-style parsing (columns = days, rows = time slots)
  // If strategy 1 found nothing, try column-based detection
  const totalFound = Object.values(schedule).reduce((a, b) => a + b.length, 0);
  if (totalFound === 0) {
    return parseTableStyle(lines, schedule);
  }

  return schedule;
}

// ---- Table-style parser (grid timetables) ----
function parseTableStyle(lines, schedule) {
  // Find header row with day names
  let headerIdx = -1;
  let headerDays = [];

  for (let i = 0; i < lines.length; i++) {
    const dayMatches = [...lines[i].matchAll(/\b(mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?)\b/gi)];
    if (dayMatches.length >= 2) {
      headerIdx = i;
      const dayMap2 = { mon:'Monday',tue:'Tuesday',wed:'Wednesday',thu:'Thursday',fri:'Friday',sat:'Saturday' };
      headerDays = dayMatches.map(m => dayMap2[m[1].toLowerCase().slice(0,3)]).filter(Boolean);
      break;
    }
  }

  if (headerIdx === -1 || headerDays.length === 0) return schedule;

  const timePattern = /(\d{1,2}[:.]\d{2}\s*(?:AM|PM)?)\s*[-–]+\s*(\d{1,2}[:.]\d{2}\s*(?:AM|PM)?)/i;

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const timeMatch = lines[i].match(timePattern);
    if (!timeMatch) continue;
    const timeStr = normalizeTime(timeMatch[1]) + ' - ' + normalizeTime(timeMatch[2]);

    // Split rest of line by whitespace chunks — each chunk maps to a day column
    const rest = lines[i].replace(timeMatch[0], '').trim();
    const chunks = rest.split(/\s{2,}|\t/).map(c => c.trim()).filter(Boolean);

    chunks.forEach((chunk, ci) => {
      const day = headerDays[ci];
      if (!day || chunk === '-' || chunk === '' || chunk.toLowerCase() === 'free') return;
      const exists = schedule[day].some(s => s.time === timeStr);
      if (!exists) {
        schedule[day].push({ time: timeStr, room: chunk, type: guessType(chunk) });
      }
    });
  }

  return schedule;
}

function guessType(text) {
  const t = text.toLowerCase();
  if (t.includes('lab') || t.includes('practical')) return 'lecture';
  if (t.includes('seminar')) return 'seminar';
  if (t.includes('free') || t.includes('available') || t.includes('office')) return 'available';
  return 'lecture';
}

function normalizeTime(t) {
  // Normalize "9.00" → "9:00", "09:00 AM" → "9:00 AM"
  return t.trim().replace('.', ':').replace(/^0/, '');
}

// ---- Show Result ----
function showOcrResult(parsed, rawText) {
  setOcrStatus('Done!', 100);
  ocrParsedSchedule = parsed;

  const total = Object.values(parsed).reduce((a, b) => a + b.length, 0);
  document.getElementById('ocrProgress').classList.add('hidden');
  document.getElementById('ocrResult').classList.remove('hidden');

  if (total === 0) {
    document.getElementById('ocrResultIcon').textContent = '⚠️';
    document.getElementById('ocrResultMsg').textContent = 'Could not detect timetable slots. Try a clearer image.';
    document.getElementById('ocrParsedPreview').innerHTML = `
      <div style="background:var(--bg);border-radius:10px;padding:12px;margin-top:12px">
        <p style="font-size:12px;color:var(--text2);margin-bottom:6px">Raw text detected:</p>
        <pre style="font-size:11px;color:var(--text2);white-space:pre-wrap;max-height:150px;overflow-y:auto">${rawText.slice(0, 600)}</pre>
      </div>`;
    return;
  }

  document.getElementById('ocrResultIcon').textContent = '✅';
  document.getElementById('ocrResultMsg').textContent = `Found ${total} slot${total > 1 ? 's' : ''} across ${Object.values(parsed).filter(d => d.length > 0).length} day(s)`;

  let html = '';
  days.forEach(day => {
    const slots = parsed[day];
    if (!slots || slots.length === 0) return;
    html += `<div class="ocr-day-block">
      <div class="ocr-day-label">${day}</div>
      ${slots.map(s => `
        <div class="sched-slot ${s.type}" style="margin-bottom:6px">
          <span class="sched-time">⏰ ${s.time}</span>
          <span class="sched-room">📍 ${s.room}</span>
          <span class="sched-type">${s.type}</span>
        </div>`).join('')}
    </div>`;
  });

  document.getElementById('ocrParsedPreview').innerHTML = html;
}

function showOcrError(msg) {
  document.getElementById('ocrProgress').classList.add('hidden');
  document.getElementById('ocrResult').classList.remove('hidden');
  document.getElementById('ocrResultIcon').textContent = '❌';
  document.getElementById('ocrResultMsg').textContent = msg;
  document.getElementById('ocrParsedPreview').innerHTML = '';
}

// ---- Apply to Schedule ----
function applyOcrSchedule() {
  // Try to get the faculty from cache (online) or local data (offline)
  let f = null;
  if (facultyCache && facultyCache.length) {
    f = facultyCache.find(x => String(x.id) === String(currentFacultyId));
  }
  if (!f) f = facultyData.find(x => x.id === currentFacultyId);
  if (!f) return;

  // Resolve cabin label — prefer cabin_no code, fallback to cabin string
  const cabinLabel = (() => {
    const code = f.cabin_no || f.cabinNo || '';
    if (code) {
      const p = parseRoomCode(code);
      if (p) return p.label;
    }
    return f.cabin || 'Faculty Cabin';
  })();

  let applied = 0;
  const newSlots = [];

  days.forEach(day => {
    const slots = ocrParsedSchedule[day];
    if (!slots || slots.length === 0) return;

    slots.forEach(s => {
      // Vacant/free slot → faculty is in their cabin
      if (s.type === 'available' || s.room === 'TBD' || s.room === '' ||
          /free|vacant|available|off|nil|—|-/i.test(s.room)) {
        newSlots.push({
          day, time: s.time,
          room: cabinLabel,
          subject: 'Available at Cabin',
          type: 'available'
        });
      } else {
        newSlots.push({ day, time: s.time, room: s.room, subject: s.subject || '', type: s.type });
      }
      applied++;
    });
  });

  // Merge into existing slots (replace days that have new data)
  const daysUpdated = [...new Set(newSlots.map(s => s.day))];
  if (f.slots) {
    f.slots = f.slots.filter(s => !daysUpdated.includes(s.day));
    f.slots.push(...newSlots);
  }

  closeOcrModal();
  renderEditSlots();
  showToast(`✅ ${applied} slots applied — vacant slots mapped to cabin (${cabinLabel})`);
}
