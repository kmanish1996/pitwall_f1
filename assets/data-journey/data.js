// The journey of data in Formula 1: research content, data flows, guided tour and sources.
// Every link and fact carries a confidence level:
//   "doc"  documented by an authoritative or first-hand source listed below
//   "rep"  reported by secondary sources (press, specialist sites); plausible but not officially documented
//   "asm"  a reasonable engineering assumption used only to draw the scene (shown dashed)

export const CATEGORIES = [
  { id: "tel", name: "Car telemetry", color: "#38D2FF", short: "Telemetry" },
  { id: "tim", name: "Timing & positioning", color: "#FFC83D", short: "Timing" },
  { id: "rc", name: "Race control & safety", color: "#FF5266", short: "Race control" },
  { id: "bc", name: "Broadcast, audio & graphics", color: "#B98CFF", short: "Broadcast" },
  { id: "hq", name: "Circuit to team HQ", color: "#3DDC97", short: "Team HQ" },
];

export const SOURCES = {
  fia21: { t: "FIA 2021 Formula 1 Technical Regulations, Art. 8.5 Telemetry", u: "https://www.fia.com/sites/default/files/2021_formula_1_technical_regulations_-_iss_10_-_2021-06-28.pdf", k: "FIA regulation" },
  fia15: { t: "FIA 2015 Formula 1 Technical Regulations, Art. 8.4 Data acquisition", u: "https://www.fia.com/sites/default/files/regulation/file/1-2015%20TECHNICAL%20REGULATIONS%202014-06-29.pdf", k: "FIA regulation" },
  gridlap: { t: "Gridlap: F1 telemetry explained (2026 regulations note)", u: "https://gridlap.club/en/articles/telemetry", k: "Explainer" },
  tag320: { t: "McLaren Applied: TAG-320B ECU product summary", u: "https://cdn.mclarenapplied.com/media%2FMotorsport%2FTAG-320B%20Product%20Summary.pdf", k: "Supplier" },
  f1i: { t: "F1i: F1 telemetry, the data race", u: "https://f1i.com/magazine/73067-f1-telemetry-data-race.html/amp", k: "Technical feature" },
  rbr: { t: "Red Bull Racing: Bull's guide to team radio", u: "https://www.redbullracing.com/int-en/bulls-guide-to-team-radio", k: "Team" },
  f1dict: { t: "Formula1-Dictionary: Telemetry", u: "https://www.formula1-dictionary.net/telemetry.html", k: "Reference site" },
  awsTP: { t: "AWS: F1 revs up race-day broadcasts with real-time data storytelling (Track Pulse)", u: "https://aws.amazon.com/blogs/media/f1-revs-up-race-day-broadcasts-with-real-time-data-storytelling", k: "Technology partner" },
  awsSA: { t: "SiliconANGLE: How AWS is partnering with F1 (Nov 2025)", u: "https://siliconangle.com/2025/11/03/aws-partnering-f1-reshape-auto-racing/", k: "Technology press" },
  awsIns: { t: "About Amazon: F1 Insights powered by AWS", u: "https://www.aboutamazon.com/news/aws/f1-ai-insights-grand-prix?es_id=b09bae4751", k: "Technology partner" },
  tata: { t: "Tata: The Invisible Race (F1 connectivity)", u: "https://www.tata.com/newsroom/business/tata-communications-formula-1-f1", k: "Technology partner" },
  drive: { t: "The Drive: Inside the globe-trotting tent that broadcasts F1", u: "https://www.thedrive.com/news/inside-the-globe-trotting-tent-that-broadcasts-f1-around-the-world-every-weekend", k: "Press visit" },
  lenovo: { t: "Lenovo StoryHub: the technology bringing F1 to the world", u: "https://news.lenovo.com/technology-magic-f1-world-unassuming-industrial-building-south-east-london/", k: "Technology partner" },
  svg: { t: "Sports Video Group: How Formula 1 and Sky Sports are pushing race coverage (Jul 2026)", u: "https://www.sportsvideo.org/2026/07/28/a-new-way-to-watch-how-formula-1-and-sky-sports-are-pushing-race-coverage-into-a-new-era/", k: "Broadcast trade press" },
  dcd: { t: "DCD: Biggin Hill, Formula 1's key broadcasting hub", u: "https://www.datacenterdynamics.com/en/analysis/biggin-hill-once-an-raf-base-now-formula-1s-key-broadcasting-hub/", k: "Data-centre trade press" },
  yahoo: { t: "Yahoo Sports: Inside the Event Technical Centre", u: "https://sports.yahoo.com/articles/faster-f1-car-data-behind-120000552.html", k: "Press" },
  loops: { t: "Handwritten Lap Times: everything I know about timekeeping", u: "https://buttondown.com/handwrittenlaptimes/archive/teaching-you-everything-i-know-about-timekeeping", k: "Timekeeper's newsletter" },
  flags: { t: "Motorsport.com: Insider's guide to F1's flag rules", u: "https://au.motorsport.com/f1/news/insider-guide-f1-flag-rules/7088027/", k: "Press" },
  gpr: { t: "GP Racing (Oct 2020): race control systems", u: "https://www.pressreader.com/uk/f1-racing-uk/20201001/283369064478219", k: "Magazine" },
  racewatch: { t: "Autosport: Inside the 'digital brain' that supports the FIA's decisions", u: "https://www.autosport.com/f1/news/inside-the-digital-brain-that-supports-the-fias-decisions-in-f1/10795927/", k: "Press" },
  roc: { t: "The Race: How F1's post-2021 race control aid has changed (ROC 3.0, Oct 2026)", u: "https://www.the-race.com/formula-1/f1-race-control-remote-operations-stewards-fia-evolution/", k: "Press" },
  rocBH: { t: "Autosport: Inside the FIA and F1's answer to football's VAR (Biggin Hill)", u: "https://www.autosport.com/f1/news/mission-control-inside-the-fia-and-f1s-latest-answer-to-footballs-var/10866997/", k: "Press visit" },
  mcl: { t: "Autosport: Solving for the future of race operations (McLaren Mission Control)", u: "https://www.autosport.com/f1/news/solving-for-the-future-of-race-operations-today/10387043/", k: "Team / partner" },
  merc: { t: "TeamViewer: Getting Mercedes-AMG PETRONAS F1 Team grid-ready", u: "https://www.teamviewer.com/en/success-stories/mercedes-f1-grid-ready/", k: "Team / partner" },
  amr: { t: "Mobile World Live: How does an F1 team join the data dots? (Aston Martin)", u: "https://www.mobileworldlive.com/industry/interview-how-does-an-f1-team-join-the-data-dots/", k: "Team interview" },
  riedel: { t: "SVG Europe: In the paddock and pit lane with Riedel", u: "https://www.svgeurope.org/blog/headlines/live-from-monza-in-the-paddock-and-pit-lane-with-riedel/", k: "Broadcast trade press" },
  tetra: { t: "RadioReference wiki: Formula 1 radio systems", u: "https://wiki.radioreference.com/index.php/Formula_1_(F1)", k: "Community reference" },
  radio15: { t: "Insider Sport: Inside F1's team radio storytelling", u: "https://insidersport.com/2025/11/03/how-formula-1-broadcast-stories/", k: "Press" },
  openf1: { t: "OpenF1 API documentation (car data sample rate)", u: "https://openf1.org", k: "Open-source project" },
  fastf1: { t: "FastF1: uses F1's live timing service", u: "https://github.com/oscr/Fast-F1", k: "Open-source project" },
  aero26: { t: "Formula1.com: 2026 regulations explained, aerodynamics", u: "https://www.formula1.com/en/latest/article/2026-regulations-explained-all-you-need-to-know-about-f1s-new-aerodynamics.7IAt0auc32UkCEFE5ypkTB", k: "Formula 1" },
  xz26: { t: "Formula1.com: X-mode and Z-mode, unpicking the 2026 aero rules", u: "https://www.formula1.com/en/latest/article/explained-2026-aerodynamic-regulations-fia-x-mode-z-mode-.26c1CtOzCmN3GfLMywrgb2", k: "Formula 1" },
  fia26: { t: "FIA: A new era of competition, 2026 regulations showcase", u: "https://www.fia.com/news/new-era-competition-fia-showcases-future-focused-formula-1-regulations-2026-and-beyond", k: "FIA" },
  mcl26: { t: "McLaren: Explaining F1's new 2026 regulations", u: "https://www.mclaren.com/racing/formula-1/2026/explaining-f1s-new-2026-regulations/", k: "Team" },
  race26: { t: "The Race: F1 2026's brand-new car rules explained", u: "https://www.the-race.com/formula-1/f1-2026-new-car-rules-explained/", k: "Press" },
  kite: { t: "Formula Kite: 2026 technical regulation refinements (tyre widths)", u: "https://formulakite.org/analysis/fia-implements-2026-technical-regulation-refinements/", k: "Reference site" },
};

