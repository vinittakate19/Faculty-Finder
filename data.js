
// ═══════════════════════════════════════════════════════
//  VISHWAKARMA INSTITUTE OF TECHNOLOGY — CAMPUS DATA
//  Room code convention: E405 = E Block, 4th Floor, Room 405
//  Division: SY-ME-E  |  W.E.F.: 05-Jan-2026
// ═══════════════════════════════════════════════════════

const INSTITUTE = {
  name: 'Vishwakarma Institute of Technology',
  shortName: 'VIT Pune',
  emailDomain: '@vit.edu',
  campuses: ['Kondhwa', 'Bibwewadi'],
  activeCampus: 'Kondhwa',
  logo: 'vit-logo.svg',
  division: 'SY-ME-E',
  version: 'V1',
  wef: '05-Jan-2026'
};

// ── Room code parser: "E405" → { block:'E', floor:'4th Floor', room:'405', label:'E Block · 4th Floor · Room 405' }
// Floor digit: 0=Basement, 1=Ground Floor, 2=2nd Floor, 3=3rd Floor, 4=4th Floor, 5=5th Floor
// E002 = E Block, Basement, Room 002
function parseRoomCode(code) {
  const m = String(code).match(/^([A-E])(\d)(\d{2})$/);
  if (!m) return null;
  const n = parseInt(m[2]);
  const floorLabel = n === 0 ? 'Basement'
    : n === 1 ? 'Ground Floor'
    : n === 2 ? '2nd Floor'
    : n === 3 ? '3rd Floor'
    : n === 4 ? '4th Floor'
    : `${n}th Floor`;
  return { block: m[1], floor: floorLabel, roomNo: m[1]+m[2]+m[3], label: `${m[1]} Block · ${floorLabel} · Room ${m[1]+m[2]+m[3]}` };
}

// ── VIT Kondhwa Campus Buildings (A–E) + Workshops + Facilities ──
const campusBuildings = [
  // Left side
  { id: 'W',    name: 'Workshop',     x: 4,  y: 6,  color: '#fca5a5', floors: 1, desc: 'Workshop 1 & 2 — Mechanical & Manufacturing', isWorkshop: true },
  { id: 'CANT', name: 'Canteen Area', x: 4,  y: 26, color: '#fde047', floors: 1, desc: 'College Canteen & Food Court', isCanteen: true },
  
  // Top middle - Parking
  { id: 'P',    name: 'Parking Area', x: 21, y: 6,  color: '#e2e8f0', floors: 0, desc: 'Vehicle Parking Area', isParking: true },
  
  // Top middle - Buildings D, C, B
  { id: 'D',    name: 'D Building',   x: 21, y: 23, color: '#86efac', floors: 5, desc: 'Mechanical Labs & Workshops' },
  { id: 'C',    name: 'C Building',   x: 35, y: 23, color: '#7dd3fc', floors: 3, desc: 'Labs & Classrooms' },
  { id: 'B',    name: 'B Building',   x: 49, y: 23, color: '#c4b5fd', floors: 4, desc: 'Classrooms & Seminar Halls' },
  
  // Top right - CC Stationary
  { id: 'CC',   name: 'CC Stationary',x: 63, y: 23, color: '#fda4af', floors: 1, desc: 'Stationary Shop', isStationary: true },
  
  // Right side - A Building
  { id: 'A',    name: 'A Building',   x: 85, y: 23, color: '#a5b4fc', floors: 4, desc: 'Classrooms & Faculty Cabins' },
  
  // Bottom - Playground and E Building
  { id: 'PLAY', name: 'Playground',   x: 21, y: 58, color: '#86efac', floors: 0, desc: 'Sports Ground & Open Space', isPlayground: true },
  { id: 'E',    name: 'E Building',   x: 48, y: 60, color: '#fdba74', floors: 4, desc: 'Theory Rooms & Labs' },
];

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ── Helper: build a readable room string from a room code ──
// e.g. r('E407', 'Lab, Batch B1') → "E Block · 4th Floor · Room 407 (Lab, Batch B1)"
function r(code, note) {
  const p = parseRoomCode(code);
  if (!p) return note ? `${code} (${note})` : code;
  return note ? `${p.label} (${note})` : p.label;
}
function ws(n, note) { return note ? `Workshop ${n} · Ground Floor (${note})` : `Workshop ${n} · Ground Floor`; }

