
(function(){
"use strict";
/* ================= DATA (snapshot through R18) ================= */
const TEAMS={
  "Mercedes":{c:"#00D7B6",short:"Mercedes"},
  "Ferrari":{c:"#ED1131",short:"Ferrari"},
  "Red Bull Racing":{c:"#4781D7",short:"Red Bull"},
  "McLaren":{c:"#F47600",short:"McLaren"},
  "Racing Bulls":{c:"#6C98FF",short:"Racing Bulls"},
  "Alpine":{c:"#00A1E8",short:"Alpine"},
  "Haas F1 Team":{c:"#9C9FA2",short:"Haas"},
  "Audi":{c:"#C9CED3",short:"Audi"},
  "Williams":{c:"#1868DB",short:"Williams"},
  "Aston Martin":{c:"#229971",short:"Aston Martin"},
  "Cadillac":{c:"#D4B26A",short:"Cadillac"}
};
// code, first, last, number, nationality, team, points
const DRIVERS=[
 ["ANT","Kimi","Antonelli",12,"ITA","Mercedes",430],
 ["VER","Max","Verstappen",3,"NED","Red Bull Racing",316],
 ["RUS","George","Russell",63,"GBR","Mercedes",292],
 ["HAM","Lewis","Hamilton",44,"GBR","Ferrari",277],
 ["NOR","Lando","Norris",1,"GBR","McLaren",266],
 ["LEC","Charles","Leclerc",16,"MON","Ferrari",261],
 ["PIA","Oscar","Piastri",81,"AUS","McLaren",191],
 ["HAD","Isack","Hadjar",6,"FRA","Red Bull Racing",128],
 ["LAW","Liam","Lawson",30,"NZL","Racing Bulls",87],
 ["GAS","Pierre","Gasly",10,"FRA","Alpine",45],
 ["LIN","Arvid","Lindblad",41,"GBR","Racing Bulls",38],
 ["COL","Franco","Colapinto",43,"ARG","Alpine",31],
 ["BEA","Oliver","Bearman",87,"GBR","Haas F1 Team",24],
 ["HUL","Nico","Hülkenberg",27,"GER","Audi",14],
 ["BOR","Gabriel","Bortoleto",5,"BRA","Audi",11],
 ["OCO","Esteban","Ocon",31,"FRA","Haas F1 Team",7],
 ["ALO","Fernando","Alonso",14,"ESP","Aston Martin",7],
 ["SAI","Carlos","Sainz",55,"ESP","Williams",7],
 ["ALB","Alexander","Albon",23,"THA","Williams",5],
 ["TSU","Yuki","Tsunoda",22,"JPN","Racing Bulls",1],
 ["STR","Lance","Stroll",18,"CAN","Aston Martin",0],
 ["BOT","Valtteri","Bottas",77,"FIN","Cadillac",0],
 ["PER","Sergio","Pérez",11,"MEX","Cadillac",0]
].map(d=>({code:d[0],first:d[1],last:d[2],no:d[3],nat:d[4],team:d[5],pts:d[6]}));

const CONSTRUCTORS=[["Mercedes", 722], ["Ferrari", 538], ["McLaren", 457], ["Red Bull Racing", 444], ["Racing Bulls", 126], ["Alpine", 76], ["Haas F1 Team", 31], ["Audi", 25], ["Williams", 12], ["Aston Martin", 7], ["Cadillac", 0]];

// points per round (sprint points included) for the current top 10
const PER_RACE={
 ANT:[18, 29, 25, 28, 31, 25, 0, 15, 8, 25, 15, 23, 25, 25, 10, 18, 20, 25, 15, 10, 0, 25, 15],
 VER:[8, 0, 4, 14, 17, 0, 12, 18, 3, 15, 18, 3, 15, 18, 18, 25, 33, 15, 25, 18, 0, 12, 25],
 RUS:[25, 26, 12, 17, 8, 0, 18, 25, 23, 0, 6, 23, 18, 10, 25, 0, 2, 4, 8, 12, 0, 18, 12],
 HAM:[12, 21, 8, 10, 21, 18, 25, 10, 22, 12, 10, 14, 8, 0, 8, 15, 15, 12, 18, 2, 0, 8, 8],
 NOR:[10, 5, 10, 26, 7, 0, 15, 6, 18, 6, 25, 31, 12, 15, 0, 2, 13, 10, 10, 25, 0, 10, 10],
 LEC:[15, 19, 15, 10, 16, 0, 0, 4, 29, 18, 12, 17, 0, 12, 12, 12, 24, 18, 12, 4, 0, 6, 6],
 PIA:[0, 3, 18, 22, 5, 12, 10, 12, 2, 10, 0, 12, 10, 4, 0, 8, 10, 6, 6, 8, 0, 15, 18],
 HAD:[0, 4, 0, 0, 10, 15, 8, 8, 10, 8, 8, 0, 0, 0, 15, 10, 1, 8, 0, 15, 0, 4, 4],
 LAW:[0, 8, 2, 0, 6, 10, 4, 2, 9, 0, 4, 6, 0, 8, 0, 6, 10, 2, 2, 6, 0, 2, 0],
 GAS:[1, 8, 6, 1, 4, 6, 6, 0, 1, 0, 0, 2, 6, 0, 0, 0, 0, 1, 1, 0, 0, 0, 2],
 LIN:[4, 0, 0, 0, 1, 8, 2, 1, 6, 2, 1, 0, 4, 2, 6, 1, 0, 0, 0, 0, 0, 0, 0],
 COL:[0, 1, 0, 6, 8, 0, 1, 0, 2, 1, 0, 0, 2, 6, 0, 0, 0, 0, 4, 0, 0, 0, 0],
 BEA:[6, 11, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 3, 0, 0, 0, 0, 0, 1],
 HUL:[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 4, 0, 1, 0, 0, 6, 0, 0, 1, 0, 0, 0],
 BOR:[2, 0, 0, 0, 0, 0, 0, 0, 4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
 OCO:[0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0],
 ALO:[0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0],
 SAI:[0, 2, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
 ALB:[0, 0, 0, 1, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
 TSU:[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
 STR:[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
 BOT:[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
 PER:[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
};

// round, name, short, circuit, place, dates label, sprint, raceUTC, winner code, winner team, race time
const RACES=[
 [1,"Australian GP","AUS","Albert Park","Melbourne","6–8 Mar",0,"2026-03-08T04:00Z","RUS","Mercedes","1:23:06.801"],
 [2,"Chinese GP","CHN","Shanghai International Circuit","Shanghai","13–15 Mar",1,"2026-03-15T07:00Z","ANT","Mercedes","1:33:15.607"],
 [3,"Japanese GP","JPN","Suzuka","Suzuka","27–29 Mar",0,"2026-03-29T05:00Z","ANT","Mercedes","1:28:03.403"],
 [4,"Miami GP","MIA","Miami International Autodrome","Miami","1–3 May",1,"2026-05-03T20:00Z","ANT","Mercedes","1:33:19.273"],
 [5,"Canadian GP","CAN","Circuit Gilles-Villeneuve","Montréal","22–24 May",1,"2026-05-24T20:00Z","ANT","Mercedes","1:28:15.758"],
 [6,"Monaco GP","MON","Circuit de Monaco","Monte Carlo","5–7 Jun",0,"2026-06-07T13:00Z","ANT","Mercedes","2:23:31.243"],
 [7,"Barcelona-Catalunya GP","BCN","Circuit de Barcelona-Catalunya","Barcelona","12–14 Jun",0,"2026-06-14T13:00Z","HAM","Ferrari","1:32:28.105"],
 [8,"Austrian GP","AUT","Red Bull Ring","Spielberg","26–28 Jun",0,"2026-06-28T13:00Z","RUS","Mercedes","1:26:37.979"],
 [9,"British GP","GBR","Silverstone Circuit","Silverstone","3–5 Jul",1,"2026-07-05T14:00Z","LEC","Ferrari","1:27:11.335"],
 [10,"Belgian GP","BEL","Spa-Francorchamps","Stavelot","17–19 Jul",0,"2026-07-19T13:00Z","ANT","Mercedes","1:24:42.479"],
 [11,"Hungarian GP","HUN","Hungaroring","Budapest","24–26 Jul",0,"2026-07-26T13:00Z","NOR","McLaren","1:39:56.180"],
 [12,"Dutch GP","NED","Circuit Zandvoort","Zandvoort","21–23 Aug",1,"2026-08-23T13:00Z","NOR","McLaren","2:04:44.859"],
 [13,"Italian GP","ITA","Monza","Monza","4–6 Sep",0,"2026-09-06T13:00Z","ANT","Mercedes","1:51:15.281"],
 [14,"Spanish GP","ESP","Madring","Madrid","11–13 Sep",0,"2026-09-13T13:00Z","ANT","Mercedes","1:34:23.754"],
 [15,"Azerbaijan GP","AZE","Baku City Circuit","Baku","24–26 Sep",0,"2026-09-26T11:00Z","RUS","Mercedes","1:38:02.143"],
 [16,"Bahrain GP","BHR","Sepang International Circuit","Sepang, Malaysia","2–4 Oct",0,"2026-10-04T07:00Z","VER","Red Bull Racing","1:47:14.808"],
 [17,"Singapore GP","SGP","Marina Bay Street Circuit","Singapore","9–11 Oct",1,"2026-10-11T12:00Z","VER","Red Bull Racing","1:42:00.785"],
 [18,"United States GP","USA","Circuit of the Americas","Austin","23–25 Oct",0,"2026-10-25T19:00Z","ANT","Mercedes","1:35:16.650"],
 [19,"Mexico City GP","MEX","Autódromo Hermanos Rodríguez","Mexico City","30 Oct–1 Nov",0,"2026-11-01T20:00Z"],
 [20,"São Paulo GP","BRA","Autódromo José Carlos Pace","São Paulo","6–8 Nov",0,"2026-11-08T17:00Z"],
 [21,"Las Vegas GP","LVG","Las Vegas Strip Circuit","Las Vegas","19–21 Nov",0,"2026-11-22T04:00Z"],
 [22,"Qatar GP","QAT","Lusail International Circuit","Lusail","27–29 Nov",0,"2026-11-29T16:00Z"],
 [23,"Abu Dhabi GP","ABU","Yas Marina Circuit","Abu Dhabi","4–6 Dec",0,"2026-12-06T13:00Z"]
].map(r=>({rd:r[0],name:r[1],short:r[2],circuit:r[3],place:r[4],dates:r[5],sprint:!!r[6],race:new Date(r[7]),win:r[8]||null,winTeam:r[9]||null,time:r[10]||null}));
// Sprint winners (Saturday). Points: 8-7-6-5-4-3-2-1.
const SPRINT_WIN={"2": ["RUS", "Mercedes", "Shanghai"], "4": ["NOR", "McLaren", "Miami Gardens"], "5": ["RUS", "Mercedes", "Montréal"], "9": ["ANT", "Mercedes", "Silverstone"], "12": ["RUS", "Mercedes", "Zandvoort"], "17": ["VER", "Red Bull Racing", "Marina Bay"]};
Object.values(SPRINT_WIN).forEach(v=>v[2]="Sprint winner");
const REPLAY={"1":{"r":11234},"2":{"s":11240,"r":11245},"3":{"r":11253},"4":{"s":11275,"r":11280},"5":{"s":11286,"r":11291},"6":{"r":11299},"7":{"r":11307},"8":{"r":11315},"9":{"s":11321,"r":11326},"10":{"r":11334},"11":{"r":11342},"12":{"s":11348,"r":11353},"13":{"r":11361},"14":{"r":11369},"15":{"r":11377},"16":{"r":11731},"17":{"s":11383,"r":11388},"18":{"r":11396}};
// Official race lap records: fastest lap set during a Grand Prix (lightsoutblog.com, updated 13 Sep 2026; checked against 2026 race laps to Austin)
const LAP_RECORD={1:["1:19.813","Charles Leclerc","Ferrari",2024,"#ED1131"],2:["1:32.238","Michael Schumacher","Ferrari",2004,"#ED1131"],3:["1:30.965","Kimi Antonelli","Mercedes",2025,"#00D7B6"],4:["1:29.708","Max Verstappen","Red Bull",2023,"#4781D7"],5:["1:13.078","Valtteri Bottas","Mercedes",2019,"#00D7B6"],6:["1:12.909","Lewis Hamilton","Mercedes",2021,"#00D7B6"],7:["1:15.743","Oscar Piastri","McLaren",2025,"#F47600"],8:["1:05.619","Carlos Sainz","McLaren",2020,"#F47600"],9:["1:27.097","Max Verstappen","Red Bull",2020,"#4781D7"],10:["1:44.701","Sergio Pérez","Red Bull",2024,"#4781D7"],11:["1:16.627","Lewis Hamilton","Mercedes",2020,"#00D7B6"],12:["1:11.097","Lewis Hamilton","Mercedes",2021,"#00D7B6"],13:["1:20.901","Lando Norris","McLaren",2025,"#F47600"],14:["1:35.587","George Russell","Mercedes",2026,"#00D7B6"],15:["1:43.009","Charles Leclerc","Ferrari",2019,"#ED1131"],16:["1:34.223","Juan Pablo Montoya","Williams",2004,"#1868DB"],17:["1:33.808","Lewis Hamilton","Ferrari",2025,"#ED1131"],18:["1:36.169","Charles Leclerc","Ferrari",2019,"#ED1131"],19:["1:17.774","Valtteri Bottas","Mercedes",2021,"#00D7B6"],20:["1:10.540","Valtteri Bottas","Mercedes",2018,"#00D7B6"],21:["1:33.365","Max Verstappen","Red Bull",2025,"#4781D7"],22:["1:22.384","Lando Norris","McLaren",2024,"#F47600"],23:["1:25.637","Kevin Magnussen","Haas",2024,"#9C9FA2"]};
// sessions with replays, per round: from data/index.json once loaded, else the built-in list
let SESSIONS_BY_RD=null;
function sessionsFor(rd){
  if(SESSIONS_BY_RD)return SESSIONS_BY_RD[rd]||[];
  const r=REPLAY[rd]||{};return [r.s&&{sk:r.s,type:"Sprint"},r.r&&{sk:r.r,type:"Race"}].filter(Boolean);
}
// race results calculated from session data by scripts/update_standings.py: {round:[winner, team, race time, fastest lap (s), fastest lap by]}
const RACE_RESULTS={"1": ["RUS", "Mercedes", "1:23:06.801", 82.091, "VER"], "2": ["ANT", "Mercedes", "1:33:15.607", 95.275, "ANT"], "3": ["ANT", "Mercedes", "1:28:03.403", 92.432, "ANT"], "4": ["ANT", "Mercedes", "1:33:19.273", 91.869, "NOR"], "5": ["ANT", "Mercedes", "1:28:15.758", 74.21, "ANT"], "6": ["ANT", "Mercedes", "2:23:31.243", 73.481, "ANT"], "7": ["HAM", "Ferrari", "1:32:28.105", 80.122, "HAM"], "8": ["RUS", "Mercedes", "1:26:37.979", 70.374, "ANT"], "9": ["LEC", "Ferrari", "1:27:11.335", 91.777, "ANT"], "10": ["ANT", "Mercedes", "1:24:42.479", 108.89, "NOR"], "11": ["NOR", "McLaren", "1:39:56.180", 82.0, "LEC"], "12": ["NOR", "McLaren", "2:04:44.859", 74.23, "LEC"], "13": ["ANT", "Mercedes", "1:51:15.281", 83.504, "ANT"], "14": ["ANT", "Mercedes", "1:34:23.754", 95.587, "RUS"], "15": ["RUS", "Mercedes", "1:38:02.143", 104.916, "RUS"], "16": ["VER", "Red Bull Racing", "1:47:14.808", 98.22, "VER"], "17": ["VER", "Red Bull Racing", "1:42:00.785", 95.202, "LEC"], "18": ["ANT", "Mercedes", "1:35:16.650", 97.976, "LEC"], "19": ["VER", "Red Bull Racing", "2:20:28.772", 79.268, "HAM"], "20": ["NOR", "McLaren", "1:35:23.504", 72.689, "ANT"], "21": ["VER", "Red Bull Racing", "1:27:39.624", 95.591, "LAW"], "22": ["ANT", "Mercedes", "1:23:58.209", 85.407, "ANT"], "23": ["VER", "Red Bull Racing", "1:27:36.635", 87.335, "VER"]};
RACES.forEach(r=>{const x=RACE_RESULTS[r.rd];if(!x)return;r.win=x[0];r.winTeam=x[1];r.time=x[2];r.fl=x[3];r.flBy=x[4];
  const L=LAP_RECORD[r.rd],d=DRIVERS.find(z=>z.code===x[4]);
  if(x[3]&&d&&(!L||x[3]<lapSecs(L[0])-1e-6))LAP_RECORD[r.rd]=[fmtLapRec(x[3]),`${d.first} ${d.last}`,TEAMS[d.team]?TEAMS[d.team].short:d.team,2026,(TEAMS[d.team]||{c:"#888"}).c]});
function lapSecs(s){const p=String(s).split(":");return p.length>1?+p[0]*60+ +p[1]:+p[0]}
function fmtLapRec(v){const m=Math.floor(v/60);return `${m}:${(v-m*60).toFixed(3).padStart(6,"0")}`}
// World Drivers' Champions, 1950 onwards: [year, driver, flag code, team]
const CHAMPIONS=[[1950, "Nino Farina", "it", "Alfa Romeo"], [1951, "Juan Manuel Fangio", "ar", "Alfa Romeo"], [1952, "Alberto Ascari", "it", "Ferrari"], [1953, "Alberto Ascari", "it", "Ferrari"], [1954, "Juan Manuel Fangio", "ar", "Maserati / Mercedes"], [1955, "Juan Manuel Fangio", "ar", "Mercedes"], [1956, "Juan Manuel Fangio", "ar", "Ferrari"], [1957, "Juan Manuel Fangio", "ar", "Maserati"], [1958, "Mike Hawthorn", "gb", "Ferrari"], [1959, "Jack Brabham", "au", "Cooper"], [1960, "Jack Brabham", "au", "Cooper"], [1961, "Phil Hill", "us", "Ferrari"], [1962, "Graham Hill", "gb", "BRM"], [1963, "Jim Clark", "gb", "Lotus"], [1964, "John Surtees", "gb", "Ferrari"], [1965, "Jim Clark", "gb", "Lotus"], [1966, "Jack Brabham", "au", "Brabham"], [1967, "Denny Hulme", "nz", "Brabham"], [1968, "Graham Hill", "gb", "Lotus"], [1969, "Jackie Stewart", "gb", "Matra"], [1970, "Jochen Rindt", "at", "Lotus"], [1971, "Jackie Stewart", "gb", "Tyrrell"], [1972, "Emerson Fittipaldi", "br", "Lotus"], [1973, "Jackie Stewart", "gb", "Tyrrell"], [1974, "Emerson Fittipaldi", "br", "McLaren"], [1975, "Niki Lauda", "at", "Ferrari"], [1976, "James Hunt", "gb", "McLaren"], [1977, "Niki Lauda", "at", "Ferrari"], [1978, "Mario Andretti", "us", "Lotus"], [1979, "Jody Scheckter", "za", "Ferrari"], [1980, "Alan Jones", "au", "Williams"], [1981, "Nelson Piquet", "br", "Brabham"], [1982, "Keke Rosberg", "fi", "Williams"], [1983, "Nelson Piquet", "br", "Brabham"], [1984, "Niki Lauda", "at", "McLaren"], [1985, "Alain Prost", "fr", "McLaren"], [1986, "Alain Prost", "fr", "McLaren"], [1987, "Nelson Piquet", "br", "Williams"], [1988, "Ayrton Senna", "br", "McLaren"], [1989, "Alain Prost", "fr", "McLaren"], [1990, "Ayrton Senna", "br", "McLaren"], [1991, "Ayrton Senna", "br", "McLaren"], [1992, "Nigel Mansell", "gb", "Williams"], [1993, "Alain Prost", "fr", "Williams"], [1994, "Michael Schumacher", "de", "Benetton"], [1995, "Michael Schumacher", "de", "Benetton"], [1996, "Damon Hill", "gb", "Williams"], [1997, "Jacques Villeneuve", "ca", "Williams"], [1998, "Mika Häkkinen", "fi", "McLaren"], [1999, "Mika Häkkinen", "fi", "McLaren"], [2000, "Michael Schumacher", "de", "Ferrari"], [2001, "Michael Schumacher", "de", "Ferrari"], [2002, "Michael Schumacher", "de", "Ferrari"], [2003, "Michael Schumacher", "de", "Ferrari"], [2004, "Michael Schumacher", "de", "Ferrari"], [2005, "Fernando Alonso", "es", "Renault"], [2006, "Fernando Alonso", "es", "Renault"], [2007, "Kimi Räikkönen", "fi", "Ferrari"], [2008, "Lewis Hamilton", "gb", "McLaren"], [2009, "Jenson Button", "gb", "Brawn"], [2010, "Sebastian Vettel", "de", "Red Bull"], [2011, "Sebastian Vettel", "de", "Red Bull"], [2012, "Sebastian Vettel", "de", "Red Bull"], [2013, "Sebastian Vettel", "de", "Red Bull"], [2014, "Lewis Hamilton", "gb", "Mercedes"], [2015, "Lewis Hamilton", "gb", "Mercedes"], [2016, "Nico Rosberg", "de", "Mercedes"], [2017, "Lewis Hamilton", "gb", "Mercedes"], [2018, "Lewis Hamilton", "gb", "Mercedes"], [2019, "Lewis Hamilton", "gb", "Mercedes"], [2020, "Lewis Hamilton", "gb", "Mercedes"], [2021, "Max Verstappen", "nl", "Red Bull"], [2022, "Max Verstappen", "nl", "Red Bull"], [2023, "Max Verstappen", "nl", "Red Bull"], [2024, "Max Verstappen", "nl", "Red Bull"], [2025, "Lando Norris", "gb", "McLaren"], [2026, "Kimi Antonelli", "it", "Mercedes"]];
const LONG_NAMES={19:"Mexico City Grand Prix",20:"São Paulo Grand Prix",21:"Las Vegas Grand Prix",22:"Qatar Grand Prix",23:"Abu Dhabi Grand Prix"};
const COMPLETED=23, TOTAL=23;

// Weekend sessions from OpenF1, written by scripts/update_schedule.py
const SESSIONS=[
 {rd:23,k:"FP1",n:"Practice 1",t:"2026-12-04T09:30Z",m:60},
 {rd:23,k:"FP2",n:"Practice 2",t:"2026-12-04T13:00Z",m:60},
 {rd:23,k:"FP3",n:"Practice 3",t:"2026-12-05T10:30Z",m:60},
 {rd:23,k:"Q",n:"Qualifying",t:"2026-12-05T14:00Z",m:60},
 {rd:23,k:"GP",n:"Grand Prix",t:"2026-12-06T13:00Z",m:120}
].map(s=>({...s,start:new Date(s.t),end:new Date(new Date(s.t).getTime()+s.m*60000)}));

const POINTS=[25,18,15,12,10,8,6,4,2,1];
const byCode=Object.fromEntries(DRIVERS.map(d=>[d.code,d]));
const wins={};RACES.forEach(r=>{if(r.win)wins[r.win]=(wins[r.win]||0)+1});
const tc=t=>(TEAMS[t]||{c:"#888"}).c;
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const $=s=>document.querySelector(s);
const el=(tag,attrs={},html="")=>{const e=document.createElement(tag);for(const k in attrs){if(k==="style")e.setAttribute("style",attrs[k]);else if(k in e&&k!=="list")e[k]=attrs[k];else e.setAttribute(k,attrs[k])}if(html)e.innerHTML=html;return e};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* ================= FLAGS (hand-drawn 3:2 SVG) ================= */
const FLAG=(()=>{
  const W=30,H=20;
  const star=(cx,cy,r,fill,n=5,inner=.4,rot=-90,extra="")=>{let p=[];for(let i=0;i<n*2;i++){const rr=i%2?r*inner:r;const a=(rot+i*180/n)*Math.PI/180;p.push((cx+rr*Math.cos(a)).toFixed(2)+","+(cy+rr*Math.sin(a)).toFixed(2))}return `<polygon points="${p.join(" ")}" fill="${fill}"${extra}/>`};
  const v3=(a,b,c)=>`<rect width="10" height="20" fill="${a}"/><rect x="10" width="10" height="20" fill="${b}"/><rect x="20" width="10" height="20" fill="${c}"/>`;
  const h3=(a,b,c)=>`<rect width="30" height="6.67" fill="${a}"/><rect y="6.67" width="30" height="6.67" fill="${b}"/><rect y="13.33" width="30" height="6.67" fill="${c}"/>`;
  const uj=(x,y,w,h)=>`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 60 30" preserveAspectRatio="none"><g><rect width="60" height="30" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0L60,30M60,0L0,30" stroke="#C8102E" stroke-width="2"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></g></svg>`;
  const crescent=(cx,cy,r,dx,r2,fill,bg)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx+dx}" cy="${cy}" r="${r2}" fill="${bg}"/>`;
  const serr=(w,n,col)=>{let p=[`0,0`];const s=H/n;for(let i=0;i<n;i++){p.push(`${w},${(i*s).toFixed(2)}`,`${w+3},${(i*s+s/2).toFixed(2)}`)}p.push(`${w},20`,`0,20`);return `<polygon points="${p.join(" ")}" fill="${col}"/>`};
  const leaf=(()=>{const pts=[[0,-4.5],[.9,-2.8],[1.9,-3.3],[1.6,-1.2],[3.2,-2.4],[3.6,-1.6],[4.6,-1.9],[4.1,-.3],[4.6,.2],[2.4,1.7],[2.7,2.6],[.3,2.3],[.3,4.5],[-.3,4.5],[-.3,2.3],[-2.7,2.6],[-2.4,1.7],[-4.6,.2],[-4.1,-.3],[-4.6,-1.9],[-3.6,-1.6],[-3.2,-2.4],[-1.6,-1.2],[-1.9,-3.3],[-.9,-2.8]];return pts.map(([x,y])=>`${(15+x*1.15).toFixed(2)},${(10+y*1.15).toFixed(2)}`).join(" ")})();
  const D={
    it:v3("#009246","#fff","#CE2B37"), fr:v3("#0055A4","#fff","#EF4135"), be:v3("#1a1a1a","#FDDA24","#EF3340"),
    de:h3("#111","#DD0000","#FFCE00"), nl:h3("#AE1C28","#fff","#21468B"), hu:h3("#CE2939","#fff","#477050"), at:h3("#C8102E","#fff","#C8102E"),
    mc:`<rect width="30" height="10" fill="#CE1126"/><rect y="10" width="30" height="10" fill="#fff"/>`,
    ar:h3("#74ACDF","#fff","#74ACDF")+`<circle cx="15" cy="10" r="1.9" fill="#F6B40E" stroke="#85340A" stroke-width=".25"/>`,
    in:h3("#FF9933","#fff","#138808")+`<circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width=".45"/><circle cx="15" cy="10" r=".6" fill="#000080"/>`,
    th:`<rect width="30" height="20" fill="#A51931"/><rect y="3.33" width="30" height="13.33" fill="#F4F5F8"/><rect y="6.67" width="30" height="6.67" fill="#2D2A4A"/>`,
    fi:`<rect width="30" height="20" fill="#fff"/><rect x="8.3" width="5" height="20" fill="#002F6C"/><rect y="7.5" width="30" height="5" fill="#002F6C"/>`,
    jp:`<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#BC002D"/>`,
    cn:`<rect width="30" height="20" fill="#EE1C25"/>`+star(5,5,3,"#FFFF00")+star(10,2,1,"#FFFF00",5,.4,-60)+star(12,4,1,"#FFFF00",5,.4,-75)+star(12,7,1,"#FFFF00",5,.4,-100)+star(10,9,1,"#FFFF00",5,.4,-120),
    es:`<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>`,
    mx:v3("#006847","#fff","#CE1126")+`<circle cx="15" cy="10" r="2.2" fill="#8C5A2B" opacity=".9"/><path d="M13.4,11.3q1.6,1.4 3.2,0" stroke="#4A7A2B" stroke-width=".5" fill="none"/>`,
    br:`<rect width="30" height="20" fill="#009C3B"/><polygon points="2.6,10 15,2.2 27.4,10 15,17.8" fill="#FFDF00"/><circle cx="15" cy="10" r="4.6" fill="#002776"/><path d="M10.5,9.1Q15,7.6 19.5,10.8" stroke="#fff" stroke-width=".75" fill="none"/>`,
    ca:`<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#D52B1E"/><rect x="22.5" width="7.5" height="20" fill="#D52B1E"/><polygon points="${leaf}" fill="#D52B1E"/>`,
    us:(()=>{let s=`<rect width="30" height="20" fill="#fff"/>`;for(let i=0;i<13;i+=2)s+=`<rect y="${(i*20/13).toFixed(2)}" width="30" height="${(20/13).toFixed(2)}" fill="#B22234"/>`;s+=`<rect width="12" height="10.77" fill="#3C3B6E"/>`;for(let r=0;r<5;r++)for(let c=0;c<6;c++)s+=`<circle cx="${1+c*2}" cy="${1.2+r*2.1}" r=".38" fill="#fff"/>`;return s})(),
    gb:uj(0,0,30,20),
    au:`<rect width="30" height="20" fill="#012169"/>`+uj(0,0,15,10)+star(7.5,15,2.4,"#fff",7,.45)+star(22.5,16.5,1.1,"#fff",7,.45)+star(22.5,4,1.1,"#fff",7,.45)+star(18.8,8.6,1.05,"#fff",7,.45)+star(26.2,7.5,1.05,"#fff",7,.45)+star(24,10.6,.6,"#fff",5,.45),
    nz:`<rect width="30" height="20" fill="#012169"/>`+uj(0,0,15,10)+[[22.5,16],[22.5,4.6],[19.4,9],[25.6,8.2]].map(([x,y])=>star(x,y,1.25,"#C8102E",5,.4,-90,' stroke="#fff" stroke-width=".35"')).join(""),
    az:`<rect width="30" height="6.67" fill="#0092BC"/><rect y="6.67" width="30" height="6.67" fill="#E4002B"/><rect y="13.33" width="30" height="6.67" fill="#00AF66"/>`+crescent(14.2,10,2.4,.6,2,"#fff","#E4002B")+star(16.9,10,1.05,"#fff",8,.45),
    sg:`<rect width="30" height="10" fill="#EF3340"/><rect y="10" width="30" height="10" fill="#fff"/>`+crescent(6,5,3,1.1,2.7,"#fff","#EF3340")+[0,1,2,3,4].map(i=>{const a=(-90+i*72)*Math.PI/180;return star(9.3+1.35*Math.cos(a),5+1.35*Math.sin(a),.5,"#fff")}).join(""),
    my:(()=>{let s=`<rect width="30" height="20" fill="#fff"/>`;const h=20/14;for(let i=0;i<14;i+=2)s+=`<rect y="${(i*h).toFixed(2)}" width="30" height="${h.toFixed(2)}" fill="#CC0001"/>`;s+=`<rect width="15" height="${(8*h).toFixed(2)}" fill="#010066"/>`+crescent(5.4,5.7,3.5,1,3,"#FFCC00","#010066")+star(10.6,5.7,2,"#FFCC00",14,.45);return s})(),
    bh:`<rect width="30" height="20" fill="#CE1126"/>`+serr(6,5,"#fff"),
    pt:`<rect width="12" height="20" fill="#046A38"/><rect x="12" width="18" height="20" fill="#DA291C"/><circle cx="12" cy="10" r="3.6" fill="#FFE900"/><path d="M10,8h4v3.2q-2,1.6-4,0z" fill="#fff" stroke="#DA291C" stroke-width=".6"/>`,
    tr:`<rect width="30" height="20" fill="#E30A17"/>`+crescent(11.5,10,5,1.3,4,"#fff","#E30A17")+star(17.6,10,2.3,"#fff",5,.38,180),
    qa:`<rect width="30" height="20" fill="#8A1538"/>`+serr(8,9,"#fff"),
    ae:`<rect width="30" height="6.67" fill="#00732F"/><rect y="6.67" width="30" height="6.67" fill="#fff"/><rect y="13.33" width="30" height="6.67" fill="#111"/><rect width="7.5" height="20" fill="#FF0000"/>`,
    za:`<rect width="30" height="10" fill="#E03C31"/><rect y="10" width="30" height="10" fill="#001489"/><polygon points="0,-1 5,-1 14,7 31,7 31,13 14,13 5,21 0,21" fill="#fff"/><polygon points="0,1 3.5,1 12.5,8.3 31,8.3 31,11.7 12.5,11.7 3.5,19 0,19" fill="#007749"/><polygon points="0,3.5 8.5,10 0,16.5" fill="#FFB612"/><polygon points="0,5.2 6.3,10 0,14.8" fill="#000"/>`,
    sa:`<rect width="30" height="20" fill="#006C35"/><path d="M8,8.2q1.2-1.6 2.4,0t2.4,0t2.4,0t2.4,0t2.4,0t2.4,0" stroke="#fff" stroke-width=".9" fill="none"/><rect x="9" y="12.2" width="12" height=".8" rx=".4" fill="#fff"/><rect x="20.6" y="11.6" width="1" height="2" fill="#fff"/>`
  };
  return (code,w=24)=>D[code]?`<svg class="flag" viewBox="0 0 30 20" width="${w}" height="${w*2/3}" role="img" aria-label="${code.toUpperCase()} flag">${D[code]}</svg>`:"";
})();
const NAT_FLAG={ITA:"it",GBR:"gb",NED:"nl",MON:"mc",AUS:"au",FRA:"fr",NZL:"nz",ARG:"ar",GER:"de",BRA:"br",ESP:"es",THA:"th",JPN:"jp",CAN:"ca",FIN:"fi",MEX:"mx"};
const GP_FLAG={POR:"pt",TUR:"tr",AUS:"au",CHN:"cn",JPN:"jp",MIA:"us",CAN:"ca",MON:"mc",BCN:"es",AUT:"at",GBR:"gb",BEL:"be",HUN:"hu",NED:"nl",ITA:"it",ESP:"es",AZE:"az",BHR:"bh",SAU:"sa",SGP:"sg",USA:"us",MEX:"mx",BRA:"br",LVG:"us",QAT:"qa",ABU:"ae"};

/* ================= HELMET BADGE (original illustration) ================= */
function helmet(team,no,size=40,col){
  const c=col||tc(team);const id="h"+Math.random().toString(36).slice(2,8);
  return `<svg class="helmet" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".55"/></linearGradient></defs>
    <circle cx="24" cy="24" r="23" fill="#0E1118" stroke="${c}" stroke-opacity=".5"/>
    <path d="M8.5,30.5C8.5,17 17.5,9 29,9C39,9 43.5,15.5 43.5,23.5L43.5,30.5C43.5,34 41,36.5 37.5,36.5L14,36.5C10.8,36.5 8.5,34.2 8.5,30.5Z" fill="url(#${id})"/>
    <path d="M22.5,19.5L43.5,19.5L43.5,27L25.5,27C23.6,27 22.3,25.4 22.3,23.6Z" fill="#05070B"/>
    <path d="M24.5,21.2L41.5,21.2" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M10.5,31.5L41.5,31.5" stroke="#fff" stroke-opacity=".8" stroke-width="1.4"/>
    <text x="15.5" y="28" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,sans-serif" font-weight="800" font-style="italic" font-size="12" fill="#fff">${no}</text>
  </svg>`;
}


/* ================= TIME FORMATTING ================= */
const tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){return ""}})();
const fmtDay=new Intl.DateTimeFormat(undefined,{weekday:"short",day:"numeric",month:"short"});
const fmtTime=new Intl.DateTimeFormat(undefined,{hour:"2-digit",minute:"2-digit"});
const fmtDate=new Intl.DateTimeFormat(undefined,{day:"numeric",month:"short"});

/* ================= HERO: NEXT SESSION + COUNTDOWN ================= */
function currentState(now){
  const live=SESSIONS.find(s=>now>=s.start&&now<s.end);
  const next=SESSIONS.find(s=>now<s.start);
  return {live,next};
}
function nextRound(now){
  // the round whose race hasn't finished yet
  return RACES.find(r=>r.rd>COMPLETED && now < new Date(r.race.getTime()+2*3600e3)) || null;
}
// after a race the card keeps that weekend (results and highlights) for two more days, so fans in every
// time zone can catch up, with the next race in a short note below. It gives way early if a session
// of the next weekend is live or about to start.
const RECAP_HOURS=48;
function recapRound(now){
  const after=r=>r.race.getTime()+2*3600e3;
  const r=[...RACES].reverse().find(r=>r.race&&now>=after(r));
  if(!r||now>=after(r)+RECAP_HOURS*3600e3)return null;
  const st=currentState(now);
  if(st.live||(st.next&&st.next.start-now<12*3600e3))return null;
  return r;
}
function cdShort(ms){
  ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);
  return d?`${d}d ${h}h ${String(m).padStart(2,"0")}m`:`${h}h ${String(m).padStart(2,"0")}m`;
}
/* ---------- Off-season hero: when the season is over, the next-race card becomes a hub for the break:
   countdown to next year's testing and opener, highlights of the last races, the latest news, the reaction test
   and next year's whole calendar (data/season-<next year>.json). ---------- */
const OFF={season:null,news:null,asked:false};
const offDays=iso=>{const t=new Date(iso+"T00:00:00"),n=new Date();n.setHours(0,0,0,0);return Math.max(0,Math.round((t-n)/864e5))};
const offDate=(a,b)=>{const f=new Intl.DateTimeFormat(undefined,{day:"numeric",month:"short"}),A=new Date(a+"T12:00:00"),B=new Date(b+"T12:00:00");
  if(a===b)return f.format(A);try{return f.formatRange(A,B)}catch(e){return `${f.format(A)} – ${f.format(B)}`}};
const OFF_NAME={BHR:"Bahrain",SAU:"Saudi Arabia",AUS:"Australia",JPN:"Japan",CHN:"China",MIA:"Miami",CAN:"Canada",MON:"Monaco",POR:"Portugal",GBR:"Britain",AUT:"Austria",BEL:"Belgium",HUN:"Hungary",ITA:"Italy",ESP:"Spain",AZE:"Azerbaijan",TUR:"Türkiye",SGP:"Singapore",USA:"USA",MEX:"Mexico",BRA:"Brazil",LVG:"Las Vegas",QAT:"Qatar",ABU:"Abu Dhabi"};
const offShort=gp=>gp.replace(/ Grand Prix$/,"").replace(/^United States$/,"USA");
function offRender(){
  const card=$("#nextCard"),box=$("#offSeason");if(!box)return;
  card.classList.add("is-off");box.hidden=false;
  if(!OFF.asked){OFF.asked=true;const ny=YEAR_NOW+1;
    fetch(`/data/season-${ny}.json`).then(r=>r.ok?r.json():null).then(d=>{OFF.season=d;offRender()}).catch(()=>{});
    fetch("/api/news?limit=4").then(r=>r.ok?r.json():null).then(d=>{OFF.news=d&&d.stories||[];offRender()}).catch(()=>{OFF.news=[];offRender()})}
  const S=OFF.season,R=S&&S.rounds||[],T=S&&S.testing&&S.testing[0],first=R[0],ny=S?S.year:YEAR_NOW+1;
  $("#nxRound").textContent=`Off-season · ${YEAR_NOW} is in the books`;
  $("#nxName").textContent=first?`See you in ${first.place==="Sakhir"?"Bahrain":first.place}`:"See you next season";
  $("#nxCircuit").textContent=first?`The ${ny} season starts ${offDate(first.race,first.race)} at ${first.circuit}: ${R.length} races, ${R.filter(r=>r.sprint).length} sprints.`:"";
  const chip=$("#nxStatus");chip.className="chip";chip.textContent="Off-season";
  // the last four Grands Prix with official highlights
  const done=RACES.filter(r=>hlFor(r.rd).Race).slice(-5).reverse();
  const hl=done.map(r=>{const v=hlFor(r.rd).Race;return `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener" data-hlt="off-r${r.rd}">${FLAG(GP_FLAG[r.short],20)}<span>${esc(offShort(LONG_NAMES[r.rd]||r.name))}</span><i>${HL_ICON} Race</i></a>`}).join("");
  const news=OFF.news===null?'<p>Loading the latest stories…</p>':OFF.news.length?OFF.news.slice(0,3).map(s=>`<a href="/news?s=${encodeURIComponent(s.id)}">${esc(s.h)}<small>${esc(s.src.map(x=>x.n).slice(0,2).join(" · "))} · ${nwAgo(s.t)}</small></a>`).join(""):'<p>Transfers, rumours and team news from 13 outlets, one card per story in 60 words.</p>';
  const tiles=`<div class="off-tiles">
    <div class="off-t" style="--a:#FF0033"><span class="k">Missed a race?</span><h4>Watch the highlights</h4>${hl?`<div class="off-hl">${hl}</div>`:"<p>Official highlights from every Grand Prix weekend.</p>"}<a class="more" href="/schedule">Every ${YEAR_NOW} weekend's highlights</a></div>
    <div class="off-t"><span class="k">What's new</span><h4>The latest F1 news</h4><div class="off-news">${news}</div><a class="more" href="/news">All F1 news</a></div>
    <div class="off-t" style="--a:var(--amber)"><span class="k">Off-season challenge</span><h4>Faster than Bottas?</h4><div class="off-rx"><b>0.201s</b><span>the time to beat</span></div><p>Five red lights, then go. See how your reactions compare with an F1 driver's.</p><a class="off-btn" href="/f1-reaction-test/">Take the reaction test</a></div>
  </div>`;
  const count=first?`<div class="off-count">
    ${T?`<div class="off-c"><b>${offDays(T.from)}</b><div><span>days to testing</span><small>${offDate(T.from,T.to)} · ${esc(T.place.split(",").pop().trim())}</small></div></div>`:""}
    <div class="off-c go"><b>${offDays(first.race)}</b><div><span>days to lights out</span><small>${esc(first.gp)} · ${offDate(first.race,first.race)}</small></div></div></div>`:"";
  const ex=$("#offExplore");
  if(ex&&!ex.dataset.on){ex.dataset.on=1;
    const T=[["/learn","#E10600","Learn F1","Wanna learn about F1?","Tyres, flags, points and the car, explained with animations."],
      ["/tracks","#00D7B6","Tracks","Every circuit in 3D","Fly around each track, built from real pole-lap telemetry."],
      ["/learn-f1/data-journey/","#4781D7","New · 3D","The journey of data","Follow one lap of telemetry from the car to the factory."],
      ["/race-centre","#F47600","Race centre",`Replay any ${YEAR_NOW} race`,"Lap by lap, with the timing tower, tyres and team radio."],
      ["/travel","#D4B26A","Race travel",`Plan a ${YEAR_NOW+1} race trip`,"Ticket prices for every circuit and a trip cost planner."],
      ["/games","#ED1131","Games","Pit Wall Dash","A three-lap qualifying game against the grid."]];
    ex.innerHTML=`<span class="label">Off-season</span><h2 id="offExT">Explore Pit Wall</h2>
      <div class="off-exg">${T.map(([h,c,k,t,d])=>`<a class="off-x" href="${h}" style="--a:${c}"><span class="k">${esc(k)}</span><b>${esc(t)}</b><small>${esc(d)}</small><i aria-hidden="true">→</i></a>`).join("")}</div>`;}
  if(ex)ex.hidden=false;
  const cw=$("#offCal");
  if(cw&&R.length){
    const items=[...(T?[{test:1,from:T.from,to:T.to}]:[]),...R],months=[];
    items.forEach(r=>{const m=(r.from||r.race).slice(0,7);let g=months.find(x=>x.m===m);if(!g)months.push(g={m,list:[]});g.list.push(r)});
    const mName=m=>new Intl.DateTimeFormat(undefined,{month:"short"}).format(new Date(m+"-15T12:00:00"));
    const tile=(r,i)=>r.test?`<a class="off-rd test" href="/f1-${ny}-testing/"><span class="t">${FLAG(GP_FLAG.BHR,18)}Test</span><b>Testing</b><small>${offDate(r.from,r.to)}</small></a>`:
      `<a class="off-rd${r.rd===1?" first":""}" href="/f1-calendar-${ny}/" title="${esc(r.gp)} · ${esc(r.circuit)}, ${esc(r.place)}${r.sprint?" · sprint weekend":""}${r.new?" · "+esc(r.new):""}">
        <span class="t">${FLAG(GP_FLAG[r.short],18)}R${r.rd}${r.new?'<span class="tag n">Back</span>':r.sprint?'<span class="tag s">Sprint</span>':""}</span><b>${esc(OFF_NAME[r.short]||offShort(r.gp))}</b><small>${offDate(r.from,r.race)}</small></a>`;
    cw.innerHTML=`<div class="off-calh"><div><span class="label">Next season</span><h2 id="offCalT">The ${ny} calendar</h2>
        <p>${R.length} races and ${R.filter(r=>r.sprint).length} sprint weekends, from ${esc(OFF_NAME[R[0].short]||R[0].gp)} on ${offDate(R[0].race,R[0].race)} to ${esc(OFF_NAME[R[R.length-1].short]||R[R.length-1].gp)} on ${offDate(R[R.length-1].race,R[R.length-1].race)}.${R.some(r=>r.new)?` ${R.filter(r=>r.new).map(r=>OFF_NAME[r.short]||r.gp).join(" and ")} return.`:""}</p></div>
        <div class="off-cal-foot"><a href="/f1-calendar-${ny}/">Full ${ny} calendar</a><a href="/f1-${ny}-grid/">${ny} grid</a><a href="/subscribe/">📅 Add ${ny} to your calendar</a></div></div>
      <div class="off-months">${months.map(g=>`<div class="off-mo"><div class="off-mh">${esc(mName(g.m))}</div>${g.list.map(tile).join("")}</div>`).join("")}</div>`;
    cw.hidden=false;
  }
  box.innerHTML=count+tiles;
}

function renderUpNext(now){
  const box=$("#nxUp");if(!box)return;
  const rc=recapRound(now);box.hidden=!rc;if(!rc)return;
  const nr=nextRound(now)&&nextRound(now).rd!==rc.rd?nextRound(now):RACES.find(r=>r.rd>rc.rd);
  if(!nr){box.innerHTML=`<span class="label">Season complete</span><span>That was the final race of ${YEAR_NOW}. See you next season.</span>`;return}
  const first=SESSIONS.filter(s=>s.rd===nr.rd).sort((a,b)=>a.start-b.start)[0];
  const t=first||{n:"Grand Prix",start:nr.race};
  box.innerHTML=`<span class="label">Up next</span><span>Round ${nr.rd} · <b>${esc(LONG_NAMES[nr.rd]||nr.name)}</b> · ${esc(t.n)} in <span class="mono">${cdShort(t.start-now)}</span> · ${fmtDay.format(t.start)}, ${fmtTime.format(t.start)}</span><a href="/schedule">Full schedule</a>`;
}
function renderSessions(now){
  const rc=recapRound(now);
  const rd=rc||nextRound(now);
  $("#nextCard").classList.toggle("is-recap",!!rc);
  if(!rd){$("#sessions").innerHTML="";offRender();return}
  if($("#offSeason")){$("#nextCard").classList.remove("is-off");$("#offSeason").hidden=true;$("#offCal").hidden=true;$("#offExplore").hidden=true}
  $("#nxRound").textContent=`Round ${rd.rd} of ${TOTAL} · ${rc?"Weekend recap":"Next up"}`;
  const win=$("#nxWin"),wd=rc&&rd.win&&DRIVERS.find(z=>z.code===rd.win);
  win.hidden=!wd;
  if(wd){win.style.setProperty("--win",tc(wd.team));win.innerHTML=`<span class="tr" aria-hidden="true">🏆</span><span>Winner <b>${esc(wd.first)} ${esc(wd.last)}</b></span><small>${esc(rd.winTeam||wd.team)}${rd.time?" · "+esc(rd.time):""}</small>`}
  $("#nxName").textContent=LONG_NAMES[rd.rd]||rd.name;
  $("#nxCircuit").textContent=`${rd.circuit} · ${rd.place}`;
  const list=SESSIONS.filter(s=>s.rd===rd.rd);
  const st=currentState(now);
  const box=$("#sessions");box.innerHTML="";
  const have=sessionsFor(rd.rd);
  box.classList.toggle("with-hl",list.some(s=>hlFor(rd.rd)[s.k==="GP"?"Race":s.n]));
  list.forEach(s=>{
    const done=now>=s.end, live=now>=s.start&&now<s.end, isNext=st.next===s&&!st.live;
    const res=done&&have.find(x=>x.type===(s.k==="GP"?"Race":s.n));
    const hk=s.k==="GP"?"Race":s.n,hv=hlFor(rd.rd)[hk];
    const row=el("div",{className:"sess"+(done?" is-done":"")+(isNext||live?" is-next":"")+(res?" has-res":"")+(hv?" has-hl":"")});
    if(res){row.dataset.sess=res.sk;row.tabIndex=0;row.setAttribute("role","button");row.setAttribute("aria-label",`${s.n}: show results`)}
    row.innerHTML=`<span class="k">${s.k}</span><span>${s.n}</span><span class="when mono">${fmtDay.format(s.start)} · ${fmtTime.format(s.start)}</span>`+
      `${hv?hlLink(rd.rd,hk,"hl-chip","Highlights"):""}<span class="chip ${live?"live":res?"res":done?"done":isNext?"nextup":""}"${done&&!res?' title="Results appear about 30 to 45 minutes after the session ends"':""}>${live?"Live":res?"Results":done?"Results soon":isNext?"Next":"Upcoming"}</span>`;
    box.appendChild(row);
  });
  if(list.length===1){box.appendChild(el("div",{className:"sess"},`<span class="k"></span><span class="when" style="grid-column:2/-1">Practice and qualifying times for this weekend arrive with the next data update.</span>`))}
  const chip=$("#nxStatus");
  if(st.live&&st.live.rd===rd.rd){chip.className="chip live";chip.textContent=st.live.n+" live"}
  else if(rc){chip.className="chip";chip.textContent="Weekend complete"}
  else{chip.className="chip";chip.textContent=rd.sprint?"Sprint weekend":"Race weekend"}
  renderUpNext(now);
}
let lastDigits={};
function setNum(id,val){
  const node=document.getElementById(id);const s=String(val).padStart(2,"0");
  if(lastDigits[id]===s)return;lastDigits[id]=s;
  node.innerHTML=`<span class="${reduce?"":"tick"}">${s}</span>`;
}
function tickCountdown(){
  const now=new Date();const st=currentState(now);
  const target=st.live?st.live.end:st.next?st.next.start:null;
  if(!target){["cdD","cdH","cdM","cdS"].forEach(i=>setNum(i,0));$("#cdFor").textContent="Season complete";return}
  let ms=Math.max(0,target-now);
  const d=Math.floor(ms/864e5);ms-=d*864e5;const h=Math.floor(ms/36e5);ms-=h*36e5;const m=Math.floor(ms/6e4);ms-=m*6e4;const s=Math.floor(ms/1e3);
  setNum("cdD",d);setNum("cdH",h);setNum("cdM",m);setNum("cdS",s);
  const sess=st.live||st.next;const rd=RACES.find(r=>r.rd===sess.rd);
  $("#cdFor").innerHTML=st.live?`<strong>${sess.n}</strong> is live now · time left in the session`:`Until <strong>${sess.n}</strong> · ${esc(rd.name)} · ${fmtDay.format(sess.start)}, ${fmtTime.format(sess.start)}`;
  if(!tickCountdown.min||tickCountdown.min!==now.getMinutes()){tickCountdown.min=now.getMinutes();renderSessions(now);const nr=nextRound(now);if(!$("#p-schedule").hidden&&(nr&&nr.rd)!==calRd){calRd=nr&&nr.rd;renderCalendar(false)}}
}
$("#tzline").textContent=`Times shown in your time zone${tz?" ("+tz.replace(/_/g," ")+")":""}.`;

/* start lights */
const gantry=$("#gantry");
for(let i=0;i<5;i++){const p=el("div",{className:"pod"});p.innerHTML='<div class="bulb"></div><div class="bulb r"></div>';gantry.appendChild(p)}
let lightsTimer=[];let audioCtx=null;
function beep(f,d){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=f;o.type="square";g.gain.value=.04;o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+d)}catch(e){}}
function runLights(withSound){
  lightsTimer.forEach(clearTimeout);lightsTimer=[];
  const pods=[...gantry.children];pods.forEach(p=>p.classList.remove("on"));$("#goText").classList.remove("show");
  pods.forEach((p,i)=>lightsTimer.push(setTimeout(()=>{p.classList.add("on");if(withSound)beep(620,.12)},500+i*800)));
  const hold=500+4*800+900+Math.random()*1400;
  lightsTimer.push(setTimeout(()=>{pods.forEach(p=>p.classList.remove("on"));$("#goText").classList.add("show");if(withSound)beep(1040,.35)},hold));
}
$("#lightsBtn").addEventListener("click",()=>runLights(true));

/* pulse card */
function renderPulse(){
  const L=DRIVERS[0],P2=DRIVERS[1];const left=TOTAL-COMPLETED;const maxLeft=left*25;
  const lead=L.pts-P2.pts;
  const card=$("#pulse");card.style.setProperty("--team",tc(L.team));
  const isChamp=champDecided();card.classList.toggle("is-champ",isChamp);
  card.removeAttribute("role");card.removeAttribute("tabindex");card.removeAttribute("aria-label");
  card.title=isChamp?"Tap to celebrate":"";
  card.innerHTML=`
    ${champDecided()?`<button type="button" class="champ-badge" data-champions>${TROPHY_SVG}<span>${YEAR_NOW} World Champion</span></button>`:'<div class="label">Championship leader</div>'}
    <div class="leader" style="--team:${tc(L.team)}">
      ${helmet(L.team,L.no,72)}
      <div><h2>${esc(L.first)} ${esc(L.last)}</h2><div class="sub">${esc(L.team)} · ${wins[L.code]} wins from ${COMPLETED} races</div></div>
    </div>
    <div class="stats">
      <div class="stat"><div class="label">Points</div><div class="v">${L.pts}</div></div>
      <div class="stat"><div class="label">Lead</div><div class="v red">+${lead}</div></div>
      <div class="stat"><div class="label">Still to play</div><div class="v">${maxLeft}</div></div>
    </div>
    <div class="story">${clinchSentence()}</div>
    <div><div class="label" style="margin-bottom:8px">Last five winners</div>
      <div class="recent">${RACES.slice(COMPLETED-5,COMPLETED).reverse().map(r=>`<div class="rw" style="--team:${tc(r.winTeam)}"><span class="mono">${r.short}</span><b>${r.win}</b></div>`).join("")}</div></div>
    <div><div class="label" style="margin-bottom:8px">Wins this season</div>
      <div class="winbar">${Object.entries(wins).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<i style="flex:${n};--team:${tc(byCode[c].team)}" title="${c}: ${n}"><span>${c} ${n}</span></i>`).join("")}</div></div>
    <div class="fresh">Standings through Round ${COMPLETED}, ${esc(RACES[COMPLETED-1].name)}.${champDecided()?' <button type="button" class="tap-hint" data-celebrate>🏁 Tap the card to celebrate</button>':""}</div>`;
}

/* ================= TITLE MATHS ================= */
function isClinched(table,leaderCode,racesLeft,winsMap){
  const L=table[leaderCode];
  return Object.keys(table).every(c=>{
    if(c===leaderCode)return true;
    const max=table[c]+racesLeft*25;
    if(max<L)return true;
    if(max===L){return (winsMap[c]||0)+racesLeft < (winsMap[leaderCode]||0)}
    return false;
  });
}
function baseTable(){return Object.fromEntries(DRIVERS.map(d=>[d.code,d.pts]))}
function contenders(){const L=DRIVERS[0].pts;const left=TOTAL-COMPLETED;return DRIVERS.filter((d,i)=>i>0&&d.pts+left*25>=L)}

/* ================= WORLD CHAMPIONS ================= */
const YEAR_NOW=2026;
const TROPHY_SVG=`<svg class="troph" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3a1 1 0 0 1 1 1v1.5A4.5 4.5 0 0 1 16.9 12 5.5 5.5 0 0 1 13 15.4V18h3v3H8v-3h3v-2.6A5.5 5.5 0 0 1 7.1 12 4.5 4.5 0 0 1 3 7.5V6a1 1 0 0 1 1-1h3V3Zm10 4v3.2A2.5 2.5 0 0 0 19 7.6V7h-2ZM5 7v.6A2.5 2.5 0 0 0 7 10.2V7H5Z" fill="currentColor"/></svg>`;
function champDecided(){return contenders().length===0}
function clinchRound(){ // first round after which the leader could no longer be caught
  const L=DRIVERS[0].code;const cum={};
  for(let k=1;k<=COMPLETED;k++){DRIVERS.forEach(d=>{cum[d.code]=(cum[d.code]||0)+((PER_RACE[d.code]||[])[k-1]||0)});
    const left=(TOTAL-k)*25;if(DRIVERS.every(d=>d.code===L||cum[d.code]+left<cum[L]))return k}
  return null;
}
function openChampions(from){
  lastFocus=from||null;
  const counts={};CHAMPIONS.forEach(c=>counts[c[1]]=(counts[c[1]]||0)+1);
  const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]||0).slice(0,8);
  const yrs=n=>CHAMPIONS.filter(c=>c[1]===n).map(c=>c[0]);
  const teams={};CHAMPIONS.forEach(c=>c[3].split(" / ").forEach(t=>teams[t]=(teams[t]||0)+1));
  const latest=CHAMPIONS[CHAMPIONS.length-1];const cr=clinchRound();const ld=DRIVERS[0];
  const decades={};CHAMPIONS.forEach(c=>{const k=Math.floor(c[0]/10)*10;(decades[k]=decades[k]||[]).push(c)});
  const drawer=$("#drawer");drawer.style.setProperty("--team","#D4AF37");drawer.setAttribute("aria-label","Formula 1 world champions");
  $("#drBody").innerHTML=`<div class="ch-hero">${TROPHY_SVG}<div><div class="label">Formula 1 World Drivers' Champions</div><h3>1950–${latest[0]}</h3></div></div>
    ${champDecided()&&latest[0]===YEAR_NOW?`<div class="ch-new" style="--team:${tc(ld.team)}">${helmet(ld.team,ld.no,56)}<div><div class="label">${YEAR_NOW} champion</div><b>${esc(latest[1])}</b>
      <span>${esc(ld.team)} · ${ld.pts} points · ${wins[ld.code]||0} wins${cr?` · clinched at the ${esc((LONG_NAMES[cr]||RACES[cr-1].name).replace(/ GP$/," Grand Prix"))}`:""}. The youngest world champion in the sport's history, at 20.</span></div></div>`:""}
    <div class="label dr-h">Most titles</div>
    <div class="ch-top">${top.map(([n,k])=>`<div class="ch-t"><b class="mono">${k}</b><span>${esc(n)}<small>${yrs(n).join(", ")}</small></span></div>`).join("")}</div>
    <div class="label dr-h">Every champion</div>
    ${Object.keys(decades).sort((a,b)=>b-a).map(k=>`<div class="ch-dec"><div class="ch-dk">${k}s</div>${decades[k].slice().reverse().map(c=>`<div class="ch-row${c[0]===YEAR_NOW?" now":""}"><span class="mono">${c[0]}</span>${FLAG(c[2],18)}<b>${esc(c[1])}</b><span class="ch-team">${esc(c[3])}</span></div>`).join("")}</div>`).join("")}
    <p class="note" style="margin-top:14px">${Object.keys(counts).length} different drivers have won the title. Most titles by a team: ${Object.entries(teams).sort((a,b)=>b[1]-a[1])[0].map(String).join(", ")}.</p>`;
  drawer.classList.add("open");drawer.inert=false;$("#scrim").classList.add("open");$("#drClose").focus();
}
document.addEventListener("click",e=>{const b=e.target.closest("#champBtn,[data-champions]");if(b)openChampions(b)});

/* ================= CHAMPION CELEBRATION ================= */
let celebrating=false;
function celebrate(ox,oy){
  if(celebrating)return;celebrating=true;
  const L=DRIVERS[0],col=tc(L.team);
  const wrap=el("div",{className:"celebr",role:"dialog","aria-label":`${L.first} ${L.last}, ${YEAR_NOW} World Champion`});
  wrap.innerHTML=`<canvas></canvas><div class="celebr-card" style="--team:${col}">${TROPHY_SVG}<div class="celebr-k">${YEAR_NOW} Formula 1 World Champion</div><div class="celebr-n">${esc(L.first)} <b>${esc(L.last)}</b></div><div class="celebr-s">${esc(L.team)} · ${L.pts} points · ${wins[L.code]||0} wins · youngest champion ever</div><div class="celebr-hint">Tap anywhere to close</div></div>`;
  document.body.appendChild(wrap);
  const cv=wrap.querySelector("canvas"),cx=cv.getContext("2d");
  const dpr=Math.min(2,window.devicePixelRatio||1);let W=0,H=0;
  const size=()=>{W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0)};size();addEventListener("resize",size);
  const EMO=["🏆","🏆","🎉","🎊","🏁","🏁","🍾","🥂","✨","🥇","👑","🏎️","🔥","🇮🇹"];
  const COL=[col,"#E9C46A","#F1F3F7","#E10600","#FFFFFF","#D4AF37"];
  const P=[];const rnd=(a,b)=>a+Math.random()*(b-a);
  const add=(x,y,burst)=>{const t=Math.random();
    P.push({x,y,vx:burst?rnd(-9,9):rnd(-1.2,1.2),vy:burst?rnd(-17,-6):rnd(1.5,4.5),r:rnd(0,6.28),vr:rnd(-.12,.12),
      kind:t<.42?"e":t<.58?"f":"c",e:EMO[(Math.random()*EMO.length)|0],s:rnd(22,46),c:COL[(Math.random()*COL.length)|0],w:rnd(7,13),h:rnd(4,8),sway:rnd(0,6.28)})};
  const bx=ox??W/2,by=oy??H/2;
  for(let i=0;i<90;i++)add(bx,by,true);
  for(let i=0;i<70;i++)add(rnd(0,W),rnd(-H,-20),false);
  let rainUntil=performance.now()+3200,t0=performance.now(),raf;
  const flag=(x,y,s)=>{const q=s/4;for(let i=0;i<4;i++)for(let j=0;j<3;j++){cx.fillStyle=(i+j)%2?"#111":"#fff";cx.fillRect(x+i*q,y+j*q,q,q)}cx.fillStyle="#cfd3dc";cx.fillRect(x-2,y,2,s*1.3)};
  function frame(now){
    cx.clearRect(0,0,W,H);
    if(now<rainUntil&&P.length<420)for(let i=0;i<4;i++)add(rnd(0,W),-40,false);
    for(let i=P.length-1;i>=0;i--){const p=P[i];
      p.vy+=p.kind==="c"?0.12:0.22;p.vy=Math.min(p.vy,p.kind==="c"?4:7);p.vx*=0.985;p.sway+=0.05;
      p.x+=p.vx+Math.sin(p.sway)*(p.kind==="c"?1.4:.6);p.y+=p.vy;p.r+=p.vr;
      if(p.y>H+60){P.splice(i,1);continue}
      cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);
      if(p.kind==="e"){cx.font=`${p.s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;cx.textAlign="center";cx.textBaseline="middle";cx.fillText(p.e,0,0)}
      else if(p.kind==="f"){flag(-p.s/2,-p.s/2,p.s*.9)}
      else{cx.fillStyle=p.c;cx.scale(1,Math.cos(p.sway*2));cx.fillRect(-p.w/2,-p.h/2,p.w,p.h)}
      cx.restore()}
    if(P.length||now<rainUntil)raf=requestAnimationFrame(frame);else close();
  }
  const close=()=>{if(!wrap.isConnected)return;cancelAnimationFrame(raf);removeEventListener("resize",size);wrap.classList.add("out");setTimeout(()=>{wrap.remove();celebrating=false},350)};
  wrap.addEventListener("click",close);addEventListener("keydown",function k(e){if(e.key==="Escape"){close();removeEventListener("keydown",k)}});
  if(reduce){setTimeout(close,3500)}else{raf=requestAnimationFrame(frame);setTimeout(close,7000)}
}
document.addEventListener("click",e=>{
  const tile=e.target.closest("#pulse.is-champ");if(!tile)return;
  if(e.target.closest("[data-champions],a,button"))return;
  celebrate(e.clientX,e.clientY);
});
document.addEventListener("click",e=>{const b=e.target.closest("[data-celebrate]");if(!b)return;const r=b.getBoundingClientRect();celebrate(e.clientX||r.left+r.width/2,e.clientY||r.top+r.height/2)});
function clinchSentence(){
  const left=TOTAL-COMPLETED;const L=DRIVERS[0];const rivals=contenders();
  if(!rivals.length){const cr=clinchRound();return `<b>${esc(L.first)} ${esc(L.last)}</b> is the ${YEAR_NOW} world champion${cr?`, sealed at the ${esc((LONG_NAMES[cr]||RACES[cr-1].name).replace(/ GP$/," Grand Prix"))}`:""}. At 20, he is the youngest champion in Formula 1 history. <a class="linkish" href="/f1-${YEAR_NOW}-season-review/">How he won it ›</a> · <button type="button" class="linkish" data-champions>Every champion since 1950 ›</button>`}
  // for each rival winning in Mexico, find the worst finish that still clinches for the leader
  const parts=rivals.map(r=>{
    for(let p=11;p>=1;p--){ // 11 = no points
      const t=baseTable();t[r.code]+=25;t[L.code]+=(POINTS[p-1]||0);
      const w={...wins};w[r.code]=(w[r.code]||0)+1;
      if(p===11&&isClinched(t,L.code,left-1,w))return null;
      if(isClinched(t,L.code,left-1,w)){return {r,needP:p}}
    }
    return {r,needP:0};
  }).filter(Boolean);
  const rivalsText=rivals.map(r=>`<b>${r.last}</b>`).join(" and ");
  if(!parts.length)return `<b>${L.last}</b> can be champion in Mexico City whatever happens. Only ${rivalsText} can still catch him on paper.`;
  const cond=parts.map(x=>x.needP>=10?`${x.r.last} wins and ${L.last} scores nothing`:`${x.r.last} wins and ${L.last} finishes P${x.needP+1} or lower`).join(", or ");
  return `<b>${L.last}</b> becomes champion in Mexico City unless ${cond}. Only ${rivalsText} can still catch him.`;
}

/* ================= STANDINGS ================= */
let mode="drivers",gapMode="leader";
function renderTower(){
  const t=$("#tower");t.innerHTML="";
  $("#gapSeg").style.visibility=mode==="drivers"?"visible":"hidden";
  if(mode==="drivers"){
    t.appendChild(el("div",{className:"t-row head"},`<span class="pos">Pos</span><span></span><span style="text-align:center">No</span><span>Driver</span><span class="tm">Team</span><span class="barcell"></span><span style="text-align:right">Pts</span><span style="text-align:right">${gapMode==="leader"?"Gap":"Int"}</span>`));
    const max=DRIVERS[0].pts;
    DRIVERS.forEach((d,i)=>{
      const gap=i===0?"Leader":gapMode==="leader"?"+"+(DRIVERS[0].pts-d.pts):"+"+(DRIVERS[i-1].pts-d.pts);
      const b=el("button",{type:"button",className:"t-row"+(reduce?"":" anim")+(i===0?" p1":""),style:`--team:${tc(d.team)};animation-delay:${i*35}ms`});
      b.setAttribute("aria-label",`P${i+1} ${d.first} ${d.last}, ${d.team}, ${d.pts} points. Open season card.`);
      b.innerHTML=`<span class="pos">${i+1}</span><span class="stripe"></span><span class="carno">${d.no}</span>
        <span class="drv"><span class="code">${d.code}</span>${FLAG(NAT_FLAG[d.nat],20)}<span class="full">${esc(d.first)} ${esc(d.last)}</span>${wins[d.code]?` <span class="wins"><i class="chq" aria-label="wins"></i>${wins[d.code]}</span>`:""}</span>
        <span class="tm">${esc(TEAMS[d.team].short)}</span>
        <span class="barcell"><span class="bar" style="animation-delay:${i*35+150}ms"><i style="--w:${max?d.pts/max*100:0}%"></i></span></span>
        <span class="pts">${d.pts}</span><span class="gap${i===0?" lead":""}">${gap}</span>`;
      b.addEventListener("click",()=>openDriver(d.code,b));
      t.appendChild(b);
    });
  }else{
    t.appendChild(el("div",{className:"c-row t-row head",style:"padding-left:0"},`<span class="pos">Pos</span><span></span><span>Team</span><span class="barcell"></span><span style="text-align:right">Pts</span><span style="text-align:right">Gap</span>`));
    const max=CONSTRUCTORS[0][1];
    CONSTRUCTORS.forEach(([team,pts],i)=>{
      const ds=DRIVERS.filter(d=>d.team===team).map(d=>d.last).join(" · ");
      const r=el("div",{className:"c-row t-row"+(reduce?"":" anim")+(i===0?" p1":""),style:`--team:${tc(team)};animation-delay:${i*45}ms`});
      r.innerHTML=`<span class="pos">${i+1}</span><span class="stripe"></span><span style="min-width:0"><div class="c-name">${esc(team)}</div><div class="c-drivers">${esc(ds)}</div></span>
        <span class="barcell"><span class="bar"><i style="--w:${pts/max*100}%"></i></span></span>
        <span class="pts">${pts}</span><span class="gap${i===0?" lead":""}">${i===0?"Leader":"+"+(max-pts)}</span>`;
      t.appendChild(r);
    });
  }
}
function setPressed(a,b){a.setAttribute("aria-pressed","true");b.setAttribute("aria-pressed","false")}
$("#segDrivers").onclick=()=>{mode="drivers";setPressed($("#segDrivers"),$("#segTeams"));renderTower()};
$("#segTeams").onclick=()=>{mode="teams";setPressed($("#segTeams"),$("#segDrivers"));renderTower()};
$("#gapLeader").onclick=()=>{gapMode="leader";setPressed($("#gapLeader"),$("#gapInt"));renderTower()};
$("#gapInt").onclick=()=>{gapMode="int";setPressed($("#gapInt"),$("#gapLeader"));renderTower()};

/* driver drawer */
let lastFocus=null;
function openDriver(code,from){
  const d=byCode[code];const i=DRIVERS.indexOf(d);const per=PER_RACE[code];
  lastFocus=from||null;
  const teammate=DRIVERS.find(x=>x.team===d.team&&x.code!==code);
  const share=Math.round(d.pts/(CONSTRUCTORS.find(c=>c[0]===d.team)[1]||1)*100);
  let bars="";
  if(per){
    const mx=Math.max(...per,25);
    const best=per.indexOf(Math.max(...per));
    bars=`<div class="label dr-h">Points per round · sprint points included</div>
      <div class="racebars" style="grid-template-columns:repeat(${COMPLETED},minmax(0,1fr))">${per.map((p,k)=>`<div class="${p===0?"zero":""}${RACES[k].win===code?" win":""}" style="height:${Math.max(2,p/mx*100)}%;animation-delay:${k*30}ms" title="R${k+1} ${RACES[k].name}: ${p} pts"></div>`).join("")}</div>
      <div class="racelabels" style="grid-template-columns:repeat(${COMPLETED},minmax(0,1fr))">${RACES.slice(0,COMPLETED).map(r=>`<span>${r.short}</span>`).join("")}</div>
      <p class="note">Best haul: <b>${per[best]} pts</b> at the ${esc(RACES[best].name)}. Chequered flags mark Grand Prix wins.</p>`;
  }else{
    bars=`<p class="note dr-h">A round-by-round breakdown is available for the current top 10.</p>`;
  }
  const drawer=$("#drawer");drawer.style.setProperty("--team",tc(d.team));
  $("#drBody").innerHTML=`
    <div class="dr-top"><div class="bignum">${d.no}</div>${helmet(d.team,d.no,64)}
      <div class="first">${esc(d.first)}</div><h3>${esc(d.last)}</h3>
      <div class="meta">${FLAG(NAT_FLAG[d.nat],20)} ${d.nat} · ${esc(d.team)} · #${d.no}</div></div>
    <div class="dr-stats">
      <div class="stat"><div class="label">Pos</div><div class="v">P${i+1}</div></div>
      <div class="stat"><div class="label">Points</div><div class="v">${d.pts}</div></div>
      <div class="stat"><div class="label">GP wins</div><div class="v">${wins[code]||0}</div></div>
      <div class="stat"><div class="label">Sprint wins</div><div class="v">${Object.values(SPRINT_WIN).filter(x=>x[0]===code).length}</div></div>
    </div>
    ${bars}
    ${teammate?`<div class="label dr-h">Teammate battle</div>
      <div class="al" style="--team:${tc(d.team)}"><span class="c">${d.code}</span><div class="rng"><div class="now" style="width:${d.pts/Math.max(d.pts,teammate.pts,1)*100}%"></div></div><span class="mono">${d.pts}</span></div>
      <div class="al" style="--team:${tc(d.team)};margin-top:6px;opacity:.7"><span class="c">${teammate.code}</span><div class="rng"><div class="now" style="width:${teammate.pts/Math.max(d.pts,teammate.pts,1)*100}%"></div></div><span class="mono">${teammate.pts}</span></div>`:""}
    <p class="note" style="margin-top:18px">${i===0?"Leads the championship.":`${DRIVERS[0].pts-d.pts} points behind the leader. ${d.pts+(TOTAL-COMPLETED)*25>=DRIVERS[0].pts?"Still mathematically in the title fight.":"Out of the title fight on points."}`}</p>`;
  drawer.classList.add("open");drawer.inert=false;$("#scrim").classList.add("open");
  $("#drClose").focus();
}

/* session results from the next-race card */
const fmtRaceTime=s=>{if(s==null)return "";const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=(s%60).toFixed(3).padStart(6,"0");return h?`${h}:${String(m).padStart(2,"0")}:${x}`:`${m}:${x}`};
async function openSessionResults(sk,from){
  lastFocus=from||null;
  const drawer=$("#drawer");$("#drBody").innerHTML='<p class="note" style="margin-top:40px">Loading results…</p>';
  drawer.classList.add("open");drawer.inert=false;drawer.setAttribute("aria-label","Session results");$("#scrim").classList.add("open");$("#drClose").focus();
  let d;try{await rcLoadIndex();d=await rcLoad(sk)}catch(e){$("#drBody").innerHTML='<p class="note" style="margin-top:40px">These results couldn\'t load. Check your connection and try again.</p>';return}
  const meta=(RCX.idx||[]).find(x=>x.sk==sk)||{};const R=meta.round||{};
  const isQ=/Qualifying/.test(d.type),isRace=!d.timed,sq=d.type==="Sprint Qualifying"?"SQ":"Q";
  const lead=d.result[0]&&d.dm[d.result[0][1]];drawer.style.setProperty("--team",lead?lead.col:"var(--red)");
  const rows=d.result.filter(r=>d.dm[r[1]]).map((r,i)=>{
    const x=d.dm[r[1]];const pos=r[0]??"–";let cells="";
    if(isQ){const q=Array.isArray(r[6])?r[6]:[];cells=[0,1,2].map(k=>`<td class="${q[k]!=null?"t":"m"}">${q[k]!=null?fmtLap(q[k]):"—"}</td>`).join("")}
    else if(d.timed){cells=`<td class="t">${r[6]!=null?fmtLap(r[6]):"—"}</td><td class="m">${i&&typeof r[3]==="number"?"+"+r[3].toFixed(3):""}</td>`}
    else{const g=r[4]?r[4]:i===0?fmtRaceTime(r[6]):typeof r[3]==="number"?"+"+r[3].toFixed(3):(r[3]||"");cells=`<td class="${i===0?"t":""}">${esc(String(g))}</td><td class="m">${r[5]||""}</td>`}
    const ko=isQ&&r[0]>(d.drivers.length>20?16:15)?" ko":"";
    return `<tr class="${i===0?"top":""}${ko}" style="--team:${x.col}"><td class="p">${pos}</td><td class="dv"><b>${x.c}</b><span>${esc(x.l)}</span></td>${cells}<td class="m">${r[2]??""}</td></tr>`}).join("");
  const head=isQ?`<th>${sq}1</th><th>${sq}2</th><th>${sq}3</th>`:d.timed?"<th>Best lap</th><th>Gap</th>":"<th>Time / gap</th><th>Pts</th>";
  const nm=R.rd?(LONG_NAMES[R.rd]||R.name).replace(/ GP$/," Grand Prix"):d.loc;
  $("#drBody").innerHTML=`<div class="sr-head"><span class="sr-kind">${esc(d.type)}</span><h3>${R.short?FLAG(GP_FLAG[R.short],30):""}<span>${esc(nm)}</span></h3>
    <span class="note">${R.circuit?esc(R.circuit)+" · ":""}${new Date(d.date).toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})}${lead&&!d.note?` · ${isRace?"Winner":"Fastest"}: <b style="color:var(--fg)">${esc(lead.f)} ${esc(lead.l)}</b>`:""}</span></div>
    ${d.note?`<p class="note" style="margin:10px 0">${esc(d.note)}</p>`:""}
    <div class="sr-scroll"><table class="sr-tab"><thead><tr><th>Pos</th><th>Driver</th>${head}<th>Laps</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="sr-act"><a href="/race-centre" class="btn primary" data-replay="${sk}">Watch the replay</a>${R.rd?hlLink(R.rd,d.type,"hl-btn","Highlights"):""}<span class="note">${d.note?"Laps run, from F1 timing via OpenF1.":"Official classification from F1 timing via OpenF1."}</span></div>`;
}
document.addEventListener("click",e=>{const b=e.target.closest("#sessions [data-sess]");if(!b)return;openSessionResults(+b.dataset.sess,b)});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches("#sessions [data-sess]")){e.preventDefault();openSessionResults(+e.target.dataset.sess,e.target)}});
document.addEventListener("click",e=>{if(e.target.closest("#drBody [data-replay]"))closeDriver()});
function closeDriver(){$("#drawer").classList.remove("open");$("#drawer").inert=true;$("#scrim").classList.remove("open");if(lastFocus)lastFocus.focus()}
$("#drClose").onclick=closeDriver;$("#scrim").onclick=closeDriver;
addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#drawer").classList.contains("open"))closeDriver()});

/* ================= REPLAY ================= */
const TOP=DRIVERS.slice(0,10).map(d=>d.code).filter(c=>PER_RACE[c]);
const CUM={};TOP.forEach(c=>{let s=0;CUM[c]=[0,...PER_RACE[c].map(p=>s+=p)]});
const area=$("#raceArea");const rowEls={};
TOP.forEach(c=>{const d=byCode[c];const r=el("div",{className:"rr",style:`--team:${tc(d.team)}`});
  r.innerHTML=`<span class="c">${c}</span><div class="track"><div class="fill"></div><span class="val mono"></span></div>`;area.appendChild(r);rowEls[c]=r});
$("#rpTicks").innerHTML=["",...RACES.slice(0,COMPLETED).map(r=>r.short)].map(s=>`<span>${s}</span>`).join("");$("#rpTicks").style.gridTemplateColumns=`repeat(${COMPLETED+1},minmax(0,1fr))`;
{const rr=$("#rpRange");rr.max=COMPLETED;rr.value=COMPLETED;$("#rpLast").textContent="R"+COMPLETED;}
$("#stAfter").textContent=`After round ${COMPLETED} of ${TOTAL}`;
$("#dataStamp").textContent=`Standings and results through Round ${COMPLETED}, ${RACES[COMPLETED-1].name}. Sources: OpenF1, formula1.com.`;
let rd=COMPLETED,playing=false,playT=null;
function drawReplay(){
  const order=[...TOP].sort((a,b)=>CUM[b][rd]-CUM[a][rd]||DRIVERS.indexOf(byCode[a])-DRIVERS.indexOf(byCode[b]));
  const max=Math.max(25,...TOP.map(c=>CUM[c][rd]));const cap=area.clientWidth&&area.clientWidth<560?58:80;
  const race=rd>0?RACES[rd-1]:null;
  order.forEach((c,i)=>{const r=rowEls[c];r.style.transform=`translateY(${i*38}px)`;
    const v=CUM[c][rd];const w=v/max*cap;
    r.querySelector(".fill").style.width=w+"%";const val=r.querySelector(".val");val.style.left=w+"%";
    const gained=rd>0?PER_RACE[c][rd-1]:0;
    val.innerHTML=`${v}${rd>0?` <span style="color:var(--muted);font-weight:500">+${gained}</span>`:""}${race&&race.win===c?'<span class="won"><i class="chq"></i>WIN</span>':""}`;
  });
  $("#rpRound").innerHTML=race?`<small>Round ${rd} · ${race.dates}${race.sprint?" · Sprint":""}</small>${esc(race.name)}`:`<small>Start of season</small>Melbourne awaits`;
  $("#rpRange").value=rd;
}
function step(n){rd=Math.min(COMPLETED,Math.max(0,rd+n));drawReplay()}
function play(){
  if(playing){stop();return}
  if(rd>=COMPLETED)rd=0;playing=true;$("#rpPlay").textContent="Pause";drawReplay();
  playT=setInterval(()=>{if(rd>=COMPLETED){stop();return}step(1)},reduce?400:1100);
}
function stop(){playing=false;clearInterval(playT);$("#rpPlay").textContent=rd>=COMPLETED?"Replay":"Play"}
$("#rpPlay").onclick=()=>{if(!playing)pwTrack("replay/season");play()};$("#rpBack").onclick=()=>{stop();step(-1)};$("#rpFwd").onclick=()=>{stop();step(1)};
$("#rpRange").oninput=e=>{stop();rd=+e.target.value;drawReplay()};

/* line chart */
const shown=new Set(TOP.slice(0,6));
function drawLine(){
  const svg=$("#lc");const W=900,H=360,ml=44,mr=58,mt=14,mb=34;const iw=W-ml-mr,ih=H-mt-mb;
  const ymax=400;const x=i=>ml+i/COMPLETED*iw;const y=v=>mt+ih-v/ymax*ih;
  let g="";
  for(let v=0;v<=ymax;v+=100){g+=`<line x1="${ml}" x2="${W-mr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${ml-8}" y="${y(v)+4}" fill="var(--muted)" font-size="11" text-anchor="end" font-family="JetBrains Mono,monospace">${v}</text>`}
  RACES.slice(0,COMPLETED).forEach((r,i)=>{g+=`<text x="${x(i+1)}" y="${H-12}" fill="var(--muted)" font-size="9.5" text-anchor="middle" font-family="JetBrains Mono,monospace">${r.short}</text>`});
  const labels=[];
  TOP.forEach(c=>{if(!shown.has(c))return;const col=tc(byCode[c].team);const dash=TOP.find(t=>byCode[t].team===byCode[c].team)!==c?' stroke-dasharray="5 4"':"";
    const pts=CUM[c].map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    g+=`<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2.4"${dash} stroke-linejoin="round" class="ln"/>`;
    g+=`<circle cx="${x(COMPLETED)}" cy="${y(CUM[c][COMPLETED])}" r="4" fill="${col}"/>`;
    labels.push({c,y:y(CUM[c][COMPLETED]),col});
  });
  // de-overlap end labels
  labels.sort((a,b)=>a.y-b.y);for(let i=1;i<labels.length;i++){if(labels[i].y-labels[i-1].y<13)labels[i].y=labels[i-1].y+13}
  labels.forEach(l=>{g+=`<text x="${x(COMPLETED)+9}" y="${l.y+4}" fill="${l.col}" font-size="12" font-weight="700" font-family="Saira Condensed,sans-serif">${l.c}</text>`});
  g+=`<line id="lcX" x1="0" x2="0" y1="${mt}" y2="${mt+ih}" stroke="var(--muted)" stroke-dasharray="3 3" opacity="0"/>`;
  g+=`<rect x="${ml}" y="${mt}" width="${iw}" height="${ih}" fill="transparent" id="lcHit"/>`;
  svg.innerHTML=g;
  if(!reduce)svg.querySelectorAll(".ln").forEach(p=>{const L=p.getTotalLength?p.getTotalLength():1000;if(p.getAttribute("stroke-dasharray"))return;p.style.strokeDasharray=L;p.style.strokeDashoffset=L;p.getBoundingClientRect();p.style.transition="stroke-dashoffset 1.4s cubic-bezier(.3,.7,.2,1)";p.style.strokeDashoffset=0});
  const hit=$("#lcHit");
  const move=ev=>{const r=svg.getBoundingClientRect();const px=(ev.clientX-r.left)/r.width*W;let i=Math.round((px-ml)/iw*COMPLETED);i=Math.max(0,Math.min(COMPLETED,i));
    const line=$("#lcX");line.setAttribute("x1",x(i));line.setAttribute("x2",x(i));line.setAttribute("opacity","1");
    const vals=[...shown].sort((a,b)=>CUM[b][i]-CUM[a][i]).map(c=>`${c} ${CUM[c][i]}`).join("  ·  ");
    $("#lcTip").textContent=(i===0?"Start":`R${i} ${RACES[i-1].short}`)+"   "+vals};
  hit.addEventListener("pointermove",move);hit.addEventListener("pointerdown",move);
  hit.addEventListener("pointerleave",()=>{$("#lcX").setAttribute("opacity","0")});
}
function drawLegend(){
  const lg=$("#lcLegend");lg.innerHTML="";
  TOP.forEach(c=>{const b=el("button",{type:"button",style:`--team:${tc(byCode[c].team)}`});b.setAttribute("aria-pressed",shown.has(c));b.innerHTML=`<i></i>${c}`;
    b.onclick=()=>{shown.has(c)?shown.delete(c):shown.add(c);b.setAttribute("aria-pressed",shown.has(c));drawLine()};lg.appendChild(b)});
}

/* ================= CALENDAR ================= */
let calFilter="all";
let calRd=null;
function renderCalendar(animate){
  /* Schedule: three calm columns. Races still to come first (in order), then results, latest first.
     Each card: round, dates and status on one line; the Grand Prix; then either the winner (with the sprint
     winner, fastest lap and lap record underneath) or the countdown; and one replay button with the other
     sessions as small links. */
  const now=new Date();const nr=nextRound(now);const box=$("#cal");box.innerHTML="";let i=0;
  const up=RACES.filter(r=>r.rd>COMPLETED),past=RACES.filter(r=>r.rd<=COMPLETED).reverse();
  const order=[];
  if(calFilter!=="done"&&up.length)order.push(["Still to come",up.length+(up.length===1?" race":" races")],...up);
  if(calFilter!=="up"&&past.length)order.push(["Results",`${past.length} rounds · latest first`],...past);
  order.forEach(r=>{
    if(Array.isArray(r)){box.appendChild(el("h3",{className:"sc-month",innerHTML:`${esc(r[0])} <small>${esc(r[1])}</small>`}));return}
    const done=r.rd<=COMPLETED;const pendingResult=!done&&now>r.race;
    const isNext=nr&&nr.rd===r.rd;
    const c=el("article",{className:"sc"+(done?" sc-done":isNext?" sc-next":" sc-up"),style:(done?`--team:${tc(r.winTeam)};`:"")+(animate?`animation-delay:${(i++%12)*30}ms`:"animation:none")});
    const days=Math.ceil((r.race-now)/864e5);
    const state=done?'<span class="sc-state ok">Result</span>':isNext?'<span class="sc-state nx">Next</span>':pendingResult?'<span class="sc-state">Finished</span>':`<span class="sc-state">${days} days</span>`;
    const L=LAP_RECORD[r.rd];
    const rec=L?`<div title="Fastest lap ever set in a Grand Prix at this circuit"><dt>Lap record${L[3]===2026?' <em>new</em>':""}</dt><dd><b class="mono">${L[0]}</b> ${esc(L[1].split(" ").slice(-1)[0])} ’${String(L[3]).slice(2)}</dd></div>`:"";
    let mid="";
    if(done){
      const w=byCode[r.win];const sp=SPRINT_WIN[r.rd];const s=sp&&byCode[sp[0]];
      mid=`<div class="sc-win">${helmet(r.winTeam,w.no,46)}<div class="sc-who"><span class="sc-lab">${r.sprint?"Grand Prix winner":"Winner"}</span><div><b>${w.code}</b> ${FLAG(NAT_FLAG[w.nat],15)} <span>${esc(w.first)} ${esc(w.last)}</span></div><div class="sc-sm">${esc(TEAMS[r.winTeam].short)} · <span class="mono">${r.time}</span></div></div></div>`+
        (s?`<div class="sc-spr" style="--t2:${tc(sp[1])}"><span class="sc-lab">Sprint winner</span><b>${s.code}</b> <span>${esc(s.last)} · ${esc(TEAMS[sp[1]].short)}</span></div>`:"")+
        `<dl class="sc-stats">${r.fl?`<div><dt>Fastest lap</dt><dd><b class="mono">${fmtLapRec(r.fl)}</b> ${esc(r.flBy||"")}</dd></div>`:""}${rec}</dl>`;
    }else if(pendingResult){
      mid=`<p class="sc-wait">Race finished. The result appears with the next data update.</p><dl class="sc-stats">${rec}</dl>`;
    }else{
      mid=`<div class="sc-cd"><b>${days<=1?"Race day":days}</b>${days<=1?"":` day${days===1?"":"s"} to go`}<div class="sc-sm">Lights out ${fmtDay.format(r.race)}, ${fmtTime.format(r.race)}</div></div><dl class="sc-stats">${rec}</dl>`;
    }
    const sl=sessionsFor(r.rd);
    const main=sl.find(x=>x.type==="Race")||sl.find(x=>x.type==="Sprint");
    const rest=sl.filter(x=>x!==main);
    const hb=hlBest(r.rd);
    const hlb=hb?hlLink(r.rd,hb,"hl-btn sm",hb==="Race"?"Race highlights":(HL_SHORT[hb]||hb)+" highlights"):"";
    const rp=sl.length||hb?`<div class="sc-rp">${hlb}${main?`<a href="/race-centre" class="sc-play" data-replay="${main.sk}">${main.type==="Race"?"Race replay":"Sprint replay"}</a>`:""}${rest.length?`<span class="sc-more">${main?"":"Replays: "}${rest.map(x=>`<a href="/race-centre" data-replay="${x.sk}" title="${esc(x.type)} replay">${esc(SESSION_CODE[x.type]||x.type)}</a>`).join("")}</span>`:""}</div>`:"";
    if(main){c.dataset.replay=main.sk;c.tabIndex=0;c.setAttribute("role","link");c.setAttribute("aria-label",`${r.name}: open the replay`);c.classList.add("has-replay")}
    c.innerHTML=`<div class="sc-top"><span class="sc-rd">R${String(r.rd).padStart(2,"0")}</span><span class="sc-date">${r.dates}</span>${r.sprint?'<span class="sc-tag">Sprint</span>':""}${state}</div>
      <h4>${FLAG(GP_FLAG[r.short],24)}<span>${esc(r.name)}</span></h4><div class="sc-cir">${esc(r.circuit)} · ${esc(r.place)}</div>${mid}${rp}`;
    box.appendChild(c);
  });
}
$("#calSeg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;calFilter=b.dataset.f;$("#calSeg").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderCalendar(true)});

/* ================= TITLE FIGHT ================= */
function renderTitleDecided(){
  const L=DRIVERS[0];const cr=clinchRound();const box=$("#tfH").closest(".box");
  box.innerHTML=`<div class="ch-card" style="--team:${tc(L.team)}">${TROPHY_SVG}<div class="label">${YEAR_NOW} World Champion</div><h3>${esc(L.first)} ${esc(L.last)}</h3>
    <p>${esc(L.team)} · ${L.pts} points · ${wins[L.code]||0} Grand Prix wins${cr?` · clinched at the ${esc((LONG_NAMES[cr]||RACES[cr-1].name).replace(/ GP$/," Grand Prix"))}, round ${cr} of ${TOTAL}`:""}.</p>
    <p class="note">The youngest world champion in Formula 1 history, at 20. ${TOTAL-COMPLETED} races remain in the fight for second place.</p>
    <button type="button" class="btn primary" data-champions>Every world champion since 1950</button></div><span id="tfH" hidden></span>`;
}
function renderAlive(){
  const left=TOTAL-COMPLETED;const L=DRIVERS[0].pts;const top=DRIVERS.slice(0,7);const scale=Math.max(...top.map(d=>d.pts+left*25));
  $("#aliveNote").textContent=champDecided()?`${DRIVERS[0].last} can no longer be caught: no one can reach his ${L} points with ${left*25} still available. Striped bars show each driver's best possible total.`:`${left} races left, so ${left*25} points are still available. Striped bars show each driver's best possible total. The red line is ${DRIVERS[0].last}'s current score.`;
  $("#alive").innerHTML=top.map((d,i)=>{const max=d.pts+left*25;const ok=i===0||max>=L;
    return `<div class="al" style="--team:${tc(d.team)}"><span class="c">${d.code}</span>
      <div class="rng"><div class="pot" style="left:0;width:${max/scale*100}%"></div><div class="now" style="width:${d.pts/scale*100}%"></div><div class="line" style="left:${L/scale*100}%"></div></div>
      <span class="st ${ok?"in":"out"}">${i===0?"Leader":ok?"Alive · max "+max:"Out · max "+max}</span></div>`}).join("");
}
const PICK=DRIVERS.slice(0,3).map(d=>d.code);const picks=Object.fromEntries(PICK.map((c,i)=>[c,i+1]));
function renderPicks(){
  const box=$("#picks");box.innerHTML="";
  PICK.forEach(c=>{const d=byCode[c];const row=el("div",{className:"pick",style:`--team:${tc(d.team)}`});
    const opts=[...Array(10)].map((_,k)=>`<option value="${k+1}"${picks[c]===k+1?" selected":""}>P${k+1} · ${POINTS[k]}</option>`).join("")+`<option value="11"${picks[c]===11?" selected":""}>No points</option>`;
    row.innerHTML=`<span class="stripe"></span><label for="pick-${c}">${d.code}<small>${esc(d.first)} ${esc(d.last)} · ${d.pts} pts</small></label><select id="pick-${c}">${opts}</select>`;
    row.querySelector("select").onchange=e=>{picks[c]=+e.target.value;evalScenario(true)};box.appendChild(row)});
}
function evalScenario(fx){
  const used=PICK.filter(c=>picks[c]<=10).map(c=>picks[c]);
  const v=$("#verdict");
  if(new Set(used).size!==used.length){v.className="verdict err";v.innerHTML=`<div class="vh">Same position twice</div><p>Two drivers can't finish in the same place. Change one of the picks.</p>`;$("#afterTable").innerHTML="";return}
  const t=baseTable();const w={...wins};
  PICK.forEach(c=>{t[c]+=POINTS[picks[c]-1]||0;if(picks[c]===1)w[c]=(w[c]||0)+1});
  const left=TOTAL-COMPLETED-1;const order=Object.keys(t).sort((a,b)=>t[b]-t[a]||(w[b]||0)-(w[a]||0));const lead=order[0];
  const champ=isClinched(t,lead,left,w);
  const ld=byCode[lead];const second=order[1];
  if(champ){v.className="verdict champ";v.innerHTML=`<div class="vh">${esc(ld.last)} is world champion</div><p>${t[lead]} points with ${left*25} left to play. ${esc(byCode[second].last)} can reach ${t[second]+left*25} at most${t[second]+left*25===t[lead]?", and would lose the tie on wins":""}. First title for ${esc(ld.first)} ${esc(ld.last)}.</p>`;if(fx)flagFall()}
  else{v.className="verdict";const gap=t[lead]-t[second];const nx=RACES[COMPLETED+1];v.innerHTML=`<div class="vh">${nx?"The fight goes to "+esc(nx.place):"Decided at the finale"}</div><p>${esc(ld.last)} leads ${esc(byCode[second].last)} by ${gap} with ${left*25} points left. He needs a lead of ${left*25} or more to settle it.</p>`}
  $("#afterTable").innerHTML=`<tr><th>Pos</th><th>Driver</th><th style="text-align:right">Pts</th><th style="text-align:right">Max possible</th></tr>`+
    order.slice(0,5).map((c,i)=>`<tr><td class="mono">P${i+1}</td><td><span style="display:inline-block;width:4px;height:12px;background:${tc(byCode[c].team)};margin-right:6px;vertical-align:-1px"></span>${esc(byCode[c].first)} ${esc(byCode[c].last)}</td><td class="mono">${t[c]}</td><td class="mono">${t[c]+left*25}</td></tr>`).join("");
}
function flagFall(){
  if(reduce)return;const f=el("div",{className:"flagfall"});document.body.appendChild(f);
  for(let i=0;i<46;i++){const s=el("i",{style:`left:${Math.random()*100}%;animation-duration:${1.6+Math.random()*1.8}s;animation-delay:${Math.random()*.6}s;--rot:${(Math.random()*720-360)|0}deg;transform:scale(${.6+Math.random()*.9})`});f.appendChild(s)}
  setTimeout(()=>f.remove(),4200);
}

/* ================= RACE TRAVEL ================= */
// 1 USD in each currency, late October 2026 (x-rates.com; EUR cross-checked against poundsterlinglive 27 Oct close 1.1170)
const FX={USD:1,EUR:0.8953,GBP:0.7477,BRL:5.419,CNY:6.662,AUD:1.4207,CAD:1.3969,MXN:18.81,INR:95.17};
const HOMES=[
 {cc:"it",name:"Italy",cur:"EUR",loc:"it-IT",hub:"Rome",ll:[41.80,12.25]},
 {cc:"gb",name:"United Kingdom",cur:"GBP",loc:"en-GB",hub:"London",ll:[51.47,-0.45]},
 {cc:"de",name:"Germany",cur:"EUR",loc:"de-DE",hub:"Frankfurt",ll:[50.03,8.57]},
 {cc:"us",name:"United States",cur:"USD",loc:"en-US",hub:"New York",ll:[40.64,-73.78]},
 {cc:"br",name:"Brazil",cur:"BRL",loc:"pt-BR",hub:"São Paulo",ll:[-23.43,-46.47]},
 {cc:"cn",name:"China",cur:"CNY",loc:"zh-CN",hub:"Shanghai",ll:[31.14,121.80]},
 {cc:"au",name:"Australia",cur:"AUD",loc:"en-AU",hub:"Sydney",ll:[-33.94,151.18]},
 {cc:"fr",name:"France",cur:"EUR",loc:"fr-FR",hub:"Paris",ll:[49.01,2.55]},
 {cc:"ca",name:"Canada",cur:"CAD",loc:"en-CA",hub:"Toronto",ll:[43.68,-79.63]},
 {cc:"mx",name:"Mexico",cur:"MXN",loc:"es-MX",hub:"Mexico City",ll:[19.44,-99.07]},
 {cc:"in",name:"India",cur:"INR",loc:"en-IN",hub:"Delhi",ll:[28.56,77.10]}
];
// Official 3-day prices in USD (GP Destinations, May 2026 rates). ga:null = no general admission sold.
// idx = local cost level for hotels and daily spend (1 low – 4 extreme)
const VENUES=[
 {k:"AUS",gp:"Australian GP",city:"Melbourne",mon:"April",d27:"2–4 Apr",rd27:3,ll:[-37.85,144.97],ga:258,cheap:377,main:549,idx:3,days4:1,
  pick:"Turn 1–2 stands see the start and the heavy braking into the first corner. General admission lets you roam the lakeside.",
  go:"Trams run from the city centre to the park gates.",tip:"Four days of support races and air displays make Thursday great value."},
 {k:"CHN",gp:"Chinese GP",city:"Shanghai",mon:"April",d27:"16–18 Apr",rd27:5,ll:[31.34,121.22],ga:68,cheap:226,main:367,idx:1,
  pick:"Stands at the Turn 14 hairpin, at the end of the 1.2 km back straight. It is the circuit's best overtaking spot.",
  go:"Metro Line 11 runs to Shanghai Circuit station.",tip:"The cheapest race to attend. Stay near Line 11 to skip traffic."},
 {k:"JPN",gp:"Japanese GP",city:"Suzuka",mon:"April",d27:"9–11 Apr",rd27:4,ll:[34.84,136.54],ga:122,cheap:140,main:639,idx:2,
  pick:"S-Curves stands give a view of the cars flowing through the esses, one of F1's great sights.",
  go:"Kintetsu train to Shiroko, then a shuttle bus. Most fans stay in Nagoya.",tip:"Japanese fans bring incredible costumes and banners. Pack for spring rain."},
 {k:"MIA",gp:"Miami GP",city:"Miami",mon:"May",d27:"30 Apr–2 May",rd27:6,ll:[25.96,-80.24],ga:650,cheap:670,main:1175,idx:3,
  pick:"Turn 1 stands for the start, or the Marina zone if you want the party.",
  go:"Official shuttles and rideshare lots. Driving in is slow.",tip:"Hot and humid. Plan for sun, water and shade."},
 {k:"CAN",gp:"Canadian GP",city:"Montréal",mon:"May",d27:"21–23 May",rd27:7,ll:[45.50,-73.52],ga:299,cheap:319,main:777,idx:3,
  pick:"Hairpin stands at Turn 10 put you close to late braking and overtakes.",
  go:"Metro Yellow Line to Jean-Drapeau. There is no public parking on the island.",tip:"Downtown turns into a street festival on race weekend."},
 {k:"MON",gp:"Monaco GP",city:"Monte Carlo",mon:"June",d27:"4–6 Jun",rd27:8,ll:[43.73,7.42],ga:293,cheap:1080,main:1289,idx:4,
  pick:"Grandstand K on the harbour faces the yachts and the Tabac corner.",
  go:"Trains from Nice take about 25 minutes. Staying in Nice saves a lot.",tip:"General admission is the Rocher hillside. Arrive very early for a spot."},
 {k:"AUT",gp:"Austrian GP",city:"Spielberg",mon:"July",d27:"9–11 Jul",rd27:11,ll:[47.22,14.76],ga:184,cheap:321,main:796,idx:2,
  pick:"Stands at the Turn 3 hairpin, a classic overtaking spot. The hillsides show most of the lap.",
  go:"Shuttle buses from nearby stations. Many fans camp.",tip:"Mountain weather changes fast. Bring a rain layer."},
 {k:"GBR",gp:"British GP",city:"Silverstone",mon:"July",d27:"2–4 Jul",rd27:10,ll:[52.07,-1.02],ga:431,cheap:618,main:959,idx:3,
  pick:"Club corner stands sit near the finish line and podium. Luffield is good for overtakes.",
  go:"Shuttle buses from Milton Keynes and Northampton stations. Sunday roads jam.",tip:"Expect four seasons in a day. Bring layers and waterproofs."},
 {k:"BEL",gp:"Belgian GP",city:"Spa-Francorchamps",mon:"July",d27:"23–25 Jul",rd27:12,ll:[50.44,5.97],ga:240,cheap:368,main:731,idx:2,
  pick:"Stands around Eau Rouge and Raidillon, where the cars climb the hill flat out.",
  go:"Park-and-ride shuttles. Many fans stay in Liège or camp.",tip:"Rain and mud are likely. Waterproof shoes are essential."},
 {k:"HUN",gp:"Hungarian GP",city:"Budapest",mon:"July",d27:"30 Jul–1 Aug",rd27:13,ll:[47.58,19.25],ga:187,cheap:234,main:737,idx:1,
  pick:"Turn 1 stands at the end of the main straight. General admission hills give wide views.",
  go:"Shuttle buses run from central Budapest.",tip:"July heat is intense. Budapest makes a great city break."},
 {k:"ITA",gp:"Italian GP",city:"Monza",mon:"September",d27:"3–5 Sep",rd27:14,ll:[45.62,9.28],ga:140,cheap:246,main:800,idx:2,
  pick:"Turn 1 stands for the start, or the Parabolica for the final corner.",
  go:"Train from Milano Centrale to Monza, then walk or shuttle.",tip:"After the race, fans flood the track to stand under the podium."},
 {k:"ESP",gp:"Spanish GP",city:"Madrid",mon:"September",d27:"10–12 Sep",rd27:15,ll:[40.46,-3.62],ga:325,cheap:518,main:1360,idx:2,
  pick:"Stands at La Monumental, the circuit's banked corner.",
  go:"Metro to IFEMA. The circuit is close to Madrid's airport.",tip:"A new venue for 2026. Madrid's evenings are made for late dinners."},
 {k:"AZE",gp:"Azerbaijan GP",city:"Baku",mon:"September",d27:"24–26 Sep",rd27:16,ll:[40.37,49.85],ga:140,cheap:380,main:1150,idx:1,
  pick:"Main-straight stands see top speeds and the Turn 1 lunge.",
  go:"Walk or take the metro. The track runs through the city centre.",tip:"The castle section beneath the old city walls is unforgettable."},
 {k:"BHR",gp:"Bahrain GP",city:"Sakhir",mon:"March",d27:"12–14 Mar",rd27:1,ll:[26.03,50.51],ga:null,cheap:186,main:517,idx:2,
  pick:"Turn 1 stands for the start and the first big braking zone.",
  go:"Shuttle buses from Manama.",tip:"A desert night race, cool after sunset."},
 {k:"SAU",gp:"Saudi Arabian GP",city:"Jeddah",mon:"March",d27:"19–21 Mar",rd27:2,ll:[21.63,39.10],ga:140,cheap:270,main:778,idx:2,
  pick:"Main grandstand on the seafront section.",
  go:"Taxi or rideshare. Plan your exit after the race.",tip:"Very fast street circuit under lights, on the Red Sea shore."},
 {k:"SGP",gp:"Singapore GP",city:"Singapore",mon:"October",d27:"8–10 Oct",rd27:18,ll:[1.29,103.86],ga:422,cheap:473,main:1384,idx:3,
  pick:"Bay grandstand for the Marina Bay skyline at night.",
  go:"MRT stations sit right by the gates.",tip:"Sessions run late into the night, with concerts inside the circuit."},
 {k:"USA",gp:"United States GP",city:"Austin",mon:"October",d27:"22–24 Oct",rd27:19,ll:[30.13,-97.64],ga:355,cheap:662,main:1310,idx:3,
  pick:"The Turn 1 grandstand at the top of the steep climb after the start.",
  go:"Shuttles from downtown Austin.",tip:"A big concert line-up runs alongside the racing."},
 {k:"MEX",gp:"Mexico City GP",city:"Mexico City",mon:"October",d27:"29–31 Oct",rd27:20,ll:[19.40,-99.09],ga:215,cheap:389,main:1678,idx:2,
  pick:"The Foro Sol stadium section. It has the loudest crowd in F1, and the podium is there.",
  go:"Metro Line 9 to Ciudad Deportiva.",tip:"The circuit sits at 2,200 m. Take it easy and stay hydrated."},
 {k:"BRA",gp:"São Paulo GP",city:"São Paulo",mon:"November",d27:"5–7 Nov",rd27:21,ll:[-23.70,-46.70],ga:null,cheap:182,main:636,idx:2,
  pick:"Stands at the Senna S, the first corner after the start.",
  go:"CPTM train Line 9 to Autódromo station.",tip:"Afternoon rain is common, and the fans are passionate."},
 {k:"LVG",gp:"Las Vegas GP",city:"Las Vegas",mon:"November",d27:"18–20 Nov",rd27:22,ll:[36.11,-115.17],ga:492,cheap:925,main:2051,idx:3,
  pick:"Zones along the Strip straight, where cars pass the hotels flat out.",
  go:"Walk or take the monorail from Strip hotels.",tip:"A November night race gets cold. Bring a warm jacket."},
 {k:"QAT",gp:"Qatar GP",city:"Lusail",mon:"December",d27:"3–5 Dec",rd27:23,ll:[25.49,51.45],ga:165,cheap:275,main:549,idx:2,
  pick:"Main grandstand opposite the pits, or general admission on Lusail Hill.",
  go:"Doha Metro, then circuit shuttles.",tip:"A night race with warm, comfortable evenings."},
 {k:"ABU",gp:"Abu Dhabi GP",city:"Yas Marina",mon:"December",d27:"10–12 Dec",rd27:24,ll:[24.47,54.60],ga:461,cheap:516,main:951,idx:3,
  pick:"Stands at the hairpin after the first long straight, the main overtaking spot.",
  go:"Shuttle buses from Abu Dhabi and Dubai.",tip:"The season finale races from sunset into the night, with big concerts after."}
];
const HOTEL_MID=[0,120,190,300,550], DAILY=[0,45,65,90,130];
const HOTEL_MULT={budget:.55,mid:1,premium:2.2};
const TIER_LABEL={ga:"General admission",cheap:"Cheapest grandstand",main:"Main grandstand"};

function km([a,b],[c,d]){const R=6371,r=Math.PI/180;const x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
function flightUSD(home,v){const d=km(home.ll,v.ll);if(d<500)return 120;if(d<3000)return Math.round(60+0.11*d);return Math.round(300+0.065*d)}

let home=HOMES[3];
(function pickDefaultHome(){
  try{const saved=localStorage.getItem("pw-home");const h=HOMES.find(x=>x.cc===saved);if(h){home=h;return}}catch(e){}
  const tzMap={"Europe/Rome":"it","Europe/London":"gb","Europe/Berlin":"de","America/Sao_Paulo":"br","Asia/Shanghai":"cn","Australia/Sydney":"au","Australia/Melbourne":"au","Europe/Paris":"fr","America/Toronto":"ca","America/Vancouver":"ca","America/Mexico_City":"mx","Asia/Kolkata":"in","Asia/Calcutta":"in"};
  const cc=tzMap[tz]||(tz.startsWith("America/")?"us":null);const h=HOMES.find(x=>x.cc===cc);if(h)home=h;
})();
function money(usd,opts={}){
  const v=usd*FX[home.cur];const step=v>=10000?50:v>=1000?10:v>=100?5:1;const r=Math.round(v/step)*step;
  try{return new Intl.NumberFormat(home.loc,{style:"currency",currency:home.cur,maximumFractionDigits:0,...opts}).format(r)}catch(e){return home.cur+" "+r.toLocaleString()}
}
const vFlag=v=>FLAG(GP_FLAG[v.k],22);

let tier="cheap";
const plan={v:"ITA",tier:"cheap",people:2,nights:3,hotel:"mid",merch:80,flightOverride:null};
try{const s=JSON.parse(localStorage.getItem("pw-plan")||"null");if(s&&VENUES.find(v=>v.k===s.v))Object.assign(plan,s,{flightOverride:null})}catch(e){}
function savePlan(){try{localStorage.setItem("pw-plan",JSON.stringify({...plan,flightOverride:null}))}catch(e){}}

function ticketUSD(v,t){if(t==="ga")return v.ga??v.cheap;return v[t]}
function tripCost(v,p){
  const people=p.people;const rooms=Math.ceil(people/2);
  const tickets=ticketUSD(v,p.tier)*people;
  const flights=(p.flightOverride!=null?p.flightOverride/FX[home.cur]:flightUSD(home,v))*people;
  const hotel=HOTEL_MID[v.idx]*HOTEL_MULT[p.hotel]*p.nights*rooms;
  const daily=DAILY[v.idx]*(p.nights+1)*people;
  const merch=p.merch*people;
  return {tickets,flights,hotel,daily,merch,total:tickets+flights+hotel+daily+merch};
}

function renderHomePicker(){
  const sel=$("#homeSel");sel.innerHTML=HOMES.map(h=>`<option value="${h.cc}"${h===home?" selected":""}>${h.name} · ${h.cur}</option>`).join("");
  $("#homeFlag").innerHTML=FLAG(home.cc,30);
}
$("#homeSel").addEventListener("change",e=>{home=HOMES.find(h=>h.cc===e.target.value);try{localStorage.setItem("pw-home",home.cc)}catch(err){}plan.flightOverride=null;renderTravel(true)});

function renderAnswers(){
  const sorted=t=>VENUES.map(v=>ticketUSD(v,t)).sort((a,b)=>a-b);
  const med=a=>a[Math.floor(a.length/2)];
  const cheapest=[...VENUES].sort((a,b)=>(a.ga??a.cheap)-(b.ga??b.cheap))[0];
  const priciest=[...VENUES].sort((a,b)=>b.main-a.main)[0];
  const trips=VENUES.map(v=>({v,c:tripCost(v,{people:1,nights:3,hotel:"mid",merch:60,tier:"cheap",flightOverride:null}).total})).sort((a,b)=>a.c-b.c);
  $("#answers").innerHTML=`
   <button type="button" class="ans" data-go="t-prices"><span class="label">How much does an F1 race cost?</span>
     <b>${money(cheapest.ga??cheapest.cheap)}</b><span>is the cheapest 3-day ticket (${esc(cheapest.gp)} general admission). A typical grandstand weekend costs ${money(med(sorted("cheap")))}, and main grandstands average ${money(med(sorted("main")))}.</span>
     <span class="ans-more">A 3-night solo trip from ${esc(home.name)} runs ${money(trips[0].c)} (${esc(trips[0].v.gp)}) to ${money(trips[trips.length-1].c)} (${esc(trips[trips.length-1].v.gp)}).</span></button>
   <button type="button" class="ans" data-go="t-plan"><span class="label">Best grandstand for a first GP?</span>
     <b>Turn 1</b><span>Most first-timers are happiest at the first corner after a long straight. You see the start, the scramble for position and the most overtakes, with a big screen for the rest.</span>
     <span class="ans-more">Pick a race below for a circuit-specific suggestion.</span></button>
   <button type="button" class="ans" data-go="t-meet"><span class="label">How can I meet the drivers?</span>
     <b>Thursday</b><span>Fan day at most circuits brings autograph sessions, pit lane walks and driver appearances on the Fan Zone stage.</span>
     <span class="ans-more">Six ways to get close, below.</span></button>
   <button type="button" class="ans" data-go="t-check"><span class="label">What should I know before going?</span>
     <b>15,000+ steps</b><span>A race day means a lot of walking, queues and changing weather. Ear protection, a power bank and a rain layer are must-haves.</span>
     <span class="ans-more">Use the first-timer checklist.</span></button>`;
  $("#answers").querySelectorAll(".ans").forEach(b=>b.onclick=()=>document.getElementById(b.dataset.go).scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"}));
  $("#priciestNote").textContent=`Main grandstand prices range up to ${money(priciest.main)} at the ${priciest.gp}.`;
}

function renderPriceBars(animate){
  const box=$("#priceBars");
  const list=[...VENUES].map(v=>({v,p:tier==="ga"?v.ga:v[tier]})).sort((a,b)=>(a.p??1e9)-(b.p??1e9));
  const max=Math.max(...list.map(x=>x.p||0));
  box.innerHTML=list.map((x,i)=>`<button type="button" class="pb${x.v.k===plan.v?" sel":""}" data-k="${x.v.k}" style="animation-delay:${animate?i*22:0}ms">
      <span class="pb-name">${vFlag(x.v)}<span>${esc(x.v.gp)}${x.v.d27?' <span class="pb-date">'+esc(x.v.d27)+"</span>":""}</span></span>
      <span class="pb-track">${x.p?`<i style="width:${x.p/max*100}%;${animate?"":"animation:none"}"></i>`:""}</span>
      <span class="pb-val mono">${x.p?money(x.p):"No GA"}</span></button>`).join("");
  box.querySelectorAll(".pb").forEach(b=>b.onclick=()=>{plan.v=b.dataset.k;plan.flightOverride=null;if(tier!=="ga"||VENUES.find(v=>v.k===plan.v).ga)plan.tier=tier;savePlan();renderPriceBars(false);renderPlanner(true);document.getElementById("t-plan").scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"})});
}
$("#tierSeg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;tier=b.dataset.t;$("#tierSeg").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderPriceBars(true)});

function renderPlanner(fresh){
  const v=VENUES.find(x=>x.k===plan.v);
  $("#plVenue").innerHTML=VENUES.map(x=>`<option value="${x.k}"${x.k===plan.v?" selected":""}>${x.gp} · ${x.city}</option>`).join("");
  $("#plTier").innerHTML=["ga","cheap","main"].map(t=>`<option value="${t}"${t===plan.tier?" selected":""}${t==="ga"&&!v.ga?" disabled":""}>${TIER_LABEL[t]}${t==="ga"&&!v.ga?" (not sold)":""} · ${money(ticketUSD(v,t))}</option>`).join("");
  if(plan.tier==="ga"&&!v.ga){plan.tier="cheap";$("#plTier").value="cheap"}
  $("#plPeople").value=plan.people;$("#plPeopleOut").textContent=plan.people;
  $("#plNights").value=plan.nights;$("#plNightsOut").textContent=plan.nights;
  $("#plHotel").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.h===plan.hotel));
  $("#plMerch").value=plan.merch;$("#plMerchOut").textContent=money(plan.merch);
  const fl=plan.flightOverride!=null?plan.flightOverride:Math.round(flightUSD(home,v)*FX[home.cur]);
  const fi=$("#plFlight");if(document.activeElement!==fi)fi.value=fl;
  $("#plFlightCur").textContent=home.cur;
  const d=Math.round(km(home.ll,v.ll));
  $("#plFlightNote").textContent=d<500?`Home race: estimate covers local travel.`:`Return economy estimate, ${home.hub} to ${v.city}, about ${d.toLocaleString()} km each way. Type your own fare to replace it.`;
  const c=tripCost(v,plan);
  const parts=[["tickets","Race tickets","#E10600"],["flights","Flights",tc("Red Bull Racing")],["hotel","Hotel",tc("Mercedes")],["daily","Food & local travel",tc("McLaren")],["merch","Merch",tc("Cadillac")]];
  $("#plTotal").textContent=money(c.total);
  $("#plPer").textContent=plan.people>1?`${money(c.total/plan.people)} per person · ${plan.people} people, ${Math.ceil(plan.people/2)} room${plan.people>2?"s":""}`:`Solo trip · ${plan.nights} night${plan.nights>1?"s":""}`;
  if(fresh&&!reduce){const t=$("#plTotal");t.classList.remove("bump");void t.offsetWidth;t.classList.add("bump")}
  $("#plStack").innerHTML=parts.map(([k,,col])=>`<i style="flex:${Math.max(c[k],0.0001)};background:${col}" title="${k}"></i>`).join("");
  $("#plLines").innerHTML=parts.map(([k,l,col])=>`<div class="pl-line"><span><i style="background:${col}"></i>${l}</span><span class="mono">${money(c[k])}</span></div>`).join("");
  $("#guide").innerHTML=`
    <div class="g-head">${FLAG(GP_FLAG[v.k],40)}<div><div class="label">${esc(v.city)} · 2027: ${esc(v.d27||v.mon)}${v.rd27?" · round "+v.rd27:""}</div><h3>${esc(v.gp)}</h3></div></div>
    ${v.note?`<p class="g-note">${esc(v.note)}</p>`:""}
    <dl class="g-dl">
      <div><dt class="label">First-timer seat</dt><dd>${esc(v.pick)}</dd></div>
      <div><dt class="label">Getting there</dt><dd>${esc(v.go)}</dd></div>
      <div><dt class="label">Insider tip</dt><dd>${esc(v.tip)}</dd></div>
      <div><dt class="label">Ticket prices · 3 days${v.days4?" (4-day pass)":""}</dt><dd class="g-prices">
        <span><small>General admission</small><b class="mono">${v.ga?money(v.ga):"Not sold"}</b></span>
        <span><small>Cheapest grandstand</small><b class="mono">${money(v.cheap)}</b></span>
        <span><small>Main grandstand</small><b class="mono">${money(v.main)}</b></span></dd></div>
    </dl>`;
}
$("#plVenue").onchange=e=>{plan.v=e.target.value;plan.flightOverride=null;savePlan();renderPlanner(true);renderPriceBars(false)};
$("#plTier").onchange=e=>{plan.tier=e.target.value;savePlan();renderPlanner(true)};
$("#plPeople").oninput=e=>{plan.people=+e.target.value;savePlan();renderPlanner(false)};
$("#plNights").oninput=e=>{plan.nights=+e.target.value;savePlan();renderPlanner(false)};
$("#plMerch").oninput=e=>{plan.merch=+e.target.value;savePlan();renderPlanner(false)};
$("#plHotel").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;plan.hotel=b.dataset.h;savePlan();renderPlanner(true)});
$("#plFlight").addEventListener("input",e=>{const n=parseFloat(e.target.value);plan.flightOverride=isFinite(n)&&n>=0?n:null;renderPlanner(false)});
$("#plFlightReset").onclick=()=>{plan.flightOverride=null;$("#plFlight").value="";renderPlanner(true)};

const CHECK=[
 ["Ear protection","Foam plugs or defenders, essential for kids. Support races are louder than F1."],
 ["Sun and rain kit","Sunscreen, a hat and a packable rain jacket. Umbrellas block views and are banned in some stands."],
 ["Comfortable shoes","Expect 15,000 steps or more a day, often on grass or gravel."],
 ["Power bank","Tickets, maps and live timing all live on your phone."],
 ["Check the bag rules","Many circuits limit bag size and ban glass, drones and large cameras."],
 ["Download the circuit app","Maps, entry gates, shuttle times and schedules."],
 ["Follow live timing","Use the official F1 app so you know what is happening beyond your corner."],
 ["Bring a card","Most circuits are now cashless."],
 ["Refillable bottle","Most circuits have free water points."],
 ["Plan your exit","Leaving after the race can take hours. Stay for the podium, the track walk or a concert."],
 ["Pack a marker and something flat","For autographs: a cap, a programme or a flag."],
 ["Book early","Hotels near popular races sell out months ahead, and prices rise."]
];
let checked={};try{checked=JSON.parse(localStorage.getItem("pw-check")||"{}")||{}}catch(e){}
function renderChecklist(){
  const box=$("#checklist");
  box.innerHTML=CHECK.map(([t,d],i)=>`<label class="ck${checked[i]?" on":""}"><input type="checkbox" id="ck-${i}"${checked[i]?" checked":""}><span class="ck-box" aria-hidden="true"></span><span><b>${t}</b><small>${d}</small></span></label>`).join("");
  box.querySelectorAll("input").forEach((inp,i)=>inp.onchange=()=>{checked[i]=inp.checked;inp.closest(".ck").classList.toggle("on",inp.checked);try{localStorage.setItem("pw-check",JSON.stringify(checked))}catch(e){}renderCkCount()});
  renderCkCount();
}
function renderCkCount(){const n=CHECK.filter((_,i)=>checked[i]).length;$("#ckCount").textContent=`${n} of ${CHECK.length} packed`;$("#ckBar").style.width=(n/CHECK.length*100)+"%"}

function renderTravel(animate){renderHomePicker();renderAnswers();renderPriceBars(animate);renderPlanner(animate)}

/* ================= RACE CENTRE (replay from OpenF1 timing data) ================= */
const RCX={idx:null,cache:{},d:null,t:0,playing:false,speed:8,lastTs:0,pending:null,radioAuto:false,feed:"rc",lastFeedKey:"",lastTowerTs:0,audioOK:true,playingRadio:null};
const fmtLap=s=>{if(s==null||!isFinite(s))return "—";const m=Math.floor(s/60);const r=(s-m*60).toFixed(3);return m?`${m}:${r.padStart(6,"0")}`:r};
const fmtSec=s=>s==null||!isFinite(s)?"—":s.toFixed(3);
const fmtClock=s=>{const neg=s<0;s=Math.abs(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=Math.floor(s%60);return (neg?"−":"")+(h?`${h}:${String(m).padStart(2,"0")}`:`${m}`)+`:${String(x).padStart(2,"0")}`};
const TYRE={S:["S","#E10600","Soft"],M:["M","#FFC93C","Medium"],H:["H","#E8EAEE","Hard"],I:["I","#2FD480","Intermediate"],W:["W","#3C8DFF","Wet"],U:["?","#8C94A6","Unknown"]};
const tyreChip=(c,age,size=22)=>{const [l,col,name]=TYRE[c]||TYRE.U;return `<span class="tyre" style="--ty:${col};width:${size}px;height:${size}px" title="${name}${age!=null?`, ${age} laps old`:""}">${l}</span>`};
const bs=(arr,t,key=x=>x[0])=>{let lo=0,hi=arr.length-1,ans=-1;while(lo<=hi){const m=(lo+hi)>>1;if(key(arr[m])<=t){ans=m;lo=m+1}else hi=m-1}return ans};

function roundForSession(s){
  const dt=new Date(s.date);let best=null,bd=1e15;
  RACES.forEach(r=>{const diff=r.race-dt;if(diff>-6*3600e3&&diff<4*864e5&&diff<bd){bd=diff;best=r}});
  return best;
}
async function rcLoadIndex(){
  if(RCX.idx)return RCX.idx;
  const res=await fetch("/data/index.json",{cache:"no-cache"});RCX.idx=await res.json();
  RCX.idx.forEach(s=>{s.round=roundForSession(s)});
  RCX.idx=RCX.idx.filter(s=>s.round).sort((a,b)=>new Date(b.date)-new Date(a.date));
  return RCX.idx;
}
async function rcLoad(sk){
  if(!RCX.cache[sk]){const r=await fetch(`/data/${sk}.json`);if(!r.ok)throw new Error("load");RCX.cache[sk]=rcPrep(await r.json())}
  return RCX.cache[sk];
}
function rcPrep(d){
  d.dm={};d.drivers.forEach(x=>d.dm[x.n]=x);
  d.L={};d.ends={};
  for(const k in d.laps){const rows=d.laps[k].filter(r=>r[1]!=null&&r[2]!=null).map(r=>({n:r[0],st:r[1],du:r[2],s:[r[3],r[4],r[5]],sp:r[6],po:r[7],est:r[8]===1,end:r[1]+r[2]}));d.L[k]=rows;d.ends[k]=rows.map(x=>x.end)}
  d.byLap={};for(const k in d.L){d.byLap[k]={};d.L[k].forEach(l=>d.byLap[k][l.n]=l)}
  d.status_={};(d.result||[]).forEach(r=>{d.status_[r[1]]={pos:r[0],laps:r[2],st:r[4],gap:r[3],pts:r[5]}});
  d.total=Math.max(0,...(d.result||[]).map(r=>r[2]||0));
  const winner=d.result&&d.result[0]?d.result[0][1]:null;
  d.tFinish=winner&&d.L[winner]&&d.L[winner].length?d.L[winner][d.L[winner].length-1].end:Math.max(...Object.values(d.L).map(v=>v.length?v[v.length-1].end:0));
  d.timed=d.kind==="timed";d.code=SESSION_CODE[d.type]||d.type;
  d.tMin=-5;const lastEnd=Math.max(...Object.values(d.L).map(v=>v.length?v[v.length-1].end:0));const lastRad=d.radio.length?d.radio[d.radio.length-1][0]:0;d.tMax=Math.max(lastEnd+20,Math.min(lastRad+15,lastEnd+600));
  d.P={};d.pos.forEach(([t,n,p])=>{(d.P[n]=d.P[n]||[]).push([t,p])});
  d.grid={};for(const n in d.P){const arr=d.P[n];const i=bs(arr,0.5);d.grid[n]=(i>=0?arr[i]:arr[0])[1]}
  // completion events for best lap / sector tracking: [time, n, kind(0..2 sector,3 lap), value]
  // laps deleted by race control (track limits etc.) stop counting from the moment the deletion is announced
  (d.rc||[]).forEach(m=>{const g=/CAR (\d+)\b.*DELETED.*\bLAP (\d+)\b/.exec(m[4]||"");if(g){const l=d.byLap[g[1]]&&d.byLap[g[1]][+g[2]];if(l&&(l.delAt==null||m[0]<l.delAt))l.delAt=m[0]}});
  d.ev=[];for(const n in d.L)d.L[n].forEach(l=>{let c=l.st;l.s.forEach((s,i)=>{if(s!=null){c+=s;d.ev.push([i===2?l.end:c,+n,i,s,l.n,i===2?l.delAt:null])}});if(!l.est&&(l.n>1||d.timed))d.ev.push([l.end,+n,3,l.du,l.n,l.delAt])});
  if(d.timed){
    const lastLap=Math.max(...Object.values(d.L).map(v=>v.length?v[v.length-1].end:0));
    d.tMin=Math.min(d.start??0,0)-30;d.tFinish=d.end??lastLap;d.tMax=Math.max(d.tFinish,lastLap)+60;
    d.phases=(d.phases||[]).map(([q,a,b])=>({q,a,b}));
    d.keep=[d.drivers.length>20?16:15,10];
    // which qualifying phase each lap belongs to (by when it started)
    for(const n in d.L)d.L[n].forEach(l=>{l.ph=0;d.phases.forEach((p,i)=>{if(l.st>=p.a-90&&l.st<=p.b+5)l.ph=i+1})});
  }
  d.ev.sort((a,b)=>a[0]-b[0]);
  // track geometry
  const P=d.track.path;d.trk={pts:P,f:P.map(p=>p[2])};
  d.pitsBy={};d.pits.forEach(p=>(d.pitsBy[p[1]]=d.pitsBy[p[1]]||[]).push(p));
  return d;
}
function trackPoint(d,f){
  f=((f%1)+1)%1;const F=d.trk.f,P=d.trk.pts;let i=bs(F,f,x=>x);if(i<0)i=0;if(i>=P.length-1)return [P[P.length-1][0],P[P.length-1][1]];
  const a=P[i],b=P[i+1];const span=(b[2]-a[2])||1e-6;const k=Math.min(1,Math.max(0,(f-a[2])/span));return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
}
function carState(d,n,t){
  const laps=d.L[n];if(!laps||!laps.length)return {out:true};
  if(d.timed){
    const i=bs(d.ends[n],t,x=>x);const done=i+1;const nx=laps[i+1];
    if(!nx||t<nx.st)return {garage:true,done,lap:done};
    return {lap:nx.n,frac:Math.min(.999,Math.max(0,(t-nx.st)/nx.du)),done,cur:nx};
  }
  const st=d.status_[n]||{};
  if(t<laps[0].st){const g=d.grid[n]||20;return {lap:0,frac:-(0.0035*g),done:0,pre:true}}
  const last=laps[laps.length-1];
  if(t>=last.end){
    const finished=!st.st&&st.laps>=d.total-3;
    return finished?{lap:last.n,frac:0,done:last.n,fin:true,progress:last.n}:{out:true,done:last.n,progress:last.n};
  }
  const i=bs(d.ends[n],t,x=>x);const cur=laps[i+1];
  const frac=Math.min(.999,Math.max(0,(t-cur.st)/cur.du));
  return {lap:cur.n,frac,done:i+1>=0?(laps[i]?laps[i].n:0):0,cur,progress:cur.n-1+frac};
}
function orderAt(d,t,S){
  S=S||Object.fromEntries(d.drivers.map(x=>[x.n,carState(d,x.n,t)]));
  const info=d.drivers.map(x=>{const s=S[x.n];const done=s.out||s.fin?(s.done||0):Math.max(0,(s.lap||1)-1);const l=done>0&&d.byLap[x.n]?d.byLap[x.n][done]:null;return {n:x.n,out:!!s.out,fin:!!s.fin,done,c:l?l.end:0,g:d.grid[x.n]||99,rp:(d.status_[x.n]&&d.status_[x.n].pos)||99}});
  info.sort((a,b)=>(a.out-b.out)||(a.fin&&b.fin?a.rp-b.rp:0)||(b.done-a.done)||(a.done===0?a.g-b.g:a.c-b.c));
  return info.map(i=>i.n);
}
function posAt(d,n,t){const a=d.P[n];if(!a)return 99;const i=bs(a,t);return i>=0?a[i][1]:a[0][1]}
function inPit(d,n,t){const ps=d.pitsBy[n];if(!ps)return false;return ps.some(p=>t>=p[0]-2&&t<=p[0]+(p[3]||22))}
function pitCount(d,n,t){const ps=d.pitsBy[n];return ps?ps.filter(p=>p[0]<=t).length:0}
function stintAt(d,n,lap){const s=d.stints[n];if(!s||!s.length)return null;let cur=s[0];for(const x of s){if((x[0]||1)<=Math.max(1,lap))cur=x}return cur}

/* ---------- UI ---------- */
function rcBuildShell(d){
  // map
  const pad=60,W=d.track.w,H=d.track.h;
  const svg=$("#rcMap");svg.setAttribute("viewBox",`${-pad} ${-pad} ${W+pad*2} ${H+pad*2}`);
  const P=d.trk.pts,[s1,s2]=d.track.sec;
  const seg=(a,b)=>P.filter(p=>p[2]>=a&&p[2]<=b).map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");
  const sf=trackPoint(d,0.001),sf2=trackPoint(d,0.012);const ang=Math.atan2(sf2[1]-sf[1],sf2[0]-sf[0])*180/Math.PI;
  let g=`<polyline points="${seg(0,1)} ${P[0][0]},${P[0][1]}" class="trk-under"/>
    <polyline points="${seg(0,s1)}" class="trk s1"/><polyline points="${seg(s1,s2)}" class="trk s2"/><polyline points="${seg(s2,1)} ${P[0][0]},${P[0][1]}" class="trk s3"/>
    <g transform="translate(${sf[0]},${sf[1]}) rotate(${ang})"><rect x="-3" y="-26" width="6" height="52" fill="url(#chk)"/></g>`;
  [[s1,"S1"],[s2,"S2"]].forEach(([f,l])=>{const p=trackPoint(d,f);g+=`<circle cx="${p[0]}" cy="${p[1]}" r="9" class="trk-sec"/><text x="${p[0]+16}" y="${p[1]-14}" class="trk-lbl">${l}</text>`});
  g+=`<g id="rcCars"></g>`;
  svg.innerHTML=`<defs><pattern id="chk" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#fff"/><rect x="3" y="3" width="3" height="3" fill="#fff"/><rect x="3" width="3" height="3" fill="#111"/><rect y="3" width="3" height="3" fill="#111"/></pattern></defs>`+g;
  const cars=$("#rcCars");
  const r=Math.max(W,H)/58;
  d.drivers.forEach(x=>{const e=document.createElementNS("http://www.w3.org/2000/svg","g");e.setAttribute("class","car");e.dataset.n=x.n;
    e.innerHTML=`<circle r="${r}" fill="${x.col}" stroke="#0A0C11" stroke-width="${r*.28}"/><text y="${-r*1.45}" text-anchor="middle" font-size="${r*1.5}" class="car-lbl">${x.c}</text>`;cars.appendChild(e)});
  // tower
  const tw=$("#rcTower");tw.innerHTML=`<div class="rt-row rt-head"><span>Pos</span><span>Driver</span>${d.timed?'<span title="In the garage, or the qualifying session a driver was knocked out in">Status</span>':'<span title="Places gained since the start">+/−</span>'}<span>Last lap</span><span>Best lap</span><span>${d.timed?"Interval":"Interval"}</span><span>${d.timed?"Gap to P1":"Gap"}</span><span>S1</span><span>S2</span><span>S3</span><span>Tyres</span>${d.timed?'<span title="Laps completed">Laps</span>':'<span title="Pit stops">Pit</span>'}<span title="Speed trap, last lap">Speed</span></div><div class="rt-body" id="rcBody" style="height:${d.drivers.length*38}px"></div>`;
  const body=$("#rcBody");d.rows={};
  d.drivers.forEach(x=>{const row=el("div",{className:"rt-row",style:`--team:${x.col}`});row.dataset.n=x.n;
    row.innerHTML=`<span class="rt-pos"></span><span class="rt-drv"><i class="rt-sw"></i><b>${x.c}</b><span class="rt-no">${x.n}</span></span><span class="rt-chg"></span><span class="rt-last mono"></span><span class="rt-best mono"></span><span class="rt-int mono"></span><span class="rt-gap mono"></span><span class="rt-s mono"></span><span class="rt-s mono"></span><span class="rt-s mono"></span><span class="rt-ty"></span><span class="rt-pit mono"></span><span class="rt-spd mono"></span>`;
    body.appendChild(row);d.rows[x.n]=row});
  // scrubber bands
  const span=d.tMax-d.tMin;const bands=$("#rcBands");
  bands.innerHTML=d.status.map(([k,a,b])=>`<i class="band ${k}" style="left:${(a-d.tMin)/span*100}%;width:${(((b??d.tMax)-a)/span*100).toFixed(2)}%" title="${k==="SC"?"Safety car":k==="VSC"?"Virtual safety car":"Red flag"}"></i>`).join("")+
    d.radio.map(r=>`<b class="rmark" style="left:${(r[0]-d.tMin)/span*100}%"></b>`).join("");
  const rng=$("#rcRange");rng.min=d.tMin;rng.max=d.tMax;rng.step=1;
  // radio audio
  const au=$("#rcAudio");try{au.pause()}catch(e){}au.removeAttribute("src");RCX.audioOK=true;
  $("#rcBoxH").textContent=d.timed?"Fastest laps":"Fighting now";
  $("#rcPrev").textContent=d.timed?"−5 min":"−1 lap";$("#rcNext").textContent=d.timed?"+5 min":"+1 lap";
  RCX.lastFeedKey="";
}

const SESSION_CODE={"Practice 1":"FP1","Practice 2":"FP2","Practice 3":"FP3","Qualifying":"Quali","Sprint Qualifying":"SQ","Sprint":"Sprint","Race":"Race"};
function rcRenderTimed(force){
  const d=RCX.d,t=RCX.t;
  const S={};d.drivers.forEach(x=>S[x.n]=carState(d,x.n,t));
  // header: session or qualifying phase, and time left
  const phI=d.phases.length?d.phases.map((p,i)=>t>=p.a-90?i:-1).filter(i=>i>=0).pop():undefined;
  const ph=phI!=null?d.phases[phI]:null;const sq=d.type==="Sprint Qualifying"?"SQ":"Q";
  const endT=ph?ph.b:d.end;const left=endT-t;
  const label=ph?sq+ph.q:d.code;
  $("#rcLap").innerHTML=`<b>${label}</b><span>${t<(d.start||0)?" · not started":left>0?` · ${fmtClock(left)} left`:" · finished"}</span>`;
  $("#rcClock").textContent=fmtClock(Math.max(0,t-(d.start||0)));
  const stt=d.status.find(([k,a,b])=>t>=a&&t<(b??1e9));const chip=$("#rcStatus");
  if(t<(d.start||0)){chip.className="rc-st";chip.textContent="Not started"}
  else if(stt&&stt[0]==="RED"){chip.className="rc-st RED";chip.textContent="Red flag"}
  else if(t>=d.end){chip.className="rc-st chq";chip.textContent="Chequered flag"}
  else if(ph&&t>ph.b){chip.className="rc-st";chip.textContent=`${sq}${ph.q} finished`}
  else{chip.className="rc-st green";chip.textContent="Session live"}
  const wi=bs(d.weather,t);const w=d.weather[Math.max(0,wi)];
  if(w)$("#rcWx").innerHTML=`<span><small>Air</small>${w[1]!=null?w[1].toFixed(1)+"°":"—"}</span><span><small>Track</small>${w[2]!=null?w[2].toFixed(1)+"°":"—"}</span><span><small>Wind</small>${w[4]!=null?(w[4]*3.6).toFixed(0)+" km/h":"—"}</span><span><small>Rain</small>${w[3]?"Yes":"No"}</span>`;
  const rng=$("#rcRange");if(document.activeElement!==rng)rng.value=t;
  // cars: only those out on track
  $("#rcCars").querySelectorAll(".car").forEach(e=>{const s=S[+e.dataset.n];if(s.garage||s.out){e.style.display="none";return}e.style.display="";
    const p=trackPoint(d,s.frac);e.setAttribute("transform",`translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);e.classList.remove("lead","pit")});
  const now=performance.now();if(!force&&now-RCX.lastTowerTs<110)return;RCX.lastTowerTs=now;
  // personal and overall bests so far (all laps, for sector colours)
  const ei=bs(d.ev,t);const ob=[null,null,null,null];const pb={};
  for(let i=0;i<=ei;i++){const e=d.ev[i];if(e[5]!=null&&e[5]<=t)continue;const k=e[2];if(ob[k]==null||e[3]<ob[k])ob[k]=e[3];const P=pb[e[1]]=pb[e[1]]||[null,null,null,null];if(P[k]==null||e[3]<P[k])P[k]=e[3]}
  // best lap per driver within a phase (0 = whole session), using laps finished by tLimit
  const best=(n,phase,tLimit)=>{let b=null;(d.L[n]||[]).forEach(l=>{if(!l.est&&l.end<=tLimit&&!(l.delAt!=null&&l.delAt<=Math.max(tLimit,t))&&(phase===0||l.ph===phase)&&(b==null||l.du<b))b=l.du});return b};
  const rank=(ns,phase,tLimit)=>ns.map(n=>({n,b:best(n,phase,tLimit)})).sort((a,b)=>(a.b==null)-(b.b==null)||(a.b??0)-(b.b??0)||a.n-b.n);
  let rows=[];const all=d.drivers.map(x=>x.n);
  if(d.phases.length&&ph){
    let alive=all.slice();const out=[];
    for(let k=0;k<phI;k++){const r=rank(alive,k+1,d.phases[k].b+150);const keep=d.keep[k]??r.length;out.unshift(...r.slice(keep).map(x=>({...x,elim:k+1})));alive=r.slice(0,keep).map(x=>x.n)}
    let cur=rank(alive,phI+1,t);const keep=d.keep[phI];
    if(keep!=null){if(t>ph.b+20){out.unshift(...cur.slice(keep).map(x=>({...x,elim:phI+1})));cur=cur.slice(0,keep)}else cur=cur.map((x,i)=>({...x,ko:i>=keep}))}
    rows=[...cur,...out];
  }else rows=rank(all,0,t);
  const lead=rows.find(r=>!r.elim&&r.b!=null);
  const fastest=ob[3]!=null?Object.keys(pb).find(n=>pb[n][3]===ob[3]):null;
  let prevB=null,prevGroup=null;
  rows.forEach((r,i)=>{
    const n=r.n,row=d.rows[n],s=S[n],q=row.children,P=pb[n]||[];
    row.style.transform=`translateY(${i*38}px)`;
    row.classList.toggle("out",!!r.elim);row.classList.toggle("ko",!!r.ko);row.classList.remove("out-race");
    q[0].textContent=i+1;
    q[2].innerHTML=r.elim?`<em class="elim">${sq}${r.elim}</em>`:s.garage?`<em class="gar">PIT</em>`:"";
    const lastL=s.done>0?d.L[n][s.done-1]:null;
    q[3].textContent=lastL&&!lastL.est?fmtLap(lastL.du):"—";q[3].className="rt-last mono "+(lastL&&!lastL.est?rcSectorClass(lastL.du,P[3],ob[3]):"");
    q[4].innerHTML=r.b!=null?fmtLap(r.b)+(String(n)===fastest&&!r.elim?' <i class="fl" title="Fastest lap">FL</i>':""):"—";q[4].className="rt-best mono"+(String(n)===fastest?" pu":"");
    const group=r.elim||0;
    q[5].textContent=r.b==null?"":(prevB!=null&&prevGroup===group?"+"+(r.b-prevB).toFixed(3):(i===0||group?"":"—"));q[5].className="rt-int mono";
    q[6].textContent=r.b==null?"no time":(!group&&lead&&r.n!==lead.n?"+"+(r.b-lead.b).toFixed(3):"");
    if(r.b!=null){prevB=r.b;prevGroup=group}
    const cur=s.cur;let secs=[null,null,null],from=lastL;
    if(cur){let c=cur.st;const live=cur.s.map(v=>{if(v==null)return null;c+=v;return c<=t?v:null});if(live[0]!=null){secs=live;from=null}}
    if(from)secs=from.s;
    for(let k=0;k<3;k++){const v=secs[k];q[7+k].textContent=v!=null?fmtSec(v):"";q[7+k].className="rt-s mono "+(v!=null?rcSectorClass(v,P[k],ob[k]):"")+(cur&&from==null&&v==null?" pend":"")}
    const lapNo=Math.max(1,s.lap||s.done||1);const stints=(d.stints[n]||[]).filter(z=>(z[0]||1)<=lapNo);const cs=stints[stints.length-1];
    q[10].innerHTML=cs?tyreChip(cs[2],cs[3]+(lapNo-(cs[0]||1)))+`<span class="ty-age mono">${cs[3]+(lapNo-(cs[0]||1))}</span>`:"";
    q[11].textContent=s.done||"";
    q[12].textContent=lastL&&lastL.sp?lastL.sp:"";
  });
  // sector board
  const top=k=>Object.keys(pb).filter(n=>pb[n][k]!=null).sort((a,b)=>pb[a][k]-pb[b][k]).slice(0,3);
  $("#rcSecBoard").innerHTML=[0,1,2].map(k=>`<div class="sb-col"><div class="label">Sector ${k+1}</div>${top(k).map((n,j)=>`<div class="sb-row" style="--team:${d.dm[n].col}"><span class="sb-p">${j+1}</span><b>${d.dm[n].c}</b><span class="mono">${fmtSec(pb[n][k])}</span></div>`).join("")||'<div class="note">No times yet</div>'}</div>`).join("");
  // fastest laps of the session so far
  const fl=rank(all,0,t).filter(x=>x.b!=null).slice(0,5);
  $("#rcBattles").innerHTML=fl.length?fl.map((x,j)=>`<div class="bt"><span class="bt-p mono">P${j+1}</span><span class="bt-d" style="--team:${d.dm[x.n].col}">${d.dm[x.n].c}</span><span class="bt-vs mono">${fmtLap(x.b)}</span><span></span><span class="bt-gap mono">${j?"+"+(x.b-fl[0].b).toFixed(3):"Fastest"}</span></div>`).join(""):'<p class="note">No lap times set yet.</p>';
  rcFeeds(force);
}
function rcSectorClass(val,pb,ob){if(val==null)return "";if(ob!=null&&val<=ob+1e-6)return "pu";if(pb!=null&&val<=pb+1e-6)return "gr";return "yl"}
function rcRender(force){
  const d=RCX.d;if(!d)return;if(d.timed)return rcRenderTimed(force);const t=RCX.t;
  // cars on map
  const S={};d.drivers.forEach(x=>S[x.n]=carState(d,x.n,t));
  const order=orderAt(d,t,S);const lead=order[0];
  $("#rcCars").querySelectorAll(".car").forEach(e=>{const n=+e.dataset.n,s=S[n];if(s.out){e.style.display="none";return}e.style.display="";
    const p=trackPoint(d,s.frac);e.setAttribute("transform",`translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);e.classList.toggle("lead",n===lead);e.classList.toggle("pit",inPit(d,n,t))});
  // header
  const ls=S[lead]||{};const lapNow=t<0?0:Math.min(d.total,ls.fin?d.total:(ls.lap||0));
  $("#rcLap").innerHTML=`<b>${t<0?"Grid":`Lap ${lapNow}`}</b><span>/${d.total}</span>`;
  $("#rcClock").textContent=fmtClock(t);
  const stt=d.status.find(([k,a,b])=>t>=a&&t<(b??1e9));
  const chip=$("#rcStatus");
  if(t<0){chip.className="rc-st";chip.textContent="Formation"}
  else if(t>=d.tFinish){chip.className="rc-st chq";chip.textContent="Chequered flag"}
  else if(stt){chip.className="rc-st "+stt[0];chip.textContent=stt[0]==="SC"?"Safety car":stt[0]==="VSC"?"Virtual safety car":"Red flag"}
  else{chip.className="rc-st green";chip.textContent="Track clear"}
  const wi=bs(d.weather,t);const w=d.weather[Math.max(0,wi)];
  if(w)$("#rcWx").innerHTML=`<span><small>Air</small>${w[1]!=null?w[1].toFixed(1)+"°":"—"}</span><span><small>Track</small>${w[2]!=null?w[2].toFixed(1)+"°":"—"}</span><span><small>Wind</small>${w[4]!=null?(w[4]*3.6).toFixed(0)+" km/h":"—"}</span><span><small>Rain</small>${w[3]?"Yes":"No"}</span>`;
  const rng=$("#rcRange");if(document.activeElement!==rng)rng.value=t;
  // tower at ~10 fps while playing
  const now=performance.now();
  if(!force&&now-RCX.lastTowerTs<110)return;RCX.lastTowerTs=now;
  // bests up to t
  const ei=bs(d.ev,t);const ob=[null,null,null,null];const pb={};
  for(let i=0;i<=ei;i++){const e=d.ev[i];if(e[5]!=null&&e[5]<=t)continue;const k=e[2];if(ob[k]==null||e[3]<ob[k])ob[k]=e[3];const P=pb[e[1]]=pb[e[1]]||[null,null,null,null];if(P[k]==null||e[3]<P[k])P[k]=e[3]}
  const cross=(n,k)=>{const l=d.byLap[n]&&d.byLap[n][k];return l?l.end:null};
  let prev=null;const fastest=ob[3]!=null?Object.keys(pb).find(n=>pb[n][3]===ob[3]):null;
  const battles=[];
  order.forEach((n,i)=>{
    const row=d.rows[n];const s=S[n];const x=d.dm[n];
    row.style.transform=`translateY(${i*38}px)`;
    row.classList.toggle("out",!!s.out);
    const q=row.children;
    q[0].textContent=i+1;
    const done=s.out||s.fin?s.done:Math.max(0,(s.lap||1)-1);
    const ch=(d.grid[n]||i+1)-(i+1);q[2].innerHTML=t<0?"":ch>0?`<em class="up">▲${ch}</em>`:ch<0?`<em class="dn">▼${-ch}</em>`:`<em>–</em>`;
    const lastL=done>0?d.byLap[n][done]:null;
    const P=pb[n]||[];
    q[3].textContent=lastL?fmtLap(lastL.du):"—";q[3].className="rt-last mono "+(lastL&&lastL.n>1?rcSectorClass(lastL.du,P[3],ob[3]):"");
    q[4].innerHTML=P[3]!=null?fmtLap(P[3])+(String(n)===fastest?' <i class="fl" title="Fastest lap">FL</i>':""):"—";q[4].className="rt-best mono"+(String(n)===fastest?" pu":"");
    // gaps
    let intv="—",gap="—";const ld=order[0];
    if(s.out){intv=d.status_[n]&&d.status_[n].st?d.status_[n].st:"OUT";gap=""}
    else if(i===0){intv=t<0?"":"Leader";gap=""}
    else if(done>0){
      const lc=cross(ld,done),mc=cross(n,done);
      if(lc!=null&&mc!=null){let nl=0;while(nl<5&&cross(ld,done+nl+1)!=null&&cross(ld,done+nl+1)<=mc)nl++;gap=nl>=1?`+${nl} lap${nl>1?"s":""}`:"+"+(mc-lc).toFixed(3)}
      const pa=prev;const pc=pa!=null?cross(pa,done):null;
      if(pc!=null&&mc!=null){const iv=mc-pc;intv="+"+iv.toFixed(3);if(iv<1&&iv>0&&!S[pa].out)battles.push([pa,n,iv])}
    }
    if(!s.out&&inPit(d,n,t)){intv="IN PIT"}
    q[5].textContent=intv;q[5].className="rt-int mono"+(intv==="IN PIT"?" pit":(intv.startsWith("+")&&parseFloat(intv)<1?" near":""));
    q[6].textContent=gap;
    // sectors: current lap's completed sectors, else last lap's
    const cur=s.cur;let secs=[null,null,null],from=lastL;
    if(cur){let c=cur.st;const live=cur.s.map(v=>{if(v==null)return null;c+=v;return c<=t?v:null});if(live[0]!=null){secs=live;from=null}}
    if(from)secs=from.s;
    for(let k=0;k<3;k++){const v=secs[k];q[7+k].textContent=v!=null?fmtSec(v):"";q[7+k].className="rt-s mono "+(v!=null?rcSectorClass(v,P[k],ob[k]):"")+(cur&&from==null&&v==null?" pend":"")}
    // tyres
    const lapNo=Math.max(1,s.lap||done||1);const stints=(d.stints[n]||[]).filter(z=>(z[0]||1)<=lapNo);
    const cs=stints[stints.length-1];
    q[10].innerHTML=cs?tyreChip(cs[2],cs[3]+(lapNo-(cs[0]||1)))+`<span class="ty-age mono">${cs[3]+(lapNo-(cs[0]||1))}</span>`+(stints.length>1?`<span class="ty-hist">${stints.slice(0,-1).map(z=>tyreChip(z[2],null,12)).join("")}</span>`:""):"";
    q[11].textContent=pitCount(d,n,t)||"";
    q[12].textContent=lastL&&lastL.sp?lastL.sp:"";
    prev=n;
  });
  // fastest sectors board
  const top=k=>Object.keys(pb).filter(n=>pb[n][k]!=null).sort((a,b)=>pb[a][k]-pb[b][k]).slice(0,3);
  $("#rcSecBoard").innerHTML=[0,1,2].map(k=>`<div class="sb-col"><div class="label">Sector ${k+1}</div>${top(k).map((n,j)=>`<div class="sb-row" style="--team:${d.dm[n].col}"><span class="sb-p">${j+1}</span><b>${d.dm[n].c}</b><span class="mono">${fmtSec(pb[n][k])}</span></div>`).join("")||'<div class="note">No times yet</div>'}</div>`).join("");
  // battles
  battles.sort((a,b)=>a[2]-b[2]);
  $("#rcBattles").innerHTML=battles.length?battles.slice(0,4).map(([a,b,iv])=>{const pa=order.indexOf(a)+1;return `<div class="bt"><span class="bt-p mono">P${pa}</span><span class="bt-d" style="--team:${d.dm[a].col}">${d.dm[a].c}</span><span class="bt-vs">ahead of</span><span class="bt-d" style="--team:${d.dm[b].col}">${d.dm[b].c}</span><span class="bt-gap mono">${iv.toFixed(3)}s</span><span class="bt-bar"><i style="width:${(1-iv)*100}%"></i></span></div>`}).join(""):'<p class="note">No cars within a second of each other right now.</p>';
  rcFeeds(force);
}
function rcFeeds(force){
  const d=RCX.d,t=RCX.t;
  const nrc=bs(d.rc,t),nra=bs(d.radio,t),nov=bs(d.ovt,t),np=bs(d.pits,t);
  const key=[RCX.feed,nrc,nra,nov,np,RCX.playingRadio].join("|");
  if(!force&&key===RCX.lastFeedKey)return;
  const prevKey=RCX.lastFeedKey;RCX.lastFeedKey=key;
  // auto-play radio: only for a newly reached clip, and never over a clip that is already playing
  if(RCX.radioAuto&&RCX.playing&&prevKey&&RCX.playingRadio==null&&!RCX.inRadio){const prevRa=+prevKey.split("|")[2];if(nra>prevRa&&nra>=0)setTimeout(()=>rcPlayRadio(nra),0)}
  const counts={rc:nrc+1,radio:nra+1,ovt:nov+1+np+1};
  document.querySelectorAll("#rcFeedTabs button").forEach(b=>{b.querySelector("i").textContent=counts[b.dataset.f]||0});
  const box=$("#rcFeed");let html="";
  const lapOf=tt=>{if(d.timed){const ph=d.phases.filter(p=>tt>=p.a-60).pop();return (ph?(d.code.startsWith("SQ")||d.type==="Sprint Qualifying"?"SQ":"Q")+ph.q:d.code)+" · "+fmtClock(Math.max(0,tt-(d.start||0)))}if(tt<0)return "Pre-race";const lead=orderAt(d,tt)[0];const s=carState(d,lead,tt);return `Lap ${Math.min(d.total,s.fin?d.total:s.lap||1)}`};
  if(RCX.feed==="rc"){
    const items=d.rc.slice(0,nrc+1).reverse().slice(0,40);
    html=items.map(m=>{const cat=(m[2]||"").toLowerCase();const fl=(m[3]||"").toLowerCase();const cls=fl==="yellow"||fl==="double yellow"?"yl":fl==="red"?"rd":fl==="green"||fl==="clear"?"gr":fl==="blue"?"bl":cat==="safetycar"?"sc":fl==="chequered"?"chq":"";
      return `<div class="fe ${cls}"><span class="fe-t mono">${m[1]?`L${m[1]}`:""} · ${fmtClock(m[0])}</span><span class="fe-m">${esc(m[4]||"")}</span></div>`}).join("");
  }else if(RCX.feed==="radio"){
    const items=d.radio.map((r,i)=>[r,i]).slice(0,nra+1).reverse();
    html=items.map(([r,i])=>{const x=d.dm[r[1]]||{c:"?",col:"#888",f:"",l:"",n:r[1]};const on=RCX.playingRadio===i;
      return `<div class="fe rad${on?" on":""}" style="--team:${x.col}">${helmet("",x.n,34,x.col)}<div class="rad-b"><b>${esc(x.f)} ${esc(x.l)}</b><span class="fe-t mono">${lapOf(r[0])} · ${fmtClock(r[0])}${r[3]?` · ${Math.round(r[3])}s`:""}</span></div>
        ${RCX.audioOK&&SITE.radioPlayer?`<button type="button" class="rad-play" data-i="${i}" aria-label="${on?"Stop":"Play"} radio from ${esc(x.l)}">${on?'<span class="eq"><i></i><i></i><i></i></span>':"▶"}</button>`:`<a class="rad-play" href="${esc(r[2])}" target="_blank" rel="noopener" aria-label="Open clip">↗</a>`}</div>`}).join("")||'<p class="note">No team radio yet.</p>';
  }else{
    const ev=[...d.ovt.slice(0,nov+1).map(o=>["o",...o]),...d.pits.slice(0,np+1).map(p=>["p",...p])].sort((a,b)=>b[1]-a[1]).slice(0,40);
    html=ev.map(e=>{if(e[0]==="o"){const a=d.dm[e[2]],b=d.dm[e[3]];if(!a||!b)return "";return `<div class="fe ov"><span class="fe-t mono">${lapOf(e[1])} · ${fmtClock(e[1])}</span><span class="fe-m"><b style="color:${a.col}">${a.c}</b> passes <b style="color:${b.col}">${b.c}</b>${e[4]?` for P${e[4]}`:""}</span></div>`}
      const a=d.dm[e[2]];if(!a)return "";return `<div class="fe pt"><span class="fe-t mono">Lap ${e[3]||"?"} · ${fmtClock(e[1])}</span><span class="fe-m"><b style="color:${a.col}">${a.c}</b> pits${e[5]?` · stop ${e[5].toFixed(1)}s`:""}${e[4]?` · pit lane ${e[4].toFixed(1)}s`:""}</span></div>`}).join("")||'<p class="note">No passes or pit stops yet.</p>';
  }
  box.innerHTML=html;
  box.querySelectorAll("button.rad-play").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(RCX.playingRadio===i)rcStopRadio();else rcPlayRadio(i)});
}
let radioTimer=null;
function rcPlayRadio(i){
  if(RCX.inRadio)return;RCX.inRadio=true;try{rcPlayRadio_(i)}finally{RCX.inRadio=false}
}
function rcPlayRadio_(i){
  const d=RCX.d,r=d&&d.radio[i];if(!r||!r[2])return;const au=$("#rcAudio");
  clearTimeout(radioTimer);try{au.pause()}catch(e){}
  au.src=r[2];RCX.playingRadio=i;rcFeeds(true);
  const p=au.play();if(p&&p.catch)p.catch(err=>{if(err&&err.name==="AbortError")return;RCX.audioOK=false;RCX.playingRadio=null;rcFeeds(true)});
  radioTimer=setTimeout(rcStopRadio,((r[3]||30)+2)*1000);
}
function rcStopRadio(){clearTimeout(radioTimer);const au=$("#rcAudio");try{au.pause()}catch(e){}RCX.playingRadio=null;rcFeeds(true)}
// if F1's server refuses the clip, every radio item falls back to a link that opens it on F1's site
$("#rcAudio").addEventListener("error",()=>{if(!$("#rcAudio").getAttribute("src"))return;RCX.audioOK=false;RCX.playingRadio=null;clearTimeout(radioTimer);rcFeeds(true)});
$("#rcAudio").addEventListener("ended",()=>{if(RCX.playingRadio!=null)rcStopRadio()});

function rcTick(ts){
  if(!RCX.playing){RCX.raf=null;return}
  const dt=Math.min(.25,(ts-(RCX.lastTs||ts))/1000);RCX.lastTs=ts;
  RCX.t=Math.min(RCX.d.tMax,RCX.t+dt*RCX.speed);
  if(RCX.t>=RCX.d.tMax)rcPause();
  RCX.raf=requestAnimationFrame(rcTick);
  try{rcRender(false)}catch(e){console.error(e)}
}
function rcPlay(){if(!RCX.d)return;if(RCX.t>=RCX.d.tMax-1)RCX.t=RCX.d.tMin;RCX.playing=true;RCX.lastTs=0;$("#rcPlay").textContent="Pause";$("#rcPlay").setAttribute("aria-pressed","true");if(!RCX.raf)RCX.raf=requestAnimationFrame(rcTick)}
function rcPause(){RCX.playing=false;$("#rcPlay").textContent="Play";$("#rcPlay").setAttribute("aria-pressed","false")}
function rcLeaderLapStart(k){const d=RCX.d;const lead=d.result&&d.result[0]?d.result[0][1]:d.drivers[0].n;const l=d.byLap[lead]&&d.byLap[lead][k];return l?l.st:null}
function rcJumpLap(delta){
  const d=RCX.d;if(!d)return;if(d.timed){RCX.t=Math.max(d.tMin,Math.min(d.tMax,RCX.t+delta*300));rcRender(true);return}const t=RCX.t;const lead=orderAt(d,t)[0];const s=carState(d,lead,t);
  let k=(s.lap||0)+delta;k=Math.max(1,Math.min(d.total,k));const st=rcLeaderLapStart(k);if(st!=null){RCX.t=st+0.5;rcRender(true)}
}

async function rcOpen(sk){
  const sel=$("#rcSession");
  try{
    $("#rcLoading").hidden=false;
    const d=await rcLoad(sk);RCX.d=d;sel.value=sk;
    const meta=RCX.idx.find(s=>s.sk==sk);const R=meta.round;
    $("#rcTitle").innerHTML=`${FLAG(GP_FLAG[R.short],30)}<span>${esc((LONG_NAMES[R.rd]||R.name).replace(/ GP$/," Grand Prix"))}${meta.type!=="Race"?` <em class="spr">${esc(meta.type)}</em>`:""}</span>`;
    $("#rcSub").textContent=`Round ${R.rd} · ${R.circuit} · ${d.timed?`${Math.round(((d.end||0)-(d.start||0))/60)} min session`:`${d.total} laps`} · ${new Date(meta.date).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}`;
    rcStopRadio();rcBuildShell(d);RCX.t=d.tMin;rcRender(true);$("#rcLoading").hidden=true;
    const w=d.result&&d.result[0]&&d.dm[d.result[0][1]];
    $("#rcResult").innerHTML=(d.result||[]).slice(0,10).map(r=>{const x=d.dm[r[1]];if(!x)return "";const best=Array.isArray(r[6])?r[6].filter(v=>v!=null).pop():d.timed?r[6]:null;return `<span class="rr-chip" style="--team:${x.col}"><b>${r[0]??"–"}</b>${x.c}${best?` <span class="mono rr-t">${fmtLap(best)}</span>`:""}</span>`}).join("");
    $("#rcResH").textContent=d.note?"No times set":d.timed?"Classification · top 10":"Final classification · top 10";
    rcHlBtn();
    if(d.note)$("#rcResult").innerHTML=`<p class="note rc-note">${esc(d.note)}</p>`;
    rcPlay();
  }catch(e){$("#rcLoading").hidden=false;$("#rcLoading").textContent="This replay couldn't load. Check your connection and pick the session again."}
}
async function rcInit(){
  if(RCX.inited){if(RCX.pending){const p=RCX.pending;RCX.pending=null;rcOpen(p)}else if(RCX.d&&!RCX.playing)rcRender(true);return}
  RCX.inited=true;
  try{await rcLoadIndex()}catch(e){$("#rcLoading").textContent="Replays couldn't load. Check your connection and reload the page.";return}
  const sel=$("#rcSession");
  sel.innerHTML=RCX.idx.map(s=>`<option value="${s.sk}">R${s.round.rd} · ${esc(s.round.name)} · ${esc(s.type)}</option>`).join("");
  sel.onchange=()=>{rcPause();rcOpen(+sel.value)};
  const first=RCX.pending||RCX.idx[0].sk;RCX.pending=null;rcOpen(first);
}
$("#rcPlay").onclick=()=>{if(!RCX.playing&&RCX.d){const m=(RCX.idx||[]).find(s=>s.sk==RCX.d.sk);RCX.counted=RCX.counted||{};
  if(m&&m.round&&!RCX.counted[m.sk]){RCX.counted[m.sk]=1;pwTrack(`replay/${m.round.short.toLowerCase()}-${m.type.toLowerCase().replace(/\s+/g,"-")}`)}}
  RCX.playing?rcPause():rcPlay()};
$("#rcSpeed").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;RCX.speed=+b.dataset.s;$("#rcSpeed").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b))});
$("#rcRange").addEventListener("input",e=>{RCX.t=+e.target.value;rcRender(true)});
$("#rcPrev").onclick=()=>rcJumpLap(-1);$("#rcNext").onclick=()=>rcJumpLap(1);
$("#rcStart").onclick=()=>{RCX.t=RCX.d?RCX.d.tMin:0;rcRender(true)};
$("#rcEnd").onclick=()=>{if(RCX.d){RCX.t=RCX.d.timed?RCX.d.tMax-1:RCX.d.tFinish+2;rcRender(true)}};
$("#rcFeedTabs").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;RCX.feed=b.dataset.f;$("#rcFeedTabs").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));rcFeeds(true)});
$("#rcRadioAuto").onchange=e=>{RCX.radioAuto=e.target.checked};
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches("article[data-replay]")){e.preventDefault();e.target.click()}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-replay]");if(!b)return;e.preventDefault();RCX.pending=+b.dataset.replay;if(location.pathname==="/race-centre")rcInit();else go("/race-centre")});

/* ================= SITE SETTINGS — edit these before you go live ================= */
const SITE={
  name:"Pit Wall F1",                      // site name shown in the footer and legal pages
  owner:"Kanathil Manish Nair",            // who runs the site (the legal operator)
  email:"kmanish1996@gmail.com",           // public contact address
  instagram:"pitwall_f1_",                  // Instagram handle without @; leave "" to hide
  domain:"pitwallf1.in",                   // your domain, without https://
  country:"India",                          // where you (the operator) are based; governs the Terms
  city:"[Your city]",                       // courts with jurisdiction under the Terms
  updated:"30 October 2026",                // "last updated" date for all legal pages
  analytics:"",                             // set automatically when goatcounter is filled in
  goatcounter:"pitwallf1",                  // your GoatCounter code (the "xyz" in xyz.goatcounter.com); "" = no analytics
  radioPlayer:false                         // true = play team radio in the page, streamed from F1's servers; false = each clip opens on F1's site
};
/* free, cookie-free visitor counts (GoatCounter) once SITE.goatcounter is set; app sections are counted as /#section */
if(/[?&]embed=dash\b/.test(location.search))document.documentElement.classList.add("embed");
if(SITE.goatcounter&&!document.documentElement.classList.contains("embed")){SITE.analytics="GoatCounter";
  window.goatcounter={path:()=>location.pathname};
  const g=document.createElement("script");g.async=true;g.src="https://gc.zgo.at/count.js";g.dataset.goatcounter=`https://${SITE.goatcounter}.goatcounter.com/count`;document.head.appendChild(g);}
/* count an action (share, retry, replay play) as a GoatCounter event: it shows under "Events" on the dashboard */
function pwTrack(name){try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:name,title:name,event:true})}catch(e){}}
/* ============================================================================ */
const ph=v=>/^\[.*\]$/.test(String(v))?`<mark class="ph" title="Placeholder: edit SITE settings">${esc(v)}</mark>`:esc(v);
const IG_ICON=`<svg class="ig-ic" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.3" fill="currentColor"/></svg>`;
const LEGAL={};
LEGAL.privacy=()=>`
<h1>Privacy Policy</h1>
<p class="lg-upd">Last updated ${esc(SITE.updated)}</p>
<p>This policy explains what information ${esc(SITE.name)} (“we”, “us”), operated by ${ph(SITE.owner)}, handles when you visit ${ph(SITE.domain)}. We built the site to work without accounts, sign-ups or tracking, and we keep data collection to the minimum needed to run it.</p>
<h2>Who is responsible</h2>
<p>${ph(SITE.owner)} is the data controller (the “data fiduciary” under India's Digital Personal Data Protection Act, 2023). You can reach us at ${ph(SITE.email)}.</p>
<h2>What we collect</h2>
<h3>Information you give us</h3>
<p>If you email us, we receive your email address, name (if you include it) and the content of your message. We use it only to reply and keep it for up to 12 months after the conversation ends, unless the law requires longer.</p>
<h3>Information stored in your own browser</h3>
<p>Some features remember your choices using your browser's local storage. This data stays on your device and is never sent to us:</p>
<ul>
<li>the country you pick for ticket prices on the Race travel page</li>
<li>your trip planner settings (race, travellers, nights, hotel level, merch budget)</li>
<li>the items you tick on the first-timer checklist</li>
</ul>
<p>You can clear it at any time through your browser's settings (clear site data). The site works normally without it.</p>
<h3>Race and news alerts (only if you turn them on)</h3>
<p>If you turn on race or big-story alerts, your browser gives us a push subscription: an anonymous web address at your browser's push service (Google, Mozilla, Apple or Microsoft) plus encryption keys, and we store it with the alerts you picked. It contains no name, email or location. We use it only to send the alerts you chose, and delete it when you turn alerts off or when the push service tells us it no longer works. It is stored with our host, Netlify.</p>
<h3>F1 News</h3>
<p>The F1 News page lists stories from other outlets, with links to them. Each story's picture is loaded straight from that outlet's servers (we don't copy it), so when you view the page your browser asks those servers for the picture, as it would on their own site; we tell your browser not to send them the address of the page you are on. Opening a story takes you to the outlet's own site, where its privacy policy applies. Headlines and summaries are written for us by an AI model (Claude, from Anthropic) from the outlets' published headlines and teasers; nothing about you is sent to it.</p>
<h3>Highlights videos</h3>
<p>Highlights buttons link to official videos on the FORMULA 1 YouTube channel, which open on YouTube in a new tab. Nothing is loaded from YouTube on this site; on YouTube, its own privacy policy applies.</p>
<h3>Information collected automatically</h3>
<p>Like any website, our hosting provider records standard server logs when your browser requests a page: IP address, browser type, the page requested, referring page and time. These logs are used for security and to keep the site running, and are deleted on the host's normal schedule.</p>
${SITE.analytics?`<p>We use ${esc(SITE.analytics)}, a privacy-friendly visitor counter, to see how many people visit and which pages they use. It sets no cookies and doesn't store your IP address or any personal data: it counts page views along with the referring site, browser, screen size and country. Blocking it in your browser doesn't affect the site.</p>`:`<p>We do not use analytics, advertising trackers or tracking cookies. If that changes, we will update this policy first.</p>`}
<h2>Third-party services</h2>
<ul>
<li><b>Google Fonts.</b> Our typefaces load from Google's servers, so your browser sends your IP address to Google when the page loads. See <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google's Privacy Policy</a>.</li>
<li><b>Formula 1 team radio.</b> When you play a team radio clip, your browser loads it straight from Formula 1's servers (livetiming.formula1.com), which receive your IP address as part of that request.</li>
<li><b>External links.</b> Links to other sites, including the official team radio clips, take you to services with their own privacy policies. We are not responsible for how they handle your data.</li>
</ul>
<h2>Why we process information</h2>
<p>We process the limited data above to run and secure the site, to answer your messages, and to meet legal obligations. Where the EU or UK GDPR applies, our legal bases are legitimate interests (running and securing the site), your consent (when you contact us) and legal obligation.</p>
<h2>Sharing</h2>
<p>We do not sell, rent or trade personal data. We share it only with our hosting provider so the site can run, or when the law requires us to.</p>
<h2>International transfers</h2>
<p>Our hosting provider and Google may process data in countries other than yours. Where required, these transfers are protected by safeguards such as standard contractual clauses.</p>
<h2>Your rights</h2>
<p>Depending on where you live, including India (DPDP Act 2023), the EU and UK (GDPR), Brazil (LGPD), California (CCPA) and other regions, you may have the right to access, correct or delete your personal data, to withdraw consent, to object to processing, and to complain to a data protection authority. To use these rights, email ${ph(SITE.email)}. We will reply within 30 days.</p>
<h2>Children</h2>
<p>The site is suitable for fans of all ages but is not directed at children, and we do not knowingly collect personal data from anyone under 18. If you believe a child has sent us personal data, contact us and we will delete it.</p>
<h2>Security</h2>
<p>The site is served over HTTPS. No method of transmission is completely secure, but we take reasonable steps to protect the little data we hold.</p>
<h2>Changes</h2>
<p>We may update this policy when the site changes. The date at the top shows the latest version.</p>
<h2>Contact</h2>
<p>Questions about privacy: ${ph(SITE.email)}.</p>`;

LEGAL.terms=()=>`
<h1>Terms and Conditions</h1>
<p class="lg-upd">Last updated ${esc(SITE.updated)}</p>
<p>These terms apply to your use of ${ph(SITE.domain)} (the “site”), operated by ${ph(SITE.owner)}. By using the site you agree to them. If you don't agree, please don't use the site.</p>
<h2>1. Unofficial fan site</h2>
<p>${esc(SITE.name)} is an unofficial, independent fan project. It is not associated in any way with the Formula 1 companies, the FIA, any team, driver or circuit. F1, FORMULA ONE, FORMULA 1, FIA FORMULA ONE WORLD CHAMPIONSHIP, GRAND PRIX and related marks are trade marks of Formula One Licensing B.V. Team names and other marks belong to their owners and are used only to identify them.</p>
<h2>2. Information only</h2>
<p>Standings, results, race replays, lap records, schedules and title calculations are compiled from public sources and may contain errors or delays. They are for entertainment and general information. Always check official sources for anything that matters, such as session times before you travel.</p>
<p>Race replays are rebuilt from published timing data. Car positions between timing points are estimated, so the replay is a close approximation, not an exact record.</p>
<h2>3. Travel prices and estimates</h2>
<p>Ticket prices are taken from official circuit price lists at the time of publication and converted at a fixed exchange rate. Flight, hotel and spending figures are rough planning estimates, not quotes. Real prices vary and race weekends often push them higher. We are not a travel agent and do not sell tickets or travel. Any purchase you make is a contract between you and the seller.</p>
<h2>4. Acceptable use</h2>
<p>You agree not to:</p>
<ul>
<li>use the site for anything unlawful</li>
<li>try to disrupt, overload or gain unauthorised access to the site or its hosting</li>
<li>scrape or copy the site in bulk, or present its content as your own</li>
</ul>
<h2>5. Intellectual property</h2>
<p>The site's design, code, written content and illustrations (including the helmet badges and flag artwork) belong to ${ph(SITE.owner)} unless stated otherwise. Timing data is provided through the OpenF1 project. Official team radio recordings remain the property of their rights holders. We do not host or copy them: clips play directly from Formula 1's own servers, where they are published. If you are a rights holder and want material removed, email ${ph(SITE.email)} and we will act promptly.</p>
<h2>6. Third-party links</h2>
<p>The site links to other websites. We don't control those sites and aren't responsible for their content, products or practices.</p>
<h2>7. No warranty</h2>
<p>The site is provided “as is” and “as available”, without warranties of any kind, express or implied, including accuracy, availability or fitness for a particular purpose.</p>
<h2>8. Limitation of liability</h2>
<p>To the fullest extent the law allows, ${ph(SITE.owner)} is not liable for any indirect, incidental or consequential loss arising from your use of the site, including travel or ticket decisions based on its information. Nothing in these terms limits liability that cannot be limited by law.</p>
<h2>9. Changes</h2>
<p>We may change these terms or the site at any time. The date at the top shows the current version. Continuing to use the site means you accept the updated terms.</p>
<h2>10. Governing law</h2>
<p>These terms are governed by the laws of ${esc(SITE.country)}. The courts of ${ph(SITE.city)}, ${esc(SITE.country)} have exclusive jurisdiction, without affecting any mandatory consumer rights you have where you live.</p>
<h2>11. Contact</h2>
<p>${ph(SITE.email)}</p>`;

LEGAL.about=()=>`
<h1>About us</h1>
<p class="lg-lead">${esc(SITE.name)} is a home for Formula 1 fans who want more than the headlines: live countdowns, standings, the title maths, full race replays with timing and team radio, and practical help planning a trip to a Grand Prix.</p>
<h2>What you'll find here</h2>
<ul>
<li><b>Standings and title fight.</b> Live championship tables, season replays and a calculator showing who can still win it.</li>
<li><b>Race centre.</b> Every 2026 race and sprint replayed lap by lap, with a timing tower, track map, race control messages and team radio.</li>
<li><b>Calendar.</b> Every round with results, sprint winners, lap records and countdowns in your time zone.</li>
<li><b>Race travel.</b> Ticket prices for every circuit in 11 currencies (circuit price lists compiled by GP Destinations), a trip cost planner and first-timer tips.</li>
</ul>
<p><b>No ads, no affiliate links, no paywall.</b> Pit Wall F1 earns nothing from what it shows you or where it sends you.</p>
<h2>Who runs it</h2>
<p>${esc(SITE.name)} is built and run by ${ph(SITE.owner)}, an independent F1 fan. It's not affiliated with Formula 1, the FIA or any team.</p>
<h2>Where the data comes from</h2>
<ul>
<li>Timing, positions, tyres, pit stops, race control and team radio: <a href="https://openf1.org" target="_blank" rel="noopener">OpenF1</a>, an open-source project that publishes Formula 1 live timing data</li>
<li>Standings and results: formula1.com</li>
<li>Lap records: <a href="https://www.lightsoutblog.com/f1-lap-records/" target="_blank" rel="noopener">Lights Out</a></li>
<li>Ticket prices: official circuit price lists compiled by <a href="https://gpdestinations.com/the-definitive-ranking-of-2026-formula-1-ticket-prices/" target="_blank" rel="noopener">GP Destinations</a></li>
<li>Exchange rates: <a href="https://www.x-rates.com" target="_blank" rel="noopener">X-Rates</a></li>
</ul>
<h2>Get in touch</h2>
<p>Spotted a wrong result, have an idea or just want to talk racing? <a href="/contact">Contact us</a>${SITE.instagram?` or find us on Instagram at <a href="https://www.instagram.com/${encodeURIComponent(SITE.instagram)}/" target="_blank" rel="noopener">@${esc(SITE.instagram)}</a>`:""}.</p>`;

LEGAL.contact=()=>`
<h1>Contact us</h1>
<p class="lg-lead">Questions, corrections, partnership ideas or a rights request: we read every message.</p>
<div class="ct-card">
  <span class="label">Email</span>
  <div class="ct-mail"><span class="mono" id="ctMail">${ph(SITE.email)}</span><button type="button" class="btn" id="ctCopy">Copy</button></div>
  <span class="note" id="ctCopied" aria-live="polite"></span>
</div>
${SITE.instagram?`<div class="ct-card ct-ig"><span class="label">Instagram</span><a class="ig" href="https://www.instagram.com/${encodeURIComponent(SITE.instagram)}/" target="_blank" rel="noopener">${IG_ICON}<span><b>@${esc(SITE.instagram)}</b> · race-day updates and highlights. Direct messages are open too.</span></a></div>`:""}
<h2>Send a message</h2>
<form class="ct-form" id="ctForm" novalidate>
  <div class="two">
    <div class="fld"><label class="label" for="ctName">Your name</label><input id="ctName" autocomplete="name"></div>
    <div class="fld"><label class="label" for="ctFrom">Your email</label><input id="ctFrom" type="email" autocomplete="email"></div>
  </div>
  <div class="fld"><label class="label" for="ctTopic">Topic</label>
    <select id="ctTopic"><option>General question</option><option>Data correction</option><option>Feature idea</option><option>Partnership or advertising</option><option>Privacy request</option><option>Copyright or removal request</option></select></div>
  <div class="fld"><label class="label" for="ctMsg">Message</label><textarea id="ctMsg" rows="6"></textarea></div>
  <div class="ct-actions"><button type="submit" class="btn primary">Open in my email app</button><span class="note" id="ctNote">This opens a pre-filled email in your mail app. Nothing is sent from this page.</span></div>
</form>
<h2>What to include</h2>
<ul>
<li><b>Data corrections:</b> the race, session and lap, and what looks wrong.</li>
<li><b>Privacy requests:</b> what you'd like us to access, correct or delete.</li>
<li><b>Removal requests:</b> the material, where it appears and proof that you hold the rights.</li>
</ul>
<p>We usually reply within 3 working days.</p>`;

const LEGAL_ROUTES={privacy:"Privacy Policy",terms:"Terms and Conditions",contact:"Contact us",about:"About us"};
function renderLegal(r){
  const box=$("#legalBody");box.innerHTML=LEGAL[r]();
  const toc=$("#legalToc");const hs=[...box.querySelectorAll("h2")];
  hs.forEach((h,i)=>h.id="lg-"+r+"-"+i);
  $("#p-legal").classList.toggle("no-toc",hs.length<=2);
  toc.innerHTML=hs.length>2?`<div class="label">On this page</div>`+hs.map(h=>`<a href="#" data-to="${h.id}">${esc(h.textContent)}</a>`).join(""):"";
  toc.querySelectorAll("a").forEach(a=>a.onclick=e=>{e.preventDefault();document.getElementById(a.dataset.to).scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"})});
  document.querySelectorAll(".lg-links a").forEach(a=>{if(a.getAttribute("href")==="/"+r)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  if(r==="contact"){
    $("#ctCopy").onclick=()=>{const t=SITE.email;const done=()=>$("#ctCopied").textContent="Copied.";
      try{navigator.clipboard.writeText(t).then(done,()=>{selectText($("#ctMail"));$("#ctCopied").textContent="Selected. Press Ctrl+C or ⌘C to copy."})}catch(e){selectText($("#ctMail"))}};
    $("#ctForm").addEventListener("submit",e=>{e.preventDefault();const msg=$("#ctMsg").value.trim();
      if(!msg){$("#ctNote").textContent="Write a message first.";$("#ctMsg").focus();return}
      const body=`${msg}\n\n— ${$("#ctName").value||"A fan"}${$("#ctFrom").value?` (${$("#ctFrom").value})`:""}`;
      location.href=`mailto:${encodeURIComponent(SITE.email)}?subject=${encodeURIComponent(SITE.name+": "+$("#ctTopic").value)}&body=${encodeURIComponent(body)}`;
      $("#ctNote").textContent=`If nothing opened, email ${SITE.email} directly.`});
  }
}
function selectText(node){try{const r=document.createRange();r.selectNodeContents(node);const s=getSelection();s.removeAllRanges();s.addRange(r)}catch(e){}}
function renderFooter(){
  $("#siteFoot").innerHTML=`
    <p>This website is unofficial and is not associated in any way with the Formula 1 companies. F1, FORMULA ONE, FORMULA 1, FIA FORMULA ONE WORLD CHAMPIONSHIP, GRAND PRIX and related marks are trade marks of Formula One Licensing B.V.</p>
    ${SITE.instagram?`<a class="ig" href="https://www.instagram.com/${encodeURIComponent(SITE.instagram)}/" target="_blank" rel="noopener">${IG_ICON}<span>Follow <b>@${esc(SITE.instagram)}</b> on Instagram</span></a>`:""}
    <nav class="lg-links" aria-label="Legal">${Object.entries(LEGAL_ROUTES).map(([k,v])=>`<a href="/${k}">${v}</a>`).join('<span aria-hidden="true">|</span>')}</nav>
    <p>©${new Date().getFullYear()} ${esc(SITE.name)}. All rights reserved.</p>`;
}

/* ================= GAMES ================= */
const GM_STORE={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
let gmReady=false,gmTab="rx";
const GM_PATH={rx:"reaction-test",race:"qualifying"};
function gmInit(){
  const sub=location.pathname.split("/")[2],fromUrl=sub===GM_PATH.rx?"rx":sub===GM_PATH.race?"race":null;
  if(!gmReady){gmReady=true;rxSetup();dashSetup();
    document.querySelectorAll(".gm-tabs [role=tab]").forEach(b=>b.addEventListener("click",()=>gmShow(b.id==="gmTabRace"?"race":"rx")));
    gmShow(fromUrl||((GM_STORE.get("pw_gm_tab")==="race")?"race":"rx"))}
  else if(fromUrl&&fromUrl!==gmTab)gmShow(fromUrl);
  else gmUrl();
  if(gmTab==="race")dashResize();
}
/* each game has its own address: /games/reaction-test and /games/qualifying */
function gmUrl(){if(document.documentElement.classList.contains("embed")||!/^\/games(\/|$)/.test(location.pathname))return;
  const want="/games/"+GM_PATH[gmTab];if(location.pathname!==want)history.replaceState(null,"",want+location.search)}
function gmShow(t){
  gmTab=t;GM_STORE.set("pw_gm_tab",t);
  $("#gmTabRx").setAttribute("aria-selected",t==="rx");$("#gmTabRace").setAttribute("aria-selected",t==="race");
  $("#gmRx").hidden=t!=="rx";$("#gmRace").hidden=t!=="race";gmUrl();
  if(t==="race"){rxCancel();dashResize()}else dashPause();
}
function gmLeave(){if(!gmReady)return;rxCancel();dashPause()}
const gmVisible=()=>!$("#p-games").hidden;

/* ---------- Lights out reaction test ---------- */
const RX={state:"idle",timers:[],t0:0,hist:[],best:null};
function rxSetup(){
  const b=parseFloat(GM_STORE.get("pw_rx_best"));RX.best=isFinite(b)?b:null;rxStats();
  const st=$("#rxStage");
  st.addEventListener("pointerdown",e=>{if(e.button>0)return;if(e.target.closest(".gm-actions"))return;e.preventDefault();rxPress()});
  $("#rxRetry").addEventListener("click",e=>{e.stopPropagation();pwTrack("retry/reaction-test");rxActions(false);rxStart()});
  $("#rxShareBtn").addEventListener("click",e=>{e.stopPropagation();pwShare(e.currentTarget,rxShareText(RX.last),"https://pitwallf1.in/f1-reaction-test/")});
  document.addEventListener("keydown",e=>{
    if(!gmVisible()||gmTab!=="rx"||e.repeat)return;
    if(e.key!==" "&&e.key!=="Enter")return;
    if(e.target!==st&&e.target.closest&&e.target.closest("button,a,input,select,textarea,[contenteditable]"))return;
    e.preventDefault();rxPress();
  });
}
function rxCols(n){document.querySelectorAll("#rxStage .rx-col").forEach((c,i)=>c.classList.toggle("on",i<n))}
function rxCancel(){rxActions(false);RX.timers.forEach(clearTimeout);RX.timers=[];if(RX.state==="arming"||RX.state==="waiting"||RX.state==="go"){RX.state="idle";rxCols(0);rxMsg("Tap here, or press Space, to start.")}}
function rxMsg(h){$("#rxMsg").innerHTML=h}
/* Share + Retry under the result; Retry only after a jump start */
function rxActions(show,share){const a=$("#rxActions");if(!a)return;a.hidden=!show;$("#rxShareBtn").hidden=!share;const m=a.querySelector(".pw-menu");if(m)m.remove()}
function rxBig(t,cls){const b=$("#rxTime");b.textContent=t;b.className="rx-big mono"+(cls?" "+cls:"")}
function rxPress(){
  const now=performance.now();
  if(RX.state==="idle"||RX.state==="done"){rxStart();return}
  if(RX.state==="arming"||RX.state==="waiting"){
    RX.timers.forEach(clearTimeout);RX.timers=[];RX.state="done";rxCols(0);
    rxBig("JUMP START","bad");rxMsg("You went before the lights went out. That's a <b>drive-through penalty</b>.");rxActions(true,false);
    RX.hist.unshift({js:true});RX.hist=RX.hist.slice(0,5);rxStats();return}
  if(RX.state==="go"){
    const ms=Math.max(0,now-RX.t0);RX.state="done";
    if(ms<100){rxBig((ms/1000).toFixed(3),"bad");rxMsg("Under 0.1 s is a guess, not a reaction, so it doesn't count.");rxActions(true,false);
      RX.hist.unshift({js:true});RX.hist=RX.hist.slice(0,5);rxStats();return}
    const pb=RX.best===null||ms<RX.best;
    if(pb){RX.best=ms;GM_STORE.set("pw_rx_best",ms.toFixed(1))}
    RX.hist.unshift({ms,pb});RX.hist=RX.hist.slice(0,5);
    rxBig((ms/1000).toFixed(3)+"s",pb?"pb":ms<250?"good":"");
    RX.last=ms;rxMsg((pb?"<b>New personal best!</b> ":"")+rxVerdict(ms));rxActions(true,true);rxStats();
  }
}
function rxVerdict(ms){
  const gap=(ms-201)/1000;
  if(ms<=201)return`<b>You beat Bottas!</b> ${(-gap).toFixed(3)}s quicker than his famous 0.201s start in Austria 2017.`;
  if(ms<230)return`<b>F1 driver pace.</b> Just ${gap.toFixed(3)}s off Bottas's 0.201s.`;
  if(ms<260)return`<b>Quick.</b> ${gap.toFixed(3)}s off Bottas, and faster than the average human.`;
  if(ms<330)return`<b>Solid.</b> ${gap.toFixed(3)}s off Bottas. Right where most fans land.`;
  return`<b>Bogged down off the line.</b> ${gap.toFixed(3)}s off Bottas. Watch the last light, not the first.`;
}
function rxLadder(){
  const el=$("#rxLadder");if(!el)return;const pos=ms=>Math.max(0,Math.min(100,(ms-150)/(400-150)*100));
  const mk=(ms,cls,txt)=>`<span class="mk ${cls}" style="left:${pos(ms)}%">${txt}</span>`;
  el.innerHTML='<div class="track"></div>'+mk(201,"bot","BOTTAS<br>0.201")+mk(250,"","HUMAN<br>0.250")+(RX.best!=null?mk(RX.best,"you","YOU "+(RX.best/1000).toFixed(3)):"");
}
function rxStart(){
  rxActions(false);
  RX.state="arming";rxBig("");rxCols(0);rxMsg("Wait for it…");
  for(let i=1;i<=5;i++)RX.timers.push(setTimeout(()=>{rxCols(i);if(i===5){RX.state="waiting";
    RX.timers.push(setTimeout(()=>requestAnimationFrame(()=>{if(RX.state!=="waiting")return;rxCols(0);RX.t0=performance.now();RX.state="go";rxMsg("<b>GO!</b>")}),200+Math.random()*2800))}},i*1000));
}
function rxStats(){
  rxLadder();
  $("#rxBest").textContent=RX.best===null?"–":(RX.best/1000).toFixed(3)+"s";
  const ok=RX.hist.filter(h=>!h.js);$("#rxAvg").textContent=ok.length?(ok.reduce((a,h)=>a+h.ms,0)/ok.length/1000).toFixed(3)+"s":"–";
  $("#rxHist").innerHTML=RX.hist.length?RX.hist.map(h=>h.js?'<li class="js">Jump start</li>':`<li${h.pb?' class="pb"':""}>${(h.ms/1000).toFixed(3)}s${h.pb?" PB":""}</li>`).join(""):'<li style="list-style:none;margin-left:-22px;color:var(--muted)">No attempts yet</li>';
}

/* ---------- share a game result: the phone's share sheet, or a WhatsApp / X / Copy menu ---------- */
function pwShare(btn,text,url){
  const msg=text+" 🏁",full=msg+" "+url,game=/qualifying/.test(url)?"qualifying":"reaction-test";
  if(navigator.share){pwTrack(`share/${game}/phone`);navigator.share({title:"Pit Wall F1",text:msg,url}).catch(()=>{});return}
  const box=btn.parentElement,old=box.querySelector(".pw-menu");if(old){old.remove();return}
  const m=document.createElement("div");m.className="pw-menu pw-share";
  m.innerHTML='<button type="button" class="main" data-k="wa">WhatsApp</button><button type="button" data-k="x">Post on X</button><button type="button" data-k="cp">Copy</button><span class="ok" hidden>Copied!</span>';
  m.addEventListener("pointerdown",e=>e.stopPropagation());
  m.onclick=e=>{const k=(e.target.closest("button")||{}).dataset;if(!k||!k.k)return;e.stopPropagation();pwTrack(`share/${game}/${{wa:"whatsapp",x:"x",cp:"copy"}[k.k]}`);
    if(k.k==="wa")open("https://wa.me/?text="+encodeURIComponent(full),"_blank","noopener");
    else if(k.k==="x")open("https://x.com/intent/post?text="+encodeURIComponent(msg)+"&url="+encodeURIComponent(url),"_blank","noopener");
    else{const ok=m.querySelector(".ok");(navigator.clipboard?navigator.clipboard.writeText(full):Promise.reject()).then(()=>{ok.hidden=false;setTimeout(()=>m.remove(),1400)}).catch(()=>{prompt("Copy this:",full)});return}
    m.remove()};
  box.appendChild(m);
}
const rxShareText=ms=>{const t=(ms/1000).toFixed(3);return ms<=201?`I beat Bottas! My F1 start reaction: ${t}s, quicker than his famous 0.201s. Can you beat me?`:`My F1 start reaction: ${t}s. Bottas did 0.201s. Can you beat me?`};
function dashShare(show){const b=$("#dashShareBtn");if(b)b.hidden=!show;const m=document.querySelector("#dashOver .pw-menu");if(m)m.remove()}
function dashShareText(){const t=D.lastSb,p=qPosition(t);return p===1?`I took POLE in Pit Wall Dash with a ${qFmt(t)}, beating the whole 2026 F1 grid. Can you beat me?`:`I qualified P${p} on the 2026 F1 grid in Pit Wall Dash with a ${qFmt(t)}. Can you beat me?`}

/* ---------- Pit Wall Dash: three-lap qualifying against the grid ---------- */
/* qualifying physics: shared by the player, the reference lap and the ghost.
   The car follows the track by itself; steering moves it across the road.
   Take a corner faster than its grip allows and the car slides wide (understeer). */
const DW=360,DH=560,PY=DH*0.8,QZ=1.3;
const Q={L:12000,HW:74,VMAX:560,VERS:160,VBRAKE:180,VGRASS:170,G0:260,G1:0.2,STEER:190,K:3.45,LAPS:3};
const Q_A=[200,70,20];
const Q_CH=[[2700,900,70],[6300,760,62],[9700,1000,74]];
const qSm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function qOff(d){
  const L=Q.L,lp=((d%L)+L)%L,u=lp/L,tw=2*Math.PI;
  let o=Q_A[0]*Math.sin(tw*2*u)+Q_A[1]*Math.sin(tw*5*u+0.8)+Q_A[2]*Math.sin(tw*9*u+2.1);
  for(const [c,P,a] of Q_CH){const z=(lp-c)/520;o+=a*Math.exp(-z*z)*Math.sin(tw*(lp-c)/P)}
  return o*qSm(lp/900)*qSm((L-lp)/900);
}
const qCX=d=>DW/2+qOff(d);
const qSlope=d=>(qOff(d+6)-qOff(d-6))/12;
/* fastest speed the car can hold at distance d without sliding */
const qVlim=d=>Q.G0/(Math.abs(qSlope(d))+Q.G1);
function qStep(s,inp,dt){
  let dir=inp.dir||0,boost=inp.boost,brake=inp.brake;
  s.vx+=(dir*Q.STEER-s.vx)*Math.min(1,dt*10);
  /* the tyres can give the car at most "grip" of sideways speed: following the bend plus your steering */
  const sl=qSlope(s.d),grip=Math.max(40,Q.G0-Q.G1*s.v),want=sl*s.v+s.vx,got=Math.max(-grip,Math.min(grip,want));
  s.slide=Math.abs(want-got);s.r+=(got-sl*s.v)*dt;
  s.r=Math.max(-Q.HW-60,Math.min(Q.HW+60,s.r));
  const ex=Math.abs(s.r);s.off=ex>Q.HW+9;s.wide=ex>Q.HW+22;
  s.boosting=!!(boost&&s.ers>0.01&&!brake);
  let target=Q.VMAX+(s.boosting?Q.VERS:0);if(brake)target=Q.VBRAKE;if(s.off)target=Math.min(target,Q.VGRASS);
  const rate=target<s.v?(brake?2.8:s.off?3.2:1.0):0.9;
  s.v+=(target-s.v)*Math.min(1,dt*rate);
  if(s.boosting)s.ers=Math.max(0,s.ers-dt*0.32);else if(brake)s.ers=Math.min(1,s.ers+dt*0.12);
  s.d+=s.v*dt;s.x=qCX(s.d)+s.r;s.head=Math.atan(sl+s.vx/Math.max(60,s.v));
}
/* speed you could still slow to by distance dd ahead if you braked now */
const qReach=(v,dd)=>Q.VBRAKE+(v-Q.VBRAKE)*Math.exp(-2.8*dd/Math.max(200,v*0.75));
/* the reference driver (its braking point tuned for the fastest clean lap): brakes just in time for every corner, uses ERS where it's flat out */
function qBot(s){
  let brake=false,far=1e9;
  for(let k=0;k<=s.v*0.9;k+=12){if(qVlim(s.d+k)<qReach(s.v,k+0.2*s.v)+4){brake=true;break}}
  for(let k=0;k<=s.v*1.2;k+=20)far=Math.min(far,qVlim(s.d+k));
  return{dir:Math.max(-1,Math.min(1,-s.r/10)),boost:!brake&&far>Q.VMAX+Q.VERS,brake};
}
function qNew(d,v){const s={d,r:0,v,vx:0,ers:1,spin:0};s.x=qCX(d);s.head=0;return s}
/* reference flying lap sampled every 20 units: time and x at each distance */
function qReference(){
  const s=qNew(-4000,Q.VMAX),dt=1/240,N=Q.L/20;
  const T=new Float32Array(N+1),X=new Float32Array(N+1);let t=0,i=0,crossed=false,off=0;
  while(i<=N){
    const prev=s.d;qStep(s,qBot(s),dt);
    if(!crossed&&prev<0&&s.d>=0){crossed=true;t=-(s.d)/s.v;s.ers=1}
    if(crossed){t+=dt;if(s.off)off+=dt;while(i<=N&&s.d>=i*20){T[i]=t-(s.d-i*20)/s.v;X[i]=s.x;i++}}
  }
  return{T,X,lap:T[N],off};
}
const qFmt=gs=>{if(gs==null||!isFinite(gs))return"–";const s=gs*Q.K,m=Math.floor(s/60);return m+":"+(s-m*60).toFixed(3).padStart(6,"0")};
const fmtGap=gs=>(gs<0?"-":"+")+(Math.abs(gs)*Q.K).toFixed(3);
const D={state:"idle",raf:0,team:"Ferrari",keys:{},touch:new Map(),boostTouch:false,brakeTouch:false,fx:[],scale:1,acc:0,
  s:null,t:0,lap:0,lapT0:0,del:false,laps:[],sec:[null,null,null],secT0:0,secIdx:0,coolT:0,ref:null,grid:null,best:null,sBest:[null,null,null]};
function qRng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function qBuildGrid(){
  /* the 22 race drivers: each team's two highest scorers this season */
  const byTeam={};DRIVERS.forEach(d=>{(byTeam[d.team]=byTeam[d.team]||[]).push(d)});
  const field=Object.values(byTeam).flatMap(a=>a.slice().sort((x,y)=>y.pts-x.pts).slice(0,2));
  field.sort((a,b)=>b.pts-a.pts);
  const R=qRng(2026),opt=D.ref.lap;
  const g=field.map((d,i)=>({code:d.code,name:d.first+" "+d.last,team:d.team,t:opt*(1.045+i*0.0068+R()*0.006)}));
  g.sort((a,b)=>a.t-b.t);
  /* best sectors on the sheet: the reference lap's split, at pole pace, a touch quicker */
  const N=D.ref.T.length-1,f=[D.ref.T[Math.round(N/3)],D.ref.T[Math.round(2*N/3)]-D.ref.T[Math.round(N/3)],D.ref.lap-D.ref.T[Math.round(2*N/3)]].map(x=>x/D.ref.lap);
  D.secBest=f.map(x=>x*g[0].t*0.997);
  return g;
}
function qSheet(myBest){
  const rows=D.grid.map(r=>({...r}));if(myBest!=null)rows.push({code:"YOU",name:"You",team:D.team,t:myBest,me:true});
  rows.sort((a,b)=>a.t-b.t);return rows;
}
function qPosition(t){return qSheet(t).findIndex(r=>r.me)+1}
function qTarget(){
  /* who to chase: the driver just ahead of your best, or the pole-sitter */
  if(D.best==null)return D.grid[0];
  const ahead=D.grid.filter(r=>r.t<D.best);return ahead.length?ahead[ahead.length-1]:D.grid[0];
}
function qRenderSheet(){
  const rows=qSheet(D.best),pole=rows[0].t;
  $("#qSheet").innerHTML=rows.map((r,i)=>`<li${r.me?' class="me"':""}><span>P${i+1}</span><i style="--c:${tc(r.team)}"></i><span>${r.code}</span><span>${qFmt(r.t)}</span><span class="g">${i?fmtGap(r.t-pole):""}</span></li>`).join("");
  $("#dashBest").textContent=D.best!=null?qFmt(D.best):"–";
  const p=D.best!=null?qPosition(D.best):null;
  $("#dashPos").textContent=p?`P${p} of 23 on the grid`:"Set a lap to join the timing sheet";
}
function dashSetup(){
  D.cv=$("#dashCv");D.ctx=D.cv.getContext("2d");
  D.ref=qReference();D.grid=qBuildGrid();
  const b=parseFloat(GM_STORE.get("pw_quali_best"));D.best=isFinite(b)?b:null;
  const saved=GM_STORE.get("pw_dash_team");if(saved&&TEAMS[saved])D.team=saved;
  const tw=$("#dashTeams");
  tw.innerHTML=Object.entries(TEAMS).map(([k,t])=>`<button type="button" role="radio" aria-checked="${k===D.team}" data-team="${esc(k)}" style="--c:${t.c}"><i></i>${esc(t.short)}</button>`).join("");
  tw.addEventListener("click",e=>{const b=e.target.closest("[data-team]");if(!b)return;D.team=b.dataset.team;GM_STORE.set("pw_dash_team",D.team);
    tw.querySelectorAll("[data-team]").forEach(x=>x.setAttribute("aria-checked",x===b));qRenderSheet();dashDraw()});
  $("#dashGo").addEventListener("click",()=>{if(D.state==="paused")dashResume();else{if(D.state==="over")pwTrack("retry/qualifying");dashStart()}});
  $("#dashShareBtn").addEventListener("click",e=>pwShare(e.currentTarget,dashShareText(),"https://pitwallf1.in/f1-qualifying-game/"));
  $("#dashTeamBtn").addEventListener("click",dashIntro);
  const live=()=>D.state==="out"||D.state==="lap";
  addEventListener("keydown",e=>{
    if(!gmVisible()||gmTab!=="race")return;
    const k=e.key.toLowerCase();
    if((k==="p"||k==="escape")&&live()){dashPause();return}
    if(k==="p"&&D.state==="paused"){dashResume();return}
    if(["arrowleft","arrowright","arrowup","arrowdown","a","d","w","s"," "].includes(k)&&live()){e.preventDefault();D.keys[k]=true}
  });
  addEventListener("keyup",e=>{D.keys[e.key.toLowerCase()]=false});
  const wrap=$("#dashWrap");
  const steer=e=>{const r=D.cv.getBoundingClientRect();D.touch.set(e.pointerId,(e.clientX-r.left)/r.width<0.5?-1:1)};
  wrap.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"||e.target.closest(".dash-over,.dash-pad"))return;if(!live())return;e.preventDefault();steer(e)});
  wrap.addEventListener("pointermove",e=>{if(D.touch.has(e.pointerId))steer(e)});
  ["pointerup","pointercancel","pointerleave"].forEach(t=>wrap.addEventListener(t,e=>D.touch.delete(e.pointerId)));
  const pad=(id,key)=>{const b=$(id);b.addEventListener("pointerdown",e=>{e.preventDefault();D[key]=true;b.classList.add("on")});
    ["pointerup","pointercancel","pointerleave"].forEach(t=>b.addEventListener(t,()=>{D[key]=false;b.classList.remove("on")}))};
  pad("#dashBoost","boostTouch");pad("#dashBrake","brakeTouch");
  document.addEventListener("visibilitychange",()=>{if(document.hidden)dashPause()});
  addEventListener("resize",()=>{if(gmVisible()&&gmTab==="race")dashResize()});
  D.s=qNew(-1400,0);D.corners=qCorners();
  qRenderSheet();dashIntro();dashResize();
}
function qCorners(){
  const out=[];let prev=qVlim(-20),cur=qVlim(0);
  for(let d=20;d<=Q.L;d+=20){const nx=qVlim(d);if(cur<prev&&cur<=nx&&cur<Q.VMAX-40)out.push({d:d-20,v:cur,dir:Math.sign(qSlope(d-20))});prev=cur;cur=nx}
  return out;
}
function dashIntro(){
  const tg=qTarget(),p=D.best!=null?qPosition(D.best):null;
  $("#dashTitle").textContent="Qualifying";
  $("#dashSub").innerHTML=`<p>Three flying laps around Pit Wall Park. Your best lap counts, and putting all four wheels off the track deletes the lap. The car follows the track: you steer across it, and if you arrive too fast you slide wide. Brake when the line turns red, and use ERS on the green straights.</p>
    <p class="q-target">${D.best==null?`Pole to beat: <b>${tg.code} ${qFmt(tg.t)}</b>`:p===1?`You're on pole with <b>${qFmt(D.best)}</b>. Can you go faster?`:`You're P${p}. Next to beat: <b>${tg.code} ${qFmt(tg.t)}</b>`}</p>`;
  $("#dashTeams").hidden=false;$("#dashKeys").hidden=false;$("#dashTeamBtn").hidden=true;$("#dashGo").textContent=D.best==null?"Leave the garage":"Go again";dashShare(false);
}
function dashResize(){
  if(!D.cv)return;const wrap=$("#dashWrap"),host=wrap.parentElement;
  const hh=(document.querySelector("header")||{}).offsetHeight||0;
  const avail=Math.min(host.clientWidth||DW,560,Math.max(280,(innerHeight-hh-24)*DW/DH));
  wrap.style.maxWidth=Math.round(avail)+"px";
  const cw=wrap.clientWidth||avail,dpr=Math.min(devicePixelRatio||1,2);
  D.cv.width=Math.round(cw*dpr);D.cv.height=Math.round(cw*DH/DW*dpr);
  D.scale=cw*dpr/DW;dashDraw();
}
function dashStart(){
  D.s=qNew(-1400,380);
  Object.assign(D,{state:"out",t:0,lap:0,lapT0:0,del:false,laps:[],sec:[null,null,null],secIdx:0,secT0:0,coolT:0,acc:0,fx:[],sBest:[null,null,null],target:qTarget()});
  D.keys={};D.touch.clear();
  D.fx.push({x:DW/2,y:DH*0.3,t:0,txt:"OUT LAP",c:"#fff",big:1});
  $("#dashOver").hidden=true;dashShare(false);$("#dashHud").hidden=false;$("#dashBoost").hidden=false;$("#dashBrake").hidden=false;
  ["#hudS1","#hudS2","#hudS3"].forEach(i=>$(i).className="");
  $("#hudDeltaL").textContent="Δ "+D.target.code;$("#hudBest").textContent="–";
  dashFocus();dashLoop();
}
function dashFocus(){const w=$("#dashWrap"),hh=(document.querySelector("header")||{}).offsetHeight||0,r=w.getBoundingClientRect();
  if(r.top<hh||r.bottom>innerHeight)scrollBy({top:r.top-hh-(Math.max(0,innerHeight-hh-r.height)/2),behavior:reduce?"auto":"smooth"})}
function dashPause(){
  if(D.state!=="out"&&D.state!=="lap")return;D.prev=D.state;D.state="paused";cancelAnimationFrame(D.raf);
  $("#dashTitle").textContent="Paused";$("#dashSub").innerHTML="<p>Box, box. The session clock stops while you're in the garage.</p>";
  $("#dashTeams").hidden=true;$("#dashTeamBtn").hidden=true;$("#dashGo").textContent="Resume";dashShare(false);$("#dashOver").hidden=false;
}
function dashResume(){if(D.state!=="paused")return;D.state=D.prev||"lap";D.keys={};$("#dashOver").hidden=true;dashLoop()}
function dashLoop(){D.last=performance.now();cancelAnimationFrame(D.raf);const f=t=>{const dt=Math.min(0.05,(t-D.last)/1000);D.last=t;
  try{dashStep(dt)}catch(err){console.error(err)}dashDraw();if(D.state==="out"||D.state==="lap"||D.state==="cool")D.raf=requestAnimationFrame(f)};D.raf=requestAnimationFrame(f)}
/* ghost: where the target driver is, this many seconds into the lap */
function qGhostLp(tl,ratio){const T=D.ref.T,n=T.length-1,tt=tl/ratio;if(tt>=T[n])return null;let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;if(T[m]<=tt)lo=m;else hi=m}
  const f=(tt-T[lo])/Math.max(1e-6,T[hi]-T[lo]);return{lp:(lo+f)*20,x:D.ref.X[lo]+(D.ref.X[hi]-D.ref.X[lo])*f}}
function qRefT(lp){const i=Math.max(0,Math.min(D.ref.T.length-2,Math.floor(lp/20))),f=lp/20-i;return D.ref.T[i]+(D.ref.T[i+1]-D.ref.T[i])*f}
function dashStep(dt){
  D.fx=D.fx.filter(f=>(f.t+=dt)<1.1);
  const s=D.s,k=D.keys;
  if(D.state==="cool"){D.coolT+=dt;D.acc+=dt;while(D.acc>=1/240){D.acc-=1/240;qStep(s,{dir:Math.max(-1,Math.min(1,-s.r/30)),brake:s.v>380},1/240)}if(D.coolT>1.6)dashOver();return}
  const touchDir=[...D.touch.values()].reduce((a,b)=>a+b,0);
  const inp={dir:Math.max(-1,Math.min(1,((k.arrowleft||k.a)?-1:0)+((k.arrowright||k.d)?1:0)+touchDir)),
    boost:!!(k.arrowup||k.w||k[" "]||D.boostTouch),brake:!!(k.arrowdown||k.s||D.brakeTouch)};
  D.acc+=dt;
  while(D.acc>=1/240){
    D.acc-=1/240;const prev=s.d;qStep(s,inp,1/240);D.t+=1/240;
    const L=Q.L,nPrev=Math.floor(prev/L),nNow=Math.floor(s.d/L);
    if(D.state==="lap"&&s.wide&&!D.del){D.del=true;D.fx.push({x:DW/2,y:DH*0.3,t:0,txt:"TRACK LIMITS · LAP DELETED",c:"#ff5a52"})}
    // sector splits
    if(D.state==="lap"){const lp=s.d-D.lap*L+L,si=lp>=2*L/3?2:lp>=L/3?1:0;
      if(si>D.secIdx){qSector(D.secIdx,D.t-D.secT0);D.secIdx=si;D.secT0=D.t}}
    if(nNow>nPrev){ // crossed the line
      const tCross=D.t-(s.d-nNow*L)/Math.max(1,s.v);
      if(D.state==="lap"){qSector(2,tCross-D.secT0);qLapDone(tCross-D.lapT0)}
      s.ers=1;
      if(D.laps.length>=Q.LAPS){D.state="cool";D.coolT=0;break}
      D.state="lap";D.lap=nNow+1;D.lapT0=tCross;D.secT0=tCross;D.secIdx=0;D.del=false;
      ["#hudS1","#hudS2","#hudS3"].forEach(i=>$(i).className="");
    }
  }
}
function qSector(i,t){
  const el=$("#hudS"+(i+1));if(!el||D.del){if(el)el.className="";return}
  let cls="yel";if(t<D.secBest[i]){cls="pur";D.secBest[i]=t}else if(D.sBest[i]==null||t<D.sBest[i])cls="grn";
  if(D.sBest[i]==null||t<D.sBest[i])D.sBest[i]=t;el.className=cls;
}
function qLapDone(t){
  const valid=!D.del;D.laps.push({t,valid});
  if(!valid){D.fx.push({x:DW/2,y:DH*0.24,t:0,txt:"Lap deleted",c:"#ff5a52",big:1});return}
  const sessBest=Math.min(...D.laps.filter(l=>l.valid).map(l=>l.t));
  $("#hudBest").textContent=qFmt(sessBest);
  const p=qPosition(t);
  D.fx.push({x:DW/2,y:DH*0.24,t:0,txt:qFmt(t)+"  P"+p,c:p===1?"#B54BE8":t<=sessBest?"#2FD480":"#FFC93C",big:1});
}
function dashOver(){
  D.state="over";cancelAnimationFrame(D.raf);
  $("#dashBoost").hidden=true;$("#dashBrake").hidden=true;D.brakeTouch=D.boostTouch=false;
  const valid=D.laps.filter(l=>l.valid).map(l=>l.t),sb=valid.length?Math.min(...valid):null;
  const pb=sb!=null&&(D.best==null||sb<D.best);
  if(pb){D.best=sb;GM_STORE.set("pw_quali_best",sb.toFixed(4))}
  const lapsHtml=`<div class="q-laps">${D.laps.map((l,i)=>`<span class="${!l.valid?"del":l.t===sb?"best":""}">L${i+1} ${qFmt(l.t)}</span>`).join("")}</div>`;
  if(sb==null){
    $("#dashTitle").textContent="No time set";
    $("#dashSub").innerHTML=`<p>All three laps were deleted for track limits. Brake a little earlier for the chicanes and keep it between the white lines.</p>${lapsHtml}`;
  }else{
    const p=qPosition(sb),rows=qSheet(sb),me=rows.findIndex(r=>r.me),pole=rows[0].t;
    const title=p===1?"POLE POSITION!":p<=10?`P${p} · Into Q3`:p<=16?`P${p} · Out in Q2`:`P${p} · Out in Q1`;
    $("#dashTitle").textContent=title;
    const mini=rows.slice(Math.max(0,Math.min(me-2,rows.length-5)),Math.max(0,Math.min(me-2,rows.length-5))+5);
    $("#dashSub").innerHTML=`<p class="q-target">${p===1?`<b>${qFmt(sb)}</b>, ${fmtGap(sb-qSheet(null)[0].t).replace("-","")}s clear of ${qSheet(null)[0].code}`:`<b>${qFmt(sb)}</b>, ${fmtGap(sb-pole)} to pole`}${pb?" · new personal best":""}</p>${lapsHtml}
      <ol class="q-mini">${mini.map(r=>{const i=rows.indexOf(r);return`<li${r.me?' class="me"':""}><span>P${i+1}</span><i style="--c:${tc(r.team)}"></i><span>${r.code}</span><span>${qFmt(r.t)}</span><span class="g">${i?fmtGap(r.t-pole):""}</span></li>`}).join("")}</ol>`;
    if(p===1)qConfetti();
  }
  qRenderSheet();
  $("#dashTeams").hidden=true;$("#dashKeys").hidden=true;$("#dashTeamBtn").hidden=false;$("#dashGo").textContent="Retry";D.lastSb=sb;dashShare(sb!=null);$("#dashOver").hidden=false;
}
/* pole position: a burst of purple, team colours and chequered flags over the game */
function qConfetti(){
  if(reduce)return;const wrap=$("#dashWrap"),cv=document.createElement("canvas");cv.className="q-confetti";wrap.appendChild(cv);
  const W=wrap.clientWidth,H=wrap.clientHeight,dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;const c=cv.getContext("2d");c.scale(dpr,dpr);
  const cols=["#B54BE8","#E3C4FF",TEAMS[D.team].c,"#FFFFFF","#E9C46A"],P=[];
  for(let i=0;i<120;i++)P.push({x:W/2+(Math.random()-.5)*60,y:H*0.32,vx:(Math.random()-.5)*520,vy:-200-Math.random()*420,r:Math.random()*6,va:(Math.random()-.5)*12,
    c:cols[i%cols.length],w:5+Math.random()*6,h:3+Math.random()*4,e:i%9===0?"🏁":i%17===0?"🏆":null});
  let last=performance.now(),t0=last;
  const f=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;c.clearRect(0,0,W,H);
    for(const q of P){q.vy+=620*dt;q.vx*=0.99;q.x+=q.vx*dt;q.y+=q.vy*dt;q.r+=q.va*dt;c.save();c.translate(q.x,q.y);c.rotate(q.r);
      if(q.e){c.font="20px serif";c.fillText(q.e,-10,8)}else{c.fillStyle=q.c;c.fillRect(-q.w/2,-q.h/2,q.w,q.h)}c.restore()}
    if(now-t0<2600)requestAnimationFrame(f);else cv.remove()};
  requestAnimationFrame(f);
}
function dashCar(ctx,x,y,col,tilt,alpha){
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt||0);ctx.scale(1/QZ,1/QZ);ctx.globalAlpha=alpha==null?1:alpha;
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.fillRect(-12,-22,26,48);
  ctx.fillStyle="#0b0b0b";ctx.fillRect(-13,-18,6,11);ctx.fillRect(7,-18,6,11);ctx.fillRect(-14,8,7,13);ctx.fillRect(7,8,7,13);
  ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,-26);ctx.lineTo(3,-13);ctx.lineTo(8,-4);ctx.lineTo(8,13);ctx.lineTo(4,20);ctx.lineTo(-4,20);ctx.lineTo(-8,13);ctx.lineTo(-8,-4);ctx.lineTo(-3,-13);ctx.closePath();ctx.fill();
  ctx.fillRect(-12,-25,24,4);ctx.fillStyle="#111";ctx.fillRect(-12,20,24,5);ctx.fillStyle=col;ctx.fillRect(-12,21,24,2);
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.fillRect(-1.5,4,3,14);
  ctx.fillStyle="#0a0a0a";ctx.beginPath();ctx.ellipse(0,-1,3.6,6,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#f5f5f5";ctx.beginPath();ctx.arc(0,0,2.6,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#222";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-4,-6);ctx.quadraticCurveTo(0,-9,4,-6);ctx.stroke();
  ctx.restore();
}
function dashDraw(){
  const ctx=D.ctx;if(!ctx||!D.s)return;const s=D.s;ctx.setTransform(D.scale,0,0,D.scale,0,0);
  const cam=qCX(s.d),L=Q.L,HW=Q.HW/QZ,KB=9/QZ;
  const SX=wx=>DW/2+(wx-cam)/QZ,SY=d=>PY-(d-s.d)/QZ;
  const live=D.state==="out"||D.state==="lap"||D.state==="cool";
  for(let y=-8;y<DH+8;y+=4){
    const d=s.d+(PY-y)*QZ,c=SX(qCX(d)),band=Math.floor(d/60)&1,lp=((d%L)+L)%L;
    ctx.fillStyle=band?"#1f6b2c":"#237a32";ctx.fillRect(0,y,DW,4);
    ctx.fillStyle=band?"#2c3038":"#30343d";ctx.fillRect(c-HW,y,HW*2,4);
    const kb=Math.floor(d/22)&1;ctx.fillStyle=kb?"#E10600":"#f2f2f2";ctx.fillRect(c-HW-KB,y,KB,4);ctx.fillRect(c+HW,y,KB,4);
    ctx.fillStyle="rgba(255,255,255,.8)";ctx.fillRect(c-HW+2,y,1.5,4);ctx.fillRect(c+HW-3.5,y,1.5,4);
    if(lp<20){const sq=7,row=Math.floor(lp/5)&1;for(let x=c-HW,i=0;x<c+HW;x+=sq,i++){ctx.fillStyle=(i+row)&1?"#111":"#fafafa";ctx.fillRect(x,y,Math.min(sq,c+HW-x),4)}}
    else if(Math.abs(lp-L/3)<4||Math.abs(lp-2*L/3)<4){ctx.fillStyle="rgba(181,75,232,.7)";ctx.fillRect(c-HW,y,HW*2,3)}
    /* racing-line assist: green flat out, amber a slower corner ahead, red brake now */
    else if(y<PY+30){const ahead=d-s.d;if(ahead>-40){const vl=qVlim(d);let col="rgba(47,212,128,.55)";
      if(live&&ahead>0&&vl<qReach(s.v,Math.max(0,ahead-0.06*s.v))+4)col="rgba(255,60,50,.9)";else if(vl<s.v+20)col="rgba(255,201,60,.8)";
      ctx.fillStyle=col;ctx.fillRect(c-1.5,y,3,4)}}
  }
  /* corner signs: which way it turns and how fast you can take it */
  ctx.textAlign="center";ctx.textBaseline="middle";
  for(const cn of D.corners||[])for(const base of [Math.floor(s.d/L)*L,Math.floor(s.d/L)*L+L]){
    const d=base+cn.d-cn.v*0.9,y=SY(d);if(y<-30||y>DH+30)continue;
    const side=cn.dir>0?-1:1,x=SX(qCX(d))+side*(HW+KB+20);
    ctx.fillStyle="#f4f4f4";ctx.fillRect(x-17,y-15,34,30);ctx.fillStyle="#E10600";ctx.fillRect(x-17,y-15,34,4);
    ctx.fillStyle="#111";ctx.font='900 13px "Saira Condensed","Arial Narrow",sans-serif';ctx.fillText(cn.dir>0?"↱":"↰",x,y-3);
    ctx.font='700 9px "JetBrains Mono",monospace';ctx.fillText(Math.round(cn.v*0.435),x,y+9)}
  /* ghost of the driver you're chasing */
  if(D.state==="lap"&&D.target){const g=qGhostLp(D.t-D.lapT0,D.target.t/D.ref.lap);
    if(g){const gd=D.lap*L-L+g.lp,y=SY(gd);if(y>-40&&y<DH+40){const gx=SX(g.x);dashCar(ctx,gx,y,tc(D.target.team),Math.atan(qSlope(gd)),0.42);
      ctx.fillStyle="rgba(255,255,255,.85)";ctx.font='700 10px "JetBrains Mono",monospace';ctx.fillText(D.target.code,gx,y-28)}}}
  const px=SX(s.x),col=TEAMS[D.team].c;
  dashCar(ctx,px,PY,col,s.head||0,1);
  if(live&&s.slide>70){ctx.fillStyle="rgba(20,20,20,.5)";ctx.fillRect(px-9,PY+14,3,10);ctx.fillRect(px+6,PY+14,3,10);ctx.fillStyle="rgba(255,201,60,.95)";ctx.font='italic 900 14px "Saira Condensed","Arial Narrow",sans-serif';ctx.fillText("TOO FAST",px,PY-36)}
  if(s.boosting){ctx.fillStyle="rgba(255,201,60,.6)";for(let i=0;i<3;i++)ctx.fillRect(px-5+i*4,PY+20,2,6+Math.random()*12)}
  if(D.state!=="idle"&&D.state!=="over"){
    ctx.textAlign="center";ctx.fillStyle="rgba(5,7,10,.6)";ctx.fillRect(DW/2-34,DH-46,68,40);ctx.font='italic 900 24px "Saira Condensed","Arial Narrow",sans-serif';ctx.fillStyle="#fff";
    ctx.fillText(Math.round(s.v*0.435)+"",DW/2,DH-30);ctx.font='700 9px "JetBrains Mono",monospace';ctx.fillStyle="rgba(255,255,255,.7)";ctx.fillText("KM/H",DW/2,DH-14);
    if(D.del&&D.state==="lap"){ctx.fillStyle="rgba(225,6,0,.85)";ctx.fillRect(0,96,DW,20);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font='700 11px "JetBrains Mono",monospace';ctx.fillText("LAP DELETED · TRACK LIMITS",DW/2,106)}
  }
  ctx.textAlign="center";ctx.textBaseline="middle";
  for(const f of D.fx){ctx.globalAlpha=Math.max(0,1-f.t/1.1);ctx.fillStyle=f.c;ctx.font=`italic 900 ${f.big?30:18}px "Saira Condensed","Arial Narrow",sans-serif`;ctx.fillText(f.txt,f.x,f.y-f.t*30);ctx.globalAlpha=1}
  if(D.state==="out"||D.state==="lap"||D.state==="cool"){
    $("#hudLap").textContent=D.state==="out"?"Out":D.state==="cool"?"In":`${Math.min(D.lap,Q.LAPS)}/${Q.LAPS}`;
    const tl=D.state==="lap"?D.t-D.lapT0:null;$("#hudTime").textContent=tl==null?"–":qFmt(tl);
    const dEl=$("#hudDelta");
    if(D.state==="lap"&&D.target&&!D.del){const lp=s.d-(D.lap-1)*L,dlt=tl-qRefT(lp)*(D.target.t/D.ref.lap);dEl.textContent=fmtGap(dlt);dEl.className="mono "+(dlt<0?"neg":"pos")}
    else{dEl.textContent=D.del?"DEL":"–";dEl.className="mono"}
    $("#hudErs").style.width=Math.round(s.ers*100)+"%";
  }
}

/* ================= TRACKS: 3D / 2D circuit explorer ================= */
/* circuit facts; shape, height and telemetry come from data/tracks/<slug>.json (scripts/build_track.py).
   Lengths, corner counts and first-race years: Wikipedia's list of Formula One circuits (Albert Park's corner count: F1/Autosport).
   {ELEV} {VMAX} {VMIN} {FT} {DRV} {YEAR} are filled in from the lap data. */
const TRACK_INFO={
  "albert-park":{name:"Albert Park",full:"Albert Park Circuit",city:"Melbourne",flag:"au",rd:1,length:5.278,turns:14,firstGP:1996,bits:[
    "<b>A race track in a city park.</b> The circuit runs on Albert Park's everyday roads and loops around Albert Park Lake. It's a temporary street circuit, built up for race week.",
    "<b>The season opener's home since 1996,</b> when the Australian Grand Prix moved to Melbourne from Adelaide.",
    "<b>Rebuilt for speed in 2022.</b> The old Turn 9–10 chicane was removed and Turn 6 widened by more than 7.5 m, worth about 70 km/h there. The changes were expected to cut lap times by around five seconds, and the corner count dropped from 16 to 14.",
    "<b>Almost pancake flat.</b> On the pole lap, the highest and lowest points of the track are only {ELEV} m apart, so the 3D view exaggerates the height to make it visible.",
    "<b>Michael Schumacher won here four times,</b> more than any other driver."]},
  "shanghai":{name:"Shanghai",full:"Shanghai International Circuit",city:"Shanghai",flag:"cn",rd:2,length:5.451,turns:16,firstGP:2004,bits:[
    "<b>Shaped like a word.</b> The layout follows the Chinese character 上 (shàng), meaning \"above\" or \"rise\", the first character of Shanghai's name.",
    "<b>A first corner that never seems to end.</b> Turns 1 and 2 keep tightening as they curl back on themselves, so drivers brake and turn at the same time for a long way.",
    "<b>Built on marshland.</b> The track sits on a foundation of polystyrene blocks to stop it sinking into the soft ground.",
    "<b>A huge back straight</b> of around 1.2 km into the Turn 14 hairpin, the best overtaking spot on the lap."]},
  "suzuka":{name:"Suzuka",full:"Suzuka International Racing Course",city:"Suzuka",flag:"jp",rd:3,length:5.807,turns:18,firstGP:1987,bits:[
    "<b>A figure of eight.</b> It's the only track on the calendar that crosses over itself, with the back straight running over a bridge above the first part of the lap.",
    "<b>Built by Honda</b> in 1962 as a test track, and still owned by a Honda company.",
    "<b>The S Curves and 130R.</b> The flowing first sector and the near-flat-out 130R left-hander are among the most respected corners in racing.",
    "<b>Where titles are won.</b> Suzuka has settled many world championships, including the Senna–Prost collisions of 1989 and 1990.",
    "<b>Real hills.</b> The pole lap climbs and falls {ELEV} m between its lowest and highest points."]},
  "miami":{name:"Miami",full:"Miami International Autodrome",city:"Miami Gardens",flag:"us",rd:4,length:5.412,turns:19,firstGP:2022,bits:[
    "<b>Built around a stadium.</b> The track winds around Hard Rock Stadium, home of the NFL's Miami Dolphins, in Miami Gardens.",
    "<b>The famous fake marina.</b> The yachts in the \"marina\" sit on a painted deck with no water underneath.",
    "<b>A tight, twisty chicane</b> at Turns 14–15 sits beside very fast sections, so the cars need to be good at both.",
    "<b>Flat out for top speed.</b> The pole lap peaked at {VMAX} km/h on the long back straight."]},
  "montreal":{name:"Montréal",full:"Circuit Gilles Villeneuve",city:"Montréal",flag:"ca",rd:5,length:4.361,turns:14,firstGP:1978,bits:[
    "<b>On an island.</b> The circuit is on Île Notre-Dame, a man-made island in the St Lawrence River built for the Expo 67 world's fair.",
    "<b>The Wall of Champions.</b> The wall at the exit of the final chicane got its name in 1999, when Damon Hill, Michael Schumacher and Jacques Villeneuve all crashed into it.",
    "<b>Named after Gilles Villeneuve,</b> who won the first Grand Prix held here in 1978.",
    "<b>Stop, go, stop, go.</b> Long straights into slow chicanes make it hard on brakes: the slowest point of the pole lap was {VMIN} km/h."]},
  "monaco":{name:"Monaco",full:"Circuit de Monaco",city:"Monte Carlo",flag:"mc",rd:6,length:3.337,turns:19,firstGP:1950,bits:[
    "<b>The shortest and slowest lap of the season,</b> squeezed between the barriers on the streets of Monte Carlo.",
    "<b>The slowest corner in F1.</b> The Fairmont hairpin dropped the pole lap to just {VMIN} km/h.",
    "<b>A tunnel on the track.</b> Cars race through the tunnel under the Fairmont hotel, the only one on the calendar, flat out from darkness into daylight.",
    "<b>On the calendar since 1950,</b> the first season of the world championship.",
    "<b>Up and down the hill.</b> From the harbour up to Casino Square and back, the lap covers {ELEV} m of height."]},
  "barcelona":{name:"Barcelona",full:"Circuit de Barcelona-Catalunya",city:"Montmeló",flag:"es",rd:7,length:4.657,turns:14,firstGP:1991,bits:[
    "<b>Opened in 1991,</b> in time for the Barcelona Olympics the following year.",
    "<b>Teams know every bump.</b> It has long been a favourite pre-season testing venue, so car set-ups here are rarely a surprise.",
    "<b>The final chicane is gone.</b> The slow chicane before the last corner was removed in 2023, bringing back the fast sweep onto the main straight.",
    "<b>Now its own Grand Prix.</b> With the Spanish Grand Prix moving to Madrid in 2026, Barcelona races as the Barcelona-Catalunya Grand Prix."]},
  "red-bull-ring":{name:"Red Bull Ring",full:"Red Bull Ring",city:"Spielberg",flag:"at",rd:8,length:4.318,turns:10,firstGP:1970,bits:[
    "<b>One lap, about a minute.</b> With just 10 corners, the pole lap took barely over a minute, one of the shortest laps of the year.",
    "<b>Up the mountain and back.</b> Set in the hills of Styria, the lap climbs and falls {ELEV} m.",
    "<b>Three names, one place.</b> It was the Österreichring from 1970, the shorter A1-Ring from 1997, and the Red Bull Ring since F1 returned in 2014."]},
  "silverstone":{name:"Silverstone",full:"Silverstone Circuit",city:"Silverstone",flag:"gb",rd:9,length:5.891,turns:18,firstGP:1950,bits:[
    "<b>Where it all began.</b> Silverstone hosted the first ever Formula 1 World Championship race, on 13 May 1950.",
    "<b>An old airfield.</b> The track was built on a Second World War RAF bomber base, and the first layouts used its runways.",
    "<b>Maggotts, Becketts and Chapel.</b> This flick left-right-left-right is one of the fastest series of direction changes in F1.",
    "<b>Fast and flowing.</b> Most of the lap is at high speed: the slowest point of the pole lap was {VMIN} km/h."]},
  "spa":{name:"Spa",full:"Circuit de Spa-Francorchamps",city:"Stavelot",flag:"be",rd:10,length:7.004,turns:20,firstGP:1950,bits:[
    "<b>The longest lap of the year,</b> at just over 7 km through the forests of the Ardennes.",
    "<b>Eau Rouge and Raidillon.</b> Cars plunge into a dip and then climb steeply uphill through this left-right-left, almost flat out.",
    "<b>Rain on one side, sun on the other.</b> The lap is so long that it can be raining on one part of the track and dry on another.",
    "<b>A real roller coaster.</b> The pole lap covers {ELEV} m between its lowest and highest points, the most of any track here.",
    "<b>Flat out for {FT}% of the lap</b> on the pole lap."]},
  "hungaroring":{name:"Hungaroring",full:"Hungaroring",city:"Mogyoród",flag:"hu",rd:11,length:4.381,turns:14,firstGP:1986,bits:[
    "<b>Behind the Iron Curtain.</b> In 1986 it hosted the first Formula 1 race in a communist country.",
    "<b>\"Monaco without the walls\".</b> It's tight and twisty, so overtaking is hard and qualifying matters a lot.",
    "<b>Built in a valley.</b> Fans on the hillsides can see much of the lap from one spot.",
    "<b>Busy on the pedals.</b> The pole lap was at full throttle for only {FT}% of the lap, one of the lowest figures of the year."]},
  "zandvoort":{name:"Zandvoort",full:"Circuit Zandvoort",city:"Zandvoort",flag:"nl",rd:12,length:4.259,turns:14,firstGP:1952,bits:[
    "<b>In the dunes.</b> The circuit winds through the sand dunes just behind the North Sea beach.",
    "<b>Back after 36 years.</b> F1 returned in 2021 after last racing here in 1985.",
    "<b>Banked corners.</b> Turn 3 and the final corner are banked at up to 19 degrees, far steeper than most F1 corners.",
    "<b>A sea of orange.</b> Packed with Max Verstappen's fans, it's one of the loudest crowds of the season."]},
  "monza":{name:"Monza",full:"Autodromo Nazionale Monza",city:"Monza",flag:"it",rd:13,length:5.793,turns:11,firstGP:1950,bits:[
    "<b>The Temple of Speed.</b> On the pole lap the car was at full throttle for {FT}% of the lap, the most of any track here.",
    "<b>More world championship Grands Prix than anywhere else.</b> Monza has been on the calendar almost every year since 1950.",
    "<b>Built in 1922</b> inside the royal park of Monza. The old banked oval still stands next to the modern track.",
    "<b>Low downforce.</b> Teams bring their slimmest wings here, and the pole lap reached {VMAX} km/h."]},
  "madring":{name:"Madring",full:"Madring",city:"Madrid",flag:"es",rd:14,length:5.414,turns:22,firstGP:2026,bits:[
    "<b>Brand new for 2026.</b> Part street circuit, part purpose-built, it runs around the IFEMA exhibition centre in Madrid.",
    "<b>The Spanish Grand Prix comes to Madrid</b> for the first time since 1981, when it was held at Jarama.",
    "<b>La Monumental.</b> Its signature corner is a long, banked turn.",
    "<b>Lots of corners.</b> With 22 turns, it has more corners than any other track on the 2026 calendar."]},
  "baku":{name:"Baku",full:"Baku City Circuit",city:"Baku",flag:"az",rd:15,length:6.003,turns:20,firstGP:2016,bits:[
    "<b>Two tracks in one.</b> A flat-out run of about 2.2 km along the seafront meets a tight, twisty section past the old city walls.",
    "<b>The castle section.</b> At its narrowest, near Turn 8, the track is only about 7.6 m wide.",
    "<b>First race in 2016,</b> when it hosted the European Grand Prix, before becoming the Azerbaijan Grand Prix in 2017.",
    "<b>Top speed.</b> The pole lap hit {VMAX} km/h on the long run to the finish line."]},
  "sepang":{name:"Sepang",full:"Sepang International Circuit",city:"Sepang",flag:"my",rd:16,length:5.543,turns:15,firstGP:1999,bits:[
    "<b>The first of a new generation.</b> Opened in 1999, it was the first F1 track designed by Hermann Tilke, who went on to design many more.",
    "<b>Home of the Malaysian Grand Prix</b> from 1999 to 2017.",
    "<b>Heat, humidity and sudden storms.</b> Tropical downpours can soak the track within minutes.",
    "<b>Two long straights</b> meet at the tight final hairpin, side by side in front of the main grandstand."]},
  "marina-bay":{name:"Marina Bay",full:"Marina Bay Street Circuit",city:"Singapore",flag:"sg",rd:17,length:4.940,turns:19,firstGP:2008,bits:[
    "<b>F1's first night race,</b> held in 2008 under floodlights through the city centre.",
    "<b>Brutal on drivers.</b> Heat, humidity and a long race make it one of the most physically demanding of the year.",
    "<b>A new layout in 2023.</b> The tight section under a grandstand at the old Turns 16–19 was replaced by a straight, shortening the lap.",
    "<b>Corner after corner.</b> {DRV}'s pole lap used {GEARS} gear changes."]},
  "cota":{name:"Austin",full:"Circuit of the Americas",city:"Austin",flag:"us",rd:18,length:5.513,turns:20,firstGP:2012,bits:[
    "<b>A wall of a first corner.</b> Turn 1 is a blind hairpin at the top of a steep climb from the start line.",
    "<b>Greatest hits.</b> The fast esses in the first sector were inspired by famous corners elsewhere, such as Silverstone's Maggotts and Becketts.",
    "<b>F1 back in America.</b> Opened in 2012, it gave the United States Grand Prix a permanent home.",
    "<b>Up and down.</b> The pole lap covers {ELEV} m from lowest to highest point."]},
  "mexico-city":{name:"Mexico City",full:"Autódromo Hermanos Rodríguez",city:"Mexico City",flag:"mx",rd:19,length:4.304,turns:17,firstGP:1963,bits:[
    "<b>Thin air.</b> At about 2,200 m above sea level, there's less drag and less downforce. The pole lap hit {VMAX} km/h, the highest top speed of any track here.",
    "<b>Through a stadium.</b> The lap passes through the Foro Sol, a former baseball stadium, in front of a huge grandstand.",
    "<b>Named after two brothers,</b> Ricardo and Pedro Rodríguez, Mexico's racing heroes of the 1960s.",
    "<b>Engines and brakes struggle to stay cool</b> in the thin air, so teams open up their cooling."]},
  "interlagos":{name:"Interlagos",full:"Autódromo José Carlos Pace",city:"São Paulo",flag:"br",rd:20,length:4.309,turns:15,firstGP:1973,bits:[
    "<b>\"Between lakes\".</b> That's what Interlagos means; the circuit sits between two reservoirs in São Paulo.",
    "<b>Anti-clockwise,</b> one of the few tracks on the calendar to run that way, which tests drivers' necks.",
    "<b>Named after José Carlos Pace,</b> the Brazilian driver who won here in 1975.",
    "<b>A natural bowl.</b> The lap rises and falls {ELEV} m, from the Senna S down to the Juncão and back up the hill."]},
  "las-vegas":{name:"Las Vegas",full:"Las Vegas Strip Circuit",city:"Las Vegas",flag:"us",rd:21,length:6.201,turns:17,firstGP:2023,bits:[
    "<b>Down the Strip at night.</b> Cars race on public roads, past the casinos of the Las Vegas Strip.",
    "<b>Not Vegas's first F1 race.</b> In 1981 and 1982, the Caesars Palace Grand Prix was held in a hotel car park.",
    "<b>A very long lap,</b> second only to Spa, with a long flat-out run down the Strip.",
    "<b>Wet in 2025.</b> This lap is Lando Norris's 2025 pole, set on a wet track, so it's slower than a dry lap would be."]},
  "lusail":{name:"Lusail",full:"Lusail International Circuit",city:"Lusail",flag:"qa",rd:22,length:5.419,turns:16,firstGP:2021,bits:[
    "<b>Built for motorbikes.</b> The circuit opened in 2004 for MotoGP and first hosted F1 in 2021.",
    "<b>A floodlit night race</b> in the desert north of Doha.",
    "<b>Fast, flowing corners</b> one after another make it very hard on tyres and on drivers' necks.",
    "<b>Hardly any slow corners.</b> The slowest point of the pole lap was {VMIN} km/h."]},
  "yas-marina":{name:"Yas Marina",full:"Yas Marina Circuit",city:"Abu Dhabi",flag:"ae",rd:23,length:5.281,turns:16,firstGP:2009,bits:[
    "<b>Day into night.</b> The race starts in daylight and finishes under floodlights.",
    "<b>A tunnel for the pit lane.</b> The pit exit dives under the track before rejoining.",
    "<b>The finale.</b> It has hosted the last race of the season most years, including the 2021 title decider between Max Verstappen and Lewis Hamilton.",
    "<b>Redesigned in 2021</b> to remove slow corners and give more chances to overtake."]}
};
const TRACK_SOURCES=[["Wikipedia: List of Formula One circuits","https://en.wikipedia.org/wiki/List_of_Formula_One_circuits"],["Sky Sports Albert Park guide","https://www.skysports.com/f1/grandprix/australia/circuit-guide"],["Autosport on Albert Park's 2022 changes","https://www.autosport.com/f1/news/f1-australian-gp-track-changes-albert-park/9517500/"]];
const TK={ready:false,slug:"albert-park",data:null,mode:"3d",cam:"orbit",t:0,rate:1,playing:!reduce,speedMap:false,ex:10,raf:0,last:0,
  three:null,v2:{s:1,rot:0,ox:0,oy:0},labels:[],hintT:0};
const TK_W=13; /* track width in metres */
function tkVisible(){return !$("#p-tracks").hidden&&!document.hidden}
function tkSpeedCol(v){ /* red slow → amber → yellow → green → blue fast */
  const st=[[90,[225,6,0]],[150,[255,138,0]],[210,[255,201,60]],[270,[47,212,128]],[330,[56,182,255]]];
  if(v<=st[0][0])return st[0][1];for(let i=1;i<st.length;i++)if(v<=st[i][0]){const f=(v-st[i-1][0])/(st[i][0]-st[i-1][0]);return st[i-1][1].map((c,k)=>Math.round(c+(st[i][1][k]-c)*f))}
  return st[st.length-1][1];
}
function tkSlugFromHash(){const m=location.pathname.match(/^\/tracks\/([\w-]+)/);return m&&TRACK_INFO[m[1]]?m[1]:null}
function tkDefaultSlug(){const next=RACES.find(r=>r.rd===COMPLETED+1),hit=next&&Object.keys(TRACK_INFO).find(k=>TRACK_INFO[k].rd===next.rd);return hit||"albert-park"}
function tkInit(){
  if(TK.ready){const want=tkSlugFromHash();if(want&&want!==TK.slug)tkLoad(want);else{tkResize();tkLoop()}return}
  TK.ready=true;
  const pick=$("#tkPick");
  pick.innerHTML=Object.entries(TRACK_INFO).sort((a,b)=>a[1].rd-b[1].rd).map(([k,t])=>`<button type="button" role="tab" data-track="${k}" aria-selected="false">${FLAG(t.flag,24)}<span><b>${esc(t.name)}</b><small>Round ${t.rd}${t.rd===COMPLETED+1?'<i class="nx">NEXT</i>':""}</small></span></button>`).join("");
  pick.addEventListener("click",e=>{const b=e.target.closest("[data-track]");if(b&&b.dataset.track!==TK.slug)tkLoad(b.dataset.track)});
  $("#tk3dBtn").addEventListener("click",()=>tkMode("3d"));$("#tk2dBtn").addEventListener("click",()=>tkMode("2d"));
  document.querySelectorAll("#tkCamSeg [data-cam]").forEach(b=>b.addEventListener("click",()=>tkCam(b.dataset.cam)));
  document.querySelectorAll("#tkRate [data-rate]").forEach(b=>b.addEventListener("click",()=>{TK.rate=+b.dataset.rate;document.querySelectorAll("#tkRate [data-rate]").forEach(x=>x.setAttribute("aria-pressed",x===b))}));
  $("#tkPlay").addEventListener("click",()=>{TK.playing=!TK.playing;tkPlayBtn()});
  $("#tkScrub").addEventListener("input",e=>{if(!TK.data)return;TK.t=e.target.value/1000*TK.data.lapTime;tkFrame(0,true)});
  $("#tkSpeedMap").addEventListener("change",e=>{TK.speedMap=e.target.checked;$("#tkLegend").hidden=!TK.speedMap;if(TK.three&&TK.data)tkColour3d();tkFrame(0,true)});
  $("#tkEx").addEventListener("input",e=>{TK.ex=+e.target.value;$("#tkExV").textContent=TK.ex+"×";if(TK.three&&TK.data)tkBuildTrack3d();tkFrame(0,true)});
  $("#tkReset").addEventListener("click",()=>{if(TK.mode==="3d")tkCam("orbit",true);else tkFit2d();tkFrame(0,true)});
  new ResizeObserver(()=>tkResize()).observe($("#tkStage"));
  document.querySelectorAll("#tkDragSeg [data-drag]").forEach(b=>b.addEventListener("click",()=>tkDrag(b.dataset.drag)));
  $("#tkWinBtn").addEventListener("click",()=>TK.full?tkExitFull():tkEnterFull(false));
  $("#tkFsBtn").addEventListener("click",()=>TK.full==="screen"?tkExitFull():tkEnterFull(true));
  $("#tkExit").addEventListener("click",()=>tkExitFull());
  if(!(document.fullscreenEnabled||document.webkitFullscreenEnabled))$("#tkFsBtn").hidden=true;  // iPhone: no element full screen; full window still works
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&TK.full&&!document.fullscreenElement)tkExitFull()});
  const fsc=()=>{if(TK.full==="screen"&&!(document.fullscreenElement||document.webkitFullscreenElement))tkExitFull()};
  document.addEventListener("fullscreenchange",fsc);document.addEventListener("webkitfullscreenchange",fsc);
  document.addEventListener("visibilitychange",()=>{if(tkVisible())tkLoop()});
  tkPlayBtn();tkSetup2d();
  tkLoad(tkSlugFromHash()||tkDefaultSlug(),true);
}
function tkLoad(slug,first){
  TK.slug=slug;TK.loadId=(TK.loadId||0)+1;const id=TK.loadId;
  document.querySelectorAll("#tkPick [data-track]").forEach(b=>{const on=b.dataset.track===slug;b.classList.toggle("on",on);b.setAttribute("aria-selected",on);if(on)b.scrollIntoView({block:"nearest",inline:"center",behavior:first||reduce?"auto":"smooth"})});
  if(!first||tkSlugFromHash())history.replaceState(null,"","/tracks/"+slug);
  $("#tkLoading").hidden=false;$("#tkLoading").textContent="Building the circuit…";
  fetch(`/data/tracks/${slug}.json`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{
    if(id!==TK.loadId)return;
    TK.data=d;TK.t=0;tkPrep(d);tkFacts();
    /* pick a height exaggeration that makes the hills readable without turning them into mountains */
    TK.ex=Math.max(1,Math.min(25,Math.round(d.span*0.012/Math.max(0.5,d.stats.elev))));$("#tkEx").value=TK.ex;$("#tkExV").textContent=TK.ex+"×";
    const go3d=()=>{if(TK.three)tkApply3d();else tkSetup3d();tkMode(TK.mode==="2d"&&!first?"2d":"3d")};
    const p=TK.three?Promise.resolve(go3d()):tkLoadThree().then(go3d).catch(err=>{console.warn("3D unavailable",err);$("#tk3dBtn").disabled=true;$("#tk3dBtn").title="3D isn't available in this browser";tkMode("2d")});
    return p.then(()=>{tkFit2d();tkDrawProfile();$("#tkLoading").hidden=true;tkFrame(0,true);tkLoop()});
  }).catch(err=>{console.error(err);if(id===TK.loadId)$("#tkLoading").textContent="Couldn't load this circuit. Please try again."});
}
function tkLoadThree(){
  if(window.THREE&&THREE.OrbitControls)return Promise.resolve();
  const add=src=>new Promise((ok,bad)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>bad(new Error("load "+src));document.head.appendChild(s)});
  const gl=(()=>{try{const c=document.createElement("canvas");return !!(c.getContext("webgl2")||c.getContext("webgl"))}catch(e){return false}})();
  if(!gl)return Promise.reject(new Error("no webgl"));
  return add("/assets/vendor/three-r147.min.js").then(()=>add("/assets/vendor/three-r147-OrbitControls.js"));
}
function tkPrep(d){
  const P=d.pts;d.n=P.length;d.T=P.map(p=>p[3]);
  d.span=Math.max(...P.map(p=>Math.abs(p[0])),...P.map(p=>Math.abs(p[1])))*2;
  d.cum=[0];for(let i=1;i<d.n;i++)d.cum.push(d.cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  /* labels only for the corners drivers brake for */
  d.labelCorners=d.corners.filter(c=>c.v<250);
  const slowest=d.corners.reduce((a,c)=>c.v<a.v?c:a,d.corners[0]);
  $("#tkLabels").innerHTML=d.labelCorners.map(c=>`<div class="tk-lab${c===slowest?" slow":""}">${c.v} km/h<small>${["","1st","2nd","3rd","4th","5th","6th","7th","8th"][c.gear]||c.gear} gear</small></div>`).join("");
  TK.labels=[...$("#tkLabels").children];
  $("#tkWho").textContent=`${d.source.driver} · ${d.source.year} pole lap`;$("#tkSwatch").style.background=d.source.colour;
}
/* car state at time t: position (metres), height, heading, telemetry */
function tkAt(t){
  const d=TK.data,T=d.T,P=d.pts;let lo=0,hi=d.n-1;
  if(t<=T[0])lo=0,hi=1;else if(t>=T[hi]){lo=hi-1}else{while(hi-lo>1){const m=(lo+hi)>>1;if(T[m]<=t)lo=m;else hi=m}}
  const a=P[lo],b=P[hi],f=Math.max(0,Math.min(1,(t-a[3])/Math.max(1e-6,b[3]-a[3])));
  const n2=P[Math.min(d.n-1,hi+2)],p2=P[Math.max(0,lo-2)];
  return{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,z:a[2]+(b[2]-a[2])*f,h:Math.atan2(n2[1]-p2[1],n2[0]-p2[0]),
    spd:Math.round(a[4]+(b[4]-a[4])*f),gear:f<.5?a[5]:b[5],thr:a[6]+(b[6]-a[6])*f,brk:f<.5?a[7]:b[7],i:lo,dist:d.cum[lo]+(d.cum[hi]-d.cum[lo])*f};
}
function tkPlayBtn(){const b=$("#tkPlay");b.textContent=TK.playing?"❚❚":"▶";b.setAttribute("aria-label",TK.playing?"Pause":"Play")}
function tkMode(m){
  if(m==="3d"&&!TK.three)m="2d";
  TK.mode=m;$("#tk3dBtn").setAttribute("aria-pressed",m==="3d");$("#tk2dBtn").setAttribute("aria-pressed",m==="2d");
  $("#tk3d").hidden=m!=="3d";$("#tk2d").hidden=m!=="2d";$("#tkCamSeg").hidden=m!=="3d";$("#tkExWrap").hidden=m!=="3d";$("#tkDragSeg").hidden=m!=="3d";
  const touch=matchMedia("(pointer:coarse)").matches;$("#tkHint").textContent=touch?(m==="3d"?(TK.drag==="move"?"Drag to move · Pinch to zoom · Tap Rotate to tilt again":"Drag to rotate · Pinch to zoom · Two fingers or Move to slide"):"Drag to move · Pinch to zoom · Twist to rotate"):(m==="3d"?(TK.drag==="move"?"Drag to move · Scroll to zoom · Shift-drag to rotate":"Drag to rotate · Shift-drag or Move to slide the map · Scroll to zoom"):"Drag to move · Scroll to zoom · Shift-drag to rotate");
  $("#tkHint").style.opacity=1;TK.hintT=0;
  tkResize();tkFrame(0,true);
}
/* full window / full screen: move the HUD, elevation profile, stats and lap numbers into the side panel, put them back on exit */
function tkEnterFull(screen){
  const v=$("#tkViewer"),side=$("#tkSide");if(!v)return;
  if(!TK.full){
    TK.moved=[];
    const put=(node,slot)=>{if(!node)return;const mark=document.createComment("tk");node.parentNode.insertBefore(mark,node);TK.moved.push([node,mark]);side.querySelector(`[data-slot="${slot}"]`).appendChild(node)};
    // wide screens: the live HUD moves to the panel; phones keep it on the track so the sheet stays short
    const wide=!matchMedia("(max-width:600px),(max-aspect-ratio:1/1)").matches;
    if(wide)put($("#tkHud"),"hud");side.querySelector('[data-slot="hud"]').hidden=!wide;
    put(v.querySelector(".tk-prof"),"prof");put($("#tkStats"),"stats");
    const cards=document.querySelectorAll(".tk-cols .tk-card");put(cards[1],"nums");put(cards[0]&&cards[0].querySelector(".tk-bits"),"bits");
    side.hidden=false;v.classList.add("tk-full");document.body.classList.add("tk-locked");
  }
  TK.full=screen?"screen":"window";
  if(screen){const rq=v.requestFullscreen||v.webkitRequestFullscreen;if(rq)try{const p=rq.call(v);if(p&&p.catch)p.catch(()=>{TK.full="window";tkFullBtns()})}catch(e){TK.full="window"}}
  else if(document.fullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}
  tkSideTitle();tkFullBtns();setTimeout(tkRefit,120);
  try{pwTrack("tracks/"+TK.full)}catch(e){}
}
function tkExitFull(){
  const v=$("#tkViewer");if(!TK.full||!v)return;
  if(document.fullscreenElement||document.webkitFullscreenElement){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}}
  (TK.moved||[]).forEach(([node,mark])=>{mark.parentNode.insertBefore(node,mark);mark.remove()});TK.moved=[];
  v.classList.remove("tk-full");$("#tkSide").hidden=true;document.body.classList.remove("tk-locked");TK.full=null;tkFullBtns();
  setTimeout(tkRefit,120);
}
function tkRefit(){tkResize();tkDrawProfile();if(!TK.data)return;if(TK.mode==="3d"){if(TK.cam==="orbit")tkCam("orbit",true)}else tkFit2d();tkFrame(0,true)}
function tkFullBtns(){$("#tkWinBtn").setAttribute("aria-pressed",TK.full==="window");$("#tkFsBtn").setAttribute("aria-pressed",TK.full==="screen");
  $("#tkWinBtn").lastChild.textContent=TK.full?"Exit full view":"Full window"}
function tkSideTitle(){const d=TK.data;if(!d||typeof TRACK_INFO==="undefined")return;const I=TRACK_INFO[d.slug];if(!I)return;
  $("#tkSideKick").textContent=`${I.city||""}${I.length?" · "+I.length.toFixed(3)+" km":""}`;$("#tkSideName").textContent=I.full||I.name||d.slug}
function tkResize(){
  const st=$("#tkStage");if(!st)return;const w=st.clientWidth,h=st.clientHeight;if(!w||!h)return;
  const dpr=Math.min(devicePixelRatio||1,2);
  const c=$("#tk2d");c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);TK.v2.dpr=dpr;
  if(TK.three){TK.three.r.setPixelRatio(dpr);TK.three.r.setSize(w,h,false);TK.three.cam.aspect=w/h;TK.three.cam.updateProjectionMatrix()}
  tkDrawProfile();if(TK.data)tkFrame(0,true);
}
function tkLoop(){
  cancelAnimationFrame(TK.raf);TK.last=performance.now();
  const f=now=>{const dt=Math.min(.1,(now-TK.last)/1000);TK.last=now;if(!tkVisible())return;
    try{tkFrame(dt)}catch(e){console.error(e)}TK.raf=requestAnimationFrame(f)};
  TK.raf=requestAnimationFrame(f);
}
function tkFrame(dt,force){
  const d=TK.data;if(!d)return;
  if(TK.playing&&dt){TK.t+=dt*TK.rate;if(TK.t>d.lapTime)TK.t-=d.lapTime}
  TK.hintT+=dt||0;if(TK.hintT>6)$("#tkHint").style.opacity=0;
  const c=tkAt(TK.t);
  const m=Math.floor(TK.t/60),s=TK.t-m*60;$("#tkClock").textContent=m+":"+s.toFixed(3).padStart(6,"0");
  $("#tkSpd").textContent=c.spd;$("#tkGear").textContent=c.gear||"N";$("#tkThr").style.width=Math.round(c.thr)+"%";$("#tkBrk").style.width=c.brk?"100%":"0";
  if(dt||force)$("#tkScrub").value=Math.round(TK.t/d.lapTime*1000);
  if(TK.mode==="3d")tkRender3d(c,dt);else tkDraw2d(c);
  tkProfileMarker(c);
}

/* ---------- 3D ---------- */
function tkSetup3d(){
  const host=$("#tk3d"),r=new THREE.WebGLRenderer({antialias:true,alpha:false});
  r.setClearColor(0x131b27);host.appendChild(r.domElement);
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x131b27,2000,6000);
  const cam=new THREE.PerspectiveCamera(45,1,1,20000);
  scene.add(new THREE.HemisphereLight(0xdfe8ff,0x16301f,0.95));
  const sun=new THREE.DirectionalLight(0xffffff,0.75);sun.position.set(0.6,1,0.35);scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(40000,40000),new THREE.MeshLambertMaterial({color:0x10261a}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-0.6;scene.add(ground);
  const grid=new THREE.GridHelper(8000,80,0x1d3d2a,0x163222);grid.position.y=-0.55;scene.add(grid);
  const ctr=new THREE.OrbitControls(cam,r.domElement);ctr.enableDamping=true;ctr.dampingFactor=0.08;ctr.maxPolarAngle=Math.PI*0.48;ctr.minDistance=15;
  ctr.screenSpacePanning=false;ctr.panSpeed=1.2;  // move slides the map across the ground, like a map app
  ctr.addEventListener("start",()=>{$("#tkHint").style.opacity=0});
  const bc=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,60,8,1,true),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.5,depthWrite:false}));
  scene.add(bc);
  TK.three={r,scene,cam,ctr,track:null,car:null,beacon:bc};
  if(TK.drag==="move")setTimeout(()=>tkDrag("move"),0);
  tkResize();tkApply3d();
}
/* everything in the 3D scene that depends on the circuit */
function tkApply3d(){
  const g=TK.three,d=TK.data,S=d.span;
  g.scene.fog.near=S*1.2;g.scene.fog.far=S*3.2;g.cam.far=S*6;g.cam.updateProjectionMatrix();g.ctr.maxDistance=S*2.6;
  if(g.car)g.scene.remove(g.car);g.car=tkCarModel(d.source.colour);g.scene.add(g.car);
  g.beacon.material.color.set(d.source.colour);
  tkBuildTrack3d();tkCam(TK.cam==="chase"||TK.cam==="follow"?TK.cam:"orbit",true);
}
function tkY(z){return z*TK.ex}
function tkBuildTrack3d(){
  const g=TK.three;if(g.track){g.scene.remove(g.track);g.track.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
  const d=TK.data,P=d.pts,n=d.n,grp=new THREE.Group();
  const nrm=i=>{const a=P[(i-1+n)%n],b=P[(i+1)%n];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return[-dy/l,dx/l]};
  /* ribbon helper: strip between lateral offsets o1..o2 (metres, + = left) at height lift */
  const strip=(o1,o2,lift,colFn,idx)=>{
    const ids=idx||[...Array(n).keys()],pos=[],col=[],ind=[];
    ids.forEach((i,k)=>{const p=P[i],[nx,ny]=nrm(i),y=tkY(p[2])+lift;
      for(const o of [o1,o2]){pos.push(p[0]+nx*o,y,-(p[1]+ny*o))}
      const c=colFn(i,k);col.push(...c,...c);
      if(k<ids.length-1||!idx){const a=k*2,b=((k+1)%ids.length)*2;ind.push(a,b,a+1,a+1,b,b+1)}});
    const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));geo.setIndex(ind);geo.computeVertexNormals();
    return new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  };
  const W=TK_W/2;
  const asphalt=strip(W,-W,0,()=>[0.19,0.2,0.23]);asphalt.name="asphalt";grp.add(asphalt);
  grp.add(strip(W-0.2,W-0.75,0.03,()=>[0.92,0.92,0.92]));grp.add(strip(-W+0.75,-W+0.2,0.03,()=>[0.92,0.92,0.92]));
  /* walls down to the ground so the height reads */
  const wall=(o)=>{const pos=[],ind=[];for(let i=0;i<n;i++){const p=P[i],[nx,ny]=nrm(i);pos.push(p[0]+nx*o,tkY(p[2]),-(p[1]+ny*o),p[0]+nx*o,-0.6,-(p[1]+ny*o));const a=i*2,b=((i+1)%n)*2;ind.push(a,b,a+1,a+1,b,b+1)}
    const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));geo.setIndex(ind);geo.computeVertexNormals();
    return new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:0x2a2f38,side:THREE.DoubleSide}))};
  grp.add(wall(W+1.6));grp.add(wall(-W-1.6));
  /* kerbs on the inside of each corner */
  for(const c of d.corners){const ids=[];for(let k=-9;k<=9;k++)ids.push((c.i+k+n)%n);
    const side=c.dir==="L"?1:-1,o1=side*W,o2=side*(W+1.6);
    grp.add(strip(Math.min(o1,o2),Math.max(o1,o2),0.05,(i,k)=>k%2?[0.88,0.04,0]:[0.95,0.95,0.95],ids))}
  /* start / finish line */
  const sf=document.createElement("canvas");sf.width=64;sf.height=8;const sc=sf.getContext("2d");for(let x=0;x<16;x++)for(let y=0;y<2;y++){sc.fillStyle=(x+y)%2?"#111":"#fafafa";sc.fillRect(x*4,y*4,4,4)}
  const tex=new THREE.CanvasTexture(sf);tex.magFilter=THREE.NearestFilter;
  const p0=P[0],[nx,ny]=nrm(0),line=new THREE.Mesh(new THREE.PlaneGeometry(TK_W,2.4),new THREE.MeshBasicMaterial({map:tex}));
  line.rotation.x=-Math.PI/2;line.rotation.z=Math.atan2(ny,nx);line.position.set(p0[0],tkY(p0[2])+0.06,-p0[1]);grp.add(line);
  const lp=[],lc=[];for(let i=0;i<=n;i++){const p=P[i%n];lp.push(p[0],tkY(p[2])+0.15,-p[1]);lc.push(1,1,1)}
  const lg=new THREE.BufferGeometry();lg.setAttribute("position",new THREE.Float32BufferAttribute(lp,3));lg.setAttribute("color",new THREE.Float32BufferAttribute(lc,3));
  const line2=new THREE.Line(lg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.85}));line2.name="line";grp.add(line2);
  g.track=grp;g.scene.add(grp);tkColour3d();
}
function tkColour3d(){
  const g=TK.three,m=g.track.getObjectByName("asphalt"),col=m.geometry.attributes.color,P=TK.data.pts;
  for(let i=0;i<TK.data.n;i++){const c=TK.speedMap?tkSpeedCol(P[i][4]).map(v=>0.12+v/255*0.62):[0.19,0.2,0.23];col.setXYZ(i*2,...c);col.setXYZ(i*2+1,...c)}
  col.needsUpdate=true;
  const ln=g.track.getObjectByName("line"),lc=ln.geometry.attributes.color;
  for(let i=0;i<=TK.data.n;i++){const c=TK.speedMap?tkSpeedCol(P[i%TK.data.n][4]).map(v=>v/255):[0.95,0.95,0.95];lc.setXYZ(i,...c)}lc.needsUpdate=true;
}
function tkCarModel(hex){
  const g=new THREE.Group(),team=new THREE.Color(hex),M=c=>new THREE.MeshLambertMaterial({color:c});
  const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
  const body=M(team),dark=M(0x15171c),black=M(0x0b0b0b);
  box(5.2,0.08,1.5,0,0.1,0,dark);                       // floor
  box(3.0,0.42,0.85,0.1,0.42,0,body);                    // tub
  box(1.7,0.24,0.42,2.3,0.34,0,body);                    // nose
  box(1.7,0.38,1.5,-0.4,0.38,0,body);                    // sidepods
  box(1.6,0.5,0.46,-1.3,0.66,0,body);                    // engine cover
  box(0.5,0.06,1.95,2.95,0.14,0,dark);                   // front wing
  box(0.4,0.07,1.15,-2.55,0.98,0,body);box(0.12,0.62,0.08,-2.5,0.66,0.35,dark);box(0.12,0.62,0.08,-2.5,0.66,-0.35,dark); // rear wing
  const wheel=new THREE.CylinderGeometry(0.36,0.36,0.38,14);
  for(const [x,z] of [[1.75,0.88],[1.75,-0.88],[-1.6,0.9],[-1.6,-0.9]]){const w=new THREE.Mesh(wheel,black);w.rotation.x=Math.PI/2;w.position.set(x,0.36,z);g.add(w)}
  const halo=new THREE.Mesh(new THREE.TorusGeometry(0.34,0.05,6,14,Math.PI),M(0x2b2f36));halo.rotation.set(-Math.PI/2,0,Math.PI/2);halo.position.set(0.45,0.82,0);g.add(halo);
  const helm=new THREE.Mesh(new THREE.SphereGeometry(0.19,12,10),M(0xf2f2f2));helm.position.set(0.1,0.8,0);g.add(helm);
  return g;
}
/* what a one-finger / left-button drag does in 3D: rotate (default) or move the map; the other gesture stays on Shift / right-drag */
function tkDrag(mode){
  TK.drag=mode;document.querySelectorAll("#tkDragSeg [data-drag]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.drag===mode));
  const g=TK.three;if(g){const mv=mode==="move";g.ctr.mouseButtons={LEFT:mv?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:mv?THREE.MOUSE.ROTATE:THREE.MOUSE.PAN};
    g.ctr.touches={ONE:mv?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};
    if(mv&&TK.cam!=="orbit")tkCam("orbit");}  // following the car would pull the view straight back
  if(TK.mode)tkMode(TK.mode);
}
function tkCam(mode,reset){
  const g=TK.three;if(!g)return;TK.cam=mode;
  document.querySelectorAll("#tkCamSeg [data-cam]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.cam===mode));
  g.ctr.enabled=mode!=="chase";
  const S=TK.data.span;
  if(mode==="orbit"){const P=TK.data.pts,hx=Math.max(...P.map(p=>Math.abs(p[0]))),hy=Math.max(...P.map(p=>Math.abs(p[1]))),tv=Math.tan(g.cam.fov*Math.PI/360),fit=Math.max(hy*1.05/tv,hx/(tv*g.cam.aspect))*1.22;g.ctr.target.set(0,0,0);g.cam.position.set(0,fit*0.82,fit*0.57);g.ctr.update()}
  if(mode==="follow"){const c=tkAt(TK.t);g.ctr.target.set(c.x,tkY(c.z),-c.y);g.cam.position.set(c.x-60,tkY(c.z)+45,-c.y+60);g.ctr.update()}
}
function tkRender3d(c,dt){
  const g=TK.three;if(!g||!g.car||!g.track)return;
  const car=g.car,yaw=c.h,y=tkY(c.z);
  car.position.set(c.x,y,-c.y);car.rotation.set(0,yaw,0);
  /* make the car easier to spot from far away */
  const camD=g.cam.position.distanceTo(car.position),sc=TK.cam==="chase"?1:Math.max(1,Math.min(5,camD/180));car.scale.setScalar(sc);
  g.beacon.visible=TK.cam!=="chase"&&camD>500;g.beacon.position.set(c.x,y+30,-c.y);
  if(TK.cam==="follow"){const tgt=new THREE.Vector3(c.x,y,-c.y),dl=tgt.clone().sub(g.ctr.target);g.ctr.target.add(dl);g.cam.position.add(dl)}
  if(TK.cam==="chase"){const fx=Math.cos(yaw),fz=-Math.sin(yaw),want=new THREE.Vector3(c.x-fx*16,y+5.5,-c.y-fz*16);
    if(dt)g.cam.position.lerp(want,Math.min(1,dt*6));else g.cam.position.copy(want);g.cam.lookAt(c.x+fx*14,y+1.5,-c.y+fz*14)}
  else g.ctr.update();
  g.r.render(g.scene,g.cam);
  /* corner labels */
  const st=$("#tkStage"),W=st.clientWidth,H=st.clientHeight,v=new THREE.Vector3(),P=TK.data.pts;
  TK.data.labelCorners.forEach((k,j)=>{const p=P[k.i];v.set(p[0],tkY(p[2])+3,-p[1]).project(g.cam);const el=TK.labels[j];
    const vis=v.z<1&&v.x>-1.1&&v.x<1.1&&v.y>-1.1&&v.y<1.1&&TK.cam!=="chase";el.style.display=vis?"":"none";
    if(vis)el.style.transform=`translate(${((v.x+1)/2*W).toFixed(1)}px,${((1-v.y)/2*H).toFixed(1)}px) translate(-50%,-100%)`});
}

/* ---------- 2D ---------- */
function tkSetup2d(){
  const c=$("#tk2d"),v=TK.v2,pts=new Map();let last=null;
  c.addEventListener("wheel",e=>{e.preventDefault();const r=c.getBoundingClientRect();tkZoom2d(Math.exp(-e.deltaY*0.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  c.addEventListener("pointerdown",e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});last=null;$("#tkHint").style.opacity=0});
  c.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId))return;const prev=pts.get(e.pointerId),now={x:e.clientX,y:e.clientY};
    if(pts.size===1){if(e.shiftKey){v.rot+=(now.x-prev.x)*0.006}else{v.ox+=now.x-prev.x;v.oy+=now.y-prev.y}}
    else if(pts.size===2){const ids=[...pts.keys()],o=pts.get(ids[0]===e.pointerId?ids[1]:ids[0]);
      const d0=Math.hypot(prev.x-o.x,prev.y-o.y),d1=Math.hypot(now.x-o.x,now.y-o.y),a0=Math.atan2(prev.y-o.y,prev.x-o.x),a1=Math.atan2(now.y-o.y,now.x-o.x);
      const r=c.getBoundingClientRect(),mx=(now.x+o.x)/2-r.left,my=(now.y+o.y)/2-r.top;
      if(d0>10)tkZoom2d(d1/d0,mx,my);tkRotate2d(a1-a0,mx,my);v.ox+=(now.x-prev.x)/2;v.oy+=(now.y-prev.y)/2}
    pts.set(e.pointerId,now);if(!TK.playing)tkFrame(0,true)});
  ["pointerup","pointercancel"].forEach(t=>c.addEventListener(t,e=>pts.delete(e.pointerId)));
  c.addEventListener("dblclick",()=>{tkFit2d();tkFrame(0,true)});
}
function tkZoom2d(f,mx,my){const v=TK.v2,ns=Math.max(v.fit*0.6,Math.min(v.fit*25,v.s*f));f=ns/v.s;v.ox=mx-(mx-v.ox)*f;v.oy=my-(my-v.oy)*f;v.s=ns}
function tkRotate2d(a,mx,my){const v=TK.v2,cs=Math.cos(a),sn=Math.sin(a),dx=v.ox-mx,dy=v.oy-my;v.ox=mx+dx*cs-dy*sn;v.oy=my+dx*sn+dy*cs;v.rot+=a}
function tkFit2d(){
  const st=$("#tkStage"),W=st.clientWidth,H=st.clientHeight,d=TK.data;if(!d||!W)return;
  const xs=d.pts.map(p=>p[0]),ys=d.pts.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
  const s=Math.min((W-60)/w,(H-90)/h);Object.assign(TK.v2,{s,fit:s,rot:0,ox:W/2-(Math.max(...xs)+Math.min(...xs))/2*s,oy:H/2+(Math.max(...ys)+Math.min(...ys))/2*s});
}
function tkTo2d(x,y){const v=TK.v2,cs=Math.cos(v.rot),sn=Math.sin(v.rot),X=x*v.s,Y=-y*v.s;return[v.ox+X*cs-Y*sn,v.oy+X*sn+Y*cs]}
function tkDraw2d(c){
  const cv=$("#tk2d"),ctx=cv.getContext("2d"),v=TK.v2,d=TK.data,P=d.pts,n=d.n;
  ctx.setTransform(v.dpr,0,0,v.dpr,0,0);const W=cv.width/v.dpr,H=cv.height/v.dpr;ctx.clearRect(0,0,W,H);
  const S=P.map(p=>tkTo2d(p[0],p[1])),w=Math.max(4,TK_W*v.s);
  ctx.lineJoin="round";ctx.lineCap="round";
  const path=()=>{ctx.beginPath();S.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()};
  path();ctx.strokeStyle="#000";ctx.lineWidth=w+6;ctx.stroke();
  path();ctx.strokeStyle="#e6e6e6";ctx.lineWidth=w+2.5;ctx.stroke();
  if(TK.speedMap){ctx.lineWidth=w;for(let i=0;i<n;i++){const a=S[i],b=S[(i+1)%n];ctx.strokeStyle=`rgb(${tkSpeedCol(P[i][4]).join(",")})`;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}
  else{path();ctx.strokeStyle="#30343d";ctx.lineWidth=w;ctx.stroke()}
  /* start/finish */
  const s0=S[0],s1=S[2],ang=Math.atan2(s1[1]-s0[1],s1[0]-s0[0]);ctx.save();ctx.translate(s0[0],s0[1]);ctx.rotate(ang);
  const q=Math.max(2,w/4);for(let k=0;k<4;k++)for(let j=0;j<2;j++){ctx.fillStyle=(k+j)%2?"#111":"#fff";ctx.fillRect(j*q-q,-w/2+k*w/4,q,w/4)}ctx.restore();
  /* labels */
  d.labelCorners.forEach((k,j)=>{const p=S[k.i],el=TK.labels[j];el.style.display="";el.style.transform=`translate(${p[0].toFixed(1)}px,${(p[1]-w/2-4).toFixed(1)}px) translate(-50%,-100%)`});
  /* car */
  const [cx,cy]=tkTo2d(c.x,c.y),hd=-c.h+v.rot,r=Math.max(6,Math.min(14,w*0.55));
  ctx.save();ctx.translate(cx,cy);ctx.rotate(hd);ctx.fillStyle=d.source.colour;ctx.strokeStyle="#fff";ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(r*1.4,0);ctx.lineTo(-r,r*0.8);ctx.lineTo(-r*0.5,0);ctx.lineTo(-r,-r*0.8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  ctx.font='700 11px "JetBrains Mono",monospace';ctx.fillStyle="#fff";ctx.textAlign="left";ctx.fillText(d.source.driver,cx+r+6,cy-r-2);
}

/* ---------- elevation profile ---------- */
function tkDrawProfile(){
  const cv=$("#tkProfile"),d=TK.data;if(!cv||!d)return;const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;
  const dpr=Math.min(devicePixelRatio||1,2);cv.width=W*dpr;cv.height=H*dpr;const ctx=cv.getContext("2d",{willReadFrequently:true});ctx.setTransform(dpr,0,0,dpr,0,0);
  const L=d.cum[d.n-1],zs=d.pts.map(p=>p[2]),zmax=Math.max(...zs),pad={l:44,r:12,t:16,b:20};
  const X=s=>pad.l+s/L*(W-pad.l-pad.r),Y=z=>H-pad.b-(z/Math.max(0.5,zmax))*(H-pad.t-pad.b);
  ctx.clearRect(0,0,W,H);ctx.font='10px "JetBrains Mono",monospace';ctx.fillStyle="#8C94A6";ctx.textAlign="right";
  ctx.fillText(zmax.toFixed(1)+" m",pad.l-6,Y(zmax)+3);ctx.fillText("0 m",pad.l-6,Y(0)+3);
  ctx.textAlign="left";ctx.fillText("HEIGHT ON THE LAP",pad.l,11);ctx.textAlign="right";ctx.fillText((L/1000).toFixed(2)+" km",W-pad.r,H-5);
  const grd=ctx.createLinearGradient(0,Y(zmax),0,Y(0));grd.addColorStop(0,"rgba(225,6,0,.35)");grd.addColorStop(1,"rgba(225,6,0,.02)");
  ctx.beginPath();ctx.moveTo(X(0),Y(0));d.pts.forEach((p,i)=>ctx.lineTo(X(d.cum[i]),Y(p[2])));ctx.lineTo(X(L),Y(0));ctx.closePath();ctx.fillStyle=grd;ctx.fill();
  ctx.beginPath();d.pts.forEach((p,i)=>i?ctx.lineTo(X(d.cum[i]),Y(p[2])):ctx.moveTo(X(0),Y(p[2])));ctx.strokeStyle="#E10600";ctx.lineWidth=1.5;ctx.stroke();
  TK.prof={X,Y,img:ctx.getImageData(0,0,cv.width,cv.height)};
}
function tkProfileMarker(c){
  const cv=$("#tkProfile"),pr=TK.prof;if(!pr)return;const ctx=cv.getContext("2d");ctx.putImageData(pr.img,0,0);
  const dpr=cv.width/cv.clientWidth;ctx.setTransform(dpr,0,0,dpr,0,0);const x=pr.X(c.dist),y=pr.Y(c.z);
  ctx.strokeStyle="rgba(255,255,255,.35)";ctx.beginPath();ctx.moveTo(x,14);ctx.lineTo(x,cv.clientHeight-20);ctx.stroke();
  ctx.fillStyle=TK.data.source.colour;ctx.beginPath();ctx.arc(x,y,4.5,0,7);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.stroke();
}

/* ---------- facts ---------- */
function tkFacts(){
  const d=TK.data,I=TRACK_INFO[d.slug],race=RACES.find(r=>r.rd===I.rd),rec=LAP_RECORD[I.rd],st=d.stats;
  const lt=d.lapTime,lm=Math.floor(lt/60),lts=lm+":"+(lt-lm*60).toFixed(3).padStart(6,"0");
  const win=race&&race.win?DRIVERS.find(x=>x.code===race.win):null;
  const laps=I.rd===6?78:Math.ceil(305/I.length);
  const avg=Math.round(d.cum[d.n-1]/d.lapTime*3.6);
  const raceCard=win?[`${YEAR_NOW} winner`,`${win.first[0]}. ${win.last}`,race.time||""]:race?[`${YEAR_NOW} race`,race.race.toLocaleDateString(undefined,{day:"numeric",month:"short"}),race.rd===COMPLETED+1?"Next race":"Coming up"]:["Race","–",""];
  const cards=[["Length",I.length.toFixed(3)+" km",`${laps} laps · ${(I.length*laps).toFixed(3)} km race`],["Corners",I.turns,I.full],
    ["Race lap record",rec?rec[0]:"–",rec?`${rec[1]}, ${rec[3]}`:""],[`${d.source.year} pole`,lts,d.source.driverName],raceCard,["First F1 race here",I.firstGP,I.city]];
  if(TK.full)tkSideTitle();
  $("#tkStats").innerHTML=cards.map(([k,v,s])=>`<div class="tk-stat"><span class="label">${k}</span><b>${esc(String(v))}</b><small>${esc(s)}</small></div>`).join("");
  const fill=b=>b.replace(/{ELEV}/g,st.elev).replace(/{VMAX}/g,st.vmax).replace(/{VMIN}/g,st.vmin).replace(/{FT}/g,st.fullThrottle).replace(/{DRV}/g,esc(d.source.driverName)).replace(/{GEARS}/g,st.gearChanges).replace(/{YEAR}/g,d.source.year);
  $("#tkBits").innerHTML=I.bits.map(b=>`<li>${fill(b)}</li>`).join("");
  $("#tkLapTitle").textContent=`${d.source.driverName}'s ${d.source.year} pole lap in numbers`;
  $("#tkNums").innerHTML=[[st.vmax+" km/h","top speed"],[st.vmin+" km/h","slowest point"],[avg+" km/h","average speed"],[st.fullThrottle+"%","of the lap at full throttle"],[st.gearChanges,"gear changes"],[st.elev+" m","from lowest to highest point"]]
    .map(([b,s])=>`<div><b>${b}</b><span>${s}</span></div>`).join("");
  $("#tkSrc").innerHTML=`Circuit shape, height and telemetry come from ${esc(d.source.driverName)}'s ${d.source.year} qualifying lap in <a href="https://openf1.org" target="_blank" rel="noopener">OpenF1</a> data, so they can differ slightly from the official map${d.source.year<YEAR_NOW?`. This circuit hasn't raced in ${YEAR_NOW} yet, so the lap is from ${d.source.year}`:""}. Height in the 3D view is exaggerated. Facts: ${TRACK_SOURCES.filter(([t])=>d.slug==="albert-park"||!t.includes("Albert Park")).map(([t,u])=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(", ")}.`;
}

/* ================= LEARN F1: illustrations ================= */
/* every picture here is drawn in code: original artwork, animated with SVG */
const LN_RED="#E10600",LN_TEAL="#00D7B6",LN_BLUE="#3C8DFF",LN_ORANGE="#F47600";
function lnCarTop(col,s){return `<g transform="scale(${s||1})"><rect x="-22" y="-9" width="4.5" height="18" rx="1" fill="#111"/><rect x="-19" y="-11" width="7" height="4.6" rx="1.3" fill="#0b0b0b"/><rect x="-19" y="6.4" width="7" height="4.6" rx="1.3" fill="#0b0b0b"/><rect x="9" y="-10" width="6" height="4.2" rx="1.2" fill="#0b0b0b"/><rect x="9" y="5.8" width="6" height="4.2" rx="1.2" fill="#0b0b0b"/><path d="M-17,-4 L-6,-6.6 L4,-6.6 L8,-2.6 L19,-1.6 L22,0 L19,1.6 L8,2.6 L4,6.6 L-6,6.6 L-17,4 Z" fill="${col}"/><rect x="18" y="-8.6" width="3.2" height="17.2" rx=".8" fill="${col}"/><ellipse cx=".5" cy="0" rx="3.2" ry="1.9" fill="#0a0a0a"/><circle cx="0" cy="0" r="1.3" fill="#f2f2f2"/></g>`}
/* side view, nose to the right, ground at y=0 */
function lnCarSide(col,o){o=o||{};return `<g>
<path d="M-38,-6 L36,-6 L36,-4 L-38,-4 Z" fill="#15171c"/>
<path d="M-30,-6 L-30,-17 L-12,-20 L-4,-27 L4,-27 L8,-20 L22,-14 L36,-10 L40,-7 L36,-6 Z" fill="${col}"/>
<path d="M-4,-27 L4,-27 L6,-21 L-6,-21 Z" fill="#0a0a0a"/><circle cx="-1" cy="-24" r="3.2" fill="#f2f2f2"/>
<path d="M-6,-29 Q2,-32 9,-22" stroke="#2b2f36" stroke-width="2" fill="none"/>
<g class="ln-rw"><rect x="-40" y="-30" width="3" height="22" fill="#111"/><rect x="-44" y="-31" width="12" height="3" rx="1" fill="${col}"/><rect class="ln-rflap" x="-43" y="-36" width="10" height="2.6" rx="1" fill="${o.flap||"#e8e8e8"}"/></g>
<g class="ln-fw"><rect x="34" y="-5" width="10" height="2" fill="#111"/><rect class="ln-fflap" x="35" y="-8.5" width="8" height="1.8" rx=".8" fill="${o.flap||"#e8e8e8"}"/></g>
<g class="ln-wh"><circle cx="-26" cy="-8" r="8" fill="#0b0b0b"/><circle cx="-26" cy="-8" r="4.2" fill="#3a3f48"/><circle cx="25" cy="-8" r="7.5" fill="#0b0b0b"/><circle cx="25" cy="-8" r="4" fill="#3a3f48"/></g></g>`}
function lnRoad(d,w,kerbs){w=w||40;return (kerbs?`<path d="${d}" fill="none" stroke="#f2f2f2" stroke-width="${w+12}"/><path d="${d}" fill="none" stroke="${LN_RED}" stroke-width="${w+12}" stroke-dasharray="9 9"/>`:`<path d="${d}" fill="none" stroke="#e6e6e6" stroke-width="${w+5}"/>`)+`<path d="${d}" fill="none" stroke="#3a3f48" stroke-width="${w}" stroke-linejoin="round"/>`}
const lnGrass=`<rect width="320" height="180" fill="#1d5a2a"/><rect width="320" height="180" fill="url(#lnStripes)"/>`;
const lnDefs=`<defs><pattern id="lnStripes" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="12" height="24" fill="rgba(255,255,255,.035)"/></pattern><pattern id="lnGravel" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#c9b48a"/><circle cx="2" cy="2" r=".9" fill="#a8946a"/><circle cx="5" cy="4.5" r=".7" fill="#ddd0b0"/></pattern></defs>`;
function lnScene(inner,vb){return `<svg viewBox="${vb||"0 0 320 180"}" class="ln-svg" role="img">${lnDefs}${inner}</svg>`}
function lnMove(path,dur,col,extra){return `<g>${lnCarTop(col||LN_RED,.78)}<animateMotion dur="${dur}s" repeatCount="indefinite" rotate="auto" ${extra||""}><mpath href="#${path}"/></animateMotion></g>`}
/* show a list of labels one after another, forever */
function lnCycle(list,dur,tpl){const n=list.length;return list.map((t,i)=>{const a=(i/n).toFixed(4),b=((i+1)/n).toFixed(4);
  const anim=i===0?`<animate attributeName="opacity" values="1;0" keyTimes="0;${b}" dur="${dur}s" repeatCount="indefinite" calcMode="discrete"/>`:`<animate attributeName="opacity" values="0;1;0" keyTimes="0;${a};${b}" dur="${dur}s" repeatCount="indefinite" calcMode="discrete"/>`;
  return tpl(t).replace(/<text /,'<text opacity="'+(i===0?1:0)+'" ').replace(/<\/text>$/,anim+"</text>")}).join("")}
const lnTxt=(x,y,t,o)=>`<text x="${x}" y="${y}" class="ln-t${o&&o.cls?" "+o.cls:""}" ${o&&o.anchor?`text-anchor="${o.anchor}"`:""}>${t}</text>`;

const LN_TERMS=[
 {id:"line",name:"Racing line & apex",short:"The fastest way through a corner",
  body:"Drivers use the whole width of the track: they start a corner on the outside, clip the <b>apex</b> (the innermost point) and let the car run back out to the edge on the exit. This <b>outside–inside–outside</b> path makes the corner as gentle as possible, so the car can carry more speed.",
  svg:()=>lnScene(`${lnGrass}${lnRoad("M-10,45 H190 Q270,45 270,125 V200",54,true)}
   <path id="lnP1" d="M-10,24 L150,24 C226,24 248,52 252,74 C256,98 290,118 293,200" fill="none" stroke="#FFC93C" stroke-width="2.4" stroke-dasharray="6 6" class="ln-dash"/>
   <circle cx="250" cy="70" r="6" fill="none" stroke="#FFC93C" stroke-width="2"/>${lnTxt(226,104,"APEX",{anchor:"end",cls:"y"})}${lnTxt(150,100,"TURN IN",{cls:"y"})}${lnTxt(236,170,"EXIT →",{anchor:"end",cls:"y"})}
   ${lnMove("lnP1",4)}`)},
 {id:"kerbs",name:"Kerbs",short:"The red and white strips at the edge",
  body:"<b>Kerbs</b> are the striped strips along the inside and outside of corners. Drivers ride over them to straighten the line and gain time, but they're bumpy. Some corners have tall <b>sausage kerbs</b> behind them to stop drivers cutting the corner.",
  svg:()=>lnScene(`${lnGrass}${lnRoad("M-10,150 C80,40 240,40 330,150",50,true)}
   <rect x="135" y="56" width="50" height="8" rx="4" fill="#FFC93C" stroke="#111" stroke-width="1"/>${lnTxt(160,50,"SAUSAGE KERB",{anchor:"middle",cls:"y"})}
   <path id="lnP2" d="M-10,148 C82,66 238,66 330,148" fill="none"/>
   <g>${lnCarTop(LN_TEAL,.78)}<animateMotion dur="3.5s" repeatCount="indefinite" rotate="auto"><mpath href="#lnP2"/></animateMotion><animateTransform attributeName="transform" type="translate" values="0,0;0,-1.2;0,1.2;0,0" dur=".12s" repeatCount="indefinite" additive="sum"/></g>
   ${lnTxt(40,170,"Riding the kerb shakes the car",{})}`)},
 {id:"chicane",name:"Chicane",short:"A quick left-right (or right-left)",
  body:"A <b>chicane</b> is a tight flick of corners, usually added to slow cars down before a fast section. Drivers brake hard, hop over the kerbs and fire out the other side. Monza's first chicane comes at the end of a straight where the cars hit well over 300 km/h.",
  svg:()=>lnScene(`${lnGrass}${lnRoad("M-10,110 H95 C130,110 125,60 160,60 C195,60 190,110 225,110 H330",42,true)}
   <path id="lnP3" d="M-10,110 H95 C130,110 125,60 160,60 C195,60 190,110 225,110 H330" fill="none"/>
   ${lnMove("lnP3",3.6,LN_RED,'keyPoints="0;0.3;0.7;1" keyTimes="0;0.18;0.82;1" calcMode="linear"')}
   ${lnTxt(160,30,"BRAKE · FLICK · ACCELERATE",{anchor:"middle"})}`)},
 {id:"hairpin",name:"Hairpin",short:"A tight 180° turn",
  body:"A <b>hairpin</b> turns the cars right around. It's the slowest corner type and a favourite overtaking spot, because drivers brake so hard into it. Monaco's Fairmont hairpin is the slowest corner in F1: Kimi Antonelli's 2026 pole lap went through it at just 44 km/h.",
  svg:()=>lnScene(`${lnGrass}${lnRoad("M-10,45 H215 A45,45 0 0 1 215,135 H-10",42,true)}
   <path id="lnP4" d="M-10,45 H215 A45,45 0 0 1 215,135 H-10" fill="none"/>
   ${lnMove("lnP4",4.4,LN_TEAL,'keyPoints="0;0.42;0.58;1" keyTimes="0;0.3;0.7;1" calcMode="linear"')}
   <rect x="16" y="78" width="120" height="24" rx="3" fill="rgba(5,7,10,.8)"/><rect x="20" y="88" height="8" fill="#2FD480" width="100"><animate attributeName="width" values="100;100;14;14;100" keyTimes="0;0.3;0.42;0.58;1" dur="4.4s" repeatCount="indefinite"/><animate attributeName="fill" values="#2FD480;#2FD480;#E10600;#E10600;#2FD480" keyTimes="0;0.3;0.42;0.58;1" dur="4.4s" repeatCount="indefinite"/></rect>${lnTxt(20,84,"SPEED",{cls:"s"})}`)},
 {id:"braking",name:"Braking zone",short:"Where the stopping happens",
  body:"Before a slow corner, drivers brake from over 300 km/h with more than 5 g of force. Boards on the side of the track count down the distance to the corner (often 300, 200 and 100 m) as reference points. Braking even a few metres later than a rival can win a place.",
  svg:()=>lnScene(`${lnGrass}${lnRoad("M-10,90 H250 Q300,90 300,150 V200",44,false)}
   ${[[150,"3"],[185,"2"],[220,"1"]].map(([x,t])=>`<rect x="${x-8}" y="44" width="16" height="16" fill="#f2f2f2"/><text x="${x}" y="56" class="ln-t k" text-anchor="middle">${t}</text>`).join("")}
   <path id="lnP5" d="M-10,90 H250 Q300,90 300,150 V200" fill="none"/>
   <g>${lnCarTop(LN_RED,.78)}<circle cx="11" cy="-8" r="2.2" fill="#ff7a00" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.36;0.42;0.7;0.75" dur="4s" repeatCount="indefinite"/></circle><circle cx="11" cy="8" r="2.2" fill="#ff7a00" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.36;0.42;0.7;0.75" dur="4s" repeatCount="indefinite"/></circle><animateMotion dur="4s" repeatCount="indefinite" rotate="auto" keyPoints="0;0.45;0.66;1" keyTimes="0;0.36;0.75;1" calcMode="linear"><mpath href="#lnP5"/></animateMotion></g>
   <text x="200" y="125" class="ln-t r" text-anchor="middle" opacity="0">BRAKE!<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.36;0.4;0.6;0.65" dur="4s" repeatCount="indefinite"/></text>`)},
 {id:"tow",name:"Slipstream (tow)",short:"Hiding in the car ahead's wake",
  body:"A car punches a hole in the air. Following closely in its <b>slipstream</b> means less drag, so the car behind gains speed on the straight and can pull out to overtake. In qualifying, drivers sometimes use a team-mate's tow on purpose.",
  svg:()=>lnScene(`<rect width="320" height="180" fill="#1d5a2a"/>${lnRoad("M-10,95 H330",80,false)}
   <g><g transform="translate(220,95)">${lnCarTop(LN_BLUE,.9)}${[0,1,2,3].map(i=>`<path d="M-24,${-6+i*4} h-90" stroke="rgba(255,255,255,.35)" stroke-width="1.4" stroke-dasharray="8 10"><animate attributeName="stroke-dashoffset" values="0;36" dur=".6s" repeatCount="indefinite"/></path>`).join("")}</g></g>
   <g><g transform="translate(60,95)">${lnCarTop(LN_RED,.9)}</g><animateTransform attributeName="transform" type="translate" values="0,0;95,0;125,-30;205,-30;0,0" keyTimes="0;0.45;0.6;0.85;1" dur="5s" repeatCount="indefinite"/></g>
   ${lnTxt(160,30,"LESS DRAG IN THE WAKE · PULL OUT · PASS",{anchor:"middle"})}`)},
 {id:"runoff",name:"Run-off & gravel trap",short:"Space to stop when it goes wrong",
  body:"Outside many corners there's a <b>run-off area</b>: either paved asphalt or a <b>gravel trap</b>. Gravel slows a car quickly and keeps it out of the barriers, but a driver who goes in there is usually stuck. Asphalt run-off lets them rejoin, which is why track limits are policed so closely.",
  svg:()=>lnScene(`${lnGrass}<path d="M240,0 H320 V180 H150 Q245,178 240,60 Z" fill="#c8a574"/><g><circle cx="250" cy="20" r="1.2" fill="#a07d4c"/><circle cx="268" cy="34" r="1" fill="#e4cfa1"/><circle cx="290" cy="16" r="1.3" fill="#a07d4c"/><circle cx="306" cy="40" r="1" fill="#a07d4c"/><circle cx="258" cy="58" r="1.1" fill="#e4cfa1"/><circle cx="284" cy="62" r="1.2" fill="#a07d4c"/><circle cx="300" cy="84" r="1" fill="#e4cfa1"/><circle cx="272" cy="96" r="1.3" fill="#a07d4c"/><circle cx="252" cy="118" r="1" fill="#e4cfa1"/><circle cx="290" cy="120" r="1.2" fill="#a07d4c"/><circle cx="310" cy="138" r="1" fill="#a07d4c"/><circle cx="268" cy="146" r="1.1" fill="#e4cfa1"/><circle cx="236" cy="160" r="1.2" fill="#a07d4c"/><circle cx="212" cy="172" r="1" fill="#e4cfa1"/><circle cx="286" cy="166" r="1.3" fill="#a07d4c"/><circle cx="316" cy="170" r="1" fill="#e4cfa1"/><circle cx="244" cy="136" r="1" fill="#a07d4c"/><circle cx="304" cy="104" r="1.1" fill="#e4cfa1"/></g>${lnRoad("M-10,140 H120 Q200,140 200,60 V-10",44,true)}
   <path id="lnP6" d="M-10,140 H110 Q175,140 230,95 L262,70" fill="none"/>
   <g>${lnCarTop(LN_ORANGE,.78)}<animateMotion dur="3.6s" repeatCount="indefinite" rotate="auto" keyPoints="0;0.8;1;1" keyTimes="0;0.6;0.8;1" calcMode="linear"><mpath href="#lnP6"/></animateMotion></g>
   ${[0,1,2].map(i=>`<circle cx="${250+i*8}" cy="${78-i*5}" r="3" fill="#e3d6b8" opacity="0"><animate attributeName="r" values="2;9" keyTimes="0;1" dur="3.6s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0;.8;0" keyTimes="0;0.62;0.72;1" dur="3.6s" repeatCount="indefinite"/></circle>`).join("")}
   ${lnTxt(300,170,"GRAVEL",{anchor:"end",cls:"k"})}`)},
 {id:"limits",name:"Track limits",short:"The white lines are the edge",
  body:"The white lines at the edge define the track. If all four wheels go fully over the line, the driver has left the track. In qualifying that lap time is deleted; in a race, repeated offences bring a warning and then a penalty.",
  svg:()=>lnScene(`${lnGrass}${lnRoad("M-10,60 C120,60 200,130 330,130",56,false)}
   <path id="lnP7" d="M-10.0,54.0 L-2.1,54.1 L5.6,54.3 L13.3,54.7 L20.8,55.3 L28.2,56.0 L35.5,56.8 L42.8,57.8 L49.9,58.9 L57.0,60.1 L64.0,61.4 L70.9,62.8 L77.7,64.3 L84.4,65.9 L91.1,67.6 L97.8,69.3 L104.3,71.1 L110.9,73.0 L117.4,74.9 L123.8,76.9 L130.2,78.9 L136.6,81.0 L142.9,83.0 L149.2,85.4 L154.7,89.9 L159.5,96.4 L163.9,104.2 L168.1,112.9 L172.1,122.0 L176.3,131.0 L180.8,139.4 L185.8,146.6 L191.5,152.1 L197.9,155.4 L204.8,157.4 L211.8,159.3 L218.9,161.2 L226.1,163.0 L233.4,164.7 L240.8,166.3 L248.6,166.3 L257.0,163.4 L265.7,158.5 L274.4,152.1 L283.0,145.0 L291.4,138.0 L299.5,131.6 L307.3,126.8 L314.9,124.1 L322.4,123.9 L330.0,124.0 L330.0,124.0" fill="none"/>
   ${lnMove("lnP7",4.2,LN_TEAL,'calcMode="linear"')}
   <text x="312" y="54" class="ln-t" text-anchor="end" fill="#fff" opacity="0" style="font-size:9px">ALL FOUR WHEELS OVER THE LINE<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.58;0.6;0.8;0.82;1" dur="4.2s" repeatCount="indefinite"/></text>
   <rect x="196" y="18" width="118" height="22" rx="3" fill="${LN_RED}" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.6;0.63;0.97;1" dur="4.2s" repeatCount="indefinite"/></rect>
   <text x="255" y="33" class="ln-t w" text-anchor="middle" opacity="0">LAP DELETED<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.6;0.63;0.97;1" dur="4.2s" repeatCount="indefinite"/></text>`)},
 {id:"pit",name:"Pit lane",short:"Tyres changed in about two seconds",
  body:"The <b>pit lane</b> runs alongside the main straight. Drivers must slow to the pit speed limit (usually 80 km/h) using the limiter button on the steering wheel, stop in their box for a tyre change that takes around two seconds, then rejoin. A stop costs about 20 seconds overall, so its timing is a big part of strategy.",
  svg:()=>lnScene(`<rect width="320" height="180" fill="#2a2e36"/>${lnRoad("M-10,50 H330",46,false)}<rect x="0" y="92" width="320" height="34" fill="#4a505b"/><path d="M0,92 H320" stroke="#f2f2f2" stroke-width="2" stroke-dasharray="10 6"/>
   ${[0,1,2,3,4,5].map(i=>`<rect x="${20+i*50}" y="132" width="40" height="40" fill="#1b1e24" stroke="#3a3f48"/><rect x="${26+i*50}" y="138" width="28" height="4" fill="${[LN_TEAL,LN_BLUE,LN_ORANGE,LN_RED,"#229971","#9C9FA2"][i]}"/>`).join("")}
   <rect x="170" y="132" width="40" height="40" fill="rgba(225,6,0,.18)" stroke="${LN_RED}" stroke-width="2" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4;0.45;0.62;0.66;1" dur="6s" repeatCount="indefinite"/></rect>
   <text x="190" y="162" class="ln-t w" text-anchor="middle" opacity="0" style="font-size:10px">2.0 SEC<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.47;0.5;0.62;0.66;1" dur="6s" repeatCount="indefinite"/></text>
   <rect x="112" y="77" width="30" height="13" fill="#f2f2f2"/><text x="127" y="87.5" class="ln-t k" text-anchor="middle">80</text>
   <path id="lnP8" d="M-10,50 H40 C70,50 70,109 100,109 H230 C260,109 260,50 290,50 H330" fill="none"/>
   ${lnMove("lnP8",6,LN_RED,'keyPoints="0;0.2;0.5754;0.5754;0.8;1" keyTimes="0;0.12;0.45;0.62;0.88;1" calcMode="linear"')}
   ${lnTxt(160,22,"SLOW TO THE LIMIT · STOP · NEW TYRES · GO",{anchor:"middle"})}`)},
 {id:"sectors",name:"Sectors & timing colours",short:"Purple, green and yellow",
  body:"Every lap is split into three <b>sectors</b>. On timing screens a <b>purple</b> sector is the fastest anyone has gone, <b>green</b> is the driver's own best, and <b>yellow</b> is slower than their best. Three purples in a row usually means pole position.",
  svg:()=>lnScene(`<rect width="320" height="180" fill="#12161E"/>
   ${[["M60,40 H260 Q300,40 300,80","#B54BE8;#2FD480;#FFC93C;#B54BE8"],["M300,80 V100 Q300,140 260,140 H140","#2FD480;#FFC93C;#B54BE8;#2FD480"],["M140,140 H60 Q20,140 20,100 V80 Q20,40 60,40","#FFC93C;#B54BE8;#2FD480;#FFC93C"]].map(([d,v],i)=>`<path d="${d}" fill="none" stroke-width="12" stroke-linecap="round"><animate attributeName="stroke" values="${v}" dur="6s" repeatCount="indefinite" calcMode="discrete"/></path>${lnTxt([180,250,60][i],[30,160,30][i],"S"+(i+1),{anchor:"middle"})}`).join("")}
   <g transform="translate(110,74)">${[["#B54BE8","Fastest overall"],["#2FD480","Personal best"],["#FFC93C","Slower"]].map(([c,t],i)=>`<rect x="0" y="${i*14}" width="10" height="10" fill="${c}"/><text x="16" y="${i*14+9}" class="ln-t s">${t}</text>`).join("")}</g>`)},
 {id:"vsc",name:"Virtual safety car (VSC)",short:"Everyone slows down, at the same time",
  body:"When marshals need to work beside the track but a full safety car isn't needed, race control calls a <b>virtual safety car</b>. There's no car on track: every driver must slow to a set speed, keeping a <b>delta</b> time on their steering wheel positive, and nobody can overtake. Because the gaps between cars stay roughly the same, it's fairer than a safety car, and a pit stop under VSC costs less time than usual. The VSC was brought in for 2015, after Jules Bianchi's crash at Suzuka in 2014.",
  svg:()=>lnScene(`<rect width="320" height="180" fill="#1d5a2a"/>${lnRoad("M-10,112 H330",56,false)}
   <g>${[LN_RED,LN_TEAL,LN_BLUE,LN_ORANGE].map((c,i)=>`<g transform="translate(${270-i*70},112)">${lnCarTop(c,.8)}</g>`).join("")}<animateTransform attributeName="transform" type="translate" values="0,0;14,0;28,0;140,0;0,0" keyTimes="0;.33;.66;.92;1" dur="9s" repeatCount="indefinite"/></g>
   <rect x="14" y="12" width="96" height="30" rx="3" fill="#FFC93C"><animate attributeName="fill" values="#FFC93C;#FFC93C;#2FD480;#2FD480;#FFC93C" keyTimes="0;.66;.67;.99;1" dur="9s" repeatCount="indefinite" calcMode="discrete"/></rect>
   <g><animate attributeName="opacity" values="1;0;0;1" keyTimes="0;.67;.99;1" dur="9s" repeatCount="indefinite" calcMode="discrete"/><text x="62" y="32" class="ln-t k" text-anchor="middle">VSC<animate attributeName="opacity" values="1;.35;1" dur=".9s" repeatCount="indefinite"/></text></g><text x="62" y="32" class="ln-t k" text-anchor="middle" opacity="0">GREEN<animate attributeName="opacity" values="0;1;0" keyTimes="0;.67;.99" dur="9s" repeatCount="indefinite" calcMode="discrete"/></text>
   <rect x="120" y="12" width="186" height="46" rx="4" fill="rgba(5,7,10,.9)" stroke="#3a4150"/><text x="130" y="28" class="ln-t s">DELTA (KEEP IT POSITIVE)</text>
   ${lnCycle(["+0.8","+0.5","+0.3","+0.2","+0.4","+0.1"],6,(t)=>`<text x="130" y="50" class="ln-t g" style="font-size:17px;font-family:var(--f-mono)">${t}</text>`)}
   <text x="300" y="50" class="ln-t r" text-anchor="end" opacity="0">VSC ENDING<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.55;.56;.66;.67" dur="9s" repeatCount="indefinite" calcMode="discrete"/></text>
   <text x="160" y="170" class="ln-t s" text-anchor="middle">SLOW DOWN · NO OVERTAKING · THEN GREEN AND GO</text>`)},
 {id:"flags",name:"Flags",short:"How race control talks to drivers",
  body:"Marshals and the lights on the steering wheel use flags. <b>Yellow</b>: danger, slow down, no overtaking. <b>Red</b>: session stopped. <b>Blue</b>: a faster car is about to lap you, let it by. <b>Green</b>: track clear. <b>Chequered</b>: the end. A <b>safety car</b> or <b>virtual safety car</b> slows the whole field after an incident.",
  svg:()=>lnScene(`<rect width="320" height="180" fill="#12161E"/>${[["#FFC93C","YELLOW"],["#E10600","RED"],["#3C8DFF","BLUE"],["#2FD480","GREEN"],["chq","CHEQUERED"],["sc","SAFETY CAR"]].map(([c,t],i)=>{const x=20+(i%3)*100,y=20+Math.floor(i/3)*80;
     const fill=c==="chq"?"url(#lnChq)":c==="sc"?"#FFC93C":c;
     return `<g transform="translate(${x},${y})"><rect x="0" y="0" width="3" height="58" fill="#8C94A6"/><path fill="${fill}" d="M3,2 C20,-2 32,8 52,3 L52,33 C32,38 20,28 3,32 Z"><animate attributeName="d" values="M3,2 C20,-2 32,8 52,3 L52,33 C32,38 20,28 3,32 Z;M3,2 C20,8 32,-4 52,5 L52,35 C32,26 20,38 3,32 Z;M3,2 C20,-2 32,8 52,3 L52,33 C32,38 20,28 3,32 Z" dur="${1.2+i*.1}s" repeatCount="indefinite"/></path>${c==="sc"?'<text x="27" y="22" class="ln-t k" text-anchor="middle">SC</text>':""}<text x="0" y="74" class="ln-t s">${t}</text></g>`}).join("")}
   <defs><pattern id="lnChq" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#fff"/><rect width="5" height="5" fill="#111"/><rect x="5" y="5" width="5" height="5" fill="#111"/></pattern></defs>`)}
];

/* ---------- tyres ---------- */
const LN_TYRES=[
 {id:"soft",name:"Soft",col:"#E10600",tag:"Red stripe",grip:5,life:2,warm:5,
  txt:"The fastest tyre over one lap and the quickest to warm up, which makes it the qualifying favourite. It wears out fastest, so race stints on it are short."},
 {id:"medium",name:"Medium",col:"#FFD400",tag:"Yellow stripe",grip:4,life:3,warm:4,
  txt:"The all-rounder. A little slower than the soft but lasts longer, so it's often the race-start tyre or the bridge in a one-stop strategy."},
 {id:"hard",name:"Hard",col:"#F2F2F2",tag:"White stripe",grip:3,life:5,warm:2,
  txt:"The most durable dry tyre and the slowest to come up to temperature. Teams use it for long stints, and on cold days drivers can struggle to make it work."},
 {id:"inter",name:"Intermediate",col:"#2FD480",tag:"Green stripe",grip:3,life:3,warm:4,wet:1,
  txt:"For a damp or drying track. Shallow grooves clear standing water, but on a dry track the tread overheats and wears out very quickly."},
 {id:"wet",name:"Full wet",col:"#3C8DFF",tag:"Blue stripe",grip:2,life:3,warm:3,wet:2,
  txt:"For heavy rain. Deep grooves channel huge amounts of water out from under the tyre to stop the car aquaplaning. It's only needed when there's a lot of standing water."}
];
function lnTyreSvg(t){
  const grooves=t.wet?Array.from({length:28},(_,i)=>{const a=i/28*Math.PI*2;return `<path d="M${(100+86*Math.cos(a)).toFixed(1)},${(100+86*Math.sin(a)).toFixed(1)} L${(100+(t.wet===2?70:78)*Math.cos(a+.12)).toFixed(1)},${(100+(t.wet===2?70:78)*Math.sin(a+.12)).toFixed(1)}" stroke="#2a2d33" stroke-width="${t.wet===2?3.2:2}"/>`}).join(""):"";
  const spray=t.wet?Array.from({length:14},(_,i)=>`<circle cx="${20+i*4}" cy="${190-i%3*6}" r="${1.5+i%3}" fill="#9fd0ff" opacity=".7"><animate attributeName="cx" values="${100};${-10-i*6}" dur="${.7+i%4*.15}s" repeatCount="indefinite"/><animate attributeName="cy" values="186;${150-i*5}" dur="${.7+i%4*.15}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="${.7+i%4*.15}s" repeatCount="indefinite"/></circle>`).join(""):"";
  return `<svg viewBox="-10 0 220 210" class="ln-tyre" role="img" aria-label="${t.name} tyre">
  <g><g><circle cx="100" cy="100" r="92" fill="#16181c"/><circle cx="100" cy="100" r="88" fill="#1d2025"/>${grooves}
   <circle cx="100" cy="100" r="66" fill="#121418"/><circle cx="100" cy="100" r="60" fill="none" stroke="${t.col}" stroke-width="5"/>
   <text font-family="var(--f-display)" font-weight="800" font-size="11" fill="${t.col}" letter-spacing="3"><textPath href="#lnArc" startOffset="0">${t.name.toUpperCase()} · ${t.name.toUpperCase()} · ${t.name.toUpperCase()} ·</textPath></text>
   <circle cx="100" cy="100" r="48" fill="#3a3f48"/><circle cx="100" cy="100" r="44" fill="#262a31"/>
   ${Array.from({length:10},(_,i)=>`<rect x="97" y="58" width="6" height="34" rx="2" fill="#4b515c" transform="rotate(${i*36} 100 100)"/>`).join("")}
   <circle cx="100" cy="100" r="12" fill="#5a606b"/><circle cx="100" cy="100" r="6" fill="${t.col}"/>
   <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="-360 100 100" dur="${t.wet?1.6:2.4}s" repeatCount="indefinite"/></g></g>
  <defs><path id="lnArc" d="M100,100 m-53,0 a53,53 0 1,1 106,0 a53,53 0 1,1 -106,0"/></defs>${spray}</svg>`;
}

/* ---------- car tech ---------- */
const LN_TECH=[
 {id:"pu",name:"Power unit",kick:"New for 2026",
  body:"Behind the driver sits a <b>1.6-litre V6 turbo</b> engine paired with an electric motor, the <b>MGU-K</b>. From 2026 the electric side is almost as strong as the engine: about 400 kW from the engine and up to 350 kW from the MGU-K, close to a 50:50 split. The old MGU-H (which recovered energy from the turbo) is gone, and the cars run on <b>100% sustainable fuel</b>.",
  svg:()=>`<svg viewBox="0 0 360 200" class="ln-svg" role="img">${lnDefs}<rect width="360" height="200" fill="#12161E"/>
   ${[["ENGINE (V6 TURBO)",400,"#FFC93C",60],["ELECTRIC (MGU-K)",350,"#2FD480",120]].map(([t,kw,c,y])=>`<text x="24" y="${y-10}" class="ln-t s">${t}</text><rect x="24" y="${y}" width="0" height="26" rx="3" fill="${c}"><animate attributeName="width" values="0;${kw*.7};${kw*.7}" keyTimes="0;.35;1" dur="4s" repeatCount="indefinite"/></rect><text x="${24+kw*.7+8}" y="${y+18}" class="ln-t">${kw} kW</text>`).join("")}
   <text x="24" y="170" class="ln-t s">Roughly a 50:50 split · MGU-H removed</text><text x="24" y="186" class="ln-t s">100% sustainable fuel</text></svg>`},
 {id:"ers",name:"ERS: harvest and deploy",kick:"Energy Recovery System",
  body:"Under braking, the <b>MGU-K</b> works as a generator: it slows the rear wheels and turns that energy into electricity stored in the battery. On the straights it runs the other way, giving the car up to 350 kW of extra push. In 2026 the cars recover around <b>8.5 MJ</b> per lap, nearly double before, so managing the battery is a huge part of a lap. Electric power fades away at very high speed (from 290 km/h, to zero by 355 km/h).",
  svg:()=>`<svg viewBox="0 0 360 200" class="ln-svg" role="img">${lnDefs}<rect width="360" height="200" fill="#12161E"/>
   <g transform="translate(130,160) scale(2.3)">${lnCarSide(LN_TEAL)}</g>
   <g transform="translate(280,50)"><rect x="0" y="0" width="44" height="90" rx="5" fill="none" stroke="#8C94A6" stroke-width="2"/><rect x="14" y="-6" width="16" height="6" fill="#8C94A6"/>
    <rect x="4" y="86" width="36" height="0" fill="#2FD480"><animate attributeName="height" values="10;80;80;10;10" keyTimes="0;.42;.5;.92;1" dur="8s" repeatCount="indefinite"/><animate attributeName="y" values="76;6;6;76;76" keyTimes="0;.42;.5;.92;1" dur="8s" repeatCount="indefinite"/></rect><text x="22" y="108" class="ln-t s" text-anchor="middle">BATTERY</text></g>
   <g opacity="0"><animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;.45;.5;.95;1" dur="8s" repeatCount="indefinite"/>
    <text x="24" y="30" class="ln-t r">BRAKING: HARVESTING</text><path d="M70,142 C120,190 250,180 285,120" stroke="#2FD480" stroke-width="3" fill="none" stroke-dasharray="8 8"><animate attributeName="stroke-dashoffset" values="32;0" dur=".6s" repeatCount="indefinite"/></path>
    <circle cx="70" cy="142" r="17" fill="none" stroke="#ff7a00" stroke-width="4"><animate attributeName="opacity" values=".4;1;.4" dur=".5s" repeatCount="indefinite"/></circle></g>
   <g opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.5;.55;.95;1" dur="8s" repeatCount="indefinite"/>
    <text x="24" y="30" class="ln-t g">STRAIGHT: DEPLOYING +350 kW</text><path d="M285,120 C250,180 120,190 70,142" stroke="#FFC93C" stroke-width="3" fill="none" stroke-dasharray="8 8"><animate attributeName="stroke-dashoffset" values="32;0" dur=".6s" repeatCount="indefinite"/></path>
    ${[0,1,2].map(i=>`<path d="M${30-i*8},${100+i*12} h-26" stroke="rgba(255,255,255,.5)" stroke-width="2"><animate attributeName="opacity" values="1;0" dur=".4s" begin="${i*.13}s" repeatCount="indefinite"/></path>`).join("")}</g></svg>`},
 {id:"aero",name:"Active aerodynamics",kick:"Replaces DRS",interactive:"aero",
  body:"The 2026 cars have <b>moving wings</b>, front and rear. In <b>corner mode</b> the wing flaps are steep for maximum downforce and grip. On designated straights drivers switch to <b>straight mode</b>: the flaps flatten to cut drag and raise top speed, then snap back as soon as the driver brakes. It replaces DRS, the rear-wing flap used from 2011 to 2025. Overall, 2026 cars have about 30% less downforce and much less drag than before.",
  svg:()=>`<svg viewBox="0 0 360 200" class="ln-svg ln-aero" role="img">${lnDefs}<rect width="360" height="200" fill="#12161E"/>
   ${[0,1,2,3,4].map(i=>`<path class="ln-air" d="M360,${70+i*14} C250,${70+i*14} 230,${58+i*8} 120,${66+i*10} S20,${74+i*12} -10,${74+i*12}" fill="none" stroke="rgba(120,190,255,.45)" stroke-width="1.6" stroke-dasharray="14 10"/>`).join("")}
   <g transform="translate(180,150) scale(2.4)">${lnCarSide(LN_RED)}</g>
   <rect x="16" y="16" width="150" height="26" rx="3" fill="rgba(5,7,10,.8)"/><text x="26" y="34" class="ln-t ln-mode-lbl">CORNER MODE</text></svg>`},
 {id:"ot",name:"Overtake mode",kick:"New for 2026",
  body:"If a driver is within <b>one second</b> of the car in front at the detection point, they get <b>Overtake mode</b>: extra electrical energy to attack on the next straight. The chasing car keeps the full 350 kW up to 337 km/h, where electric power would normally start fading from 290 km/h. Drivers can also use their stored energy as a <b>boost</b> to attack or defend.",
  svg:()=>`<svg viewBox="0 0 360 200" class="ln-svg" role="img">${lnDefs}<rect width="360" height="200" fill="#1d5a2a"/>${lnRoad("M-10,110 H370",90,false)}
   <g transform="translate(250,110)">${lnCarTop(LN_BLUE,1)}</g>
   <g><g transform="translate(110,110)">${lnCarTop(LN_RED,1)}<circle r="26" fill="none" stroke="#B54BE8" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.35;.4;.85;1" dur="6s" repeatCount="indefinite"/><animate attributeName="r" values="22;30;22" dur=".8s" repeatCount="indefinite"/></circle></g>
    <animateTransform attributeName="transform" type="translate" values="0,0;60,0;80,-34;200,-34;0,0" keyTimes="0;.35;.5;.85;1" dur="6s" repeatCount="indefinite"/></g>
   <rect x="16" y="14" width="200" height="40" rx="4" fill="rgba(5,7,10,.85)"/><text x="26" y="31" class="ln-t s">GAP TO CAR AHEAD</text>
   <text x="26" y="48" class="ln-t">1.4s<animate attributeName="opacity" values="1;0;0;1" keyTimes="0;.2;.98;1" dur="6s" repeatCount="indefinite"/></text>
   <text x="26" y="48" class="ln-t g" opacity="0">0.8s · OVERTAKE ON<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.2;.22;.97;1" dur="6s" repeatCount="indefinite"/></text></svg>`},
 {id:"diff",name:"Differential",kick:"Inside vs outside wheel",interactive:"diff",
  body:"In a corner the outside rear wheel travels further than the inside one, so it has to spin faster. The <b>differential</b> lets the two rear wheels turn at different speeds. An <b>open</b> diff lets the car turn in easily; a <b>locked</b> diff forces the wheels to turn together, giving stability and traction on exit. Drivers change diff settings for corner entry, mid-corner and exit with rotary dials on the steering wheel.",
  svg:()=>`<svg viewBox="0 0 360 200" class="ln-svg ln-diff" role="img">${lnDefs}<rect width="360" height="200" fill="#12161E"/>
   <path d="M40,190 A170,170 0 0 1 210,20" fill="none" stroke="#3a3f48" stroke-width="70"/>
   <path d="M40,190 A170,170 0 0 1 210,20" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="2" stroke-dasharray="6 8"/>
   <g transform="translate(130,90) rotate(-45)"><rect x="-8" y="-28" width="16" height="56" fill="#2b2f36"/>
    <g transform="translate(0,-30)"><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#0b0b0b"/><g class="ln-whl ln-in">${[0,1,2,3].map(i=>`<rect x="${-9+i*5}" y="-6" width="2" height="12" fill="#3a3f48"/>`).join("")}</g></g>
    <g transform="translate(0,30)"><rect x="-9" y="-6" width="18" height="12" rx="2" fill="#0b0b0b"/><g class="ln-whl ln-out">${[0,1,2,3].map(i=>`<rect x="${-9+i*5}" y="-6" width="2" height="12" fill="#3a3f48"/>`).join("")}</g></g>
    <rect x="-6" y="-6" width="12" height="12" rx="2" fill="#FFC93C"/></g>
   <text x="225" y="60" class="ln-t s">INSIDE WHEEL</text><text x="225" y="78" class="ln-t ln-in-v">94 km/h</text>
   <text x="225" y="112" class="ln-t s">OUTSIDE WHEEL</text><text x="225" y="130" class="ln-t ln-out-v">106 km/h</text>
   <text x="225" y="150" class="ln-t s ln-diff-note">Open: turns in easily</text></svg>`},
 {id:"brakes",name:"Brakes",kick:"Carbon discs at 1,000°C",
  body:"F1 brakes use <b>carbon</b> discs and pads that work best when they're extremely hot, often around 1,000°C. At the rear, braking is shared with the MGU-K harvesting energy, so a computer (<b>brake-by-wire</b>) blends the two. Drivers adjust the <b>brake balance</b> (how much braking goes to the front versus the rear) several times a lap with a dial on the wheel.",
  svg:()=>`<svg viewBox="0 0 360 200" class="ln-svg" role="img">${lnDefs}<rect width="360" height="200" fill="#12161E"/>
   <g transform="translate(120,100)"><circle r="78" fill="#2b2f36"><animate attributeName="fill" values="#2b2f36;#2b2f36;#7a1a00;#ff5a00;#ffb347;#ff5a00;#2b2f36" keyTimes="0;.2;.35;.5;.6;.8;1" dur="5s" repeatCount="indefinite"/></circle>
    ${Array.from({length:36},(_,i)=>`<rect x="-1.2" y="-76" width="2.4" height="22" fill="rgba(0,0,0,.35)" transform="rotate(${i*10})"/>`).join("")}<circle r="34" fill="#4b515c"/><circle r="10" fill="#8C94A6"/>
    <rect x="-20" y="-92" width="40" height="34" rx="6" fill="${LN_RED}"/><text x="0" y="-70" class="ln-t w" text-anchor="middle">CALIPER</text></g>
   <text x="240" y="70" class="ln-t s">DISC TEMPERATURE</text>
   ${lnCycle(["200°C","450°C","800°C","1,000°C","650°C","200°C"],5,(t)=>`<text x="240" y="104" class="ln-t big">${t}</text>`)}
   <text x="240" y="130" class="ln-t s">Glows when hot</text></svg>`},
 {id:"gearbox",name:"Gearbox",kick:"8 gears, seamless shifts",
  body:"F1 cars have <b>eight forward gears</b> (and one reverse). Shifts are <b>seamless</b>: the next gear is engaged before the last one lets go, so there's no break in power. Drivers change gear with paddles behind the steering wheel, and a row of <b>shift lights</b> tells them exactly when to change up. A typical lap has between 30 and 60 gear changes.",
  svg:()=>`<svg viewBox="0 0 360 200" class="ln-svg" role="img">${lnDefs}<rect width="360" height="200" fill="#12161E"/>
   <g transform="translate(60,40)">${Array.from({length:15},(_,i)=>`<circle cx="${i*17}" cy="0" r="6" fill="#222"><animate attributeName="fill" values="#222;${i<5?"#2FD480":i<10?"#E10600":"#3C8DFF"};#222" keyTimes="0;${(.15+i*.05).toFixed(2)};1" dur="1.4s" repeatCount="indefinite" calcMode="discrete"/></circle>`).join("")}</g>
   <rect x="120" y="66" width="120" height="110" rx="10" fill="#05070a" stroke="#262C39"/>
   ${lnCycle(["1","2","3","4","5","6","7","8"],11.2,(g)=>`<text x="180" y="150" class="ln-gear" text-anchor="middle">${g}</text>`)}
   <text x="180" y="190" class="ln-t s" text-anchor="middle">Shift lights: green, red, blue = change up now</text></svg>`},
 {id:"halo",name:"Halo",kick:"Head protection since 2018",
  body:"The <b>halo</b> is the titanium hoop over the cockpit, introduced in 2018 to protect drivers' heads from flying debris and impacts. It's strong enough to hold the weight of about 12 tonnes. It's credited with saving lives, including Romain Grosjean's when his car went through a barrier and caught fire in Bahrain in 2020.",
  svg:()=>`<svg viewBox="0 0 360 200" class="ln-svg" role="img">${lnDefs}<rect width="360" height="200" fill="#12161E"/>
   <path d="M60,170 L120,110 L240,110 L300,170 Z" fill="${LN_RED}"/><path d="M130,110 L150,90 L210,90 L230,110 Z" fill="#0a0a0a"/>
   <circle cx="180" cy="86" r="18" fill="#f2f2f2"/><rect x="164" y="80" width="32" height="8" rx="3" fill="#111"/>
   <path d="M118,112 C118,52 242,52 242,112" fill="none" stroke="#c7ccd4" stroke-width="9" stroke-linecap="round"><animate attributeName="stroke" values="#c7ccd4;#ffffff;#c7ccd4" dur="2s" repeatCount="indefinite"/></path>
   <rect x="175" y="52" width="10" height="60" fill="#c7ccd4"/>
   <g><circle cx="320" cy="20" r="6" fill="#FFC93C"/><animateTransform attributeName="transform" type="translate" values="0,0;-135,40;-120,10;-200,-30" keyTimes="0;.45;.6;1" dur="3s" repeatCount="indefinite"/></g>
   <text x="20" y="30" class="ln-t s">TITANIUM HOOP OVER THE COCKPIT</text></svg>`},
 {id:"size",name:"Size & weight",kick:"Smaller and lighter in 2026",
  body:"The 2026 cars are smaller and lighter: the minimum weight is <b>768 kg</b> (about 30 kg less than before), the wheelbase is about <b>3,400 mm</b> (200 mm shorter) and the car is about <b>1,900 mm</b> wide (100 mm narrower). Tyres are narrower too, so the cars are nimbler in tight corners.",
  svg:()=>`<svg viewBox="0 0 360 200" class="ln-svg" role="img">${lnDefs}<rect width="360" height="200" fill="#12161E"/>
   <g transform="translate(180,100) scale(4.2)">${lnCarTop(LN_TEAL,1)}</g>
   <path d="M108,170 H252" stroke="#FFC93C" stroke-width="2"/><path d="M108,163 V177 M252,163 V177" stroke="#FFC93C" stroke-width="2"/><text x="180" y="190" class="ln-t y" text-anchor="middle">WHEELBASE ~3,400 mm</text>
   <path d="M300,54 V146" stroke="#FFC93C" stroke-width="2"/><path d="M293,54 H307 M293,146 H307" stroke="#FFC93C" stroke-width="2"/><text x="0" y="0" class="ln-t y" text-anchor="middle" transform="translate(322,100) rotate(90)">WIDTH ~1,900 mm</text>
   <text x="20" y="30" class="ln-t">MIN. WEIGHT 768 kg</text></svg>`}
];

/* ---------- the people who make F1 ---------- */
/* a simple figure standing at (x,y) = feet; o.suit colour, o.head: helmet|cap|hair|headset, o.arm: up|wave|side */
function lnPerson(x,y,o){o=o||{};const s=o.s||1,suit=o.suit||"#3a3f48",skin=o.skin||"#d9a07a";
  const head=o.head==="helmet"?`<circle cx="0" cy="-58" r="11" fill="${o.hcol||LN_RED}"/><rect x="-9" y="-61" width="18" height="6" rx="3" fill="#111"/>`
   :`<circle cx="0" cy="-57" r="9" fill="${skin}"/>`+(o.head==="cap"?`<path d="M-10,-60 Q0,-72 10,-60 Z" fill="${o.hcol||suit}"/><rect x="0" y="-62" width="13" height="3" rx="1.5" fill="${o.hcol||suit}"/>`:`<path d="M-9,-59 Q0,-70 9,-59 Q6,-64 0,-65 Q-6,-64 -9,-59Z" fill="${o.hair||"#2b1d14"}"/>`)
   +(o.headset?`<path d="M-10,-58 Q0,-74 10,-58" stroke="#111" stroke-width="2.5" fill="none"/><rect x="-12" y="-61" width="4" height="8" rx="2" fill="#111"/><rect x="8" y="-61" width="4" height="8" rx="2" fill="#111"/><path d="M-10,-54 Q-8,-47 -2,-47" stroke="#111" stroke-width="1.5" fill="none"/>`:"");
  const arm=o.arm==="up"?`<path d="M9,-40 L18,-62" stroke="${suit}" stroke-width="6" stroke-linecap="round"/>`:o.arm==="wave"?`<g><path d="M9,-40 L20,-58" stroke="${suit}" stroke-width="6" stroke-linecap="round"/><animateTransform attributeName="transform" type="rotate" values="-12 9 -40;12 9 -40;-12 9 -40" dur=".7s" repeatCount="indefinite"/></g>`:o.arm==="fwd"?`<path d="M9,-40 L24,-38" stroke="${suit}" stroke-width="6" stroke-linecap="round"/>`:`<path d="M9,-40 L12,-22" stroke="${suit}" stroke-width="6" stroke-linecap="round"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-8" y="-24" width="7" height="24" rx="3" fill="${o.legs||"#22262d"}"/><rect x="1" y="-24" width="7" height="24" rx="3" fill="${o.legs||"#22262d"}"/>
   <rect x="-11" y="-48" width="22" height="28" rx="6" fill="${suit}"/>${o.stripe?`<rect x="-11" y="-38" width="22" height="4" fill="${o.stripe}"/>`:""}<path d="M-9,-40 L-12,-22" stroke="${suit}" stroke-width="6" stroke-linecap="round"/>${arm}${head}</g>`}
const lnBg=(c)=>`<rect width="320" height="180" fill="${c||"#12161E"}"/>`;
const lnScreen=(x,y,w,h,inner)=>`<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" rx="4" fill="#05070a" stroke="#3a4150"/>${inner}</g>`;
const LN_PEOPLE=[
 {id:"driver",name:"Driver",kick:"22 on the 2026 grid",
  body:"The star of the show, but also a top athlete. Drivers handle more than <b>5 g</b> under braking, race for up to two hours in a cockpit that can get hotter than 50°C, and lose a few kilos in sweat. They train their necks to cope with the forces and spend hours in the simulator learning every track.",
  svg:()=>lnScene(`${lnBg()}<g transform="translate(160,160) scale(2.6)">${lnCarSide(LN_RED)}</g>
   ${[0,1,2].map(i=>`<path d="M${70-i*14},${70+i*10} h-40" stroke="rgba(255,255,255,.4)" stroke-width="2" stroke-linecap="round"><animate attributeName="opacity" values="1;0" dur=".5s" begin="${i*.15}s" repeatCount="indefinite"/></path>`).join("")}
   <g transform="translate(240,40)"><rect x="0" y="0" width="70" height="40" rx="4" fill="rgba(5,7,10,.85)"/><text x="35" y="17" class="ln-t s" text-anchor="middle">G-FORCE</text><text x="35" y="33" class="ln-t r" text-anchor="middle">5.4 g<animate attributeName="opacity" values="1;.4;1" dur="1s" repeatCount="indefinite"/></text></g>`)},
 {id:"tp",name:"Team principal",kick:"The boss",
  body:"The <b>team principal</b> runs the whole operation: hundreds or even more than a thousand staff, the budget (capped by the rules), sponsors and the big decisions. On race day you'll see them on the pit wall with a headset, listening to every call, and in front of the TV cameras when things go well or badly.",
  svg:()=>lnScene(`${lnBg()}<rect x="0" y="120" width="320" height="60" fill="#1b1e24"/><rect x="40" y="96" width="240" height="26" rx="3" fill="#2b2f36"/>${lnScreen(60,58,60,38,'<path d="M6,30 L18,18 L28,24 L40,10 L54,14" stroke="#2FD480" stroke-width="2" fill="none"/>')}${lnScreen(200,58,60,38,'<text x="30" y="25" class="ln-t s" text-anchor="middle">P1 +2.4s</text>')}
   ${lnPerson(160,150,{suit:"#0d1b2a",stripe:LN_TEAL,head:"hair",headset:1,arm:"fwd",s:1.35})}
   <text x="160" y="24" class="ln-t" text-anchor="middle">ON THE PIT WALL</text>`)},
 {id:"engineer",name:"Race engineer",kick:"The voice in the driver's ear",
  body:"Each driver has a <b>race engineer</b>: their main contact on the radio. They set up the car with the driver over the weekend and, in the race, pass on lap times, gaps, strategy calls, settings changes and warnings. Many driver–engineer pairs work together for years and become famous for their radio exchanges.",
  svg:()=>lnScene(`${lnBg()}${lnPerson(70,160,{suit:"#2b2f36",stripe:LN_RED,head:"cap",hcol:LN_RED,headset:1,arm:"fwd",s:1.4})}
   ${[0,1,2].map(i=>`<path d="M${108+i*16},${80-i*6} q10,12 0,24" stroke="#2FD480" stroke-width="3" fill="none" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="1.2s" begin="${i*.25}s" repeatCount="indefinite"/></path>`).join("")}
   <g transform="translate(250,130) scale(1.7)">${lnCarSide(LN_RED)}</g>
   <rect x="168" y="18" width="140" height="26" rx="4" fill="rgba(5,7,10,.85)"/><text x="238" y="35" class="ln-t g" text-anchor="middle">"BOX THIS LAP"</text>`)},
 {id:"strategist",name:"Race strategist",kick:"Plays chess at 300 km/h",
  body:"<b>Strategists</b> decide when to pit and which tyres to fit. Before the race they simulate thousands of possible races; during it they watch gaps, tyre wear, weather radar and rivals, ready to react in seconds to a safety car or a shower. A good call can win a race; a bad one can throw it away.",
  svg:()=>lnScene(`${lnBg()}${lnScreen(20,20,280,140,`<text x="12" y="20" class="ln-t s">TYRE STRATEGY</text>
   ${[[0,LN_RED,90,"#FFD400",170],[1,"#3C8DFF",120,"#F2F2F2",150],[2,LN_TEAL,60,"#FFD400",200]].map(([i,team,a,c2,b])=>`<text x="12" y="${52+i*30}" class="ln-t s">CAR ${i+1}</text><rect x="60" y="${42+i*30}" width="${a}" height="12" rx="2" fill="#E10600"/><rect x="${62+a}" y="${42+i*30}" width="${270-60-a-12}" height="12" rx="2" fill="${c2}" opacity=".9"/>`).join("")}
   <rect x="120" y="30" width="2" height="100" fill="#B54BE8"><animate attributeName="x" values="60;258" dur="6s" repeatCount="indefinite"/></rect><text x="12" y="132" class="ln-t s">PIT WINDOW OPENS · SAFETY CAR? BOX NOW</text>`)}`)},
 {id:"pitcrew",name:"Pit crew",kick:"Four new tyres in about two seconds",
  body:"Around <b>20 people</b> service the car in a pit stop: three per wheel (gun, tyre off, tyre on), front and rear jack operators, people steadying the car and someone checking it's safe to release. They practise hundreds of stops a season, and the best stops take barely two seconds.",
  svg:()=>lnScene(`<rect width="320" height="180" fill="#4a505b"/><rect x="0" y="40" width="320" height="100" fill="#3a3f48"/><rect x="120" y="40" width="80" height="100" fill="none" stroke="#FFC93C" stroke-width="2" stroke-dasharray="6 4"/>
   <g><g transform="translate(160,90) scale(1.6)">${lnCarTop(LN_ORANGE,1)}</g><animateTransform attributeName="transform" type="translate" values="-260,0;0,0;0,0;300,0;300,0" keyTimes="0;.25;.6;.85;1" dur="5s" repeatCount="indefinite"/></g>
   ${[[128,62],[192,62],[128,118],[192,118]].map(([x,y],i)=>`<g opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;.25;.28;.58;.62;1" dur="5s" repeatCount="indefinite"/>${lnPerson(x+(i%2?18:-18),y+(y<90?-8:38),{suit:"#F47600",head:"helmet",hcol:"#111",s:.55,arm:"fwd"})}<circle cx="${x}" cy="${y}" r="5" fill="#FFC93C"><animate attributeName="r" values="4;7;4" dur=".25s" repeatCount="indefinite"/></circle></g>`).join("")}
   <rect x="250" y="12" width="60" height="22" rx="3" fill="#05070a"/><text x="280" y="28" class="ln-t g" text-anchor="middle" opacity="0">2.1s<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.58;.6;.95;1" dur="5s" repeatCount="indefinite"/></text>
   <circle cx="230" cy="23" r="6" fill="#E10600"><animate attributeName="fill" values="#E10600;#E10600;#2FD480;#2FD480;#E10600" keyTimes="0;.58;.6;.95;1" dur="5s" repeatCount="indefinite"/></circle>`)},
 {id:"mechanics",name:"Mechanics",kick:"Build it, fix it, rebuild it",
  body:"<b>Mechanics</b> assemble the cars at every race, change set-ups between sessions, and rebuild them after crashes, sometimes late into the night. Each car has its own crew led by a chief mechanic, and many of them double up as the pit crew on Sunday.",
  svg:()=>lnScene(`${lnBg("#1b1e24")}<rect x="0" y="140" width="320" height="40" fill="#2b2f36"/><rect x="60" y="120" width="200" height="8" fill="#4b515c"/><rect x="80" y="128" width="10" height="14" fill="#4b515c"/><rect x="230" y="128" width="10" height="14" fill="#4b515c"/>
   <g transform="translate(160,118) scale(2.3)">${lnCarSide(LN_BLUE)}</g>
   ${lnPerson(50,170,{suit:"#1868DB",head:"cap",hcol:"#1868DB",arm:"fwd",s:1.1})}${lnPerson(280,170,{suit:"#1868DB",head:"hair",arm:"up",s:1.1})}
   <g transform="translate(80,124)"><path d="M0,0 l14,-4 l2,4 l-14,4 z" fill="#c7ccd4"/><animateTransform attributeName="transform" type="rotate" values="0 80 124;-25 80 124;0 80 124" dur=".8s" repeatCount="indefinite" additive="sum"/></g>`)},
 {id:"designers",name:"Designers & aerodynamicists",kick:"Back at the factory",
  body:"Led by a <b>technical director</b>, hundreds of designers and <b>aerodynamicists</b> create the car on computers, then test parts in the wind tunnel and with CFD simulations. The rules limit how much wind-tunnel time each team gets, and the teams lower down the championship are allowed more of it.",
  svg:()=>lnScene(`${lnBg()}<rect x="0" y="30" width="320" height="120" rx="6" fill="#1b2230" stroke="#3a4150"/>
   ${Array.from({length:7},(_,i)=>`<path d="M320,${50+i*14} C220,${50+i*14} 200,${(i<4?40+i*9:70+i*10)} 120,${55+i*13} S20,${60+i*13} 0,${60+i*13}" fill="none" stroke="rgba(120,190,255,.55)" stroke-width="1.5" stroke-dasharray="12 8"><animate attributeName="stroke-dashoffset" values="0;40" dur=".8s" repeatCount="indefinite"/></path>`).join("")}
   <g transform="translate(160,130) scale(2.2)">${lnCarSide("#9C9FA2")}</g><text x="12" y="22" class="ln-t s">WIND TUNNEL · 60% SCALE MODEL</text>`)},
 {id:"data",name:"Data & performance engineers",kick:"Hundreds of sensors, live",
  body:"The car carries hundreds of sensors measuring everything from tyre temperatures to suspension movement. <b>Data and performance engineers</b> watch it live in the garage, while more engineers back at the factory follow along in a mission-control room and feed advice to the track.",
  svg:()=>lnScene(`${lnBg()}${[0,1].map(i=>lnScreen(20+i*150,26,130,80,`<path d="${Array.from({length:14},(_,k)=>`${k?"L":"M"}${6+k*9},${40+Math.sin(k*(1.3+i))*22}`).join(" ")}" stroke="${i?"#FFC93C":"#2FD480"}" stroke-width="2" fill="none" stroke-dasharray="200" stroke-dashoffset="200"><animate attributeName="stroke-dashoffset" values="200;0" dur="${2+i}s" repeatCount="indefinite"/></path><text x="6" y="12" class="ln-t s">${i?"TYRE TEMPS":"THROTTLE / BRAKE"}</text>`)).join("")}
   ${lnPerson(90,176,{suit:"#2b2f36",head:"hair",headset:1,arm:"fwd",s:.9})}${lnPerson(230,176,{suit:"#2b2f36",head:"hair",hair:"#c9a26b",headset:1,arm:"fwd",s:.9})}`)},
 {id:"reserve",name:"Reserve & simulator drivers",kick:"Ready if called",
  body:"Each team has a <b>reserve driver</b> who can step in if a race driver is ill or injured, sometimes at a few hours' notice. Reserve and development drivers spend long days in the team's <b>simulator</b>, testing set-ups and new parts before they ever reach the real car.",
  svg:()=>lnScene(`${lnBg()}<path d="M40,30 Q160,0 280,30 L280,110 Q160,90 40,110 Z" fill="#05070a" stroke="#3a4150"/>
   <path d="M160,104 L120,40 M160,104 L200,40" stroke="#3a3f48" stroke-width="18"/><path d="M160,104 L132,48 M160,104 L188,48" stroke="#8C94A6" stroke-width="2" stroke-dasharray="6 8"><animate attributeName="stroke-dashoffset" values="0;-28" dur=".5s" repeatCount="indefinite"/></path>
   <rect x="110" y="120" width="100" height="40" rx="8" fill="#2b2f36"/>${lnPerson(160,158,{head:"helmet",hcol:"#229971",suit:"#229971",arm:"fwd",s:.85})}
   <g><rect x="140" y="104" width="40" height="10" rx="5" fill="#111"/><animateTransform attributeName="transform" type="rotate" values="-8 160 109;8 160 109;-8 160 109" dur="2s" repeatCount="indefinite"/></g>`)},
 {id:"marshals",name:"Marshals",kick:"The volunteers in orange",
  body:"Hundreds of <b>marshals</b> line every circuit, most of them unpaid volunteers. They wave the flags, clear crashed cars, fight fires and help injured drivers. They're the first people on the scene of every incident, and races can't happen without them.",
  svg:()=>lnScene(`${lnGrass}<rect x="0" y="120" width="320" height="60" fill="#3a3f48"/><rect x="40" y="70" width="70" height="50" rx="3" fill="#d6dbe2"/><rect x="40" y="70" width="70" height="10" fill="#E10600"/>
   ${lnPerson(150,130,{suit:"#F47600",head:"hair",arm:"up",s:1.2})}<g transform="translate(172,56)"><rect x="0" y="0" width="2.5" height="40" fill="#8C94A6"/><path fill="#FFC93C" d="M2,2 C14,-2 22,6 36,2 L36,24 C22,28 14,20 2,24 Z"><animate attributeName="d" values="M2,2 C14,-2 22,6 36,2 L36,24 C22,28 14,20 2,24 Z;M2,2 C14,6 22,-4 36,4 L36,26 C22,18 14,28 2,24 Z;M2,2 C14,-2 22,6 36,2 L36,24 C22,28 14,20 2,24 Z" dur=".9s" repeatCount="indefinite"/></path><animateTransform attributeName="transform" type="rotate" values="-10 1 40;10 1 40;-10 1 40" dur=".9s" repeatCount="indefinite" additive="sum"/></g>
   ${lnPerson(250,130,{suit:"#F47600",head:"hair",hair:"#8a6a3a",arm:"side",s:1.2})}<rect x="262" y="96" width="9" height="22" rx="3" fill="#E10600"/>`)},
 {id:"control",name:"Race director & race control",kick:"Runs the race for the FIA",
  body:"The FIA's <b>race director</b> runs every session from <b>race control</b>, surrounded by screens showing every camera and timing feed. Race control starts the race, shows the flags and lights, sends out the safety car, stops the session with a red flag, and reports incidents to the stewards.",
  svg:()=>lnScene(`${lnBg()}${Array.from({length:8},(_,i)=>lnScreen(20+(i%4)*72,14+Math.floor(i/4)*46,64,40,`<rect x="4" y="4" width="56" height="32" fill="${["#1d5a2a","#30343d","#1b2230","#1d5a2a"][i%4]}"/>${i===5?`<rect x="10" y="10" width="44" height="20" fill="#FFC93C"><animate attributeName="opacity" values="1;.3;1" dur=".8s" repeatCount="indefinite"/></rect><text x="32" y="24" class="ln-t k" text-anchor="middle">SC</text>`:`<path d="M6,${26-i%3*4} q14,-12 26,0 t26,0" stroke="#3a3f48" stroke-width="5" fill="none"/>`}`)).join("")}
   <rect x="0" y="120" width="320" height="60" fill="#1b1e24"/>${lnPerson(120,176,{suit:"#0f2a5c",head:"hair",headset:1,arm:"fwd",s:.9})}${lnPerson(200,176,{suit:"#0f2a5c",head:"hair",hair:"#888",headset:1,arm:"fwd",s:.9})}`)},
 {id:"stewards",name:"Stewards",kick:"The referees",
  body:"A panel of <b>stewards</b> decides penalties: time penalties, grid drops, warnings or worse. They look at video, data and team radio, and can call drivers and team managers in to explain themselves. The panel always includes a former racing driver to bring a driver's view.",
  svg:()=>lnScene(`${lnBg()}<rect x="30" y="100" width="260" height="20" rx="3" fill="#2b2f36"/>${[70,130,190,250].map((x,i)=>lnPerson(x,118,{suit:i===3?"#7a1a00":"#0f2a5c",head:"hair",hair:["#2b1d14","#888","#c9a26b","#2b1d14"][i],arm:"fwd",s:.85})).join("")}
   <rect x="100" y="20" width="120" height="44" rx="4" fill="rgba(5,7,10,.9)" stroke="#3a4150"/><text x="160" y="38" class="ln-t s" text-anchor="middle">DECISION</text><text x="160" y="56" class="ln-t r" text-anchor="middle">5s TIME PENALTY<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.4;.45;1" dur="4s" repeatCount="indefinite"/></text>
   <text x="250" y="140" class="ln-t s" text-anchor="middle">FORMER DRIVER</text>`)},
 {id:"safetycar",name:"Safety car & medical car",kick:"Slow the field, save lives",
  body:"When there's danger on track, race control sends out the <b>safety car</b>: a fast road car driven by a professional racing driver. The field must line up behind it at a reduced speed while marshals clear the track. The <b>medical car</b>, with a doctor on board, follows the field on the first lap and races to any big accident.",
  svg:()=>lnScene(`${lnGrass}${lnRoad("M-10,100 H330",60,false)}
   <g><g transform="translate(250,100)"><rect x="-20" y="-11" width="40" height="22" rx="6" fill="#d6dbe2"/><rect x="-6" y="-9" width="14" height="18" rx="3" fill="#30343d"/><rect x="-3" y="-12" width="8" height="24" rx="2" fill="#FFC93C"><animate attributeName="fill" values="#FFC93C;#2b2f36;#FFC93C" dur=".5s" repeatCount="indefinite"/></rect><rect x="-3" y="-12" width="8" height="24" rx="2" fill="#3C8DFF" opacity="0"><animate attributeName="opacity" values="0;1;0" dur=".5s" repeatCount="indefinite"/></rect></g>
    ${[LN_RED,LN_TEAL,LN_BLUE,LN_ORANGE].map((c,i)=>`<g transform="translate(${196-i*50},100)">${lnCarTop(c,.8)}</g>`).join("")}<animateTransform attributeName="transform" type="translate" values="-30,0;30,0;-30,0" dur="6s" repeatCount="indefinite"/></g>
   <rect x="16" y="14" width="120" height="26" rx="3" fill="#FFC93C"/><text x="76" y="32" class="ln-t k" text-anchor="middle">SAFETY CAR</text>`)},
 {id:"tyreeng",name:"Tyre engineers",kick:"Pressure and temperature",
  body:"Engineers from the tyre supplier, Pirelli, look after every set of tyres at a race. They fit them to the rims, check pressures and temperatures, and set the minimum pressures every team must run. Each team also has its own tyre engineer to get the rubber into its best working window.",
  svg:()=>lnScene(`${lnBg()}<g transform="translate(40,10) scale(.8)">${lnTyreSvg({name:"Medium",col:"#FFD400"}).replace(/^<svg[^>]*>/,"").replace(/<\/svg>$/,"")}</g>
   <g transform="translate(230,90)"><circle r="44" fill="#05070a" stroke="#3a4150" stroke-width="3"/><path d="M-30,20 A36,36 0 1 1 30,20" stroke="#2b2f36" stroke-width="6" fill="none"/><path d="M-30,20 A36,36 0 0 1 -24,-26" stroke="#2FD480" stroke-width="6" fill="none"/>
    <g><rect x="-1.5" y="-32" width="3" height="32" fill="#E10600"/><animateTransform attributeName="transform" type="rotate" values="-110;30;10;20;-110" dur="4s" repeatCount="indefinite"/></g><circle r="5" fill="#8C94A6"/><text x="0" y="30" class="ln-t s" text-anchor="middle">PSI</text></g>`)}
];

/* ---------- What is F1? ---------- */
const LN_NUMS=[[22,"","drivers"],[11,"","teams"],[23,"","Grands Prix in 2026"],[350,"km/h","top speeds"],[5,"g+","under braking"],[1000,"hp","about, engine plus electric"],[768,"kg","minimum weight"],[1950,"","first world championship"]];
const LN_LIMIT=[
 {t:"Grip like glue",d:"At speed, the air pressing down on the car (downforce) is more than its own weight. In theory, an F1 car could drive upside down on a tunnel roof.",
  svg:`<rect width="200" height="110" fill="#12161E"/><rect x="0" y="0" width="200" height="22" fill="#3a3f48"/><g transform="translate(100,30) scale(1.3,-1.3)">${lnCarSide(LN_RED)}</g>${[0,1,2,3,4].map(i=>`<path d="M${40+i*30},96 v-34" stroke="#2FD480" stroke-width="3" marker-end="url(#lnArrUp)"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin="${i*.15}s" repeatCount="indefinite"/></path>`).join("")}<defs><marker id="lnArrUp" markerWidth="8" markerHeight="8" refX="4" refY="2" orient="auto"><path d="M0,8 L4,0 L8,8" fill="#2FD480"/></marker></defs><text x="100" y="106" class="ln-t s" text-anchor="middle">UPSIDE DOWN? IN THEORY, YES</text>`},
 {t:"Heavy braking",d:"Drivers brake from over 300 km/h for a hairpin in a few seconds, feeling more than 5 g. That's like having five times your body weight pushing you forwards into the belts.",
  svg:`<rect width="200" height="110" fill="#12161E"/><circle cx="100" cy="55" r="36" fill="none" stroke="#262C39" stroke-width="8"/><circle cx="100" cy="55" r="36" fill="none" stroke="#E10600" stroke-width="8" stroke-dasharray="226" stroke-dashoffset="226" transform="rotate(-90 100 55)"><animate attributeName="stroke-dashoffset" values="226;20;226" dur="2.4s" repeatCount="indefinite"/></circle><text x="100" y="62" class="ln-t" text-anchor="middle" style="font-size:20px;font-family:var(--f-mono)">5 g</text>`},
 {t:"Brains on board",d:"Hundreds of sensors stream data back to the garage and the factory live, and a driver makes thousands of gear changes in one race.",
  svg:`<rect width="200" height="110" fill="#12161E"/>${Array.from({length:12},(_,i)=>`<circle cx="${20+(i%6)*32}" cy="${30+Math.floor(i/6)*40}" r="4" fill="#3C8DFF"><animate attributeName="r" values="3;6;3" dur="1.4s" begin="${i*.11}s" repeatCount="indefinite"/></circle>`).join("")}<path d="M10,96 L40,90 L70,98 L100,84 L130,92 L160,80 L190,88" stroke="#2FD480" stroke-width="2" fill="none" stroke-dasharray="200" stroke-dashoffset="200"><animate attributeName="stroke-dashoffset" values="200;0" dur="2s" repeatCount="indefinite"/></path>`},
 {t:"Red-hot brakes",d:"Carbon brake discs glow at around 1,000°C, and the tyres only work properly once they're hot, which is why drivers weave behind the safety car.",
  svg:`<rect width="200" height="110" fill="#12161E"/><circle cx="100" cy="55" r="40" fill="#2b2f36"><animate attributeName="fill" values="#2b2f36;#ff5a00;#ffb347;#ff5a00;#2b2f36" dur="3s" repeatCount="indefinite"/></circle><circle cx="100" cy="55" r="16" fill="#4b515c"/>`},
 {t:"Greener power",d:"From 2026 the engines run on 100% sustainable fuel, and almost half the power comes from electricity recovered while braking.",
  svg:`<rect width="200" height="110" fill="#12161E"/><path d="M100,18 C130,40 130,80 100,92 C70,80 70,40 100,18Z" fill="#2FD480" opacity=".85"><animateTransform attributeName="transform" type="scale" values="1;1.05;1" dur="1.6s" repeatCount="indefinite" additive="sum"/></path><path d="M100,30 V88" stroke="#0E3B22" stroke-width="3"/><text x="100" y="106" class="ln-t s" text-anchor="middle">100% SUSTAINABLE FUEL</text>`},
 {t:"Built in a wind tunnel",d:"Every surface is shaped by thousands of hours of simulation and tests with 60% scale models, and teams bring new parts to almost every race.",
  svg:`<rect width="200" height="110" fill="#12161E"/>${Array.from({length:6},(_,i)=>`<path d="M200,${22+i*14} C140,${22+i*14} 120,${i<3?18+i*10:40+i*12} 60,${26+i*13} S10,${28+i*13} 0,${28+i*13}" fill="none" stroke="rgba(120,190,255,.6)" stroke-width="1.3" stroke-dasharray="10 8"><animate attributeName="stroke-dashoffset" values="0;36" dur=".7s" repeatCount="indefinite"/></path>`).join("")}<g transform="translate(100,82) scale(1.2)">${lnCarSide("#9C9FA2")}</g>`}
];
const LN_HISTORY=[
 [1950,"The first World Championship race","Silverstone, 13 May 1950. Nino Farina wins it and becomes the first world champion, for Alfa Romeo."],
 [1958,"A title for the teams","The Constructors' Championship begins, won by Vanwall."],
 [1959,"Engines move behind the driver","Cooper wins the title with a rear-engined car. Within a couple of years, every car follows."],
 [1962,"The monocoque","Lotus builds the 25 around a stiff, light one-piece tub, the basic idea every F1 car still uses."],
 [1967,"The Cosworth DFV","A Ford-badged V8 wins first time out at Zandvoort and goes on to power much of the grid for more than a decade."],
 [1968,"Wings and sponsors","Wings appear to push the cars into the track, and teams swap national colours for sponsor liveries."],
 [1977,"Turbo power","Renault brings a turbocharged engine; by the mid-1980s, turbo cars have well over 1,000 hp in qualifying."],
 [1978,"Ground effect","Lotus shapes the whole underside of the car to suck it onto the road, and dominates the season."],
 [1981,"Carbon fibre","McLaren's MP4/1 has the first carbon-fibre chassis: lighter, stiffer and far safer in a crash."],
 [1989,"Paddle shifts","Ferrari introduces the semi-automatic gearbox with paddles behind the steering wheel."],
 [1994,"Imola changes everything","Roland Ratzenberger and Ayrton Senna are killed at Imola. The sport's huge safety push that followed has saved many lives since."],
 [2004,"Schumacher's fifth in a row","Michael Schumacher and Ferrari win five straight titles from 2000 to 2004; he finishes with a record seven."],
 [2009,"KERS","Cars can store braking energy in batteries for the first time: the start of hybrid F1."],
 [2014,"The hybrid era","1.6-litre V6 turbo hybrid power units arrive, among the most efficient engines ever built."],
 [2018,"The halo","Titanium head protection becomes compulsory. Two years later it helps Romain Grosjean survive a fiery crash in Bahrain."],
 [2020,"Seven titles for Hamilton","Lewis Hamilton equals Michael Schumacher's record of seven world championships."],
 [2021,"A budget cap","A cost cap limits how much teams can spend, to close the gap between the biggest and smallest."],
 [2022,"Ground effect returns","New cars use shaped floors again so they can follow each other more closely."],
 [2026,"A new era","Active aero, a near 50:50 split of engine and electric power, 100% sustainable fuel, smaller and lighter cars. And Kimi Antonelli, aged 20, becomes the youngest champion ever."]
];
const LN_PARTS=[
 {id:"fw",name:"Front wing",x:2.55,y:.18,z:0,txt:"The first part to meet the air. It makes downforce for the front tyres and steers the airflow around the rest of the car. In 2026 its flaps move: steep in corners, flatter on the straights."},
 {id:"nose",name:"Nose & crash structure",x:1.7,y:.42,z:0,txt:"Holds the front wing and is built to crush in a big frontal impact, absorbing energy before it reaches the driver."},
 {id:"halo",name:"Halo & cockpit",x:.25,y:.95,z:0,txt:"The titanium halo protects the driver's head. The driver sits in a carbon-fibre tub, the survival cell, with their feet higher than their hips."},
 {id:"pods",name:"Sidepods",x:-.2,y:.55,z:.75,txt:"Hold the radiators that cool the engine, battery and electronics. Their shape is one of the biggest differences between the teams' cars."},
 {id:"pu",name:"Power unit",x:-1.1,y:.8,z:0,txt:"Behind the driver: a 1.6-litre V6 turbo plus the MGU-K electric motor and the battery, about 1,000 hp together in 2026."},
 {id:"floor",name:"Floor & diffuser",x:-2.1,y:.14,z:.55,txt:"The underside of the car makes a big share of its downforce, sucking it towards the track. The diffuser at the back helps the air escape quickly."},
 {id:"rw",name:"Rear wing",x:-2.55,y:.95,z:0,txt:"Makes downforce for the rear tyres. In 2026 its flap opens on the straights (straight mode) to cut drag, replacing the old DRS."},
 {id:"tyres",name:"Tyres",x:1.65,y:.36,z:.95,txt:"18-inch wheels with Pirelli tyres: narrower in 2026. The coloured stripe shows the compound: red soft, yellow medium, white hard."}
];
const CAR3={ready:false,g:null,raf:0,col:"Ferrari",spin:true,auto:true,sel:null};
function car3Init(){
  if(CAR3.ready){car3Resize();car3Loop();return}
  CAR3.ready=true;
  const pick=$("#c3Teams");pick.innerHTML=Object.entries(TEAMS).map(([k,t])=>`<button type="button" data-t="${esc(k)}" style="--c:${t.c}" aria-label="${esc(t.short)} colours"><i></i></button>`).join("");
  pick.addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(b){CAR3.col=b.dataset.t;car3Paint()}});
  $("#c3Parts").innerHTML=LN_PARTS.map((p,i)=>`<button type="button" data-p="${p.id}"><b>${i+1}</b>${p.name}</button>`).join("");
  $("#c3Parts").addEventListener("click",e=>{const b=e.target.closest("[data-p]");if(b)car3Sel(b.dataset.p)});
  $("#c3Spin").addEventListener("click",()=>{CAR3.auto=!CAR3.auto;$("#c3Spin").setAttribute("aria-pressed",CAR3.auto)});
  $("#c3Wheels").addEventListener("click",()=>{CAR3.spin=!CAR3.spin;$("#c3Wheels").setAttribute("aria-pressed",CAR3.spin)});
  car3Sel("fw");
  tkLoadThree().then(car3Build).catch(()=>{$("#c3Loading").textContent="3D isn't available in this browser."});
}
function car3Build(){
  const host=$("#c3"),r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setClearColor(0,0);host.appendChild(r.domElement);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.1,100);cam.position.set(5.2,2.6,6.4);
  scene.add(new THREE.HemisphereLight(0xffffff,0x1b2230,.8));const sun=new THREE.DirectionalLight(0xffffff,1.05);sun.position.set(4,8,5);scene.add(sun);const fill=new THREE.DirectionalLight(0x9fc0ff,.35);fill.position.set(-6,3,-4);scene.add(fill);
  const car=new THREE.Group();scene.add(car);
  const paint=new THREE.MeshStandardMaterial({color:0xE10600,metalness:.35,roughness:.35}),carbon=new THREE.MeshStandardMaterial({color:0x17191e,metalness:.3,roughness:.55}),
        black=new THREE.MeshStandardMaterial({color:0x0c0c0e,roughness:.9}),metal=new THREE.MeshStandardMaterial({color:0x9aa0aa,metalness:.85,roughness:.3}),accent=new THREE.MeshStandardMaterial({color:0xffffff,metalness:.2,roughness:.4});
  const ext=(pts,depth,mat,bevel)=>{const sh=new THREE.Shape();pts.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));sh.closePath();const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:!!bevel,bevelThickness:bevel||0,bevelSize:bevel||0,bevelSegments:3,curveSegments:12});g.translate(0,0,-depth/2);return new THREE.Mesh(g,mat)};
  const add=(m,x,y,z)=>{m.position.set(x||0,y||0,z||0);car.add(m);return m};
  /* floor (top-view outline, extruded thin) */
  const fl=new THREE.Shape();[[2.0,.2],[1.2,.55],[-.6,.8],[-1.9,.72],[-2.35,.5],[-2.35,-.5],[-1.9,-.72],[-.6,-.8],[1.2,-.55],[2.0,-.2]].forEach(([x,z],i)=>i?fl.lineTo(x,z):fl.moveTo(x,z));
  const floor=new THREE.Mesh(new THREE.ExtrudeGeometry(fl,{depth:.04,bevelEnabled:false}),carbon);floor.rotation.x=Math.PI/2;floor.position.y=.12;car.add(floor);
  /* tub + nose + engine cover from a side profile, extruded across the car */
  add(ext([[2.9,.22],[2.0,.3],[1.0,.42],[.6,.62],[-.2,.66],[-.5,.92],[-1.2,.98],[-2.1,.62],[-2.2,.36],[-1.8,.2],[2.9,.18]],.62,paint,.06));
  const nose=add(ext([[2.95,.2],[1.6,.24],[1.6,.42],[2.95,.26]],.28,paint,.04));
  /* sidepods */
  for(const s of [-1,1]){const p=ext([[.75,.25],[.7,.6],[-.3,.66],[-1.6,.45],[-1.7,.24]],.42,paint,.07);p.position.z=s*.5;car.add(p)}
  /* shark fin and airbox */
  const fin=ext([[-.6,.95],[-.3,1.12],[-.15,1.12],[-1.9,.72],[-2.05,.66]],.02,paint);car.add(fin);
  const airbox=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,.2,16),black);airbox.rotation.z=Math.PI/2;airbox.position.set(-.32,1.07,0);car.add(airbox);
  /* cockpit opening, driver, halo */
  add(new THREE.Mesh(new THREE.BoxGeometry(.6,.06,.42),black),.15,.67,0);
  const helm=add(new THREE.Mesh(new THREE.SphereGeometry(.16,20,14),new THREE.MeshStandardMaterial({color:0xf2f2f2,roughness:.3})),.08,.82,0);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.3,.035,8,24,Math.PI),carbon);halo.rotation.set(Math.PI/2,0,Math.PI/2);halo.position.set(.2,.95,0);car.add(halo);
  const hp=new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,.4,8),carbon);hp.rotation.z=-1.05;hp.position.set(.63,.82,0);car.add(hp);
  /* front wing: three elements between endplates */
  const fwg=new THREE.Group();fwg.position.set(2.62,.12,0);car.add(fwg);
  [[0,0,.42,paint],[-.16,.07,.3,carbon],[-.3,.14,.2,paint]].forEach(([x,y,w,m])=>{const e=new THREE.Mesh(new THREE.BoxGeometry(w,.025,1.9),m);e.position.set(x,y,0);e.rotation.z=.12+(-x*.8);fwg.add(e)});
  for(const s of [-1,1]){const ep=new THREE.Mesh(new THREE.BoxGeometry(.55,.26,.02),carbon);ep.position.set(-.1,.08,s*.95);fwg.add(ep)}
  /* rear wing, beam wing, endplates, diffuser */
  const rwg=new THREE.Group();rwg.position.set(-2.45,.92,0);car.add(rwg);
  const mp=new THREE.Mesh(new THREE.BoxGeometry(.32,.03,1.0),carbon);mp.rotation.z=.15;rwg.add(mp);
  const flap=new THREE.Mesh(new THREE.BoxGeometry(.22,.025,1.0),paint);flap.position.set(-.12,.14,0);flap.rotation.z=.6;rwg.add(flap);CAR3.flap=flap;
  for(const s of [-1,1]){const ep=new THREE.Mesh(new THREE.BoxGeometry(.6,.62,.025),carbon);ep.position.set(-.05,-.08,s*.51);rwg.add(ep)}
  const pylon=new THREE.Mesh(new THREE.BoxGeometry(.06,.5,.05),carbon);pylon.position.set(.05,-.3,0);rwg.add(pylon);
  add(new THREE.Mesh(new THREE.BoxGeometry(.2,.03,.9),carbon),-2.3,.48,0);
  const dif=new THREE.Mesh(new THREE.BoxGeometry(.6,.02,1.2),carbon);dif.position.set(-2.55,.22,0);dif.rotation.z=-.35;car.add(dif);
  /* wheels with rims, compound stripe, and suspension */
  const wheels=[];
  for(const [x,z,w,rr] of [[1.7,.88,.3,.355],[1.7,-.88,.3,.355],[-1.65,.9,.37,.355],[-1.65,-.9,.37,.355]]){
    const wg=new THREE.Group();wg.position.set(x,rr,z);car.add(wg);
    const t=new THREE.Mesh(new THREE.CylinderGeometry(rr,rr,w,36),black);t.rotation.x=Math.PI/2;wg.add(t);
    const side=z>0?1:-1;
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.02,32),metal);rim.rotation.x=Math.PI/2;rim.position.z=side*(w/2+.002);wg.add(rim);
    const stripe=new THREE.Mesh(new THREE.TorusGeometry(.29,.012,6,40),new THREE.MeshBasicMaterial({color:0xE10600}));stripe.position.z=side*(w/2+.004);wg.add(stripe);
    for(let k=0;k<5;k++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.04,.2,.01),metal);sp.position.z=side*(w/2+.012);sp.rotation.z=k*Math.PI/2.5;sp.position.x=Math.sin(k*Math.PI/2.5)*-.1;sp.position.y=Math.cos(k*Math.PI/2.5)*.1;wg.add(sp)}
    wheels.push(wg);
    for(const dy of [.06,-.06]){const arm=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,Math.abs(z)-.25,6),carbon);arm.rotation.x=Math.PI/2;arm.position.set(x+(x>0?-.15:.12),rr+dy+.06,z/2+side*.06);car.add(arm)}
  }
  /* mirrors */
  for(const s of [-1,1]){add(new THREE.Mesh(new THREE.BoxGeometry(.06,.07,.16),paint),.55,.8,s*.42)}
  /* ground shadow */
  const sc=document.createElement("canvas");sc.width=sc.height=128;const sx=sc.getContext("2d"),gr=sx.createRadialGradient(64,64,4,64,64,64);gr.addColorStop(0,"rgba(0,0,0,.55)");gr.addColorStop(1,"rgba(0,0,0,0)");sx.fillStyle=gr;sx.fillRect(0,0,128,128);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(6.6,2.8),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.002;scene.add(shadow);
  const grid=new THREE.GridHelper(14,28,0x2b3240,0x1b2230);grid.position.y=0;scene.add(grid);
  const ctr=new THREE.OrbitControls(cam,r.domElement);ctr.enableDamping=true;ctr.enablePan=false;ctr.minDistance=4;ctr.maxDistance=14;ctr.maxPolarAngle=Math.PI*.49;ctr.target.set(0,.45,0);
  ctr.addEventListener("start",()=>{CAR3.auto=false;$("#c3Spin").setAttribute("aria-pressed",false);$("#c3Hint").style.opacity=0});
  CAR3.g={r,scene,cam,ctr,car,paint,wheels,stripes:wheels.map(w=>w.children[2])};
  $("#c3Labels").innerHTML=LN_PARTS.map((p,i)=>`<button type="button" class="c3-lab" data-p="${p.id}" aria-label="${p.name}">${i+1}</button>`).join("");
  $("#c3Labels").addEventListener("click",e=>{const b=e.target.closest("[data-p]");if(b)car3Sel(b.dataset.p)});
  new ResizeObserver(()=>car3Resize()).observe($("#c3Stage"));
  $("#c3Loading").hidden=true;car3Paint();car3Resize();car3Loop();
}
function car3Paint(){
  document.querySelectorAll("#c3Teams [data-t]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.t===CAR3.col));
  if(CAR3.g)CAR3.g.paint.color.set(TEAMS[CAR3.col].c);
}
function car3Sel(id){CAR3.sel=id;const p=LN_PARTS.find(x=>x.id===id);$("#c3Name").textContent=p.name;$("#c3Txt").textContent=p.txt;
  document.querySelectorAll("#c3Parts [data-p],#c3Labels [data-p]").forEach(b=>b.classList.toggle("on",b.dataset.p===id))}
function car3Resize(){const g=CAR3.g;if(!g)return;const st=$("#c3Stage"),w=st.clientWidth,h=st.clientHeight;if(!w||!h)return;g.r.setPixelRatio(Math.min(devicePixelRatio||1,2));g.r.setSize(w,h,false);g.cam.aspect=w/h;
  const asp=w/h,dist=Math.min(19,8.6*Math.max(1,1.4/asp));g.cam.position.setLength(dist);g.ctr.maxDistance=Math.max(14,dist+4);g.cam.updateProjectionMatrix()}
function car3Visible(){return !$("#p-learn").hidden&&!$("#lnAbout").hidden&&!document.hidden}
function car3Loop(){cancelAnimationFrame(CAR3.raf);let last=performance.now();const f=now=>{if(!car3Visible()||!CAR3.g)return;const dt=Math.min(.1,(now-last)/1000);last=now;const g=CAR3.g;
  if(CAR3.auto&&!reduce){const a=Math.atan2(g.cam.position.z,g.cam.position.x)+dt*.25,rad=Math.hypot(g.cam.position.x,g.cam.position.z);g.cam.position.x=Math.cos(a)*rad;g.cam.position.z=Math.sin(a)*rad}
  if(CAR3.spin)g.wheels.forEach(w=>{w.rotation.z-=dt*9});
  if(CAR3.flap)CAR3.flap.rotation.z=.35+Math.sin(now/1400)*.25;
  g.ctr.update();g.r.render(g.scene,g.cam);
  const st=$("#c3Stage"),W=st.clientWidth,H=st.clientHeight,v=new THREE.Vector3();
  [...$("#c3Labels").children].forEach((el,i)=>{const p=LN_PARTS[i];v.set(p.x,p.y,p.z).project(g.cam);const vis=v.z<1;el.style.display=vis?"":"none";el.style.transform=`translate(${((v.x+1)/2*W).toFixed(1)}px,${((1-v.y)/2*H).toFixed(1)}px) translate(-50%,-50%)`});
  CAR3.raf=requestAnimationFrame(f)};CAR3.raf=requestAnimationFrame(f)}
function lnAboutRender(){
  $("#lnNums").innerHTML=LN_NUMS.map(([n,u,l])=>`<div class="ln-num"><b data-n="${n}">${n===1950?n:0}</b><small>${u}</small><span>${l}</span></div>`).join("");
  $("#lnLimit").innerHTML=LN_LIMIT.map(c=>`<div class="ln-mini"><svg viewBox="0 0 200 110" class="ln-svg" role="img">${lnDefs}${c.svg}</svg><div class="ln-body"><h3>${c.t}</h3><p>${c.d}</p></div></div>`).join("");
  $("#lnHist").innerHTML=LN_HISTORY.map(([y,t,d])=>`<li><span class="yr">${y}</span><div><b>${t}</b><p>${d}</p></div></li>`).join("");
  const champs=typeof CHAMPIONS!=="undefined"?CHAMPIONS:[];const names=new Set(champs.map(c=>c[1]));
  $("#lnChampNote").textContent=champs.length?`${names.size} different drivers have been world champion since 1950.`:"";
  /* count the numbers up when they scroll into view */
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);const el=e.target,n=+el.dataset.n;if(n===1950||reduce){el.textContent=n===1950?"1950":n.toLocaleString();return}
    const t0=performance.now(),f=now=>{const k=Math.min(1,(now-t0)/1200);el.textContent=Math.round(n*(1-Math.pow(1-k,3))).toLocaleString();if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}),{threshold:.6});
  document.querySelectorAll("#lnNums b").forEach(b=>io.observe(b));
  const io2=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting||e.boundingClientRect.top<0){e.target.classList.add("in");io2.unobserve(e.target)}}),{threshold:.15});
  document.querySelectorAll("#lnHist li").forEach(li=>io2.observe(li));
}

/* ---------- Race weekend ---------- */
const lnMiniTrack="M40,90 C40,40 90,30 160,30 C240,30 290,40 290,80 C290,120 250,140 200,130 C160,122 150,100 120,104 C80,110 40,130 40,90 Z";
function lnLoopCar(col,dur,begin){return `<g>${lnCarTop(col,.62)}<animateMotion dur="${dur}s" begin="${begin||0}s" repeatCount="indefinite" rotate="auto"><mpath href="#lnMiniT"/></animateMotion></g>`}
const lnTrackBase=`<rect width="320" height="160" fill="#1d5a2a"/><path id="lnMiniT" d="${lnMiniTrack}" fill="none" stroke="#e6e6e6" stroke-width="26"/><path d="${lnMiniTrack}" fill="none" stroke="#3a3f48" stroke-width="22"/><rect x="156" y="19" width="8" height="22" fill="url(#lnChq2)"/><defs><pattern id="lnChq2" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#fff"/><rect width="2" height="2" fill="#111"/><rect x="2" y="2" width="2" height="2" fill="#111"/></pattern></defs>`;
function lnKnock(n,out1,out2,lbl){
  const per=Math.ceil(n/2),dots=Array.from({length:n},(_,r)=>{const x=22+(r%per)*(280/per),y=r<per?58:98,team=Object.values(TEAMS)[Math.floor(r/2)%11].c,out=r>=n-out1?.3:r>=n-out1-out2?.6:null;
    return `<circle cx="${x}" cy="${y}" r="8" fill="${team}">${out?`<animate attributeName="opacity" values="1;1;.12;.12" keyTimes="0;${out};${out+.04};1" dur="8s" repeatCount="indefinite"/>`:""}</circle>${r===0?`<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="#B54BE8" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.82;.86;1" dur="8s" repeatCount="indefinite"/></circle>`:""}`}).join("");
  return `<rect width="320" height="160" fill="#12161E"/>${dots}${lnCycle([lbl[0]+" · ALL "+n+" CARS",lbl[0]+" · SLOWEST "+out1+" OUT",lbl[1]+" · "+out2+" MORE OUT",lbl[2]+" · TOP 10 FOR POLE"],8,t=>`<text x="160" y="24" class="ln-t" text-anchor="middle">${t}</text>`)}<text x="160" y="140" class="ln-t s" text-anchor="middle">PURPLE RING = POLE POSITION</text>`}
const LN_SESS=[
 {id:"fp1",name:"Practice 1",short:"FP1",time:"60 min",when:"Friday · every weekend",
  body:"The first run on track. Teams check the car works, try new parts and settings, and drivers relearn the track as the surface gathers rubber and gets faster. Teams also have to give young <b>rookie</b> drivers a few FP1 sessions every season.",
  svg:()=>`${lnTrackBase}${lnLoopCar(LN_RED,6)}${lnLoopCar(LN_TEAL,6,2)}${lnLoopCar(LN_BLUE,6,4)}<rect x="210" y="104" width="100" height="44" rx="4" fill="rgba(5,7,10,.85)"/><text x="220" y="120" class="ln-t s">NEW FRONT WING</text><text x="220" y="138" class="ln-t g">TESTING…<animate attributeName="opacity" values="1;.3;1" dur="1.2s" repeatCount="indefinite"/></text>`},
 {id:"fp2",name:"Practice 2",short:"FP2",time:"60 min",when:"Friday · normal weekends",
  body:"Usually the most important practice. Teams do <b>long runs</b> with lots of fuel to see how quickly each tyre wears out over a race distance, which shapes Sunday's strategy. They also try a few fast laps on low fuel.",
  svg:()=>`<rect width="320" height="160" fill="#12161E"/><text x="16" y="24" class="ln-t s">LAP TIME OVER A LONG RUN</text><path d="M20,130 H300 M20,130 V36" stroke="#3a4150"/>
   ${[["#E10600","M24,60 L60,64 L100,72 L140,84 L180,100 L220,118"],["#FFD400","M24,70 L80,72 L140,76 L200,82 L260,90 L296,96"],["#F2F2F2","M24,82 L100,83 L180,85 L260,87 L296,88"]].map(([c,d],i)=>`<path d="${d}" stroke="${c}" stroke-width="3" fill="none" stroke-dasharray="320" stroke-dashoffset="320"><animate attributeName="stroke-dashoffset" values="320;0;0" keyTimes="0;.7;1" dur="5s" begin="${i*.3}s" repeatCount="indefinite"/></path>`).join("")}
   <text x="226" y="122" class="ln-t r">SOFT FADES</text><text x="232" y="54" class="ln-t s">SLOWER ↑</text>`},
 {id:"fp3",name:"Practice 3",short:"FP3",time:"60 min",when:"Saturday · normal weekends",
  body:"The final hour of practice before qualifying. Teams fine-tune the set-up and drivers do <b>qualifying simulations</b>: one flat-out lap on fresh soft tyres and low fuel, to be ready for the afternoon.",
  svg:()=>`${lnTrackBase}${lnLoopCar(LN_ORANGE,3.6)}<rect x="196" y="104" width="114" height="44" rx="4" fill="rgba(5,7,10,.85)"/>${["S1","S2","S3"].map((s,i)=>`<rect x="${206+i*34}" y="114" width="30" height="16" rx="2" fill="#3a3f48"><animate attributeName="fill" values="#3a3f48;${i===1?"#2FD480":"#B54BE8"};#3a3f48" keyTimes="0;${(.33*(i+1)).toFixed(2)};1" dur="3.6s" repeatCount="indefinite" calcMode="discrete"/></rect><text x="${221+i*34}" y="126" class="ln-t s" text-anchor="middle">${s}</text>`).join("")}<text x="206" y="144" class="ln-t s">QUALI SIM ON SOFTS</text>`},
 {id:"sq",name:"Sprint Qualifying",short:"SQ",time:"SQ1 12 · SQ2 10 · SQ3 8 min",when:"Friday · sprint weekends",
  body:"A shorter version of qualifying that sets the grid for Saturday's Sprint. It works the same way: the slowest six drop out in SQ1, six more in SQ2, and the top ten fight for Sprint pole in SQ3.",
  svg:()=>lnKnock(22,6,6,["SQ1","SQ2","SQ3"])},
 {id:"sprint",name:"Sprint",short:"SPRINT",time:"~100 km · ~30 min",when:"Saturday · sprint weekends",
  body:"A short, flat-out race of about 100 km, roughly a third of a Grand Prix, with no compulsory pit stop. The top eight score points, from 8 for the winner down to 1 for eighth.",
  svg:()=>`${lnTrackBase}${lnLoopCar(LN_RED,2.6)}${lnLoopCar(LN_TEAL,2.6,.3)}${lnLoopCar(LN_BLUE,2.6,.6)}<rect x="210" y="104" width="100" height="44" rx="4" fill="rgba(5,7,10,.85)"/><text x="220" y="120" class="ln-t s">SPRINT</text>${lnCycle(["LAP 14/19","LAP 15/19","LAP 16/19","LAP 17/19","LAP 18/19","LAP 19/19"],7.8,t=>`<text x="220" y="140" class="ln-t" style="font-family:var(--f-mono)">${t}</text>`)}`},
 {id:"quali",name:"Qualifying",short:"QUALI",time:"Q1 18 · Q2 15 · Q3 12 min",when:"Saturday · every weekend",
  body:"The knockout that sets Sunday's grid. Everyone runs in Q1 and the slowest six are out; another six go in Q2; the top ten battle for <b>pole position</b> in Q3. A driver slower than 107% of the fastest Q1 time may not be allowed to start.",
  svg:()=>lnKnock(22,6,6,["Q1","Q2","Q3"])},
 {id:"race",name:"The Grand Prix",short:"RACE",time:"~305 km · max 2 hours",when:"Sunday · every weekend",
  body:"After a formation lap, five red lights come on one by one and then go out: <b>lights out and away we go</b>. The race runs for about 305 km (Monaco is shorter), with a two-hour limit. In a dry race every driver must use two different tyre compounds, so everyone pits at least once. The top ten score points.",
  svg:()=>`<rect width="320" height="160" fill="#1d5a2a"/>${lnRoad("M-10,108 H330",70,false)}<path d="M150,73 V143" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/>
   <g transform="translate(70,10)"><rect width="180" height="34" rx="4" fill="#05070a"/>${[0,1,2,3,4].map(i=>`<circle cx="${22+i*34}" cy="17" r="11" fill="#2a0a0a"><animate attributeName="fill" values="#2a0a0a;#ff2a1f;#ff2a1f;#2a0a0a;#2a0a0a" keyTimes="0;${(.08+i*.08).toFixed(2)};.5;.5;1" dur="6s" repeatCount="indefinite" calcMode="discrete"/></circle>`).join("")}</g>
   <g>${[[120,92,LN_RED],[96,124,LN_TEAL],[72,92,LN_BLUE],[48,124,LN_ORANGE]].map(([x,y,c])=>`<g transform="translate(${x},${y})">${lnCarTop(c,.8)}</g>`).join("")}<animateTransform attributeName="transform" type="translate" values="0,0;0,0;260,0;260,0" keyTimes="0;.5;.85;1" dur="6s" repeatCount="indefinite"/></g>
   <text x="160" y="62" class="ln-t" text-anchor="middle" opacity="0">LIGHTS OUT!<animate attributeName="opacity" values="0;0;1;0" keyTimes="0;.5;.52;.8" dur="6s" repeatCount="indefinite"/></text>`}
];
const LN_SCHED={standard:[["Friday",["fp1","fp2"]],["Saturday",["fp3","quali"]],["Sunday",["race"]]],sprint:[["Friday",["fp1","sq"]],["Saturday",["sprint","quali"]],["Sunday",["race"]]]};
function lnWeekendRender(){
  $("#lnSessGrid").innerHTML=LN_SESS.map(s=>`<article class="ln-term" id="ln-s-${s.id}"><div class="ln-pic"><svg viewBox="0 0 320 160" class="ln-svg" role="img">${lnDefs}${s.svg()}</svg></div><div class="ln-body"><div class="ln-kick">${s.when}</div><h3>${s.name}</h3><div class="wk-time">${s.time}</div><p>${s.body}</p></div></article>`).join("");
  const sched=k=>{document.querySelectorAll("[data-wk]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.wk===k));
    $("#lnSched").innerHTML=LN_SCHED[k].map(([d,ids],i)=>`<div class="wk-day" style="--d:${i*.15}s"><span class="label">${d}</span>${ids.map(id=>{const s=LN_SESS.find(x=>x.id===id);return `<a href="#ln-s-${id}" class="wk-chip ${id}" data-sess="${id}"><b>${s.short}</b><small>${s.time}</small></a>`}).join("")}</div>`).join("");
    $("#lnSchedNote").textContent=k==="sprint"?"Six weekends in 2026 are sprint weekends: only one practice session, and two races.":"Most weekends: three practice sessions, qualifying on Saturday, the race on Sunday."};
  document.querySelectorAll("[data-wk]").forEach(b=>b.addEventListener("click",()=>sched(b.dataset.wk)));sched("standard");
  $("#lnSched").addEventListener("click",e=>{const a=e.target.closest("[data-sess]");if(!a)return;e.preventDefault();const card=$("#ln-s-"+a.dataset.sess);card.scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"});card.classList.remove("flash");void card.offsetWidth;card.classList.add("flash")});
  const pts=typeof POINTS!=="undefined"?POINTS:[25,18,15,12,10,8,6,4,2,1],spts=[8,7,6,5,4,3,2,1];
  const bars=(arr,max,cls)=>arr.map((p,i)=>`<div class="pt ${cls}" style="--h:${(p/max*100).toFixed(1)}%;--d:${(i*.06).toFixed(2)}s"><b>${p}</b><i></i><span>P${i+1}</span></div>`).join("");
  $("#lnPtsRace").innerHTML=bars(pts,25,"race");$("#lnPtsSprint").innerHTML=bars(spts,25,"spr");
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting||e.boundingClientRect.top<0){e.target.classList.add("go");io.unobserve(e.target)}}),{threshold:.3});
  document.querySelectorAll(".wk-pts").forEach(el=>io.observe(el));
}

/* ---------- Trophies ---------- */
/* constructors' titles to the end of 2025 (Autosport's list to 2024, plus McLaren's 2025 title) */
const LN_WCC=[["Ferrari",16,"#ED1131"],["McLaren",10,"#F47600"],["Williams",9,"#1868DB"],["Mercedes",8,"#00D7B6"],["Lotus",7,"#E9C46A"],["Red Bull",6,"#4781D7"],["Brabham",2,"#9C9FA2"],["Cooper",2,"#2FA44F"],["Renault",2,"#FFD400"]];
const LN_AWARDS=[
 ["🥇","Race podium","The top three drivers get a trophy on the podium, plus one for the winning team, collected by a team member. The anthems of the winning driver and team are played, and then the spraying starts."],
 ["⏱️","Pole position","The fastest driver in qualifying starts first and is recognised with a pole position award. Stringing poles together over a career is a record of pure speed."],
 ["🗳️","Driver of the Day","Fans vote during every Grand Prix for the driver who impressed them most, whatever their result."],
 ["🌟","Rookie of the Year","The FIA honours the best first-year driver at its prize-giving at the end of the season."],
 ["🏛️","FIA Hall of Fame","Every Formula 1 world champion has a place in the FIA Hall of Fame."]
];
const TR3={ready:false,g:null,raf:0,sel:"wdc"};
function lnTrophiesRender(){
  const champs=typeof CHAMPIONS!=="undefined"?CHAMPIONS:[];
  const cnt={};champs.forEach(c=>{cnt[c[1]]=(cnt[c[1]]||0)+1});const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const latest=champs[champs.length-1];
  $("#trWdcBars").innerHTML=top.map(([n,k],i)=>`<div class="tr-bar" style="--w:${(k/7*100).toFixed(1)}%;--d:${(i*.08).toFixed(2)}s"><span>${esc(n)}</span><i></i><b>${k}</b></div>`).join("");
  $("#trWccBars").innerHTML=LN_WCC.map(([n,k,c],i)=>`<div class="tr-bar" style="--w:${(k/16*100).toFixed(1)}%;--d:${(i*.08).toFixed(2)}s;--c:${c}"><span>${esc(n)}</span><i></i><b>${k}</b></div>`).join("");
  $("#trWdcFacts").innerHTML=[["Since","1950"],["Champions",`${Object.keys(cnt).length} drivers`],["Most titles","7: Schumacher, Hamilton"],["Youngest","Kimi Antonelli, 20 (2026)"],["Oldest","Juan Manuel Fangio, 46 (1957)"],["Latest",latest?`${latest[1]} (${latest[0]})`:"–"]].map(([k,v])=>`<div><span class="label">${k}</span><b>${esc(v)}</b></div>`).join("");
  $("#trWccFacts").innerHTML=[["Since","1958 (won by Vanwall)"],["Who scores","Both of a team's cars"],["Most titles","16: Ferrari"],["Worth it","Higher finishes earn a bigger share of the prize money"]].map(([k,v])=>`<div><span class="label">${k}</span><b>${esc(v)}</b></div>`).join("");
  $("#trAwards").innerHTML=LN_AWARDS.map(([i,t,d])=>`<div class="tr-award"><div class="ic">${i}</div><b>${t}</b><p>${d}</p></div>`).join("");
  /* podium celebration */
  const conf=Array.from({length:40},(_,k)=>{const x=20+((k*53)%300),c=["#E9C46A","#E10600","#F1F3F7","#2FD480","#3C8DFF"][k%5],d=2+(k%7)*.35;return `<rect x="${x}" y="-10" width="5" height="9" fill="${c}" opacity=".9"><animate attributeName="y" values="-10;200" dur="${d}s" begin="${(k%9)*.25}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="rotate" values="0 ${x} 0;360 ${x} 200" dur="${d}s" begin="${(k%9)*.25}s" repeatCount="indefinite"/></rect>`}).join("");
  const spray=(x,dir)=>Array.from({length:12},(_,k)=>`<circle cx="${x}" cy="88" r="${1.5+k%3}" fill="#fff3c4" opacity=".85"><animate attributeName="cx" values="${x};${x+dir*(40+k*7)}" dur="${.9+(k%4)*.2}s" begin="${k*.08}s" repeatCount="indefinite"/><animate attributeName="cy" values="88;${30+(k%5)*8};${120+k%4*6}" dur="${.9+(k%4)*.2}s" begin="${k*.08}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;.6;0" dur="${.9+(k%4)*.2}s" begin="${k*.08}s" repeatCount="indefinite"/></circle>`).join("");
  $("#trPodium").innerHTML=`<svg viewBox="0 0 320 200" class="ln-svg" role="img" aria-label="Podium celebration">${lnDefs}<rect width="320" height="200" fill="#12161E"/>${conf}
   <rect x="110" y="120" width="100" height="80" fill="#2b2f36"/><rect x="20" y="146" width="90" height="54" fill="#22262d"/><rect x="210" y="158" width="90" height="42" fill="#22262d"/>
   <text x="160" y="160" class="ln-t" text-anchor="middle" style="font-size:30px">1</text><text x="65" y="180" class="ln-t" text-anchor="middle" style="font-size:24px">2</text><text x="255" y="188" class="ln-t" text-anchor="middle" style="font-size:22px">3</text>
   ${lnPerson(160,120,{suit:LN_TEAL,head:"hair",arm:"up",s:1})}${lnPerson(65,146,{suit:LN_BLUE,head:"hair",hair:"#c9a26b",arm:"wave",s:.95})}${lnPerson(255,158,{suit:LN_RED,head:"hair",arm:"wave",s:.92})}
   <g transform="translate(176,52)"><path d="M-6,0 h12 l-2,12 h-8 z" fill="#E9C46A"/><rect x="-2" y="12" width="4" height="6" fill="#E9C46A"/><rect x="-5" y="18" width="10" height="3" fill="#E9C46A"/><animateTransform attributeName="transform" type="translate" values="176,56;176,46;176,56" dur="1.2s" repeatCount="indefinite"/></g>
   ${spray(76,1)}${spray(244,-1)}</svg>`;
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting||e.boundingClientRect.top<0){e.target.classList.add("go");io.unobserve(e.target)}}),{threshold:.3});
  document.querySelectorAll(".tr-bars").forEach(el=>io.observe(el));
  document.querySelectorAll("[data-tr]").forEach(b=>b.addEventListener("click",()=>trSel(b.dataset.tr)));trSel("wdc");
}
function trSel(id){TR3.sel=id;document.querySelectorAll("[data-tr]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.tr===id));
  $("#trWdc").hidden=id!=="wdc";$("#trWcc").hidden=id!=="wcc"}
function tr3Init(){if(TR3.ready){tr3Resize();tr3Loop();return}TR3.ready=true;tkLoadThree().then(tr3Build).catch(()=>{$("#trLoading").textContent="3D isn't available in this browser."})}
function tr3Env(){
  /* a simple studio reflection so the metal reads as metal */
  const face=(top,bot,stripe)=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,top);g.addColorStop(1,bot);x.fillStyle=g;x.fillRect(0,0,128,128);if(stripe){x.fillStyle="rgba(255,255,255,.9)";x.fillRect(0,40,128,14)}return c};
  const t=new THREE.CubeTexture([face("#3a4150","#0a0c11",1),face("#3a4150","#0a0c11"),face("#ffffff","#c9cdd6"),face("#0a0c11","#05060a"),face("#4b515c","#0a0c11",1),face("#2b2f36","#0a0c11")]);t.needsUpdate=true;return t}
function tr3Build(){
  const host=$("#tr3"),r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setClearColor(0,0);host.appendChild(r.domElement);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,100);cam.position.set(0,2.2,9.5);
  scene.add(new THREE.HemisphereLight(0xffffff,0x202430,.6));const k=new THREE.DirectionalLight(0xffffff,1.1);k.position.set(3,6,5);scene.add(k);
  const warm=new THREE.PointLight(0xffd27a,1.2,20);warm.position.set(-3,3,3);scene.add(warm);const cool=new THREE.PointLight(0xcfe0ff,1.1,20);cool.position.set(3.5,2.5,3.5);scene.add(cool);
  const env=tr3Env();
  const gold=new THREE.MeshStandardMaterial({color:0xE9C46A,metalness:1,roughness:.18,envMap:env,envMapIntensity:1.2});
  const silver=new THREE.MeshStandardMaterial({color:0xf2f4f8,metalness:.85,roughness:.2,envMap:env,envMapIntensity:1.8,emissive:0x1a1d22});
  const base=new THREE.MeshStandardMaterial({color:0x101216,metalness:.3,roughness:.35,envMap:env,envMapIntensity:.4});
  const lathe=(pts,mat)=>new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),64),mat);
  /* drivers' trophy (our own design): a tall cup on a ringed stem, with a laurel band */
  const wdc=new THREE.Group();wdc.position.x=-1.5;scene.add(wdc);
  wdc.add(lathe([[0,0],[.75,0],[.78,.08],[.7,.12],[.7,.42],[.62,.46],[0,.46]],base));
  wdc.add(lathe([[0,.46],[.5,.46],[.46,.52],[.16,.62],[.12,1.1],[.2,1.18],[.12,1.26],[.1,1.5],[.26,1.6],[.58,1.86],[.76,2.3],[.8,2.75],[.74,2.82],[.7,2.4],[.5,1.98],[0,1.9]],gold));
  const band=new THREE.Mesh(new THREE.TorusGeometry(.77,.035,8,64),gold);band.rotation.x=Math.PI/2;band.position.y=2.55;wdc.add(band);
  for(const s of [-1,1]){const h=new THREE.Mesh(new THREE.TorusGeometry(.36,.05,10,32,Math.PI*1.2),gold);h.position.set(s*.82,2.1,0);h.rotation.z=s>0?-.7:Math.PI+.7;wdc.add(h)}
  const plate=new THREE.Mesh(new THREE.BoxGeometry(.6,.16,.02),gold);plate.position.set(0,.28,.71);wdc.add(plate);
  /* constructors' trophy (our own design): a twisting silver spire on a wide plinth */
  const wcc=new THREE.Group();wcc.position.x=1.5;scene.add(wcc);
  wcc.add(lathe([[0,0],[.85,0],[.88,.1],[.78,.14],[.78,.34],[.66,.38],[0,.38]],base));
  const sh=new THREE.Shape();sh.moveTo(-.46,0);sh.lineTo(.46,0);sh.lineTo(.13,1);sh.lineTo(-.13,1);sh.closePath();
  for(let i=0;i<3;i++){const fin=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2}),silver);fin.scale.set(1,2.6,1);fin.position.y=.38;fin.rotation.y=i*Math.PI/3*2;fin.translateZ(-.03);wcc.add(fin)}
  const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.26,1),gold);orb.position.y=3.05;wcc.add(orb);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.42,.03,8,48),silver);ring.position.y=2.1;ring.rotation.x=Math.PI/2.3;wcc.add(ring);
  /* sparkles */
  const N=70,pos=new Float32Array(N*3),seed=[];for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*6;pos[i*3+1]=Math.random()*3.6;pos[i*3+2]=(Math.random()-.5)*2.4;seed.push(Math.random()*6)}
  const sg=new THREE.BufferGeometry();sg.setAttribute("position",new THREE.BufferAttribute(pos,3));
  const sc=document.createElement("canvas");sc.width=sc.height=32;const sx=sc.getContext("2d"),gr=sx.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,"rgba(255,240,200,1)");gr.addColorStop(1,"rgba(255,240,200,0)");sx.fillStyle=gr;sx.fillRect(0,0,32,32);
  const sparks=new THREE.Points(sg,new THREE.PointsMaterial({size:.12,map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(sparks);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(4,64),new THREE.MeshStandardMaterial({color:0x0c0e13,metalness:.6,roughness:.4,envMap:env,envMapIntensity:.25}));floor.rotation.x=-Math.PI/2;scene.add(floor);
  const ctr=new THREE.OrbitControls(cam,r.domElement);ctr.enableDamping=true;ctr.enablePan=false;ctr.minDistance=5;ctr.maxDistance=16;ctr.maxPolarAngle=Math.PI*.48;ctr.target.set(0,1.5,0);
  const ray=new THREE.Raycaster(),pt=new THREE.Vector2();let down=null;
  r.domElement.addEventListener("pointerdown",e=>{down={x:e.clientX,y:e.clientY}});
  r.domElement.addEventListener("pointerup",e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){down=null;return}down=null;const rc=r.domElement.getBoundingClientRect();pt.set((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1);ray.setFromCamera(pt,cam);
    const h=ray.intersectObjects([wdc,wcc],true)[0];if(h){let o=h.object;while(o.parent&&o!==wdc&&o!==wcc)o=o.parent;trSel(o===wdc?"wdc":"wcc")}});
  TR3.g={r,scene,cam,ctr,wdc,wcc,sparks,seed,pos};new ResizeObserver(()=>tr3Resize()).observe($("#trStage"));
  $("#trLoading").hidden=true;tr3Resize();tr3Loop();
}
function tr3Resize(){const g=TR3.g;if(!g)return;const st=$("#trStage"),w=st.clientWidth,h=st.clientHeight;if(!w||!h)return;g.r.setPixelRatio(Math.min(devicePixelRatio||1,2));g.r.setSize(w,h,false);g.cam.aspect=w/h;
  g.cam.position.setLength(Math.min(15,9.5*Math.max(1,1.2/(w/h))));g.cam.updateProjectionMatrix()}
function tr3Loop(){cancelAnimationFrame(TR3.raf);let last=performance.now();const f=now=>{if(!TR3.g||$("#p-learn").hidden||$("#lnTrophies").hidden||document.hidden)return;const dt=Math.min(.1,(now-last)/1000);last=now;const g=TR3.g;
  if(!reduce){g.wdc.rotation.y+=dt*.6;g.wcc.rotation.y-=dt*.45}
  const tgt=TR3.sel==="wdc"?g.wdc:g.wcc,oth=TR3.sel==="wdc"?g.wcc:g.wdc;tgt.position.y+=(.15-tgt.position.y)*Math.min(1,dt*4);oth.position.y+=(0-oth.position.y)*Math.min(1,dt*4);
  tgt.scale.setScalar(tgt.scale.x+(1.08-tgt.scale.x)*Math.min(1,dt*4));oth.scale.setScalar(oth.scale.x+(.92-oth.scale.x)*Math.min(1,dt*4));
  const p=g.pos;for(let i=0;i<g.seed.length;i++){p[i*3+1]+=dt*.25;if(p[i*3+1]>3.8)p[i*3+1]=0}g.sparks.geometry.attributes.position.needsUpdate=true;g.sparks.material.opacity=.6+Math.sin(now/300)*.3;
  g.ctr.update();g.r.render(g.scene,g.cam);TR3.raf=requestAnimationFrame(f)};TR3.raf=requestAnimationFrame(f)}

/* ---------- 3D steering wheel ---------- */
/* a typical modern F1 wheel (not any one team's): layout in centimetres, x right, y up, front face at z=0 */
const LN_CTRL=[
 {id:"display",name:"Display",kind:"screen",x:0,y:2.6,
  txt:"The screen shows the gear, speed, lap delta, battery charge and warnings. Drivers flick between pages to see tyre temperatures, fuel and settings."},
 {id:"lights",name:"Shift lights",kind:"leds",x:0,y:7.2,
  txt:"A row of LEDs across the top lights up green, red then blue as the engine reaches the perfect moment to change gear. They also flash for flags and warnings."},
 {id:"pit",name:"PIT (pit limiter)",kind:"btn",x:-7.6,y:3.6,col:0xFFC93C,label:"PIT",
  txt:"Caps the car's speed to the pit lane limit, usually 80 km/h. Drivers press it just before the pit entry line; speeding in the pit lane brings a penalty.",act:"PIT LIMITER 80"},
 {id:"radio",name:"RADIO",kind:"btn",x:7.6,y:3.6,col:0x3C8DFF,label:"RADIO",
  txt:"Push to talk to the race engineer on the pit wall. Everything a driver says can be broadcast on TV.",act:"RADIO ON"},
 {id:"ot",name:"OT (Overtake)",kind:"btn",x:-7.6,y:0.6,col:0xB54BE8,label:"OT",
  txt:"New in 2026: when the driver is within one second of the car ahead, this unlocks extra electrical energy for an overtake on the next straight.",act:"OVERTAKE MODE"},
 {id:"boost",name:"BOOST",kind:"btn",x:7.6,y:0.6,col:0x2FD480,label:"BOOST",
  txt:"Deploys stored battery energy on demand, to attack or to defend. Use too much and the battery runs flat at the end of the straight.",act:"BOOST +350 kW"},
 {id:"neutral",name:"N (neutral)",kind:"btn",x:-7.6,y:-2.4,col:0xF2F2F2,label:"N",
  txt:"Selects neutral. Used when the car stops on track or is being pushed in the garage.",act:"NEUTRAL"},
 {id:"drink",name:"DRINK",kind:"btn",x:7.6,y:-2.4,col:0x6C98FF,label:"DRINK",
  txt:"Pumps a sip of drink through a tube into the helmet. Drivers can lose a few kilos in sweat during a hot race.",act:"DRINK"},
 {id:"ok",name:"OK",kind:"btn",x:-3.2,y:-2.2,col:0x2b2f36,label:"OK",
  txt:"Acknowledges messages and confirms changes made in the menus.",act:"OK"},
 {id:"mark",name:"MARK",kind:"btn",x:3.2,y:-2.2,col:0x2b2f36,label:"MARK",
  txt:"Drops a marker in the data so engineers can find the exact moment the driver felt something odd, like a vibration or a snap of oversteer.",act:"MARKER SET"},
 {id:"bbal",name:"BBAL (brake balance)",kind:"rot",x:-5.4,y:-5.6,label:"BBAL",vals:["54.0%","55.0%","56.0%","57.0%","58.0%"],
  txt:"Moves braking effort between the front and rear wheels. Drivers adjust it corner by corner, and as fuel burns off and tyres wear."},
 {id:"diff",name:"DIFF",kind:"rot",x:0,y:-5.9,label:"DIFF",vals:["ENTRY 3","ENTRY 5","MID 6","EXIT 4","EXIT 7"],
  txt:"Changes how much the rear differential locks, separately for corner entry, mid-corner and exit. More open helps the car turn; more locked gives stability and traction."},
 {id:"strat",name:"STRAT (power unit mode)",kind:"rot",x:5.4,y:-5.6,label:"STRAT",vals:["QUALI","RACE","SAVE","RECHARGE","PUSH"],
  txt:"Switches the power unit's mode: maximum power for qualifying, race modes, saving fuel or recharging the battery. Engineers often call out which mode to use."},
 {id:"up",name:"Upshift paddle",kind:"paddle",x:9.5,y:2,side:1,
  txt:"The right paddle behind the wheel changes up a gear. Shifts take a few milliseconds and never cut the power.",act:"UP"},
 {id:"down",name:"Downshift paddle",kind:"paddle",x:-9.5,y:2,side:-1,
  txt:"The left paddle changes down a gear. Under braking drivers click down several gears in a fraction of a second.",act:"DOWN"},
 {id:"clutch",name:"Clutch paddles",kind:"clutch",x:0,y:-6,
  txt:"Two lower paddles work the clutch, used mostly at the start. Drivers hold one at the perfect bite point while the lights come on, then release it when they go out.",act:"CLUTCH"}
];
const LW={ready:false,three:null,sel:null,gear:4,mode:"RACE",msg:"",msgT:0,vals:{bbal:2,diff:0,strat:1},hover:null,raf:0,idle:0};
function lwInit(){
  if(LW.ready){lwResize();lwLoop();return}
  LW.ready=true;
  $("#lwList").innerHTML=LN_CTRL.map(c=>`<button type="button" data-ctrl="${c.id}">${esc(c.name)}</button>`).join("");
  $("#lwList").addEventListener("click",e=>{const b=e.target.closest("[data-ctrl]");if(b)lwSelect(b.dataset.ctrl,true)});
  lwSelect("display",false);
  tkLoadThree().then(lwBuild).catch(err=>{console.warn(err);$("#lwLoading").textContent="3D isn't available in this browser. Tap the controls in the list to learn what each one does."});
}
function lwTex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return{t,c}}
function lwBuild(){
  const host=$("#lw3d"),r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setClearColor(0x000000,0);host.appendChild(r.domElement);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,1,500);cam.position.set(0,1,44);
  scene.add(new THREE.HemisphereLight(0xffffff,0x202430,0.75));
  const key=new THREE.DirectionalLight(0xffffff,0.9);key.position.set(10,18,30);scene.add(key);
  const rim=new THREE.DirectionalLight(0x88aaff,0.5);rim.position.set(-20,-5,-20);scene.add(rim);
  const wheel=new THREE.Group();scene.add(wheel);
  /* carbon fibre weave */
  const carbon=lwTex(128,128,(x,w,h)=>{x.fillStyle="#15171b";x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<8;j++){const g=x.createLinearGradient(i*16,j*16,i*16+16,j*16+16);const a=(i+j)%2;g.addColorStop(0,a?"#24272d":"#1a1c21");g.addColorStop(1,a?"#1a1c21":"#2a2e35");x.fillStyle=g;x.fillRect(i*16,j*16,16,16)}}).t;
  carbon.wrapS=carbon.wrapT=THREE.RepeatWrapping;carbon.repeat.set(.12,.12);
  const matC=new THREE.MeshStandardMaterial({map:carbon,roughness:.45,metalness:.25});
  /* body: a rounded plate wider at the top, with grips either side */
  const sh=new THREE.Shape();
  sh.moveTo(-8.6,-7.6);sh.quadraticCurveTo(0,-9.6,8.6,-7.6);sh.lineTo(9.2,6.4);sh.quadraticCurveTo(9.2,8.4,7,8.4);sh.lineTo(-7,8.4);sh.quadraticCurveTo(-9.2,8.4,-9.2,6.4);sh.closePath();
  const body=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:2.4,bevelEnabled:true,bevelThickness:.5,bevelSize:.45,bevelSegments:3,curveSegments:24}),matC);
  body.position.z=-2.9;wheel.add(body);
  const grip=new THREE.MeshStandardMaterial({color:0x1a1b1f,roughness:.95});
  const accent=new THREE.MeshStandardMaterial({color:0xE10600,roughness:.6});
  for(const s of [-1,1]){const g=new THREE.Mesh(new THREE.CapsuleGeometry(2.1,10.5,8,16),grip);g.position.set(s*11.4,-.6,-1.4);g.rotation.z=s*-.12;wheel.add(g);
    const a=new THREE.Mesh(new THREE.TorusGeometry(2.15,.22,8,24),accent);a.position.set(s*11.1,4.6,-1.4);a.rotation.x=Math.PI/2;a.rotation.y=s*-.12;wheel.add(a);
    const br=new THREE.Mesh(new THREE.BoxGeometry(2.6,3.2,2),matC);br.position.set(s*9.8,-.5,-1.8);wheel.add(br)}
  /* front decal: labels printed on the carbon */
  const PX=40,DW=20,DH=18;
  const decal=lwTex(DW*PX,DH*PX,(x,w,h)=>{x.clearRect(0,0,w,h);x.textAlign="center";x.textBaseline="middle";x.font="700 26px 'Saira Condensed','Arial Narrow',sans-serif";
    for(const c of LN_CTRL){if(c.kind!=="btn"&&c.kind!=="rot")continue;const px=(c.x+DW/2)*PX,py=(DH/2-c.y)*PX;x.fillStyle="#e8e8e8";x.fillText(c.label,px,py+(c.kind==="rot"?-70:-48))}
    x.strokeStyle="rgba(255,255,255,.12)";x.lineWidth=3;x.strokeRect((DW/2-5.4)*PX,(DH/2-5.9)*PX,10.8*PX,3.6*PX)});
  const dm=new THREE.Mesh(new THREE.PlaneGeometry(DW,DH),new THREE.MeshBasicMaterial({map:decal.t,transparent:true,depthWrite:false}));dm.position.z=.06;wheel.add(dm);
  /* screen */
  const scr=lwTex(640,320,()=>{});const screen=new THREE.Mesh(new THREE.PlaneGeometry(9.6,4.8),new THREE.MeshBasicMaterial({map:scr.t}));screen.position.set(0,2.6,.2);screen.userData.id="display";wheel.add(screen);
  const bezel=new THREE.Mesh(new THREE.BoxGeometry(10.4,5.6,.3),new THREE.MeshStandardMaterial({color:0x050608,roughness:.4}));bezel.position.set(0,2.6,-.06);bezel.userData.id="display";wheel.add(bezel);
  /* shift lights */
  const leds=[];for(let i=0;i<15;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.32,12,8),new THREE.MeshStandardMaterial({color:0x222222,emissive:0x000000}));m.position.set(-5.6+i*.8,7.2,.2);m.userData.id="lights";wheel.add(m);leds.push(m)}
  /* buttons and rotaries */
  const pick=[screen,bezel,...leds];
  const btnGeo=new THREE.CylinderGeometry(.85,.85,.7,28),rotGeo=new THREE.CylinderGeometry(1.15,1.25,1.1,20);
  const parts={};
  for(const c of LN_CTRL){
    if(c.kind==="btn"){const m=new THREE.Mesh(btnGeo,new THREE.MeshStandardMaterial({color:c.col,roughness:.35,metalness:.1,emissive:0x000000}));
      m.rotation.x=Math.PI/2;m.position.set(c.x,c.y,.35);m.userData.id=c.id;wheel.add(m);pick.push(m);parts[c.id]=m;
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.95,.1,8,28),new THREE.MeshStandardMaterial({color:0x8c94a6,metalness:.8,roughness:.3}));ring.position.set(c.x,c.y,.05);wheel.add(ring)}
    if(c.kind==="rot"){const g=new THREE.Group();g.position.set(c.x,c.y,.55);
      const k=new THREE.Mesh(rotGeo,new THREE.MeshStandardMaterial({color:0x3a3f48,metalness:.7,roughness:.35,emissive:0x000000}));k.rotation.x=Math.PI/2;k.userData.id=c.id;g.add(k);
      const ptr=new THREE.Mesh(new THREE.BoxGeometry(.18,.9,.1),new THREE.MeshBasicMaterial({color:0xffffff}));ptr.position.set(0,.55,.58);g.add(ptr);
      g.rotation.z=-(LW.vals[c.id]-2)*.5;wheel.add(g);pick.push(k);parts[c.id]=g;k.userData.group=g}
    if(c.kind==="paddle"){const p=new THREE.Mesh(new THREE.BoxGeometry(4.2,6.5,.35),matC);p.position.set(c.x+c.side*.5,c.y,-3.8);p.rotation.z=c.side*-.18;p.userData.id=c.id;wheel.add(p);pick.push(p);parts[c.id]=p;
      const tip=new THREE.Mesh(new THREE.BoxGeometry(.6,2.2,.4),new THREE.MeshStandardMaterial({color:0xE10600}));tip.position.set(c.x+c.side*2.4,c.y+1.6,-3.75);tip.userData.id=c.id;wheel.add(tip);pick.push(tip)}
    if(c.kind==="clutch"){for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(3.4,2,.3),new THREE.MeshStandardMaterial({color:0x8c94a6,metalness:.6,roughness:.4}));p.position.set(s*5.8,-6.6,-3.8);p.userData.id="clutch";wheel.add(p);pick.push(p)}}
  }
  /* steering column hint */
  const col=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,8,20),new THREE.MeshStandardMaterial({color:0x2b2f36,metalness:.7,roughness:.4}));col.rotation.x=Math.PI/2;col.position.z=-8;wheel.add(col);
  wheel.rotation.x=-.12;
  const ctr=new THREE.OrbitControls(cam,r.domElement);ctr.enableDamping=true;ctr.enablePan=false;ctr.minDistance=24;ctr.maxDistance=70;ctr.minPolarAngle=Math.PI*.18;ctr.maxPolarAngle=Math.PI*.82;ctr.minAzimuthAngle=-Math.PI*.85;ctr.maxAzimuthAngle=Math.PI*.85;
  ctr.addEventListener("start",()=>{LW.idle=-4;$("#lwHint").style.opacity=0});
  LW.three={r,scene,cam,ctr,wheel,pick,parts,leds,scr,ray:new THREE.Raycaster(),ptr:new THREE.Vector2()};
  /* clicks (ignore drags) and hover */
  let down=null;
  const hit=e=>{const rc=r.domElement.getBoundingClientRect();LW.three.ptr.set((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1);LW.three.ray.setFromCamera(LW.three.ptr,cam);const h=LW.three.ray.intersectObjects(pick,false)[0];return h&&h.object.userData.id};
  r.domElement.addEventListener("pointerdown",e=>{down={x:e.clientX,y:e.clientY}});
  r.domElement.addEventListener("pointerup",e=>{if(!down)return;const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(moved>6)return;const id=hit(e);if(id)lwPress(id)});
  r.domElement.addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;const id=hit(e);r.domElement.style.cursor=id?"pointer":"grab";lwHover(id)});
  new ResizeObserver(()=>lwResize()).observe($("#lwStage"));
  $("#lwLoading").hidden=true;lwResize();lwLoop();
}
function lwResize(){const g=LW.three;if(!g)return;const st=$("#lwStage"),w=st.clientWidth,h=st.clientHeight;if(!w||!h)return;g.r.setPixelRatio(Math.min(devicePixelRatio||1,2));g.r.setSize(w,h,false);g.cam.aspect=w/h;
  g.cam.position.setLength(w<520?58:44);g.cam.updateProjectionMatrix()}
function lwHover(id){const g=LW.three;if(LW.hover===id)return;LW.hover=id;
  for(const [k,p] of Object.entries(g.parts)){const m=p.isGroup?p.children[0]:p;if(m.material&&m.material.emissive)m.material.emissive.setHex(k===id||k===LW.sel?0x333333:0x000000)}}
function lwSelect(id,fromList){
  const c=LN_CTRL.find(x=>x.id===id);if(!c)return;LW.sel=id;
  $("#lwName").textContent=c.name;$("#lwTxt").textContent=c.txt;
  document.querySelectorAll("#lwList [data-ctrl]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ctrl===id));
  if(LW.three){for(const [k,p] of Object.entries(LW.three.parts)){const m=p.isGroup?p.children[0]:p;if(m.material&&m.material.emissive)m.material.emissive.setHex(k===id?0x444444:0x000000)}}
  if(fromList)lwPress(id,true);
}
function lwPress(id,noSelect){
  const c=LN_CTRL.find(x=>x.id===id);if(!c)return;if(!noSelect)lwSelect(id);
  const g=LW.three;
  if(c.kind==="rot"){LW.vals[id]=(LW.vals[id]+1)%c.vals.length;LW.msg=`${c.label} ${c.vals[LW.vals[id]]}`;if(id==="strat")LW.mode=c.vals[LW.vals[id]];
    if(g){const grp=g.parts[id];grp.userData.target=-(LW.vals[id]-2)*.5}}
  else if(id==="up"){LW.gear=Math.min(8,LW.gear+1);LW.msg="UPSHIFT"}
  else if(id==="down"){LW.gear=Math.max(1,LW.gear-1);LW.msg="DOWNSHIFT"}
  else if(id==="neutral"){LW.gear=0;LW.msg="NEUTRAL"}
  else if(c.act)LW.msg=c.act;
  LW.msgT=performance.now();
  if(g&&g.parts[id]&&c.kind==="btn"){const m=g.parts[id];m.userData.pressT=performance.now()}
  if(g&&(c.kind==="paddle")){g.parts[id].userData.pressT=performance.now()}
}
function lwDrawScreen(now){
  const g=LW.three,x=g.scr.c.getContext("2d"),W=640,H=320;
  x.fillStyle="#04060a";x.fillRect(0,0,W,H);
  x.fillStyle="#12161e";x.fillRect(0,0,W,46);x.font="700 26px 'JetBrains Mono',monospace";x.textBaseline="middle";
  x.fillStyle="#2FD480";x.textAlign="left";x.fillText(LW.mode,16,24);x.fillStyle="#8C94A6";x.textAlign="right";x.fillText("LAP 12/58",W-16,24);
  const spd=Math.round(240+Math.sin(now/900)*70);
  x.textAlign="center";x.fillStyle="#fff";x.font="700 170px 'JetBrains Mono',monospace";x.fillText(LW.gear===0?"N":String(LW.gear),W/2,170);
  x.font="700 40px 'JetBrains Mono',monospace";x.textAlign="left";x.fillStyle="#fff";x.fillText(spd,20,140);x.font="20px 'JetBrains Mono',monospace";x.fillStyle="#8C94A6";x.fillText("KM/H",20,176);
  const dl=(Math.sin(now/1700)*.3).toFixed(3);x.textAlign="right";x.font="700 40px 'JetBrains Mono',monospace";x.fillStyle=dl<0?"#2FD480":"#ff5a52";x.fillText((dl<0?"":"+")+dl,W-20,140);x.font="20px 'JetBrains Mono',monospace";x.fillStyle="#8C94A6";x.fillText("DELTA",W-20,176);
  const bat=.55+Math.sin(now/2300)*.3;x.fillStyle="#1f2633";x.fillRect(20,232,W-40,26);x.fillStyle="#2FD480";x.fillRect(20,232,(W-40)*bat,26);x.fillStyle="#fff";x.font="700 18px 'JetBrains Mono',monospace";x.textAlign="left";x.fillText("BATTERY "+Math.round(bat*100)+"%",28,246);
  if(LW.msg&&now-LW.msgT<1800){x.fillStyle="rgba(225,6,0,.92)";x.fillRect(0,270,W,50);x.fillStyle="#fff";x.textAlign="center";x.font="700 30px 'JetBrains Mono',monospace";x.fillText(LW.msg,W/2,296)}
  else{x.fillStyle="#8C94A6";x.textAlign="center";x.font="20px 'JetBrains Mono',monospace";x.fillText(`BBAL ${LN_CTRL.find(c=>c.id==="bbal").vals[LW.vals.bbal]}  ·  ${LN_CTRL.find(c=>c.id==="diff").vals[LW.vals.diff]}`,W/2,296)}
  g.scr.t.needsUpdate=true;
}
function lwVisible(){return !$("#p-learn").hidden&&!$("#lnWheel").hidden&&!document.hidden}
function lwLoop(){cancelAnimationFrame(LW.raf);let last=performance.now();const f=now=>{if(!lwVisible()||!LW.three)return;const dt=Math.min(.1,(now-last)/1000);last=now;
  const g=LW.three;LW.idle+=dt;
  if(LW.idle>0&&!reduce){g.wheel.rotation.y=Math.sin(now/2600)*.22;g.wheel.rotation.z=Math.sin(now/1900)*.05}
  /* shift lights sweep with the fake revs */
  const rev=(now%1600)/1600;g.leds.forEach((m,i)=>{const on=i/15<rev;const c=i<5?0x2FD480:i<10?0xE10600:0x3C8DFF;m.material.color.setHex(on?c:0x222222);m.material.emissive.setHex(on?c:0x000000);m.material.emissiveIntensity=on?.9:0});
  for(const [k,p] of Object.entries(g.parts)){
    if(p.userData.pressT){const t=(now-p.userData.pressT)/220;const d=t<1?Math.sin(t*Math.PI):0;if(p.isMesh&&LN_CTRL.find(c=>c.id===k).kind==="btn")p.position.z=.35-d*.35;else p.position.z=-3.8+d*.6;if(t>=1)p.userData.pressT=0}
    if(p.isGroup&&p.userData.target!==undefined){p.rotation.z+=(p.userData.target-p.rotation.z)*Math.min(1,dt*10)}}
  lwDrawScreen(now);g.ctr.update();g.r.render(g.scene,g.cam);LW.raf=requestAnimationFrame(f)};LW.raf=requestAnimationFrame(f)}

/* ---------- Learn F1: page logic ---------- */
const LN={ready:false,tab:"about",tyre:"soft"};
function lnInit(){
  const m=location.pathname.match(/^\/learn\/(about|weekend|trophies|track|tyres|wheel|tech|people)/);
  if(!LN.ready){
    LN.ready=true;
    $("#lnTerms").innerHTML=LN_TERMS.map(t=>`<article class="ln-term" id="ln-${t.id}"><div class="ln-pic">${t.svg()}</div><div class="ln-body"><h3>${t.name}</h3><div class="ln-short">${t.short}</div><p>${t.body}</p></div></article>`).join("");
    $("#lnTechGrid").innerHTML=LN_TECH.map(t=>`<article class="ln-term" id="ln-${t.id}"><div class="ln-pic">${t.svg()}${t.interactive==="aero"?'<div class="ln-ctl"><button type="button" data-aero="corner" aria-pressed="true">Corner mode</button><button type="button" data-aero="straight" aria-pressed="false">Straight mode</button></div>':""}${t.interactive==="diff"?'<div class="ln-ctl"><label>Open<input type="range" min="0" max="100" value="0" id="lnDiff" aria-label="Differential: open to locked"></label>Locked</div>':""}</div><div class="ln-body"><div class="ln-kick">${t.kick}</div><h3>${t.name}</h3><p>${t.body}</p></div></article>`).join("");
    lnAboutRender();lnWeekendRender();lnTrophiesRender();
    document.addEventListener("click",e=>{const a=e.target.closest("[data-goto]");if(!a)return;e.preventDefault();lnTab(a.dataset.goto);history.replaceState(null,"","/learn/"+a.dataset.goto);document.querySelector(".ln-tabs").scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"})});
    $("#lnPeopleGrid").innerHTML=LN_PEOPLE.map(t=>`<article class="ln-term" id="ln-${t.id}"><div class="ln-pic">${t.svg()}</div><div class="ln-body"><div class="ln-kick">${t.kick}</div><h3>${t.name}</h3><p>${t.body}</p></div></article>`).join("");
    $("#lnTyrePick").innerHTML=LN_TYRES.map(t=>`<button type="button" data-tyre="${t.id}" style="--c:${t.col}"><i></i>${t.name}</button>`).join("");
    $("#lnTyrePick").addEventListener("click",e=>{const b=e.target.closest("[data-tyre]");if(b)lnTyre(b.dataset.tyre)});
    document.querySelectorAll(".ln-tabs [data-ln]").forEach(b=>b.addEventListener("click",()=>{lnTab(b.dataset.ln);history.replaceState(null,"","/learn/"+b.dataset.ln)}));
    /* active aero: auto-cycles until the reader takes over */
    const aero=document.querySelector(".ln-aero");let aeroAuto=true,aeroMode="corner";
    const setAero=m=>{aeroMode=m;aero.classList.toggle("straight",m==="straight");aero.querySelector(".ln-mode-lbl").textContent=m==="straight"?"STRAIGHT MODE":"CORNER MODE";document.querySelectorAll("[data-aero]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.aero===m))};
    document.querySelectorAll("[data-aero]").forEach(b=>b.addEventListener("click",()=>{aeroAuto=false;setAero(b.dataset.aero)}));
    setInterval(()=>{if(aeroAuto&&!$("#p-learn").hidden)setAero(aeroMode==="corner"?"straight":"corner")},2600);
    /* differential: how much the wheel speeds differ */
    const diff=$("#lnDiff"),dsvg=document.querySelector(".ln-diff");
    const setDiff=()=>{const lock=diff.value/100,inside=Math.round(94+lock*6),outside=Math.round(106-lock*6);
      dsvg.querySelector(".ln-in-v").textContent=inside+" km/h";dsvg.querySelector(".ln-out-v").textContent=outside+" km/h";
      dsvg.style.setProperty("--in",(0.9/(inside/100)).toFixed(2)+"s");dsvg.style.setProperty("--out",(0.9/(outside/100)).toFixed(2)+"s");
      dsvg.querySelector(".ln-diff-note").textContent=lock<.34?"Open: turns in easily":lock<.67?"Partly locked: a balance":"Locked: stable, more traction"};
    diff.addEventListener("input",setDiff);setDiff();
    lnTyre("soft");
  }
  lnTab(m?m[1]:LN.tab);
}
function lnTab(t){
  LN.tab=t;
  document.querySelectorAll(".ln-tabs [data-ln]").forEach(b=>b.setAttribute("aria-selected",b.dataset.ln===t));
  $("#lnAbout").hidden=t!=="about";$("#lnWeekend").hidden=t!=="weekend";$("#lnTrophies").hidden=t!=="trophies";$("#lnTrack").hidden=t!=="track";$("#lnTyres").hidden=t!=="tyres";$("#lnWheel").hidden=t!=="wheel";$("#lnTech").hidden=t!=="tech";$("#lnPeople").hidden=t!=="people";
  if(t==="wheel")lwInit();
  if(t==="about")car3Init();
  if(t==="trophies")tr3Init();
  {const b=document.querySelector(`.ln-tabs [data-ln="${t}"]`);if(b){const n=b.parentElement;n.scrollTo({left:Math.max(0,b.offsetLeft-n.offsetLeft-(n.clientWidth-b.offsetWidth)/2)})}}
}
function lnTyre(id){
  const t=LN_TYRES.find(x=>x.id===id);LN.tyre=id;
  document.querySelectorAll("#lnTyrePick [data-tyre]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.tyre===id));
  $("#lnTyreSvg").innerHTML=lnTyreSvg(t);$("#lnTyreName").textContent=t.name;$("#lnTyreTag").innerHTML=`<i style="background:${t.col}"></i>${t.tag}`;$("#lnTyreTxt").textContent=t.txt;
  const bar=(k,v)=>`<div class="ln-bar"><span>${k}</span><i>${[1,2,3,4,5].map(n=>`<b class="${n<=v?"on":""}" style="--c:${t.col}"></b>`).join("")}</i></div>`;
  $("#lnTyreBars").innerHTML=bar(t.wet?"Grip in the wet":"Grip",t.wet?(t.wet===2?5:4):t.grip)+bar("Durability",t.life)+bar("Warms up quickly",t.warm)+'<div class="ln-note">Ratings are a rough guide; they change with each track and its weather.</div>';
}
function lnLeave(){/* the wheel's render loop stops itself when the panel is hidden */}

/* ================= NAV TABS: scroll hints ================= */
function navFades(){const n=document.querySelector("nav.tabs");if(!n)return;const max=n.scrollWidth-n.clientWidth;
  n.classList.toggle("nav-fl",n.scrollLeft>4);n.classList.toggle("nav-fr",max>4&&n.scrollLeft<max-4)}
function navCenter(r){const n=document.querySelector("nav.tabs"),a=n&&n.querySelector(`a[href="/${r}"]`);
  if(a&&n.scrollWidth>n.clientWidth){n.scrollTo({left:Math.max(0,a.offsetLeft-n.offsetLeft-(n.clientWidth-a.offsetWidth)/2),behavior:"auto"})}setTimeout(navFades,50)}
(function(){const n=document.querySelector("nav.tabs");if(n){n.addEventListener("scroll",navFades,{passive:true});addEventListener("resize",navFades);navFades()}})();

/* ================= THEME ================= */
function themeNow(){return document.documentElement.dataset.theme==="light"?"light":"dark"}
function themeApply(t,save){
  document.documentElement.dataset.theme=t;
  if(save)try{localStorage.setItem("pw_theme",t)}catch(e){}
  const b=$("#themeBtn");if(b)b.setAttribute("aria-label",t==="light"?"Switch to dark mode":"Switch to light mode");
  let m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="light"?"#F3F4F7":"#0A0C11");
}
(function(){let t=document.documentElement.dataset.theme;
  if(t!=="light"&&t!=="dark"){try{t=localStorage.getItem("pw_theme")}catch(e){}if(t!=="light")t="dark"}
  themeApply(t,false);
  $("#themeBtn").addEventListener("click",()=>{themeApply(themeNow()==="light"?"dark":"light",true);if(typeof route==="function")route();if(typeof tkDrawProfile==="function")tkDrawProfile()});
  // dark is the default; light only when the visitor picks it with the toggle
})();

/* ================= ROUTING ================= */
const ROUTES=["news","standings","race-centre","replay","schedule","tracks","title-fight","travel","games","learn"];
/* each section's title and description: the browser tab here, and each address's own <head> (scripts/build_pages.py reads this line) */
const ROUTE_META={"news":{"t":"F1 news today: the latest Formula 1 stories in 60 words","d":"The latest Formula 1 news, rumours and paddock stories from Autosport, Sky Sports, BBC Sport, Formula1.com, The Race and more, one card per story in 60 words, with links to the original reporting.","h":"F1 news: the latest Formula 1 stories","og":"news","sm":1},"standings":{"t":"F1 2026 standings live: drivers' and constructors' table","d":"Live Formula 1 2026 drivers' and constructors' standings, the next race countdown in your time zone, and the 2026 world champion.","h":"F1 2026 standings, live","og":"standings","c":"/formula-1-standings-2026/"},"race-centre":{"t":"F1 race replays 2026: every race lap by lap with team radio","d":"Replay every 2026 Formula 1 race and sprint lap by lap: live timing tower, track map, gaps, tyres, pit stops, race control messages and team radio.","h":"F1 race centre: every 2026 race replayed lap by lap","og":"results","sm":1},"replay":{"t":"F1 2026 season replay: the championship race by race","d":"Watch the 2026 Formula 1 championship unfold race by race: the points table animated from Australia to the latest Grand Prix.","h":"F1 2026 season replay","og":"standings","sm":1},"schedule":{"t":"F1 2026 schedule: countdowns, results and replays","d":"The 2026 F1 schedule, round by round: dates and start times in your time zone, winners, fastest laps, lap records and replays of every session.","h":"F1 2026 schedule","og":"calendar","c":"/f1-calendar-2026/"},"tracks":{"t":"Every F1 circuit in 3D: explore all 2026 tracks","d":"Spin, zoom and fly around every 2026 Formula 1 circuit in 3D, built from real pole-lap telemetry: speed, gears, elevation and corner names.","h":"Every F1 circuit in 3D","og":"circuits","c":"/circuits/"},"title-fight":{"t":"F1 2026 title fight: championship maths and points left","d":"The 2026 Formula 1 title maths: how the championship was decided, points still available and the fights for second place in both championships.","h":"F1 2026 title fight","og":"champions","sm":1},"travel":{"t":"F1 2027 travel planner: race dates, ticket prices and trip costs","d":"Plan a trip to a 2027 Formula 1 race: every race weekend's dates, ticket prices for each circuit in 11 currencies, a trip cost planner and first-timer tips.","h":"F1 2027 race travel planner","og":"calendar","sm":1},"games":{"t":"Free F1 games: reaction test and qualifying game","d":"Two free Formula 1 games: the lights-out reaction test and Pit Wall Dash, a three-lap qualifying game against the 2026 grid.","h":"F1 games","og":"reaction","c":"/f1-reaction-test/"},"games/reaction-test":{"t":"F1 reaction test: can you beat Bottas's 0.201s?","d":"Free F1 reaction time test with the real five-light start. Beat Valtteri Bottas's famous 0.201s start and share your time.","h":"F1 reaction test","og":"reaction","c":"/f1-reaction-test/"},"games/qualifying":{"t":"F1 qualifying game: three laps to beat the 2026 grid","d":"Pit Wall Dash, a free browser F1 qualifying game: three flying laps, a ghost car and the whole 2026 grid on the timing sheet.","h":"F1 qualifying game","og":"quali","c":"/f1-qualifying-game/"},"learn":{"t":"Learn F1: Formula 1 explained for beginners","d":"Formula 1 explained for beginners, with animations: what F1 is, race weekends and points, trophies, track terms, tyres, the steering wheel, 2026 car tech and the people of F1.","h":"Learn F1","og":"learn","c":"/learn-f1/"},"learn/about":{"t":"What is Formula 1? F1 explained for beginners","h":"What is Formula 1?","og":"learn-about","c":"/learn-f1/what-is-formula-1/"},"learn/weekend":{"t":"F1 race weekend explained: practice, qualifying, sprint and points","h":"F1 race weekend explained","og":"learn-weekend","c":"/learn-f1/race-weekend-format/"},"learn/trophies":{"t":"F1 trophies and championships explained","h":"F1 trophies and championships","og":"learn-trophies","c":"/learn-f1/trophies-and-championships/"},"learn/track":{"t":"F1 terms explained: apex, kerbs, chicanes, VSC and flags","h":"F1 track terms explained","og":"learn-track","c":"/learn-f1/track-terms/"},"learn/tyres":{"t":"F1 tyres explained: soft, medium, hard, inters and wets","h":"F1 tyres explained","og":"learn-tyres","c":"/learn-f1/f1-tyres-explained/"},"learn/wheel":{"t":"F1 steering wheel explained: every button and dial in 3D","h":"F1 steering wheel explained","og":"learn-wheel","c":"/learn-f1/f1-steering-wheel-buttons/"},"learn/tech":{"t":"2026 F1 car tech explained: active aero, overtake mode and ERS","h":"2026 F1 car tech explained","og":"learn-tech","c":"/learn-f1/f1-car-technology-2026/"},"learn/people":{"t":"Who's who in F1: drivers, engineers, pit crews and marshals","h":"The people of F1","og":"learn-people","c":"/learn-f1/people-of-f1/"},"privacy":{"t":"Privacy Policy","h":"Privacy Policy"},"terms":{"t":"Terms and Conditions","h":"Terms and Conditions"},"contact":{"t":"Contact us","h":"Contact us"},"about":{"t":"About Pit Wall F1","h":"About Pit Wall F1"}};
const HOME_TITLE="Pit Wall F1 · Every F1 Stat, Every Lap, Every Track",HOME_H1="Pit Wall F1: live Formula 1 2026 standings, stats, race replays and 3D tracks";
function routeMeta(h){const m=ROUTE_META[h];if(m)return m;const t=h.match(/^tracks\/([\w-]+)/);if(t&&typeof TRACK_INFO!=="undefined"&&TRACK_INFO[t[1]]){const I=TRACK_INFO[t[1]];return{t:`${I.full} in 3D: F1 track map and pole lap`,h:`${I.full} in 3D`,c:`/circuits/${t[1]}/`}}return ROUTE_META[h.split("/")[0]]||null}
function setRouteMeta(h){const m=h?routeMeta(h):null;document.title=m?`${m.t} · Pit Wall F1`:HOME_TITLE;const e=document.querySelector(".pw-h1");if(e)e.textContent=m?m.h:HOME_H1;
  const c=document.querySelector('link[rel="canonical"]');if(c&&!/^(privacy|terms|contact|about)$/.test(h))c.href="https://pitwallf1.in"+(m?(m.c||"/"+h):"/")}

/* ---------- F1 News (data: /api/news, refreshed every 5 minutes by netlify/functions/news-ingest.mjs) ---------- */
const NW_TEAMS=[["mercedes","Mercedes","#00D7B6"],["ferrari","Ferrari","#ED1131"],["mclaren","McLaren","#F47600"],["red-bull","Red Bull","#4781D7"],
  ["aston-martin","Aston Martin","#229971"],["alpine","Alpine","#00A1E8"],["williams","Williams","#1868DB"],["racing-bulls","Racing Bulls","#6C98FF"],
  ["haas","Haas","#9C9FA2"],["audi","Audi","#C9CED3"],["cadillac","Cadillac","#D4B26A"]];
const NW={data:null,at:0,shown:18,f:"all",timer:0,pending:null,focus:null,busy:false};
const nwEsc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const nwHref=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:""}catch(e){return""}};
function nwAgo(t){const s=(Date.now()-Date.parse(t))/1e3;if(s<90)return"just now";const m=Math.round(s/60);if(m<60)return m+" min ago";const h=Math.round(m/60);if(h<24)return h+(h===1?" hour ago":" hours ago");const d=Math.round(h/24);if(d<7)return d+(d===1?" day ago":" days ago");return new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short"})}
const nwIs=(s,f)=>f==="all"||(f==="top"?(s.major||s.src.length>=3):f==="rumour"?s.topic==="rumour":s.teams.includes(f));
function nwCard(s,lead){
  const tid=s.teams.includes(NW.f)?NW.f:s.teams[0],tm=NW_TEAMS.find(t=>t[0]===tid),src=s.src.filter(x=>nwHref(x.u)),go=src[0]?nwHref(src[0].u):"";
  const img=s.img&&nwHref(s.img.u)?`<img src="${nwEsc(nwHref(s.img.u))}" alt="" loading="${lead?"eager":"lazy"}" decoding="async" referrerpolicy="no-referrer" onerror="var c=this.closest('.nw-card');c.classList.remove('nw-lead');this.parentNode.classList.add('nw-noimg');this.remove()">`+
    (nwHref(s.img.l)?`<a class="nw-credit" href="${nwEsc(nwHref(s.img.l))}" target="_blank" rel="noopener">Image: ${nwEsc(s.img.c)}</a>`:""):"";
  const pills=(s.major||s.src.length>=3?`<span class="nw-pill">Top story</span>`:"")+(s.topic==="rumour"?`<span class="nw-pill rum">Rumour</span>`:"");
  const teams=[tid,...s.teams.filter(x=>x!==tid)].filter(Boolean).slice(0,2).map(id=>(NW_TEAMS.find(t=>t[0]===id)||[0,""])[1]).filter(Boolean).join(" · ");
  return `<article class="nw-card${lead?" nw-lead":""}" data-id="${nwEsc(s.id)}" style="--tc:${tm?tm[2]:"var(--red)"}">
    ${go?`<a class="nw-go" href="${nwEsc(go)}" target="_blank" rel="noopener" aria-label="${nwEsc(s.h)}: read the full story at ${nwEsc(src[0].n)}"></a>`:""}
    <div class="nw-img"><div class="nw-ph" aria-hidden="true"><b>Pit Wall F1 News</b><span>${nwEsc(tm?tm[1]:"Formula 1")}</span></div>${img}</div>
    <div class="nw-body">
      <div class="nw-meta">${teams?`<span class="nw-tm">${nwEsc(teams)}</span>`:""}<time datetime="${nwEsc(s.t)}">${nwAgo(s.t)}</time>${pills}</div>
      <h3>${nwEsc(s.h)}</h3>${s.s?`<p>${nwEsc(s.s)}</p>`:""}
      <div class="nw-src">Sources: ${src.map(x=>`<a href="${nwEsc(nwHref(x.u))}" target="_blank" rel="noopener">${nwEsc(x.n)}</a>`).join("")}</div>
    </div></article>`;
}
function nwFilters(){
  const box=$("#nwFilters");if(!box)return;const L=(NW.data&&NW.data.stories)||[],n=f=>L.filter(s=>nwIs(s,f)).length;
  const chip=(f,label,c,cls)=>`<button type="button" class="nw-chip${cls?" "+cls:""}${NW.data&&!n(f)?" nw-zero":""}" data-f="${f}" aria-pressed="${NW.f===f}"${c?` style="--c:${c}"`:""}>${c?"<i></i>":""}${label}${NW.data?` <small>${n(f)}</small>`:""}</button>`;
  box.innerHTML=chip("all","All F1 news")+chip("top","Top stories")+chip("rumour","Rumours")+NW_TEAMS.map((t,i)=>chip(t[0],t[1],t[2],i?"":"nw-sep")).join("");
}
function nwRender(){
  const feed=$("#nwFeed");if(!feed)return;
  if(!NW.data){feed.innerHTML='<div class="nw-sk"></div>'.repeat(6);return}
  const L=NW.data.stories.filter(s=>nwIs(s,NW.f));
  if(NW.focus){const i=L.findIndex(s=>s.id===NW.focus);if(i>=NW.shown)NW.shown=i+6}
  feed.setAttribute("aria-busy","false");
  const label=(NW_TEAMS.find(t=>t[0]===NW.f)||[0,NW.f==="top"?"top":NW.f==="rumour"?"rumour":""])[1];
  feed.innerHTML=L.length?L.slice(0,NW.shown).map((s,i)=>nwCard(s,i===0&&NW.f==="all"&&!!s.img)).join(""):`<div class="nw-empty">No ${nwEsc(label)} stories in the last few days. <button type="button" class="nw-chip" data-f="all" aria-pressed="false">Show all F1 news</button></div>`;
  $("#nwMore").hidden=L.length<=NW.shown;
  const u=$("#nwUpd");if(u&&NW.data.updated)u.textContent="Updated "+nwAgo(NW.data.updated);
  if(NW.focus){const c=feed.querySelector(`[data-id="${CSS.escape(NW.focus)}"]`);NW.focus=null;if(c){c.classList.add("nw-flash");setTimeout(()=>c.scrollIntoView({block:"center",behavior:reduce?"auto":"smooth"}),60)}}
}
async function nwLoad(quiet){
  if(NW.busy)return;NW.busy=true;
  try{
    const r=await fetch("/api/news");if(!r.ok)throw new Error(r.status);const d=await r.json();
    if(quiet&&NW.data){const had=new Set(NW.data.stories.map(s=>s.id)),fresh=d.stories.filter(s=>!had.has(s.id)).length;
      if(fresh){NW.pending=d;const b=$("#nwNew");b.textContent=`▲ ${fresh} new ${fresh===1?"story":"stories"}`;b.hidden=false}
      else{NW.data=d;nwRender()}}
    else{NW.data=d;nwFilters();nwRender()}
    NW.at=Date.now();
  }catch(e){if(!NW.data)$("#nwFeed").innerHTML='<div class="nw-empty">The news feed is taking a pit stop. Try again in a minute.</div>'}
  finally{NW.busy=false}
}
function nwInit(){
  const q=new URLSearchParams(location.search),f=q.get("team")||q.get("f");
  NW.f=f&&(f==="top"||f==="rumour"||NW_TEAMS.some(t=>t[0]===f))?f:"all";NW.focus=q.get("s");
  if(!$("#nwFilters").dataset.on){
    $("#nwFilters").dataset.on=1;
    $("#p-news").addEventListener("click",e=>{
      const c=e.target.closest(".nw-chip[data-f]");
      if(c){NW.f=c.dataset.f;NW.shown=18;const qs=NW.f==="all"?"":NW_TEAMS.some(t=>t[0]===NW.f)?"?team="+NW.f:"?f="+NW.f;history.replaceState(null,"","/news"+qs);nwFilters();nwRender();
        c.blur();try{window.goatcounter&&goatcounter.count({path:"news/filter/"+NW.f,title:"news filter",event:true})}catch(x){}return}
      const a=e.target.closest(".nw-card a[href]");
      if(a){const card=a.closest(".nw-card");try{window.goatcounter&&goatcounter.count({path:"news/open/"+(card&&card.dataset.id),title:"news open",event:true})}catch(x){}}
    });
    $("#nwMore").addEventListener("click",()=>{NW.shown+=18;nwRender()});
    $("#nwNew").addEventListener("click",()=>{$("#nwNew").hidden=true;if(NW.pending){NW.data=NW.pending;NW.pending=null;nwFilters();nwRender()}$("#p-news").scrollIntoView({behavior:reduce?"auto":"smooth"})});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!$("#p-news").hidden&&Date.now()-NW.at>6e4)nwLoad(true)});
  }
  nwFilters();nwRender();
  if(!NW.data||Date.now()-NW.at>6e4)nwLoad(!!NW.data);
  clearInterval(NW.timer);NW.timer=setInterval(()=>{if(!document.hidden)nwLoad(true)},12e4);
}
function nwLeave(){clearInterval(NW.timer);NW.timer=0;const b=$("#nwNew");if(b)b.hidden=true}

let replayDrawn=false;
function route(){
  const h=location.pathname.split("/").filter(Boolean).join("/");
  setRouteMeta(h);
  const isLegal=Object.prototype.hasOwnProperty.call(LEGAL_ROUTES,h);
  $(".hero").hidden=isLegal;$("#p-legal").hidden=!isLegal;
  if(isLegal){ROUTES.forEach(x=>{$("#p-"+x).hidden=true});document.querySelectorAll("nav.tabs a").forEach(a=>a.removeAttribute("aria-current"));renderLegal(h);gmLeave();if(typeof rcPause==="function"&&RCX.playing)rcPause();scrollTo(0,0);return}
  const hb=h.split("/")[0],r=document.documentElement.classList.contains("embed")?"games":ROUTES.includes(hb)?hb:"standings";
  ROUTES.forEach(x=>{$("#p-"+x).hidden=x!==r});
  {const cta=$("#learnCta");if(cta){if(r==="learn")cta.setAttribute("aria-current","page");else cta.removeAttribute("aria-current")}}
  navCenter(r);
  document.querySelectorAll("nav.tabs a").forEach(a=>{if(a.getAttribute("href")==="/"+r)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  if(r==="standings")renderTower();
  if(r==="replay"){if(!replayDrawn){replayDrawn=true;rd=0;drawReplay();setTimeout(()=>{if(!playing)play()},500)}drawLine()}
  if(r==="schedule")renderCalendar(true);
  if(r==="title-fight"){renderAlive();if(champDecided())renderTitleDecided();else evalScenario(false)}
  if(r==="travel"){renderTravel(true);renderChecklist()}
  if(r==="games")gmInit();else gmLeave();
  if(r==="tracks")tkInit();else if(typeof TK!=="undefined"&&TK.full)tkExitFull();
  if(r==="learn")lnInit();
  if(r==="news")nwInit();else nwLeave();
  if(r==="race-centre")rcInit();else if(typeof rcPause==="function"&&RCX.playing){rcPause()}
}
/* clean URLs: /calendar, /tracks/monza, /games/reaction-test … are the app's sections (Netlify serves index.html for them) */
const APP_PATH=new RegExp("^/(?:(?:"+[...ROUTES,...Object.keys(LEGAL_ROUTES)].join("|")+")(?:/[\\w-]*)?)?/?$");
function go(path,opt){
  opt=opt||{};if(path===location.pathname+location.search)return;
  history[opt.replace?"replaceState":"pushState"](null,"",path);route();
  try{window.goatcounter&&window.goatcounter.count&&window.goatcounter.count({path:location.pathname})}catch(e){}
  if(opt.scroll!==false){const p=document.querySelector("section.panel:not([hidden])");if(p)p.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"})}
}
document.addEventListener("click",e=>{
  if(e.defaultPrevented||e.button>0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest&&e.target.closest("a[href^='/']");if(!a||a.target||a.hasAttribute("download"))return;
  const u=new URL(a.href,location.href);if(u.origin!==location.origin||!APP_PATH.test(u.pathname))return;
  e.preventDefault();go(u.pathname+u.search,{scroll:u.pathname!=="/"});
});
addEventListener("popstate",()=>route());

/* ---------- Last race card (data: /api/last-race.json, rewritten by the build after every race) ---------- */
function renderLastRace(){
  const box=$("#lastRace");if(!box)return;
  fetch("/api/last-race.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(L=>{
    if(!L||!L.podium||!L.podium.length)return;
    const d=new Date(L.date),day=d.toLocaleDateString([],{day:"numeric",month:"short"});
    box.innerHTML=`<div class="lr-head"><div><div class="label">Last race · Round ${L.round} · ${esc(day)}</div><h2 id="lrTitle">${esc(L.name)}</h2></div></div>
      <div class="lr-pod">${L.podium.map(p=>`<div class="lr-p" style="--c:${esc(p.col||"#888")}"><span class="pos">P${p.pos}</span><b>${esc(p.code)}</b><small>${p.pos===1?(L.time?esc(L.time):esc(p.team||"")):esc(p.gap||"")}</small></div>`).join("")}</div>
      <div class="lr-meta">${L.pole?`<span>Pole <b>${esc(L.pole)}</b></span>`:""}${L.fastestLap?`<span>Fastest lap <b>${esc(L.fastestLap.code)}</b> ${esc(L.fastestLap.time)}</span>`:""}${L.laps?`<span>${L.laps} laps</span>`:""}</div>
      <div class="lr-links"><a class="pri" href="${esc(L.links.story)}">Race story</a><a href="${esc(L.links.replay)}" data-replay="${(L.links.replay.match(/replay=(\d+)/)||[])[1]||""}">Watch replay</a><a href="${esc(L.links.results)}">Full results</a>${hlLink(L.round,"Race","hl-btn","Race highlights")}</div>`;
    box.hidden=false;
  }).catch(()=>{});
}

/* ================= HIGHLIGHTS (official videos from the FORMULA 1 YouTube channel) =================
   data/highlights.json maps round -> session -> YouTube video (scripts/update_highlights.py). A "Highlights"
   button appears wherever a session has one: the next-race session list, schedule cards, the race centre and
   the last-race card. It opens one player with a tab per session of that weekend. The video is played by
   YouTube in privacy-enhanced mode and only loads when someone opens it. */
const HL_ORDER=["Practice 1","Practice 2","Practice 3","Sprint Qualifying","Sprint","Qualifying","Race"];
const HL_SHORT={"Practice 1":"FP1","Practice 2":"FP2","Practice 3":"FP3","Sprint Qualifying":"Sprint Quali","Sprint":"Sprint","Qualifying":"Qualifying","Race":"Race"};
let HL={};
const hlFor=rd=>HL[String(rd)]||{};
const hlBest=rd=>{const h=hlFor(rd);return ["Race","Sprint","Qualifying","Sprint Qualifying","Practice 3","Practice 2","Practice 1"].find(k=>h[k])};
const HL_ICON='<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" rx="4" fill="currentColor"/><path d="M8 4v6l5-3z" fill="#fff"/></svg>';
function hlLoad(){
  return fetch("/data/highlights.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(d=>{
    if(!d||!d.rounds)return;HL=d.rounds;
    try{renderSessions(new Date())}catch(e){}
    if(!$("#p-schedule").hidden)renderCalendar(false);
    if(RCX.d)rcHlBtn();
    renderLastRace();
  }).catch(()=>{});
}
/* F1 doesn't allow its highlights to play inside other websites, so every button is a plain link that
   opens the video on YouTube in a new tab. */
function hlLink(rd,k,cls,label){
  const v=hlFor(rd)[k];if(!v)return "";
  return `<a class="${cls}" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener" data-hlt="r${rd}-${esc(k.toLowerCase().replace(/\s+/g,"-"))}" title="Watch the official ${esc(HL_SHORT[k]||k)} highlights on YouTube (opens a new tab)" aria-label="${esc(HL_SHORT[k]||k)} highlights on YouTube (opens a new tab)">${HL_ICON}<span>${esc(label)}</span></a>`;
}
document.addEventListener("click",e=>{const a=e.target.closest("[data-hlt]");if(a){e.stopPropagation();pwTrack("highlights/"+a.dataset.hlt)}},true);
function rcHlBtn(){
  const old=$("#rcHl");if(old)old.remove();
  const meta=RCX.d&&(RCX.idx||[]).find(s=>s.sk==RCX.d.sk);if(!meta||!meta.round)return;
  const k=hlFor(meta.round.rd)[meta.type]?meta.type:hlBest(meta.round.rd);if(!k)return;
  const w=el("span",{id:"rcHl",className:"rc-hl"});w.innerHTML=hlLink(meta.round.rd,k,"hl-btn",`${HL_SHORT[k]||k} highlights`);
  $(".rc-top").insertBefore(w,$(".rc-pick"));
}

/* ================= BOOT ================= */
renderLastRace();
hlLoad();
/* ?embed=dash shows only Pit Wall Dash (used inside /f1-qualifying-game/) */
if(document.documentElement.classList.contains("embed"))GM_STORE.set("pw_gm_tab","race");
/* old #section links (shared before clean URLs) still work: #tracks/monza becomes /tracks/monza */
if(/^\/calendar\/?$/.test(location.pathname)||location.hash==="#calendar")history.replaceState(null,"","/schedule"+location.search);  // the section was renamed
{const m=(location.hash||"").match(/^#([\w-]+(?:\/[\w-]+)?)$/);if(m&&APP_PATH.test("/"+m[1])&&!document.documentElement.classList.contains("embed"))history.replaceState(null,"","/"+m[1]+location.search)}
renderFooter();renderPulse();renderPicks();
try{const q=new URLSearchParams(location.search).get("replay");if(q&&/^\d+$/.test(q)){RCX.pending=+q;history.replaceState(null,"","/race-centre")}}catch(e){}
rcLoadIndex().then(idx=>{SESSIONS_BY_RD={};idx.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(x=>{(SESSIONS_BY_RD[x.round.rd]=SESSIONS_BY_RD[x.round.rd]||[]).push(x)});if(!$("#p-schedule").hidden)renderCalendar(false);renderSessions(new Date())}).catch(()=>{});drawLegend();drawReplay();renderSessions(new Date());
route();tickCountdown();setInterval(tickCountdown,1000);
if(!reduce)setTimeout(()=>runLights(false),400);
})();