export const CONF = {
  doc: { label: "Documented", desc: "Stated by the FIA, Formula 1, a team or a technology partner" },
  rep: { label: "Reported", desc: "Reported by specialist press or reference sites, not officially documented" },
  asm: { label: "Assumed", desc: "Our engineering assumption to draw the route. Shown dashed." },
};

// Places in the scene. zone "track" = physically at the circuit, "world" = elsewhere.
export const NODES = {
  car: {
    name: "The car", zone: "track", where: "On track",
    role: "Around 300 sensors feed the car's electronics, which log everything and stream a selection of channels by radio.",
    facts: [
      ["About 300 sensors per car and 1.1 million telemetry data points a second on track.", "awsTP", "doc"],
      ["Every car uses the same FIA standard ECU, supplied by McLaren Applied (TAG-320B).", "tag320", "doc"],
      ["Telemetry is one-way: pit-to-car telemetry is prohibited.", "fia21", "doc"],
      ["A timing transponder and a GPS unit for the FIA marshalling system are also on board.", "gpr", "rep"],
    ],
  },
  antennas: {
    name: "Trackside telemetry antennas", zone: "track", where: "Around the circuit",
    role: "Antennas around the lap pick up each car's radio telemetry. They are shared: the ECU supplier places them for every team to use.",
    facts: [
      ["Data is sent by radio using the antenna on the car and the ones placed around the track by McLaren Applied.", "f1i", "doc"],
      ["Frequencies must be approved by the FIA.", "fia21", "doc"],
      ["The exact cabling from antennas to each garage is not public; we draw it as a trackside network.", null, "asm"],
    ],
  },
  garage: {
    name: "Team garage", zone: "track", where: "Pit lane",
    role: "Each team decodes its own cars' telemetry on garage servers and engineers analyse it in ATLAS. When the car is back, an umbilical cable downloads the full logged data.",
    facts: [
      ["Inside the garages, data is decoded and sent to engineers' laptops over Ethernet using ATLAS.", "f1i", "doc"],
      ["The plug-in umbilical offloads data stored during the last run that wasn't worth radio bandwidth.", "rbr", "doc"],
      ["Garage downloads carry two to three times more data than came over the radio.", "gridlap", "rep"],
    ],
  },
  pitwall: {
    name: "Pit wall", zone: "track", where: "Pit lane",
    role: "Strategists and race engineers watch live telemetry, official timing, video and race control messages, and talk to the driver by radio.",
    facts: [
      ["Data flows from the garage servers to the pit wall over the team's local network.", "f1i", "doc"],
      ["Pit-to-driver radio is allowed, but no data may be sent to the car.", "fia21", "doc"],
    ],
  },
  loops: {
    name: "Timing loops", zone: "track", where: "Buried in the track",
    role: "Wire loops set into the asphalt detect each car's transponder as it passes, giving lap and sector times and track position.",
    facts: [
      ["Loops at the finish line, sectors, speed trap, safety car lines, pit entry and exit, and roughly every 200 m.", "loops", "rep"],
      ["A dozen or so loops in the pit lane police the speed limit.", "loops", "rep"],
    ],
  },
  etc: {
    name: "Event Technical Centre (ETC)", zone: "track", where: "Paddock",
    role: "Formula 1's travelling technical hub. It gathers video, audio, timing and data from across the circuit and sends it to Biggin Hill.",
    facts: [
      ["The ETC focuses primarily on acquiring video, audio and data.", "svg", "doc"],
      ["Over a weekend it processes 350,000 to 400,000 timing transponder passing events.", "drive", "doc"],
      ["It handles over 125 live video feeds and 250 audio channels, alongside telemetry and data.", "tata", "doc"],
    ],
  },
  rc: {
    name: "FIA race control", zone: "track", where: "Above the pit building",
    role: "The race director's team runs the session: timing, CCTV, GPS positions, marshal signals and radio all arrive here, and flags, messages and penalties go out.",
    facts: [
      ["Around 200 audio and video signals are monitored at every Grand Prix, including the circuit's CCTV.", "racewatch", "doc"],
      ["Marshals press buttons that send flag signals to race control, trackside light panels and LEDs on the driver's dashboard.", "flags", "doc"],
      ["Cars report their position by GPS and exchange safety information with race control.", "gpr", "rep"],
    ],
  },
  marshals: {
    name: "Marshal posts & light panels", zone: "track", where: "Around the circuit",
    role: "Marshals still wave flags, but an electronic system also lights LED panels by the track and warning lights in every cockpit.",
    facts: [["The GPS marshalling system supplements, not replaces, traditional flags.", "flags", "doc"]],
  },
  cams: {
    name: "Cameras & microphones", zone: "track", where: "Trackside and on board",
    role: "Trackside, pit lane and onboard cameras, plus microphones and team radio, feed the world broadcast.",
    facts: [
      ["Feeds from the on-track cameras and microphones go through the ETC before the footage makes its way on air.", "yahoo", "doc"],
      ["Most teams, the FIA and FOM use one digital trunked (TETRA) radio system run by Riedel; a few teams use another supplier.", "tetra", "rep"],
    ],
  },
  mtc: {
    name: "F1 Media & Technology Centre", zone: "world", where: "Biggin Hill, UK",
    role: "Where the world feed is produced: directors, replays, graphics, onboard cameras and team-radio editing all work remotely from here.",
    facts: [
      ["The world feed is broadcast from Biggin Hill with support from Lenovo's infrastructure.", "dcd", "doc"],
      ["Data reaches Biggin Hill from the ETC with a 180–250 ms delay, wherever the race is.", "lenovo", "doc"],
      ["Tata Communications' fibre backbone links every circuit to Biggin Hill.", "tata", "doc"],
    ],
  },
  roc: {
    name: "FIA Remote Operations Centre", zone: "world", where: "Biggin Hill, UK (since Oct 2026)",
    role: "A remote 'VAR' for race control. Analysts review feeds and flag incidents; the stewards at the track still make the decisions.",
    facts: [
      ["ROC 3.0 handles more than 140 audio and video feeds, car positioning telemetry and radio communications.", "roc", "doc"],
      ["The ROC moved to F1's Biggin Hill site, after earlier versions in Geneva and Paris.", "rocBH", "doc"],
    ],
  },
  aws: {
    name: "AWS cloud", zone: "world", where: "Cloud region",
    role: "Live timing and telemetry are processed against historic data to create F1 Insights graphics and Track Pulse stories, then sent back.",
    facts: [
      ["From Biggin Hill, live video and data go over two dedicated AWS Direct Connect links into the AWS cloud.", "awsSA", "doc"],
      ["Results return to Biggin Hill and are available to teams and the broadcast in under a second.", "awsSA", "doc"],
      ["F1 Insights combine live timing and telemetry with historical data stored in Amazon S3.", "awsIns", "doc"],
    ],
  },
  hq: {
    name: "Team headquarters", zone: "world", where: "Team factory (e.g. UK, Italy)",
    role: "Mission control or race support rooms where dozens of engineers analyse the same live data and run simulations for the trackside team.",
    facts: [
      ["McLaren measured 181 ms from data leaving the car to arriving in Mission Control in Woking, from Singapore.", "mcl", "doc"],
      ["Mercedes moves about 11 TB per weekend between the track and its UK sites, with about 10 ms latency at European races.", "merc", "doc"],
      ["Aston Martin buys its link from two providers; about 1.5 TB flows each way per week.", "amr", "doc"],
    ],
  },
  fans: {
    name: "Broadcasters & fans", zone: "world", where: "180+ territories",
    role: "The world feed goes to broadcasters and F1 TV. Live timing and a small slice of car data reach the public through F1's live timing service.",
    facts: [
      ["The global TV feed is distributed to 180+ territories.", "drive", "doc"],
      ["Public car data (speed, RPM, gear, throttle, brake) arrives at about 3.7 Hz, a tiny subset of team telemetry.", "openf1", "doc"],
      ["Team radio is played out with about a 15-second delay so producers can edit and bleep it.", "radio15", "doc"],
    ],
  },
};