let facultyData = [
  // ── SVD: E407 (4th Fl, Rm 407 lab), E401 (4th Fl, Rm 401 theory), E405 (4th Fl, Rm 405 theory)
  {
    id:'f1', code:'SVD', empId:'20460',
    name:'Dr. Sampada Viraj Dravid',
    department:'Mechanical Engineering', subject:'FM - ME2301 Engineering Materials',
    building:'E', floor:'4th Floor', cabin:'E Block · 4th Floor · Room 407', cabinNo:'E407',
    phone:'', email:'sampada.dravid@vit.edu', avatar:'👩‍🔬', campus:'Kondhwa',
    schedule:{
      Monday:[
        {time:'08:00 - 09:00', room:r('E407','Lab, Batch B1'), type:'lecture', subject:'ME2301 Engineering Materials'},
        {time:'09:00 - 10:00', room:r('E407','Lab, Batch B1'), type:'lecture', subject:'ME2301 Engineering Materials'},
      ],
      Tuesday:[
        {time:'08:00 - 09:00', room:r('E407','Lab, Batch B3'), type:'lecture', subject:'ME2301 Engineering Materials'},
        {time:'09:00 - 10:00', room:r('E407','Lab, Batch B3'), type:'lecture', subject:'ME2301 Engineering Materials'},
        {time:'10:00 - 11:00', room:r('E405','Theory'),        type:'lecture', subject:'ME2301 Engineering Materials'},
      ],
      Wednesday:[
        {time:'08:00 - 09:00', room:r('E401','Theory'), type:'lecture', subject:'ME2301 Engineering Materials'},
        {time:'09:00 - 10:00', room:r('E401','Theory'), type:'lecture', subject:'ME2301 Engineering Materials'},
      ],
      Thursday:[
        {time:'08:00 - 09:00', room:r('E407','Lab, Batch B2'),        type:'lecture', subject:'ME2301 Engineering Materials'},
        {time:'09:00 - 10:00', room:r('E407','Lab, Batch B2'),        type:'lecture', subject:'ME2301 Engineering Materials'},
        {time:'09:00 - 10:00', room:r('E401','Theory, Batch B2'),     type:'lecture', subject:'ME2301 Engineering Materials'},
      ],
      Friday:[
        {time:'08:00 - 09:00', room:r('E401','Theory'), type:'lecture', subject:'ME2302 Manufacturing Processes'},
      ],
      Saturday:[],
    }
  },

  // ── RKB: WS1 (Workshop 1, lab), E401 (4th Fl, Rm 401 theory), E405 (4th Fl, Rm 405 FCTC-2)
  // Workshop Incharge: Workshop 1 (Mechanical Workshop)
  {
    id:'f2', code:'RKB', empId:'10357',
    name:'Mr. Rajkumar Kishor Bhagat',
    department:'Mechanical Engineering', subject:'MD - ME2305 Machine Design',
    building:'E', floor:'4th Floor', cabin:'E Block · 4th Floor · Room 401', cabinNo:'E401',
    phone:'', email:'rajkumar.bhagat@vit.edu', avatar:'👨‍🔧', campus:'Kondhwa',
    workshop: 'Workshop 1 — Mechanical Workshop (Incharge)',
    schedule:{
      Monday:[
        {time:'08:00 - 09:00', room:ws(1,'Lab, Batch B2'), type:'lecture', subject:'ME2305 Machine Design'},
        {time:'09:00 - 10:00', room:ws(1,'Lab, Batch B2'), type:'lecture', subject:'ME2305 Machine Design'},
        {time:'10:00 - 11:00', room:r('E401','Theory'),    type:'lecture', subject:'ME2305 Machine Design'},
      ],
      Tuesday:[],
      Wednesday:[
        {time:'09:00 - 10:00', room:ws(1,'Lab, Batch B1'), type:'lecture', subject:'ME2305 Machine Design'},
        {time:'10:00 - 11:00', room:ws(1,'Lab, Batch B1'), type:'lecture', subject:'ME2305 Machine Design'},
      ],
      Thursday:[
        {time:'08:00 - 09:00', room:ws(1,'Lab, Batch B3'),          type:'lecture', subject:'ME2305 Machine Design'},
        {time:'09:00 - 10:00', room:ws(1,'Lab, Batch B3'),          type:'lecture', subject:'ME2305 Machine Design'},
        {time:'14:00 - 15:00', room:r('E405','Theory, FCTC-2'),     type:'lecture', subject:'HS2003 From Campus to Corporate-2'},
        {time:'15:00 - 16:00', room:r('E405','Theory, FCTC-2'),     type:'lecture', subject:'HS2003 From Campus to Corporate-2'},
      ],
      Friday:[],
      Saturday:[],
    }
  },

  // ── AUR: E403 (4th Fl, Rm 403 lab), E401 (4th Fl, Rm 401 theory)
  {
    id:'f3', code:'AUR', empId:'11119',
    name:'Dr. Avadhoot Umakant Rajurkar',
    department:'Mechanical Engineering', subject:'MDAC - ME2308 Machine Drawing and CAD',
    building:'E', floor:'4th Floor', cabin:'E Block · 4th Floor · Room 403', cabinNo:'E403',
    phone:'', email:'avadhoot.rajurkar@vit.edu', avatar:'👨‍💻', campus:'Kondhwa',
    schedule:{
      Monday:[
        {time:'08:00 - 09:00', room:r('E403','Lab, Batch B3'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
        {time:'09:00 - 10:00', room:r('E403','Lab, Batch B3'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
      ],
      Tuesday:[],
      Wednesday:[
        {time:'09:00 - 10:00', room:r('E403','Lab, Batch B2'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
        {time:'10:00 - 11:00', room:r('E403','Lab, Batch B2'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
      ],
      Thursday:[
        {time:'08:00 - 09:00', room:r('E401','Theory'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
        {time:'09:00 - 10:00', room:r('E401','Theory'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
      ],
      Friday:[],
      Saturday:[],
    }
  },

  // ── SCS: E401 (4th Fl, Rm 401 theory), E413 (4th Fl, Rm 413 tutorial)
  {
    id:'f4', code:'SCS', empId:'20901',
    name:'Dr. Sonal Chandrakant Shamkuwar',
    department:'Mechanical Engineering', subject:'SES - MM1504 Sustainable Energy Systems',
    building:'E', floor:'4th Floor', cabin:'E Block · 4th Floor · Room 413', cabinNo:'E413',
    phone:'', email:'sonal.shamkuwar@vit.edu', avatar:'👩‍🏫', campus:'Kondhwa',
    schedule:{
      Monday:[], Tuesday:[],
      Wednesday:[
        {time:'08:00 - 09:00', room:r('E401','Theory'), type:'lecture', subject:'MM1504 Sustainable Energy Systems'},
        {time:'09:00 - 10:00', room:r('E401','Theory'), type:'lecture', subject:'MM1504 Sustainable Energy Systems'},
      ],
      Thursday:[],
      Friday:[
        {time:'09:00 - 10:00', room:r('E413','Tutorial'), type:'seminar', subject:'MM1504 SES Tutorial'},
      ],
      Saturday:[],
    }
  },

  // ── GDK: E403 (4th Fl, Rm 403 lab)
  {
    id:'f5', code:'GDK', empId:'10529',
    name:'Dr. Ganesh Dattatray Korwar',
    department:'Mechanical Engineering', subject:'MDAC - ME2308 Machine Drawing and CAD',
    building:'E', floor:'4th Floor', cabin:'E Block · 4th Floor · Room 403', cabinNo:'E403',
    phone:'', email:'ganesh.korwar@vit.edu', avatar:'👨‍🏫', campus:'Kondhwa',
    schedule:{
      Monday:[],
      Tuesday:[
        {time:'08:00 - 09:00', room:r('E403','Lab, Batch B1'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
        {time:'09:00 - 10:00', room:r('E403','Lab, Batch B1'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
        {time:'09:00 - 10:00', room:r('E403','Lab, Batch D1'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
        {time:'10:00 - 11:00', room:r('E403','Lab, Batch D1'), type:'lecture', subject:'ME2308 Machine Drawing & CAD'},
      ],
      Wednesday:[], Thursday:[], Friday:[], Saturday:[],
    }
  },

  // ── SSC: WS2 (Workshop 2 lab), WS1 (Workshop 1 lab), E401 (4th Fl, Rm 401 theory)
  {
    id:'f6', code:'SSC', empId:'20260',
    name:'Dr. Satish Suresh Chinchanikar',
    department:'Mechanical Engineering', subject:'MP - ME2302 Manufacturing Processes',
    building:'E', floor:'4th Floor', cabin:'E Block · 4th Floor · Room 401', cabinNo:'E401',
    phone:'', email:'satish.chinchanikar@vit.edu', avatar:'⚙️', campus:'Kondhwa',
    schedule:{
      Monday:[], Tuesday:[], Wednesday:[],
      Thursday:[
        {time:'08:00 - 09:00', room:ws(2,'Lab, Batch B1'), type:'lecture', subject:'ME2302 Manufacturing Processes'},
        {time:'09:00 - 10:00', room:ws(2,'Lab, Batch B1'), type:'lecture', subject:'ME2302 Manufacturing Processes'},
        {time:'09:00 - 10:00', room:ws(2,'Lab, Batch B3'), type:'lecture', subject:'ME2302 Manufacturing Processes'},
        {time:'10:00 - 11:00', room:ws(2,'Lab, Batch B3'), type:'lecture', subject:'ME2302 Manufacturing Processes'},
        {time:'13:00 - 14:00', room:ws(1,'Lab, Batch B2'), type:'lecture', subject:'ME2302 Manufacturing Processes'},
        {time:'14:00 - 15:00', room:ws(1,'Lab, Batch B2'), type:'lecture', subject:'ME2302 Manufacturing Processes'},
      ],
      Friday:[
        {time:'08:00 - 09:00', room:r('E401','Theory'), type:'lecture', subject:'ME2302 Manufacturing Processes'},
      ],
      Saturday:[],
    }
  },

  // ── NBK: E214 (2nd Fl, Rm 214 tutorial)
  {
    id:'f7', code:'NBK', empId:'20434',
    name:'Mr. Naren Bhimrao Kate',
    department:'Mechanical Engineering', subject:'DT-2 - ME2312 Design Thinking 2',
    building:'E', floor:'2nd Floor', cabin:'E Block · 2nd Floor · Room 214', cabinNo:'E214',
    phone:'', email:'naren.kate@vit.edu', avatar:'🎨', campus:'Kondhwa',
    schedule:{
      Monday:[], Tuesday:[], Wednesday:[], Thursday:[],
      Friday:[
        {time:'09:00 - 10:00', room:r('E214','Tutorial, Batch B2'), type:'seminar', subject:'ME2312 Design Thinking 2'},
        {time:'10:00 - 11:00', room:r('E214','Tutorial, Batch B2'), type:'seminar', subject:'ME2312 Design Thinking 2'},
      ],
      Saturday:[],
    }
  },

  // ── AAS: E002 (Basement, Rm 002 tutorial)
  {
    id:'f8', code:'AAS', empId:'20461',
    name:'Dr. Avinash Abhiman Somatikar',
    department:'Mechanical Engineering', subject:'DT-2 - ME2312 Design Thinking 2',
    building:'E', floor:'Basement', cabin:'E Block · Basement · Room 002', cabinNo:'E002',
    phone:'', email:'avinash.somatikar@vit.edu', avatar:'🔬', campus:'Kondhwa',
    schedule:{
      Monday:[], Tuesday:[], Wednesday:[], Thursday:[],
      Friday:[
        {time:'09:00 - 10:00', room:r('E002','Tutorial, Batch B3'), type:'seminar', subject:'ME2312 Design Thinking 2'},
        {time:'10:00 - 11:00', room:r('E002','Tutorial, Batch B3'), type:'seminar', subject:'ME2312 Design Thinking 2'},
      ],
      Saturday:[],
    }
  },
];

let facultyDataBibwewadi = [
  {
    id:'bf1', code:'GUEST', empId:'00001',
    name:'Faculty Member (Bibwewadi)',
    department:'To Be Updated', subject:'To Be Updated',
    building:'A', floor:'1st Floor', cabin:'A Block · 1st Floor · Room 101',
    phone:'', email:'faculty@vit.edu', avatar:'👨‍🏫', campus:'Bibwewadi',
    schedule:{ Monday:[], Tuesday:[], Wednesday:[], Thursday:[], Friday:[], Saturday:[] }
  }
];

const accounts = { students: [], faculty: [] };