// Data flows. from/to are node ids, or "car:<x>" for points that move with the car.
// medium: radio | fibre | lan | wan | cloud
export const LINKS = [
  // Car telemetry
  { id: "t1", cat: "tel", from: "car", to: "antennas", medium: "radio", conf: "doc", src: ["f1i", "fia21"], label: "Radio telemetry, car → trackside antennas (one-way)" },
  { id: "t2", cat: "tel", from: "antennas", to: "garage", medium: "fibre", conf: "asm", src: ["f1i"], label: "Trackside receiver network → team garage (route not public)" },
  { id: "t3", cat: "tel", from: "garage", to: "pitwall", medium: "lan", conf: "doc", src: ["f1i"], label: "Garage servers → pit wall screens (team LAN)" },
  { id: "t4", cat: "tel", from: "antennas", to: "rc", medium: "fibre", conf: "rep", src: ["fia15", "gridlap"], label: "FIA access to car data (logged data and live view)" },
  { id: "t5", cat: "tel", from: "antennas", to: "etc", medium: "fibre", conf: "rep", src: ["tata", "awsIns"], label: "Car data used by F1 for graphics (handoff point not public)" },
  // Timing & positioning
  { id: "p1", cat: "tim", from: "car", to: "loops", medium: "radio", conf: "doc", src: ["loops"], label: "Transponder → timing loops" },
  { id: "p2", cat: "tim", from: "loops", to: "etc", medium: "fibre", conf: "doc", src: ["drive"], label: "Loop decoders → timing system (ETC)" },
  { id: "p3", cat: "tim", from: "etc", to: "rc", medium: "lan", conf: "rep", src: ["drive"], label: "Official timing → race control" },
  { id: "p4", cat: "tim", from: "etc", to: "pitwall", medium: "lan", conf: "rep", src: ["drive"], label: "Official timing → teams' timing screens" },
  { id: "p5", cat: "tim", from: "car", to: "rc", medium: "radio", conf: "doc", src: ["gpr"], label: "GPS position → race control" },
  { id: "p6", cat: "tim", from: "etc", to: "mtc", medium: "wan", conf: "doc", src: ["tata"], label: "Timing and data → Biggin Hill" },
  { id: "p7", cat: "tim", from: "mtc", to: "fans", medium: "wan", conf: "asm", src: ["fastf1", "openf1"], label: "Public live timing service → apps and fans (hosting not public)" },
  // Race control & safety
  { id: "r1", cat: "rc", from: "marshals", to: "rc", medium: "lan", conf: "doc", src: ["flags"], label: "Marshal flag signals → race control" },
  { id: "r2", cat: "rc", from: "rc", to: "marshals", medium: "lan", conf: "doc", src: ["flags"], label: "Race control → trackside light panels" },
  { id: "r3", cat: "rc", from: "rc", to: "car", medium: "radio", conf: "doc", src: ["flags", "gpr"], label: "Race control → cockpit warning lights" },
  { id: "r4", cat: "rc", from: "cams", to: "rc", medium: "fibre", conf: "doc", src: ["racewatch"], label: "CCTV and broadcast video → race control" },
  { id: "r5", cat: "rc", from: "rc", to: "pitwall", medium: "lan", conf: "doc", src: ["racewatch"], label: "Race control messages → teams" },
  { id: "r6", cat: "rc", from: "rc", to: "roc", medium: "wan", conf: "doc", src: ["roc", "rocBH"], label: "Feeds, positions and radio → FIA ROC (and advice back)", both: true },
  // Broadcast
  { id: "b1", cat: "bc", from: "cams", to: "etc", medium: "fibre", conf: "doc", src: ["yahoo", "tata"], label: "Cameras, microphones, onboards → ETC" },
  { id: "b2", cat: "bc", from: "car", to: "cams", medium: "radio", conf: "rep", src: ["tetra", "riedel"], label: "Onboard cameras and team radio → trackside RF network" },
  { id: "b3", cat: "bc", from: "etc", to: "mtc", medium: "wan", conf: "doc", src: ["tata", "lenovo", "awsSA"], label: "125+ video, 250 audio channels and data → Biggin Hill (180–250 ms)" },
  { id: "b4", cat: "bc", from: "mtc", to: "aws", medium: "cloud", conf: "doc", src: ["awsSA"], label: "Two AWS Direct Connect links → AWS" },
  { id: "b5", cat: "bc", from: "aws", to: "mtc", medium: "cloud", conf: "doc", src: ["awsSA"], label: "F1 Insights graphics back in under a second" },
  { id: "b6", cat: "bc", from: "mtc", to: "fans", medium: "wan", conf: "doc", src: ["drive", "dcd"], label: "World feed → broadcasters and F1 TV" },
  // Circuit → team HQ
  { id: "h1", cat: "hq", from: "garage", to: "hq", medium: "wan", conf: "doc", src: ["mcl", "merc", "amr"], label: "Team's own private link → factory (two-way)", both: true },
  { id: "h2", cat: "hq", from: "garage", to: "hq", medium: "wan", conf: "doc", src: ["riedel", "rbr"], label: "Team voice comms over the radio network's MPLS → factory", both: true, alt: 1 },
];

export const CAR_SPOTS = [
  { id: "secu", name: "FIA standard ECU", at: [0.05, 0.28, 0.34], conf: "asm", src: "tag320",
    text: "Every car runs the same McLaren Applied TAG-320B. It controls the power unit and gearbox and logs data in a standard format the FIA can inspect. Its exact position varies by team; we show it in the sidepod area." },
  { id: "ant", name: "Telemetry antenna", at: [1.62, 0.54, 0], conf: "rep", src: "f1dict",
    text: "The telemetry transmitter sends selected channels by radio, one way, to antennas around the circuit. Reference sources place an antenna on the nose; designs vary." },
  { id: "tp", name: "Timing transponder", at: [1.45, 0.1, 0], conf: "rep", src: "loops",
    text: "Detected by loops in the track to time every lap, sector and pit-lane run. Mounted low on the car, close to the loops." },
  { id: "sens", name: "Corner sensors", at: [1.7, 0.36, 0.78], conf: "doc", src: "awsTP",
    text: "Tyre pressure and temperature, brake temperatures, ride height and suspension travel are among roughly 300 sensors on each car." },
  { id: "aero", name: "Active aero (rear)", at: [-2.2, 0.86, 0.3], conf: "doc", src: "xz26",
    text: "New for 2026: front and rear wing flaps move. Corner Mode (closed) is the default; Straight Mode opens the flaps in designated zones to cut drag." },
  { id: "aerof", name: "Active aero (front)", at: [2.3, 0.2, 0.62], conf: "doc", src: "aero26",
    text: "The 2026 front wing is 100 mm narrower with a two-element flap that moves with the rear wing." },
  { id: "cam", name: "Onboard camera (T-cam)", at: [0.02, 0.98, 0], conf: "doc", src: "yahoo",
    text: "Onboard cameras feed the world broadcast through the circuit's RF network and the ETC." },
  { id: "halo", name: "Cockpit warning lights", at: [0.75, 0.82, 0], conf: "doc", src: "flags",
    text: "LEDs on the dashboard light up with the flag shown at the current marshal post, sent by the FIA marshalling system." },
  { id: "floor", name: "Floor & in-wash boards", at: [1.0, 0.18, 0.62], conf: "doc", src: "race26",
    text: "2026 cars have flatter floors, a larger diffuser and regulated boards ahead of the sidepods that wash the front-wheel wake inward. The front wheel arches and the 'eyebrow' winglets are gone." },
];

// Guided tour. cam: [x,y,z] relative to look target. focus: node id or "car".
export const TOUR = [
  { t: "From a sensor to your screen", focus: "overview", show: "all",
    b: "Every lap, each car produces a torrent of data. Some of it never leaves the garage. Some crosses the planet in a fifth of a second. Follow it here, or drag to explore." },
  { t: "300 sensors, one standard brain", focus: "car", show: ["tel"], spots: ["secu", "sens"],
    b: "About 300 sensors measure everything from tyre pressure to airspeed: 1.1 million data points a second. They feed the FIA standard ECU, the same McLaren Applied unit on every car, which logs it all.", src: ["awsTP", "tag320"] },
  { t: "A one-way radio link", focus: "car", show: ["tel"], spots: ["ant"],
    b: "A telemetry transmitter built by an FIA-designated supplier streams selected channels by radio. The rules are strict: data may go from car to pit, never from pit to car.", src: ["fia21", "gridlap"] },
  { t: "Shared antennas round the lap", focus: "antennas", show: ["tel"],
    b: "The car's signal is picked up by antennas placed around the circuit by the ECU supplier and shared by all teams. Each team only decodes its own cars.", src: ["f1i"] },
  { t: "Garage and pit wall", focus: "garage", show: ["tel"],
    b: "Garage servers decode the stream and engineers read it in ATLAS over the team's network. When the car comes in, an umbilical cable downloads everything that didn't fit through the radio link.", src: ["f1i", "rbr"] },
  { t: "Timing: loops in the asphalt", focus: "loops", show: ["tim"],
    b: "Separately from telemetry, a transponder on the car trips wire loops buried across the track, roughly every 200 m and throughout the pit lane. That is the official timing, and it is independent of team data.", src: ["loops", "drive"] },
  { t: "Race control", focus: "rc", show: ["rc", "tim"],
    b: "The FIA watches around 200 audio and video signals, GPS positions and official timing. Marshals' buttons light trackside panels and the LEDs in every cockpit.", src: ["racewatch", "flags", "gpr"] },
  { t: "The Event Technical Centre", focus: "etc", show: ["bc", "tim"],
    b: "F1's travelling tech hub collects 125+ video feeds and 250 audio channels with timing and data, and processes up to 400,000 transponder passings a weekend.", src: ["tata", "drive"] },
  { t: "Leaving the circuit", focus: "longhaul", show: ["bc", "tim"],
    b: "From the ETC, a dedicated fibre backbone carries it all to Biggin Hill in the UK: 180–250 ms from anywhere on the calendar. Hundreds of terabytes move each weekend.", src: ["lenovo", "tata", "drive"] },
  { t: "Biggin Hill: the world feed", focus: "mtc", show: ["bc", "rc"],
    b: "Directors, replay operators and graphics teams produce the broadcast remotely. Since October 2026 the FIA's Remote Operations Centre works from the same site, supporting race control.", src: ["dcd", "svg", "roc"] },
  { t: "Into the cloud and back", focus: "aws", show: ["bc"],
    b: "Two AWS Direct Connect links carry live data to the cloud, where models compare it with 70 years of history. The resulting F1 Insights are back in Biggin Hill in under a second.", src: ["awsSA", "awsIns"] },
  { t: "The team's own link home", focus: "hq", show: ["hq"],
    b: "Teams send their data home over their own private links, not through F1's. McLaren timed 181 ms from car to Woking during Singapore; Mercedes sees about 10 ms at European races.", src: ["mcl", "merc", "amr"] },
  { t: "To your screen", focus: "fans", show: ["bc", "tim"],
    b: "The world feed reaches 180+ territories. The public live timing service shares a thin slice of car data, about 3.7 samples a second, versus the thousands of channels a team sees.", src: ["drive", "openf1", "fastf1"] },
  { t: "What stays, what leaves", focus: "overview", show: "all",
    b: "Full team telemetry, garage downloads and the marshalling network stay at the circuit. Leaving it: F1's fibre to Biggin Hill, each team's private link home, and the FIA's link to its ROC. Dashed lines mark routes we assume because they aren't public." },
];
