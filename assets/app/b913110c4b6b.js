
(function(){
"use strict";
/* ================= DATA ================= */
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
/* Official race lap records, by circuit: fastest lap set during a Grand Prix on the layout in use (lightsoutblog.com and F1DB).
   A faster lap in the results below replaces the record by itself. */
const LAP_RECORD={
 "albert-park":["1:19.813", "Charles Leclerc", "Ferrari", 2024, "#ED1131"],
 "shanghai":["1:32.238", "Michael Schumacher", "Ferrari", 2004, "#ED1131"],
 "suzuka":["1:30.965", "Kimi Antonelli", "Mercedes", 2025, "#00D7B6"],
 "miami":["1:29.708", "Max Verstappen", "Red Bull", 2023, "#4781D7"],
 "montreal":["1:13.078", "Valtteri Bottas", "Mercedes", 2019, "#00D7B6"],
 "monaco":["1:12.909", "Lewis Hamilton", "Mercedes", 2021, "#00D7B6"],
 "barcelona":["1:15.743", "Oscar Piastri", "McLaren", 2025, "#F47600"],
 "red-bull-ring":["1:05.619", "Carlos Sainz", "McLaren", 2020, "#F47600"],
 "silverstone":["1:27.097", "Max Verstappen", "Red Bull", 2020, "#4781D7"],
 "spa":["1:44.701", "Sergio Pérez", "Red Bull", 2024, "#4781D7"],
 "hungaroring":["1:16.627", "Lewis Hamilton", "Mercedes", 2020, "#00D7B6"],
 "zandvoort":["1:11.097", "Lewis Hamilton", "Mercedes", 2021, "#00D7B6"],
 "monza":["1:20.901", "Lando Norris", "McLaren", 2025, "#F47600"],
 "madring":["1:35.587", "George Russell", "Mercedes", 2026, "#00D7B6"],
 "baku":["1:43.009", "Charles Leclerc", "Ferrari", 2019, "#ED1131"],
 "sepang":["1:34.080", "Sebastian Vettel", "Ferrari", 2017, "#ED1131"],
 "marina-bay":["1:33.808", "Lewis Hamilton", "Ferrari", 2025, "#ED1131"],
 "cota":["1:36.169", "Charles Leclerc", "Ferrari", 2019, "#ED1131"],
 "mexico-city":["1:17.774", "Valtteri Bottas", "Mercedes", 2021, "#00D7B6"],
 "interlagos":["1:10.540", "Valtteri Bottas", "Mercedes", 2018, "#00D7B6"],
 "las-vegas":["1:33.365", "Max Verstappen", "Red Bull", 2025, "#4781D7"],
 "lusail":["1:22.384", "Lando Norris", "McLaren", 2024, "#F47600"],
 "yas-marina":["1:25.637", "Kevin Magnussen", "Haas", 2024, "#9C9FA2"],
 "bahrain":["1:31.447", "Pedro de la Rosa", "McLaren", 2005, "#F47600"],
 "jeddah":["1:30.734", "Lewis Hamilton", "Mercedes", 2021, "#00D7B6"],
 "portimao":["1:18.750", "Lewis Hamilton", "Mercedes", 2020, "#00D7B6"],
 "istanbul":["1:24.770", "Juan Pablo Montoya", "McLaren", 2005, "#F47600"],
 "imola":["1:15.484", "Lewis Hamilton", "Mercedes", 2020, "#00D7B6"],
 "paul-ricard":["1:32.740", "Sebastian Vettel", "Ferrari", 2019, "#ED1131"],
 "sochi":["1:35.761", "Lewis Hamilton", "Mercedes", 2019, "#00D7B6"]
};
function lapSecs(s){const p=String(s).split(":");return p.length>1?+p[0]*60+ +p[1]:+p[0]}
function fmtLapRec(v){const m=Math.floor(v/60);return `${m}:${(v-m*60).toFixed(3).padStart(6,"0")}`}
/* a season in the compact form of data/archive/<year>.json -> the objects the page works with */
function seasonOf(s){
  const DRIVERS=s.DRIVERS.map(d=>({code:d[0],first:d[1],last:d[2],no:d[3],nat:d[4],team:d[5],pts:d[6]})),byCode=Object.fromEntries(DRIVERS.map(d=>[d.code,d])),wins={};
  const RACES=s.RACES.map(r=>({rd:r[0],name:r[1],short:r[2],circuit:r[3],place:r[4],dates:r[5],sprint:!!r[6],race:new Date(r[7]),track:s.TRACK[r[0]],win:null,winTeam:null,time:null}));
  RACES.forEach(r=>{const x=s.RACE_RESULTS[r.rd];if(!x)return;r.win=x[0];r.winTeam=x[1];r.time=x[2];r.fl=x[3];r.flBy=x[4];wins[r.win]=(wins[r.win]||0)+1;
    const L=LAP_RECORD[r.track],d=byCode[x[4]],t=d&&(TEAMS[d.team]||{short:d.team,c:"#888"});
    if(x[3]&&d&&(!L||x[3]<lapSecs(L[0])-1e-6))LAP_RECORD[r.track]=[fmtLapRec(x[3]),`${d.first} ${d.last}`,t.short,s.YEAR,t.c]});
  const SPRINT_WIN=Object.fromEntries(Object.entries(s.SPRINT_WIN).map(([k,v])=>[k,[v[0],v[1],"Sprint winner"]]));
  const SESSIONS=(s.SESSIONS||[]).map(x=>({...x,start:new Date(x.t),end:new Date(new Date(x.t).getTime()+x.m*60000)}));
  return {...s,DRIVERS,byCode,wins,RACES,SPRINT_WIN,SESSIONS};
}
/* ---------- LAST SEASON, frozen: a copy of data/archive/<year>.json, put here by scripts/new_season.py ---------- */
const PREV=seasonOf({"YEAR":2026,"COMPLETED":23,"TOTAL":23,"DRIVERS":[["ANT","Kimi","Antonelli",12,"ITA","Mercedes",442],["VER","Max","Verstappen",3,"NED","Red Bull Racing",341],["RUS","George","Russell",63,"GBR","Mercedes",294],["NOR","Lando","Norris",1,"GBR","McLaren",284],["HAM","Lewis","Hamilton",44,"GBR","Ferrari",283],["LEC","Charles","Leclerc",16,"MON","Ferrari",262],["PIA","Oscar","Piastri",81,"AUS","McLaren",200],["HAD","Isack","Hadjar",6,"FRA","Red Bull Racing",130],["LAW","Liam","Lawson",30,"NZL","Racing Bulls",91],["GAS","Pierre","Gasly",10,"FRA","Alpine",54],["LIN","Arvid","Lindblad",41,"GBR","Racing Bulls",38],["COL","Franco","Colapinto",43,"ARG","Alpine",35],["BEA","Oliver","Bearman",87,"GBR","Haas F1 Team",24],["BOR","Gabriel","Bortoleto",5,"BRA","Audi",15],["HUL","Nico","Hülkenberg",27,"GER","Audi",14],["SAI","Carlos","Sainz",55,"ESP","Williams",11],["OCO","Esteban","Ocon",31,"FRA","Haas F1 Team",7],["ALO","Fernando","Alonso",14,"ESP","Aston Martin",7],["ALB","Alexander","Albon",23,"THA","Williams",5],["TSU","Yuki","Tsunoda",22,"JPN","Racing Bulls",1],["HIR","Ryo","Hirakawa",50,"JPN","Haas F1 Team",1],["STR","Lance","Stroll",18,"CAN","Aston Martin",0],["BOT","Valtteri","Bottas",77,"FIN","Cadillac",0],["PER","Sergio","Pérez",11,"MEX","Cadillac",0],["CAM","Rafael","Câmara",51,"BRA","Haas F1 Team",0]],"CONSTRUCTORS":[["Mercedes",736],["Ferrari",545],["Red Bull Racing",485],["McLaren",484],["Racing Bulls",116],["Alpine",89],["Haas F1 Team",32],["Audi",29],["Williams",16],["Aston Martin",7],["Cadillac",0]],"PER_RACE":{"ANT":[18,29,25,28,31,25,0,15,8,25,15,23,25,25,10,18,20,25,15,10,12,25,15],"VER":[8,0,4,14,17,0,12,18,3,15,18,3,15,18,18,25,33,15,25,18,25,12,25],"RUS":[25,26,12,17,8,0,18,25,23,0,6,23,18,10,25,0,2,4,8,12,2,18,12],"NOR":[10,5,10,26,7,0,15,6,18,6,25,31,12,15,0,2,13,10,10,25,18,10,10],"HAM":[12,21,8,10,21,18,25,10,22,12,10,14,8,0,8,15,15,12,18,2,6,8,8],"LEC":[15,19,15,10,16,0,0,4,29,18,12,17,0,12,12,12,24,18,12,4,1,6,6],"PIA":[0,3,18,22,5,12,10,12,2,10,0,12,10,4,0,8,10,6,0,8,15,15,18],"HAD":[0,4,0,0,10,15,8,8,10,8,8,0,0,0,15,10,1,8,2,15,0,4,4],"LAW":[0,8,2,0,6,10,4,2,9,0,4,6,0,8,0,6,10,2,6,6,0,2,0],"GAS":[1,8,6,1,4,6,6,0,1,0,0,2,6,0,0,0,0,1,0,0,10,0,2],"LIN":[4,0,0,0,1,8,2,1,6,2,1,0,4,2,6,1,0,0,0,0,0,0,0],"COL":[0,1,0,6,8,0,1,0,2,1,0,0,2,6,0,0,0,0,0,0,8,0,0],"BEA":[6,11,0,0,1,0,0,0,0,0,0,0,0,0,2,0,3,0,0,0,0,0,1],"BOR":[2,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,4,0,0,1,0],"HUL":[0,0,0,0,0,0,0,0,0,0,2,4,0,1,0,0,6,0,0,1,0,0,0],"SAI":[0,2,0,2,2,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,4,0,0],"OCO":[0,0,1,0,0,2,0,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0],"ALO":[0,0,0,0,0,1,0,0,0,0,0,2,0,0,0,4,0,0,0,0,0,0,0],"ALB":[0,0,0,1,0,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"TSU":[0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0],"HIR":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0],"STR":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"BOT":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"PER":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"CAM":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},"RACES":[[1,"Australian GP","AUS","Albert Park","Melbourne","6–8 Mar",0,"2026-03-08T04:00Z"],[2,"Chinese GP","CHN","Shanghai International Circuit","Shanghai","13–15 Mar",1,"2026-03-15T07:00Z"],[3,"Japanese GP","JPN","Suzuka","Suzuka","27–29 Mar",0,"2026-03-29T05:00Z"],[4,"Miami GP","MIA","Miami International Autodrome","Miami","1–3 May",1,"2026-05-03T20:00Z"],[5,"Canadian GP","CAN","Circuit Gilles-Villeneuve","Montréal","22–24 May",1,"2026-05-24T20:00Z"],[6,"Monaco GP","MON","Circuit de Monaco","Monte Carlo","5–7 Jun",0,"2026-06-07T13:00Z"],[7,"Barcelona-Catalunya GP","BCN","Circuit de Barcelona-Catalunya","Barcelona","12–14 Jun",0,"2026-06-14T13:00Z"],[8,"Austrian GP","AUT","Red Bull Ring","Spielberg","26–28 Jun",0,"2026-06-28T13:00Z"],[9,"British GP","GBR","Silverstone Circuit","Silverstone","3–5 Jul",1,"2026-07-05T14:00Z"],[10,"Belgian GP","BEL","Spa-Francorchamps","Stavelot","17–19 Jul",0,"2026-07-19T13:00Z"],[11,"Hungarian GP","HUN","Hungaroring","Budapest","24–26 Jul",0,"2026-07-26T13:00Z"],[12,"Dutch GP","NED","Circuit Zandvoort","Zandvoort","21–23 Aug",1,"2026-08-23T13:00Z"],[13,"Italian GP","ITA","Monza","Monza","4–6 Sep",0,"2026-09-06T13:00Z"],[14,"Spanish GP","ESP","Madring","Madrid","11–13 Sep",0,"2026-09-13T13:00Z"],[15,"Azerbaijan GP","AZE","Baku City Circuit","Baku","24–26 Sep",0,"2026-09-26T11:00Z"],[16,"Bahrain GP","BHR","Sepang International Circuit","Sepang, Malaysia","2–4 Oct",0,"2026-10-04T07:00Z"],[17,"Singapore GP","SGP","Marina Bay Street Circuit","Singapore","9–11 Oct",1,"2026-10-11T12:00Z"],[18,"United States GP","USA","Circuit of the Americas","Austin","23–25 Oct",0,"2026-10-25T19:00Z"],[19,"Mexico City GP","MEX","Autódromo Hermanos Rodríguez","Mexico City","30 Oct–1 Nov",0,"2026-11-01T20:00Z"],[20,"São Paulo GP","BRA","Autódromo José Carlos Pace","São Paulo","6–8 Nov",0,"2026-11-08T17:00Z"],[21,"Las Vegas GP","LVG","Las Vegas Strip Circuit","Las Vegas","19–21 Nov",0,"2026-11-22T04:00Z"],[22,"Qatar GP","QAT","Lusail International Circuit","Lusail","27–29 Nov",0,"2026-11-29T16:00Z"],[23,"Abu Dhabi GP","ABU","Yas Marina Circuit","Abu Dhabi","4–6 Dec",0,"2026-12-06T13:00Z"]],"LONG_NAMES":{"19":"Mexico City Grand Prix","20":"São Paulo Grand Prix","21":"Las Vegas Grand Prix","22":"Qatar Grand Prix","23":"Abu Dhabi Grand Prix"},"SPRINT_WIN":{"2":["RUS","Mercedes","Sprint winner"],"4":["NOR","McLaren","Sprint winner"],"5":["RUS","Mercedes","Sprint winner"],"9":["ANT","Mercedes","Sprint winner"],"12":["RUS","Mercedes","Sprint winner"],"17":["VER","Red Bull Racing","Sprint winner"]},"RACE_RESULTS":{"1":["RUS","Mercedes","1:23:06.801",82.091,"VER"],"2":["ANT","Mercedes","1:33:15.607",95.275,"ANT"],"3":["ANT","Mercedes","1:28:03.403",92.432,"ANT"],"4":["ANT","Mercedes","1:33:19.273",91.869,"NOR"],"5":["ANT","Mercedes","1:28:15.758",74.21,"ANT"],"6":["ANT","Mercedes","2:23:31.243",73.481,"ANT"],"7":["HAM","Ferrari","1:32:28.105",80.122,"HAM"],"8":["RUS","Mercedes","1:26:37.979",70.374,"ANT"],"9":["LEC","Ferrari","1:27:11.335",91.777,"ANT"],"10":["ANT","Mercedes","1:24:42.479",108.89,"NOR"],"11":["NOR","McLaren","1:39:56.180",82,"LEC"],"12":["NOR","McLaren","2:04:44.859",74.23,"LEC"],"13":["ANT","Mercedes","1:51:15.281",83.504,"ANT"],"14":["ANT","Mercedes","1:34:23.754",95.587,"RUS"],"15":["RUS","Mercedes","1:38:02.143",104.916,"RUS"],"16":["VER","Red Bull Racing","1:47:14.808",98.22,"VER"],"17":["VER","Red Bull Racing","1:42:00.785",95.202,"LEC"],"18":["ANT","Mercedes","1:35:16.650",97.976,"LEC"],"19":["VER","Red Bull Racing","2:20:28.772",79.268,"HAM"],"20":["NOR","McLaren","1:35:23.504",72.689,"ANT"],"21":["VER","Red Bull Racing","1:27:39.624",95.591,"LAW"],"22":["ANT","Mercedes","1:23:58.209",85.407,"ANT"],"23":["VER","Red Bull Racing","1:27:36.635",87.335,"VER"]},"REPLAY":{"1":{"r":11234},"2":{"s":11240,"r":11245},"3":{"r":11253},"4":{"s":11275,"r":11280},"5":{"s":11286,"r":11291},"6":{"r":11299},"7":{"r":11307},"8":{"r":11315},"9":{"s":11321,"r":11326},"10":{"r":11334},"11":{"r":11342},"12":{"s":11348,"r":11353},"13":{"r":11361},"14":{"r":11369},"15":{"r":11377},"16":{"r":11731},"17":{"s":11383,"r":11388},"18":{"r":11396},"19":{"r":11404},"20":{"r":11412},"21":{"r":11420},"22":{"r":11428},"23":{"r":11436}},"TRACK":{"1":"albert-park","2":"shanghai","3":"suzuka","4":"miami","5":"montreal","6":"monaco","7":"barcelona","8":"red-bull-ring","9":"silverstone","10":"spa","11":"hungaroring","12":"zandvoort","13":"monza","14":"madring","15":"baku","16":"sepang","17":"marina-bay","18":"cota","19":"mexico-city","20":"interlagos","21":"las-vegas","22":"lusail","23":"yas-marina"}});
/* ---------- THE LIVE SEASON: the weekend scripts write here (update_standings.py, update_schedule.py) ---------- */
const LIVE=seasonOf((()=>{
const YEAR=2027;
// code, first, last, number, nationality, team, points
const DRIVERS=[
 ["ANT", "Kimi", "Antonelli", 12, "ITA", "Mercedes", 0],
 ["RUS", "George", "Russell", 63, "GBR", "Mercedes", 0],
 ["HAM", "Lewis", "Hamilton", 44, "GBR", "Ferrari", 0],
 ["LEC", "Charles", "Leclerc", 16, "MON", "Ferrari", 0],
 ["VER", "Max", "Verstappen", 3, "NED", "Red Bull Racing", 0],
 ["HAD", "Isack", "Hadjar", 6, "FRA", "Red Bull Racing", 0],
 ["NOR", "Lando", "Norris", 4, "GBR", "McLaren", 0],
 ["PIA", "Oscar", "Piastri", 81, "AUS", "McLaren", 0],
 ["LAW", "Liam", "Lawson", 30, "NZL", "Racing Bulls", 0],
 ["LIN", "Arvid", "Lindblad", 41, "GBR", "Racing Bulls", 0],
 ["GAS", "Pierre", "Gasly", 10, "FRA", "Alpine", 0],
 ["COL", "Franco", "Colapinto", 43, "ARG", "Alpine", 0],
 ["BEA", "Oliver", "Bearman", 87, "GBR", "Haas F1 Team", 0],
 ["CAM", "Rafael", "Câmara", 50, "BRA", "Haas F1 Team", 0],
 ["BOR", "Gabriel", "Bortoleto", 5, "BRA", "Audi", 0],
 ["HUL", "Nico", "Hülkenberg", 27, "GER", "Audi", 0],
 ["SAI", "Carlos", "Sainz", 55, "ESP", "Williams", 0],
 ["ALB", "Alexander", "Albon", 23, "THA", "Williams", 0],
 ["ALO", "Fernando", "Alonso", 14, "ESP", "Aston Martin", 0],
 ["STR", "Lance", "Stroll", 18, "CAN", "Aston Martin", 0],
 ["BOT", "Valtteri", "Bottas", 77, "FIN", "Cadillac", 0],
 ["PER", "Sergio", "Pérez", 11, "MEX", "Cadillac", 0]
];
const CONSTRUCTORS=[["Mercedes", 0], ["Ferrari", 0], ["Red Bull Racing", 0], ["McLaren", 0], ["Racing Bulls", 0], ["Alpine", 0], ["Haas F1 Team", 0], ["Audi", 0], ["Williams", 0], ["Aston Martin", 0], ["Cadillac", 0]];
// points per round, sprint points included
const PER_RACE={
 ANT:[],
 RUS:[],
 HAM:[],
 LEC:[],
 VER:[],
 HAD:[],
 NOR:[],
 PIA:[],
 LAW:[],
 LIN:[],
 GAS:[],
 COL:[],
 BEA:[],
 CAM:[],
 BOR:[],
 HUL:[],
 SAI:[],
 ALB:[],
 ALO:[],
 STR:[],
 BOT:[],
 PER:[]
};
// round, name, short, circuit, place, dates label, sprint, race start (UTC)
const RACES=[
 [1, "Bahrain GP", "BHR", "Bahrain International Circuit", "Sakhir", "12–14 Mar", 1, "2027-03-14T15:00Z"],
 [2, "Saudi Arabian GP", "SAU", "Jeddah Corniche Circuit", "Jeddah", "19–21 Mar", 0, "2027-03-21T18:00Z"],
 [3, "Australian GP", "AUS", "Albert Park", "Melbourne", "2–4 Apr", 1, "2027-04-04T05:00Z"],
 [4, "Japanese GP", "JPN", "Suzuka", "Suzuka", "9–11 Apr", 1, "2027-04-11T06:00Z"],
 [5, "Chinese GP", "CHN", "Shanghai International Circuit", "Shanghai", "16–18 Apr", 0, "2027-04-18T07:00Z"],
 [6, "Miami GP", "MIA", "Miami International Autodrome", "Miami", "30 Apr–2 May", 0, "2027-05-02T20:00Z"],
 [7, "Canadian GP", "CAN", "Circuit Gilles Villeneuve", "Montréal", "21–23 May", 1, "2027-05-23T19:00Z"],
 [8, "Monaco GP", "MON", "Circuit de Monaco", "Monte Carlo", "4–6 Jun", 1, "2027-06-06T13:00Z"],
 [9, "Portuguese GP", "POR", "Algarve International Circuit", "Portimão", "18–20 Jun", 0, "2027-06-20T14:00Z"],
 [10, "British GP", "GBR", "Silverstone", "Silverstone", "2–4 Jul", 1, "2027-07-04T14:00Z"],
 [11, "Austrian GP", "AUT", "Red Bull Ring", "Spielberg", "9–11 Jul", 0, "2027-07-11T13:00Z"],
 [12, "Belgian GP", "BEL", "Spa-Francorchamps", "Spa", "23–25 Jul", 0, "2027-07-25T13:00Z"],
 [13, "Hungarian GP", "HUN", "Hungaroring", "Budapest", "30 Jul–1 Aug", 0, "2027-08-01T13:00Z"],
 [14, "Italian GP", "ITA", "Monza", "Monza", "3–5 Sep", 1, "2027-09-05T13:00Z"],
 [15, "Spanish GP", "ESP", "Madring", "Madrid", "10–12 Sep", 0, "2027-09-12T13:00Z"],
 [16, "Azerbaijan GP", "AZE", "Baku City Circuit", "Baku", "24–26 Sep", 0, "2027-09-26T11:00Z"],
 [17, "Turkish GP", "TUR", "Istanbul Park", "Istanbul", "1–3 Oct", 0, "2027-10-03T12:00Z"],
 [18, "Singapore GP", "SGP", "Marina Bay Street Circuit", "Singapore", "8–10 Oct", 0, "2027-10-10T12:00Z"],
 [19, "United States GP", "USA", "Circuit of the Americas", "Austin", "22–24 Oct", 0, "2027-10-24T20:00Z"],
 [20, "Mexico City GP", "MEX", "Autódromo Hermanos Rodríguez", "Mexico City", "29–31 Oct", 0, "2027-10-31T20:00Z"],
 [21, "São Paulo GP", "BRA", "Interlagos", "São Paulo", "5–7 Nov", 1, "2027-11-07T17:00Z"],
 [22, "Las Vegas GP", "LVG", "Las Vegas Strip Circuit", "Las Vegas", "18–20 Nov", 0, "2027-11-21T04:00Z"],
 [23, "Qatar GP", "QAT", "Lusail International Circuit", "Lusail", "3–5 Dec", 1, "2027-12-05T16:00Z"],
 [24, "Abu Dhabi GP", "ABU", "Yas Marina Circuit", "Abu Dhabi", "10–12 Dec", 1, "2027-12-12T13:00Z"]
];
// our circuit page for each round
const TRACK={"1": "bahrain", "2": "jeddah", "3": "albert-park", "4": "suzuka", "5": "shanghai", "6": "miami", "7": "montreal", "8": "monaco", "9": "portimao", "10": "silverstone", "11": "red-bull-ring", "12": "spa", "13": "hungaroring", "14": "monza", "15": "madring", "16": "baku", "17": "istanbul", "18": "marina-bay", "19": "cota", "20": "mexico-city", "21": "interlagos", "22": "las-vegas", "23": "lusail", "24": "yas-marina"};
// sprint winners: round -> [driver, team, place]
const SPRINT_WIN={};
// {round:[winner, team, race time, fastest lap (s), fastest lap by]}
const RACE_RESULTS={};
// replays known when the page was built, until data/index.json has loaded: round -> sprint (s) and race (r) session
const REPLAY={};
const LONG_NAMES={};
const COMPLETED=0, TOTAL=24;
// Weekend sessions, written by scripts/update_schedule.py
const SESSIONS=[
 {rd:1,k:"FP1",n:"Practice 1",t:"2027-03-12T11:30Z",m:60},
 {rd:1,k:"SQ",n:"Sprint Qualifying",t:"2027-03-12T15:30Z",m:45},
 {rd:1,k:"SPR",n:"Sprint",t:"2027-03-13T12:00Z",m:60},
 {rd:1,k:"Q",n:"Qualifying",t:"2027-03-13T16:00Z",m:60},
 {rd:1,k:"GP",n:"Grand Prix",t:"2027-03-14T15:00Z",m:120},
 {rd:2,k:"FP1",n:"Practice 1",t:"2027-03-19T13:30Z",m:60},
 {rd:2,k:"FP2",n:"Practice 2",t:"2027-03-19T17:00Z",m:60},
 {rd:2,k:"FP3",n:"Practice 3",t:"2027-03-20T13:30Z",m:60},
 {rd:2,k:"Q",n:"Qualifying",t:"2027-03-20T17:00Z",m:60},
 {rd:2,k:"GP",n:"Grand Prix",t:"2027-03-21T18:00Z",m:120},
 {rd:3,k:"FP1",n:"Practice 1",t:"2027-04-02T01:30Z",m:60},
 {rd:3,k:"SQ",n:"Sprint Qualifying",t:"2027-04-02T05:30Z",m:45},
 {rd:3,k:"SPR",n:"Sprint",t:"2027-04-03T01:00Z",m:60},
 {rd:3,k:"Q",n:"Qualifying",t:"2027-04-03T05:00Z",m:60},
 {rd:3,k:"GP",n:"Grand Prix",t:"2027-04-04T05:00Z",m:120},
 {rd:4,k:"FP1",n:"Practice 1",t:"2027-04-09T02:30Z",m:60},
 {rd:4,k:"SQ",n:"Sprint Qualifying",t:"2027-04-09T06:30Z",m:45},
 {rd:4,k:"SPR",n:"Sprint",t:"2027-04-10T02:00Z",m:60},
 {rd:4,k:"Q",n:"Qualifying",t:"2027-04-10T06:00Z",m:60},
 {rd:4,k:"GP",n:"Grand Prix",t:"2027-04-11T06:00Z",m:120},
 {rd:5,k:"FP1",n:"Practice 1",t:"2027-04-16T05:30Z",m:60},
 {rd:5,k:"FP2",n:"Practice 2",t:"2027-04-16T09:00Z",m:60},
 {rd:5,k:"FP3",n:"Practice 3",t:"2027-04-17T04:30Z",m:60},
 {rd:5,k:"Q",n:"Qualifying",t:"2027-04-17T08:00Z",m:60},
 {rd:5,k:"GP",n:"Grand Prix",t:"2027-04-18T07:00Z",m:120},
 {rd:6,k:"FP1",n:"Practice 1",t:"2027-04-30T17:30Z",m:60},
 {rd:6,k:"FP2",n:"Practice 2",t:"2027-04-30T21:00Z",m:60},
 {rd:6,k:"FP3",n:"Practice 3",t:"2027-05-01T16:30Z",m:60},
 {rd:6,k:"Q",n:"Qualifying",t:"2027-05-01T20:00Z",m:60},
 {rd:6,k:"GP",n:"Grand Prix",t:"2027-05-02T20:00Z",m:120},
 {rd:7,k:"FP1",n:"Practice 1",t:"2027-05-21T16:30Z",m:60},
 {rd:7,k:"SQ",n:"Sprint Qualifying",t:"2027-05-21T20:30Z",m:45},
 {rd:7,k:"SPR",n:"Sprint",t:"2027-05-22T16:00Z",m:60},
 {rd:7,k:"Q",n:"Qualifying",t:"2027-05-22T20:00Z",m:60},
 {rd:7,k:"GP",n:"Grand Prix",t:"2027-05-23T19:00Z",m:120},
 {rd:8,k:"FP1",n:"Practice 1",t:"2027-06-04T10:30Z",m:60},
 {rd:8,k:"SQ",n:"Sprint Qualifying",t:"2027-06-04T14:30Z",m:45},
 {rd:8,k:"SPR",n:"Sprint",t:"2027-06-05T10:00Z",m:60},
 {rd:8,k:"Q",n:"Qualifying",t:"2027-06-05T14:00Z",m:60},
 {rd:8,k:"GP",n:"Grand Prix",t:"2027-06-06T13:00Z",m:120},
 {rd:9,k:"FP1",n:"Practice 1",t:"2027-06-18T12:30Z",m:60},
 {rd:9,k:"FP2",n:"Practice 2",t:"2027-06-18T16:00Z",m:60},
 {rd:9,k:"FP3",n:"Practice 3",t:"2027-06-19T11:30Z",m:60},
 {rd:9,k:"Q",n:"Qualifying",t:"2027-06-19T15:00Z",m:60},
 {rd:9,k:"GP",n:"Grand Prix",t:"2027-06-20T14:00Z",m:120},
 {rd:10,k:"FP1",n:"Practice 1",t:"2027-07-02T11:30Z",m:60},
 {rd:10,k:"SQ",n:"Sprint Qualifying",t:"2027-07-02T15:30Z",m:45},
 {rd:10,k:"SPR",n:"Sprint",t:"2027-07-03T11:00Z",m:60},
 {rd:10,k:"Q",n:"Qualifying",t:"2027-07-03T15:00Z",m:60},
 {rd:10,k:"GP",n:"Grand Prix",t:"2027-07-04T14:00Z",m:120},
 {rd:11,k:"FP1",n:"Practice 1",t:"2027-07-09T11:30Z",m:60},
 {rd:11,k:"FP2",n:"Practice 2",t:"2027-07-09T15:00Z",m:60},
 {rd:11,k:"FP3",n:"Practice 3",t:"2027-07-10T10:30Z",m:60},
 {rd:11,k:"Q",n:"Qualifying",t:"2027-07-10T14:00Z",m:60},
 {rd:11,k:"GP",n:"Grand Prix",t:"2027-07-11T13:00Z",m:120},
 {rd:12,k:"FP1",n:"Practice 1",t:"2027-07-23T11:30Z",m:60},
 {rd:12,k:"FP2",n:"Practice 2",t:"2027-07-23T15:00Z",m:60},
 {rd:12,k:"FP3",n:"Practice 3",t:"2027-07-24T10:30Z",m:60},
 {rd:12,k:"Q",n:"Qualifying",t:"2027-07-24T14:00Z",m:60},
 {rd:12,k:"GP",n:"Grand Prix",t:"2027-07-25T13:00Z",m:120},
 {rd:13,k:"FP1",n:"Practice 1",t:"2027-07-30T11:30Z",m:60},
 {rd:13,k:"FP2",n:"Practice 2",t:"2027-07-30T15:00Z",m:60},
 {rd:13,k:"FP3",n:"Practice 3",t:"2027-07-31T10:30Z",m:60},
 {rd:13,k:"Q",n:"Qualifying",t:"2027-07-31T14:00Z",m:60},
 {rd:13,k:"GP",n:"Grand Prix",t:"2027-08-01T13:00Z",m:120},
 {rd:14,k:"FP1",n:"Practice 1",t:"2027-09-03T10:30Z",m:60},
 {rd:14,k:"SQ",n:"Sprint Qualifying",t:"2027-09-03T14:30Z",m:45},
 {rd:14,k:"SPR",n:"Sprint",t:"2027-09-04T10:00Z",m:60},
 {rd:14,k:"Q",n:"Qualifying",t:"2027-09-04T14:00Z",m:60},
 {rd:14,k:"GP",n:"Grand Prix",t:"2027-09-05T13:00Z",m:120},
 {rd:15,k:"FP1",n:"Practice 1",t:"2027-09-10T11:30Z",m:60},
 {rd:15,k:"FP2",n:"Practice 2",t:"2027-09-10T15:00Z",m:60},
 {rd:15,k:"FP3",n:"Practice 3",t:"2027-09-11T10:30Z",m:60},
 {rd:15,k:"Q",n:"Qualifying",t:"2027-09-11T14:00Z",m:60},
 {rd:15,k:"GP",n:"Grand Prix",t:"2027-09-12T13:00Z",m:120},
 {rd:16,k:"FP1",n:"Practice 1",t:"2027-09-24T08:30Z",m:60},
 {rd:16,k:"FP2",n:"Practice 2",t:"2027-09-24T12:00Z",m:60},
 {rd:16,k:"FP3",n:"Practice 3",t:"2027-09-25T08:30Z",m:60},
 {rd:16,k:"Q",n:"Qualifying",t:"2027-09-25T12:00Z",m:60},
 {rd:16,k:"GP",n:"Grand Prix",t:"2027-09-26T11:00Z",m:120},
 {rd:17,k:"FP1",n:"Practice 1",t:"2027-10-01T10:30Z",m:60},
 {rd:17,k:"FP2",n:"Practice 2",t:"2027-10-01T14:00Z",m:60},
 {rd:17,k:"FP3",n:"Practice 3",t:"2027-10-02T09:30Z",m:60},
 {rd:17,k:"Q",n:"Qualifying",t:"2027-10-02T13:00Z",m:60},
 {rd:17,k:"GP",n:"Grand Prix",t:"2027-10-03T12:00Z",m:120},
 {rd:18,k:"FP1",n:"Practice 1",t:"2027-10-08T09:30Z",m:60},
 {rd:18,k:"FP2",n:"Practice 2",t:"2027-10-08T13:00Z",m:60},
 {rd:18,k:"FP3",n:"Practice 3",t:"2027-10-09T09:30Z",m:60},
 {rd:18,k:"Q",n:"Qualifying",t:"2027-10-09T13:00Z",m:60},
 {rd:18,k:"GP",n:"Grand Prix",t:"2027-10-10T12:00Z",m:120},
 {rd:19,k:"FP1",n:"Practice 1",t:"2027-10-22T17:30Z",m:60},
 {rd:19,k:"FP2",n:"Practice 2",t:"2027-10-22T21:00Z",m:60},
 {rd:19,k:"FP3",n:"Practice 3",t:"2027-10-23T17:30Z",m:60},
 {rd:19,k:"Q",n:"Qualifying",t:"2027-10-23T21:00Z",m:60},
 {rd:19,k:"GP",n:"Grand Prix",t:"2027-10-24T20:00Z",m:120},
 {rd:20,k:"FP1",n:"Practice 1",t:"2027-10-29T17:30Z",m:60},
 {rd:20,k:"FP2",n:"Practice 2",t:"2027-10-29T21:00Z",m:60},
 {rd:20,k:"FP3",n:"Practice 3",t:"2027-10-30T17:30Z",m:60},
 {rd:20,k:"Q",n:"Qualifying",t:"2027-10-30T21:00Z",m:60},
 {rd:20,k:"GP",n:"Grand Prix",t:"2027-10-31T20:00Z",m:120},
 {rd:21,k:"FP1",n:"Practice 1",t:"2027-11-05T14:30Z",m:60},
 {rd:21,k:"SQ",n:"Sprint Qualifying",t:"2027-11-05T18:30Z",m:45},
 {rd:21,k:"SPR",n:"Sprint",t:"2027-11-06T14:00Z",m:60},
 {rd:21,k:"Q",n:"Qualifying",t:"2027-11-06T18:00Z",m:60},
 {rd:21,k:"GP",n:"Grand Prix",t:"2027-11-07T17:00Z",m:120},
 {rd:22,k:"FP1",n:"Practice 1",t:"2027-11-19T00:30Z",m:60},
 {rd:22,k:"FP2",n:"Practice 2",t:"2027-11-19T04:00Z",m:60},
 {rd:22,k:"FP3",n:"Practice 3",t:"2027-11-20T00:30Z",m:60},
 {rd:22,k:"Q",n:"Qualifying",t:"2027-11-20T04:00Z",m:60},
 {rd:22,k:"GP",n:"Grand Prix",t:"2027-11-21T04:00Z",m:120},
 {rd:23,k:"FP1",n:"Practice 1",t:"2027-12-03T13:30Z",m:60},
 {rd:23,k:"SQ",n:"Sprint Qualifying",t:"2027-12-03T17:30Z",m:45},
 {rd:23,k:"SPR",n:"Sprint",t:"2027-12-04T14:00Z",m:60},
 {rd:23,k:"Q",n:"Qualifying",t:"2027-12-04T18:00Z",m:60},
 {rd:23,k:"GP",n:"Grand Prix",t:"2027-12-05T16:00Z",m:120},
 {rd:24,k:"FP1",n:"Practice 1",t:"2027-12-10T09:30Z",m:60},
 {rd:24,k:"SQ",n:"Sprint Qualifying",t:"2027-12-10T13:30Z",m:45},
 {rd:24,k:"SPR",n:"Sprint",t:"2027-12-11T10:00Z",m:60},
 {rd:24,k:"Q",n:"Qualifying",t:"2027-12-11T14:00Z",m:60},
 {rd:24,k:"GP",n:"Grand Prix",t:"2027-12-12T13:00Z",m:120}
];
return {YEAR,DRIVERS,CONSTRUCTORS,PER_RACE,RACES,TRACK,SPRINT_WIN,RACE_RESULTS,REPLAY,LONG_NAMES,COMPLETED,TOTAL,SESSIONS}})());
/* The season on show: last season until the first Grand Prix of the new one has a result, then the new one.
   The next-race card and the Schedule always use LIVE. */
const NOW=LIVE.COMPLETED?LIVE:PREV,YEAR_NOW=NOW.YEAR;
const {DRIVERS,CONSTRUCTORS,PER_RACE,RACES,SPRINT_WIN,LONG_NAMES,COMPLETED,TOTAL,wins,byCode}=NOW;
// sessions with replays, per round and season: from data/index.json once loaded, else the built-in list
let SESSIONS_BY_RD=null;
function sessionsFor(rd,S=NOW){
  if(SESSIONS_BY_RD)return(SESSIONS_BY_RD[S.YEAR]||{})[rd]||[];
  const r=S.REPLAY[rd]||{};return [r.s&&{sk:r.s,type:"Sprint"},r.r&&{sk:r.r,type:"Race"}].filter(Boolean);
}
// World Drivers' Champions, 1950 onwards: [year, driver, flag code, team]
const CHAMPIONS=[[1950, "Nino Farina", "it", "Alfa Romeo"], [1951, "Juan Manuel Fangio", "ar", "Alfa Romeo"], [1952, "Alberto Ascari", "it", "Ferrari"], [1953, "Alberto Ascari", "it", "Ferrari"], [1954, "Juan Manuel Fangio", "ar", "Maserati / Mercedes"], [1955, "Juan Manuel Fangio", "ar", "Mercedes"], [1956, "Juan Manuel Fangio", "ar", "Ferrari"], [1957, "Juan Manuel Fangio", "ar", "Maserati"], [1958, "Mike Hawthorn", "gb", "Ferrari"], [1959, "Jack Brabham", "au", "Cooper"], [1960, "Jack Brabham", "au", "Cooper"], [1961, "Phil Hill", "us", "Ferrari"], [1962, "Graham Hill", "gb", "BRM"], [1963, "Jim Clark", "gb", "Lotus"], [1964, "John Surtees", "gb", "Ferrari"], [1965, "Jim Clark", "gb", "Lotus"], [1966, "Jack Brabham", "au", "Brabham"], [1967, "Denny Hulme", "nz", "Brabham"], [1968, "Graham Hill", "gb", "Lotus"], [1969, "Jackie Stewart", "gb", "Matra"], [1970, "Jochen Rindt", "at", "Lotus"], [1971, "Jackie Stewart", "gb", "Tyrrell"], [1972, "Emerson Fittipaldi", "br", "Lotus"], [1973, "Jackie Stewart", "gb", "Tyrrell"], [1974, "Emerson Fittipaldi", "br", "McLaren"], [1975, "Niki Lauda", "at", "Ferrari"], [1976, "James Hunt", "gb", "McLaren"], [1977, "Niki Lauda", "at", "Ferrari"], [1978, "Mario Andretti", "us", "Lotus"], [1979, "Jody Scheckter", "za", "Ferrari"], [1980, "Alan Jones", "au", "Williams"], [1981, "Nelson Piquet", "br", "Brabham"], [1982, "Keke Rosberg", "fi", "Williams"], [1983, "Nelson Piquet", "br", "Brabham"], [1984, "Niki Lauda", "at", "McLaren"], [1985, "Alain Prost", "fr", "McLaren"], [1986, "Alain Prost", "fr", "McLaren"], [1987, "Nelson Piquet", "br", "Williams"], [1988, "Ayrton Senna", "br", "McLaren"], [1989, "Alain Prost", "fr", "McLaren"], [1990, "Ayrton Senna", "br", "McLaren"], [1991, "Ayrton Senna", "br", "McLaren"], [1992, "Nigel Mansell", "gb", "Williams"], [1993, "Alain Prost", "fr", "Williams"], [1994, "Michael Schumacher", "de", "Benetton"], [1995, "Michael Schumacher", "de", "Benetton"], [1996, "Damon Hill", "gb", "Williams"], [1997, "Jacques Villeneuve", "ca", "Williams"], [1998, "Mika Häkkinen", "fi", "McLaren"], [1999, "Mika Häkkinen", "fi", "McLaren"], [2000, "Michael Schumacher", "de", "Ferrari"], [2001, "Michael Schumacher", "de", "Ferrari"], [2002, "Michael Schumacher", "de", "Ferrari"], [2003, "Michael Schumacher", "de", "Ferrari"], [2004, "Michael Schumacher", "de", "Ferrari"], [2005, "Fernando Alonso", "es", "Renault"], [2006, "Fernando Alonso", "es", "Renault"], [2007, "Kimi Räikkönen", "fi", "Ferrari"], [2008, "Lewis Hamilton", "gb", "McLaren"], [2009, "Jenson Button", "gb", "Brawn"], [2010, "Sebastian Vettel", "de", "Red Bull"], [2011, "Sebastian Vettel", "de", "Red Bull"], [2012, "Sebastian Vettel", "de", "Red Bull"], [2013, "Sebastian Vettel", "de", "Red Bull"], [2014, "Lewis Hamilton", "gb", "Mercedes"], [2015, "Lewis Hamilton", "gb", "Mercedes"], [2016, "Nico Rosberg", "de", "Mercedes"], [2017, "Lewis Hamilton", "gb", "Mercedes"], [2018, "Lewis Hamilton", "gb", "Mercedes"], [2019, "Lewis Hamilton", "gb", "Mercedes"], [2020, "Lewis Hamilton", "gb", "Mercedes"], [2021, "Max Verstappen", "nl", "Red Bull"], [2022, "Max Verstappen", "nl", "Red Bull"], [2023, "Max Verstappen", "nl", "Red Bull"], [2024, "Max Verstappen", "nl", "Red Bull"], [2025, "Lando Norris", "gb", "McLaren"], [2026, "Kimi Antonelli", "it", "Mercedes"]];

const POINTS=[25,18,15,12,10,8,6,4,2,1];
const tc=t=>(TEAMS[t]||{c:"#888"}).c;
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Only the section on screen stays in the page; the others (and the home hero) wait in PARK, so every address shows,
   and gives search engines, just its own content. The copies in app/*.html leave the other sections out altogether:
   they arrive in PW_PANELS (see app_assets in scripts/build_pages.py). Lookups search the page first, then PARK. */
const PARK=document.createElement("div");
(function(){
  const P=window.PW_PANELS||{},q=document.querySelector.bind(document),qa=document.querySelectorAll.bind(document),id=document.getElementById.bind(document);
  const has=k=>k==="hero"?q("main > .hero"):id(k);
  PARK.innerHTML=Object.keys(P).filter(k=>!has(k)).map(k=>P[k]).join("");
  document.querySelector=s=>q(s)||PARK.querySelector(s);
  document.getElementById=k=>id(k)||PARK.querySelector("#"+CSS.escape(k));
  document.querySelectorAll=s=>{const a=qa(s),b=PARK.querySelectorAll(s);return b.length?[...a,...b]:a};
})();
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
    it:v3("#009246","#fff","#CE2B37"), ru:h3("#fff","#0039A6","#D52B1E"), fr:v3("#0055A4","#fff","#EF4135"), be:v3("#1a1a1a","#FDDA24","#EF3340"),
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
  const live=LIVE.SESSIONS.find(s=>now>=s.start&&now<s.end);
  const next=LIVE.SESSIONS.find(s=>now<s.start);
  return {live,next};
}
function nextRound(now){
  // the round whose race hasn't finished yet
  return LIVE.RACES.find(r=>r.rd>LIVE.COMPLETED && now < new Date(r.race.getTime()+2*3600e3)) || null;
}
// the winter: nothing raced yet this season and the first session is still more than nine days away
const WINTER_DAYS=9;
function winter(now){const s=LIVE.SESSIONS[0];return !LIVE.COMPLETED&&!!s&&s.start-now>WINTER_DAYS*864e5}
// after a race the card keeps that weekend (results and highlights) for two more days, so fans in every
// time zone can catch up, with the next race in a short note below. It gives way early if a session
// of the next weekend is live or about to start.
const RECAP_HOURS=48;
function recapRound(now){
  const after=r=>r.race.getTime()+2*3600e3;
  const r=[...LIVE.RACES].reverse().find(r=>r.race&&now>=after(r));
  if(!r||now>=after(r)+RECAP_HOURS*3600e3)return null;
  const st=currentState(now);
  if(st.live||(st.next&&st.next.start-now<12*3600e3))return null;
  return r;
}
const gpLong=(r,S=NOW)=>S.LONG_NAMES[r.rd]||r.name.replace(/ GP$/," Grand Prix");
function cdShort(ms){
  ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);
  return d?`${d}d ${h}h ${String(m).padStart(2,"0")}m`:`${h}h ${String(m).padStart(2,"0")}m`;
}
/* ---------- Off-season hero: when the season is over, the next-race card becomes a hub for the break:
   countdown to next year's testing and opener, highlights of the last races, the latest news, the reaction test
   and next year's whole calendar (data/season-<next year>.json). ---------- */
/* the home page carries next season's rounds and the latest highlights inside it (#homeSeed), so the card is complete at first paint */
const SEED=(()=>{try{return JSON.parse($("#homeSeed").textContent)}catch(e){return{}}})();
const OFF={season:SEED.season||null,news:null,asked:false};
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
  const news=OFF.news===null?'<p>Loading the latest stories…</p>':OFF.news.length?OFF.news.slice(0,3).map(s=>`<a href="/news?s=${encodeURIComponent(s.id)}">${esc(s.h)}<small>${esc(s.src.map(x=>x.n).slice(0,2).join(" · "))} · ${nwAgo(s.t)}</small></a>`).join(""):'<p>Transfers, rumours and team news from 14 outlets, one card per story.</p>';
  const tiles=`<div class="off-tiles">
    <div class="off-t" style="--a:#FF0033"><span class="k">Missed a race?</span><h4>Watch the highlights</h4>${hl?`<div class="off-hl">${hl}</div>`:"<p>Official highlights from every Grand Prix weekend.</p>"}<a class="more" href="/replay#rpCal">Every ${YEAR_NOW} weekend's highlights</a></div>
    <div class="off-t"><span class="k">What's new</span><h4>The latest F1 news</h4><div class="off-news">${news}</div><a class="more" href="/news">All F1 news</a></div>
    <div class="off-t" style="--a:var(--amber)"><span class="k">Off-season challenge</span><h4>Faster than Bottas?</h4><div class="off-rx"><b>0.201s</b><span>the time to beat</span></div><p>Five red lights, then go. See how your reactions compare with an F1 driver's.</p><a class="off-btn" href="/f1-reaction-test/">Take the reaction test</a></div>
  </div>`;
  const fa=i=>`/assets/h2h/drivers/${DRIVERS[i].code.toLowerCase()}-${i===1?"l":"r"}-s.webp`;
  const go=`<div class="off-go">
    <a href="/head-to-head"><small>Settle it</small><b>Head to head</b><p>Compare any two drivers</p><span class="duo" aria-hidden="true"><img src="${fa(1)}" alt="" width="120" height="120"><img src="${fa(3)}" alt="" width="120" height="120"></span></a>
    <a href="/watch-f1-in-india/"><small>Watching from India?</small><b>Where to watch</b><p>Every race time in IST</p><svg class="tv" viewBox="0 0 112 84" aria-hidden="true"><rect x="2" y="2" width="108" height="66" rx="7" fill="#0d1018" stroke="currentColor" stroke-width="3"/><path d="M40 80h32M56 68v12" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><rect x="8" y="26" width="96" height="26" fill="#343944"/><path d="M8 39h96" stroke="#fff" stroke-width="2" stroke-dasharray="9 8" opacity=".7"/><svg x="30" y="25" width="54" height="28" viewBox="-114 -58 230 116" class="car"><g transform="rotate(90)"><rect x="-34" y="-70" width="68" height="150" rx="20" fill="#0b0d12"/><path d="M-10 -62L-42 -54M-14 58L-40 64" stroke="#3a3f4a" stroke-width="4"/><rect x="-57" y="-74" width="22" height="40" rx="6" fill="#15171c"/><rect x="-53" y="-70" width="3" height="32" fill="#4a4f5a"/><rect x="-59" y="42" width="28" height="46" rx="7" fill="#15171c"/><rect x="-54" y="46" width="3" height="38" fill="#4a4f5a"/><path d="M10 -62L42 -54M14 58L40 64" stroke="#3a3f4a" stroke-width="4"/><rect x="35" y="-74" width="22" height="40" rx="6" fill="#15171c"/><rect x="39" y="-70" width="3" height="32" fill="#4a4f5a"/><rect x="31" y="42" width="28" height="46" rx="7" fill="#15171c"/><rect x="36" y="46" width="3" height="38" fill="#4a4f5a"/><rect x="-50" y="-108" width="100" height="15" rx="5" fill="currentColor"/><rect x="-50" y="-108" width="100" height="8" fill="#000" opacity=".3"/><path d="M-7-106H7L15-40Q38-26 36 10L22 72 12 96H-12L-22 72-36 10Q-38-26-15-40Z" fill="currentColor"/><path d="M-3-104H3L6-34H-6Z" fill="#fff" opacity=".4"/><path d="M-5 22H5L3 92H-3Z" fill="#000" opacity=".35"/><ellipse cy="-10" rx="12" ry="22" fill="#0a0b0f"/><path d="M-13-16A14 14 0 0 1 13-16" fill="none" stroke="#3a3f4a" stroke-width="4"/><circle cy="-4" r="8.5" fill="#FFE14A"/><rect x="-42" y="92" width="84" height="17" rx="4" fill="currentColor"/><rect x="-42" y="100" width="84" height="9" fill="#000" opacity=".3"/></g></svg></svg></a>
  </div>`;
  const count=first?`<div class="off-count">
    ${T?`<div class="off-c"><b>${offDays(T.from)}</b><div><span>days to testing</span><small>${offDate(T.from,T.to)} · ${esc(T.place.split(",").pop().trim())}</small></div></div>`:""}
    <div class="off-c go"><b>${offDays(first.race)}</b><div><span>days to lights out</span><small>${esc(first.gp)} · ${first.sessions?`${fmtDate.format(new Date(first.sessions[first.sessions.length-1].t))}, ${fmtTime.format(new Date(first.sessions[first.sessions.length-1].t))}`:offDate(first.race,first.race)}</small></div></div></div>`:"";
  const ex=$("#offExplore");
  if(ex&&!ex.dataset.on){ex.dataset.on=1;
    const T=[["/learn","#E10600","Learn F1","Fall in love with F1","Follow one red car through a race weekend. Nine short episodes, no homework."],
      ["/tracks","#00D7B6","F1 Circuits","30 circuits, drawn live","Every track on one wall. Open one to fly around it in 3D."],
      ["/learn-f1/data-journey/","#4781D7","New · 3D","The journey of data","Follow one lap of telemetry from the car to the factory."],
      ["/race-centre","#F47600","Race centre",`Replay any ${YEAR_NOW} race`,"Lap by lap, with the timing tower, tyres and team radio."],
      ["/travel","#D4B26A","Race travel",`Plan a ${YEAR_NOW+1} race trip`,"Set a budget and see which of the 24 races you can get to."],
      ["/replay","#9B7BFF",`Season recap ${YEAR_NOW}`,"How it finished, race by race","The champions, the title fight animated, then every round's winner and highlights."]];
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
        <div class="off-cal-foot"><a href="/schedule">Full ${ny} schedule</a><a href="/f1-${ny}-grid/">${ny} grid</a><a href="/subscribe/">📅 Add ${ny} to your calendar</a></div></div>
      <div class="off-months">${months.map(g=>`<div class="off-mo"><div class="off-mh">${esc(mName(g.m))}</div>${g.list.map(tile).join("")}</div>`).join("")}</div>`;
    cw.hidden=false;
  }
  box.innerHTML=count+tiles+go;
}

function renderUpNext(now){
  const box=$("#nxUp");if(!box)return;
  const rc=recapRound(now);box.hidden=!rc;if(!rc)return;
  const nr=nextRound(now)&&nextRound(now).rd!==rc.rd?nextRound(now):LIVE.RACES.find(r=>r.rd>rc.rd);
  if(!nr){box.innerHTML=`<span class="label">Season complete</span><span>That was the final race of ${LIVE.YEAR}. See you next season.</span>`;return}
  const first=LIVE.SESSIONS.filter(s=>s.rd===nr.rd).sort((a,b)=>a.start-b.start)[0];
  const t=first||{n:"Grand Prix",start:nr.race};
  box.innerHTML=`<span class="label">Up next</span><span>Round ${nr.rd} · <b>${esc(gpLong(nr,LIVE))}</b> · ${esc(t.n)} in <span class="mono">${cdShort(t.start-now)}</span> · ${fmtDay.format(t.start)}, ${fmtTime.format(t.start)}</span><a href="/schedule">Full schedule</a>`;
}
function renderSessions(now){
  const {TOTAL,DRIVERS}=LIVE,hl=rd=>hlFor(rd,LIVE.YEAR);
  const rc=recapRound(now);
  const rd=rc||nextRound(now);
  $("#nextCard").classList.toggle("is-recap",!!rc);
  if(!rd||winter(now)){$("#sessions").innerHTML="";offRender();return}
  if($("#offSeason")){$("#nextCard").classList.remove("is-off");$("#offSeason").hidden=true;$("#offCal").hidden=true;$("#offExplore").hidden=true}
  $("#nxRound").textContent=`Round ${rd.rd} of ${TOTAL} · ${rc?"Weekend recap":"Next up"}`;
  const win=$("#nxWin"),wd=rc&&rd.win&&DRIVERS.find(z=>z.code===rd.win);
  win.hidden=!wd;
  if(wd){win.style.setProperty("--win",tc(wd.team));win.innerHTML=`<span class="tr" aria-hidden="true">🏆</span><span>Winner <b>${esc(wd.first)} ${esc(wd.last)}</b></span><small>${esc(rd.winTeam||wd.team)}${rd.time?" · "+esc(rd.time):""}</small>`}
  $("#nxName").textContent=gpLong(rd,LIVE);
  $("#nxCircuit").textContent=`${rd.circuit} · ${rd.place}`;
  const list=LIVE.SESSIONS.filter(s=>s.rd===rd.rd);
  const st=currentState(now);
  const box=$("#sessions");box.innerHTML="";
  const have=sessionsFor(rd.rd,LIVE);
  box.classList.toggle("with-hl",list.some(s=>hl(rd.rd)[s.k==="GP"?"Race":s.n]));
  list.forEach(s=>{
    const done=now>=s.end, live=now>=s.start&&now<s.end, isNext=st.next===s&&!st.live;
    const res=done&&have.find(x=>x.type===(s.k==="GP"?"Race":s.n));
    const hk=s.k==="GP"?"Race":s.n,hv=hl(rd.rd)[hk];
    const row=el("div",{className:"sess"+(done?" is-done":"")+(isNext||live?" is-next":"")+(res?" has-res":"")+(hv?" has-hl":"")});
    if(res){row.dataset.sess=res.sk;row.tabIndex=0;row.setAttribute("role","button");row.setAttribute("aria-label",`${s.n}: show results`)}
    row.innerHTML=`<span class="k">${s.k}</span><span>${s.n}</span><span class="when mono">${fmtDay.format(s.start)} · ${fmtTime.format(s.start)}</span>`+
      `${hv?hlLink(rd.rd,hk,"hl-chip","Highlights",hl(rd.rd)):""}<span class="chip ${live?"live":res?"res":done?"done":isNext?"nextup":""}"${done&&!res?' title="Results appear about 30 to 45 minutes after the session ends"':""}>${live?"Live":res?"Results":done?"Results soon":isNext?"Next":"Upcoming"}</span>`;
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
  const sess=st.live||st.next;const rd=LIVE.RACES.find(r=>r.rd===sess.rd);
  $("#cdFor").innerHTML=st.live?`<strong>${sess.n}</strong> is live now · time left in the session`:`Until <strong>${sess.n}</strong> · ${esc(rd.name)} · ${fmtDay.format(sess.start)}, ${fmtTime.format(sess.start)}`;
  if(!tickCountdown.min||tickCountdown.min!==now.getMinutes()){tickCountdown.min=now.getMinutes();renderSessions(now);const nr=nextRound(now);if(!$("#p-replay").hidden&&(nr&&nr.rd)!==calRd){calRd=nr&&nr.rd;renderCalendar(false)}}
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

/* share or save the champion card: a moving Story (mp4) and a picture (jpg), both made in advance in assets/share.
   The files are fetched when the window opens, so the phone's share sheet can open the moment Share is tapped. */
(function(){
  let d=null,mode="mp4",key="",F={};
  const path=x=>`/assets/share/${key}${x}`,name=()=>`${DRIVERS[0].first} ${DRIVERS[0].last}`,link=()=>location.origin+"/replay",text=()=>`${name()}, ${YEAR_NOW} F1 World Champion 🏆`;
  const say=t=>{const e=d.querySelector(".cs-say");e.textContent=t};
  const canFile=()=>F[mode]&&navigator.canShare&&navigator.canShare({files:[F[mode]]});
  function show(m){mode=m;
    d.querySelectorAll("[data-m]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===m));
    d.querySelector(".cs-pic").dataset.m=m;const v=d.querySelector("video");if(m==="mp4"&&!reduce)v.play().catch(()=>{});else v.pause();
    const a=d.querySelector(".cs-dl");a.href=path("."+m);a.download=`${key}.${m}`;a.textContent=m==="mp4"?"Download video":"Download picture";
    d.querySelector(".cs-tip").textContent=m==="mp4"?"Story size, 9 seconds, with sound. Made for Instagram Stories, WhatsApp Status and Shorts.":"Post size. Made for Instagram posts, WhatsApp and X.";say("");ready()}
  function ready(){const b=d.querySelector(".cs-go");b.disabled=!F[mode]&&F[mode]!==0;b.textContent=b.disabled?"Getting it ready…":canFile()?(mode==="mp4"?"Share video":"Share picture"):"Share link"}
  function get(m,type){if(F[m])return;fetch(path("."+m)).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{F[m]=new File([b],`${key}.${m}`,{type});if(m==="mp4"){const v=d.querySelector("video");v.src=URL.createObjectURL(b);if(mode===m&&!reduce&&d.open)v.play().catch(()=>{})}}).catch(()=>{F[m]=0}).then(ready)}
  function build(){
    d=el("dialog",{className:"cs","aria-labelledby":"csT"},`<div class="cs-in"><div class="cs-pic" data-m="mp4"><video poster="${path("-poster.webp")}" muted loop playsinline${reduce?" controls":""} aria-label="${esc(name())} lifting the trophy, moving"></video><img src="${path(".jpg")}" alt="${esc(name())} with the trophy" width="1080" height="1350"></div>
      <div class="cs-tx"><h2 id="csT">Share the champion</h2><div class="seg" role="group" aria-label="Format"><button type="button" data-m="mp4">Video</button><button type="button" data-m="jpg">Picture</button></div><p class="cs-tip"></p>
      <button type="button" class="cs-go"></button><a class="cs-dl" href="#">Download</a><button type="button" class="cs-cp">Copy link</button><p class="cs-say" role="status"></p></div><button type="button" class="cs-x" aria-label="Close">×</button></div>`);
    document.body.append(d);
    d.addEventListener("click",async e=>{
      if(e.target===d||e.target.closest(".cs-x"))return d.close();
      const m=e.target.closest("[data-m]");if(m&&m.tagName==="BUTTON")return show(m.dataset.m);
      if(e.target.closest(".cs-dl")){pwTrack("champion-download-"+mode);say(/iP(hone|ad)/.test(navigator.userAgent)?"Saved to Files. To put it in Photos, tap Share, then Save.":"Saved to your downloads.");return}
      const go=e.target.closest(".cs-go"),cp=e.target.closest(".cs-cp");if(!go&&!cp)return;
      try{
        if(go&&canFile()){pwTrack("champion-share-"+mode);await navigator.share({files:[F[mode]],text:`${text()} ${link()}`});return say("Shared. Thank you!")}
        if(go&&navigator.share){pwTrack("champion-share-link");await navigator.share({title:text(),text:text(),url:link()});return say("Shared. Thank you!")}
        await navigator.clipboard.writeText(link());pwTrack("champion-copy");say("Link copied. Paste it to a friend.")
      }catch(x){if(!x||x.name!=="AbortError")say(link())}
    });
    d.addEventListener("close",()=>{d.querySelector("video").pause();document.documentElement.classList.remove("cs-open")});
  }
  document.addEventListener("click",e=>{if(!e.target.closest("[data-champ-share]"))return;e.preventDefault();key=CHAMP_SHARE[YEAR_NOW+DRIVERS[0].code];if(!key)return;
    if(!d)build();d.showModal();document.documentElement.classList.add("cs-open");show(mode);get("jpg","image/jpeg");get("mp4","video/mp4");pwTrack("champion-share-open")});
})();
/* pulse card */
/* the champion's celebration (assets/home): a small still first, the moving one once the page has finished loading */
const CHAMP_PIC={"2026ANT":"ant-wdc-m"},CHAMP_SHARE={"2026ANT":"kimi-antonelli-2026-world-champion"};let champPicOn=false;
function champPicPlay(){
  const i=$("#pulse .cp-top img"),c=navigator.connection;if(!i||champPicOn||reduce||c&&c.saveData)return;
  const go=()=>{const m=new Image();m.onload=()=>{champPicOn=true;const n=$("#pulse .cp-top img");if(n)n.src=m.src};m.src=i.src.replace("-s.webp",".webp")},near=()=>onSeen($("#pulse"),0,()=>setTimeout(go,400));
  if(document.readyState==="complete")near();else addEventListener("load",near,{once:true});
}
function renderPulse(){
  const L=DRIVERS[0],P2=DRIVERS[1];const maxLeft=ptsLeft(COMPLETED);
  const lead=L.pts-P2.pts;
  const card=$("#pulse");card.style.setProperty("--team",tc(L.team));
  const isChamp=champDecided();card.classList.toggle("is-champ",isChamp);
  card.removeAttribute("role");card.removeAttribute("tabindex");card.removeAttribute("aria-label");
  card.title=isChamp?"Tap to celebrate":"";
  const pic=isChamp&&CHAMP_PIC[YEAR_NOW+L.code];card.classList.toggle("has-pic",!!pic);
  card.innerHTML=`
    ${pic?`<div class="cp-top"><img src="/assets/home/${pic}${champPicOn?"":"-s"}.webp" alt="${esc(L.last)} lifting the championship trophy, drawn as an anime character" width="440" height="440"></div>${CHAMP_SHARE[YEAR_NOW+L.code]?`<button type="button" class="cp-share" data-champ-share><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L7.500 8.500M12 4l4.500 4.500M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>Share or save</button>`:""}`:""}
    ${champDecided()?`<button type="button" class="champ-badge" data-champions>${TROPHY_SVG}<span>${YEAR_NOW} World Champion</span></button>`:'<div class="label">Championship leader</div>'}
    <div class="leader" style="--team:${tc(L.team)}">
      ${pic?"":helmet(L.team,L.no,72)}
      <div><h2>${esc(L.first)} ${esc(L.last)}</h2><div class="sub">${esc(L.team)} · ${nWins(wins[L.code])} from ${COMPLETED} race${COMPLETED===1?"":"s"}</div></div>
    </div>
    <div class="stats">
      <div class="stat"><div class="label">${tf27On()?YEAR_NOW+" points":"Points"}</div><div class="v">${L.pts}</div></div>
      <div class="stat"><div class="label">${tf27On()?"Won by":"Lead"}</div><div class="v red">+${lead}</div></div>
      <div class="stat"><div class="label">${tf27On()?YEAR_NOW+1+" points":"Still to play"}</div><div class="v">${tf27On()?0:maxLeft}</div></div>
    </div>
    <div class="story">${clinchSentence()}</div>
    <div><div class="label" style="margin-bottom:8px">${tf27On()?"Last five winners of "+YEAR_NOW:COMPLETED<5?"Winners so far":"Last five winners"}</div>
      <div class="recent">${RACES.slice(Math.max(0,COMPLETED-5),COMPLETED).reverse().map(r=>`<div class="rw" style="--team:${tc(r.winTeam)}"><span class="mono">${r.short}</span><b>${r.win}</b></div>`).join("")}</div></div>
    <div><div class="label" style="margin-bottom:8px">${tf27On()?"Wins in "+YEAR_NOW:"Wins this season"}</div>
      <div class="winbar">${Object.entries(wins).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<i style="flex:${n};--team:${tc(byCode[c].team)}" title="${c}: ${n}"><span>${c} ${n}</span></i>`).join("")}</div></div>
    <div class="fresh">${tf27On()?`The ${YEAR_NOW+1} championship starts from zero.`:`Standings through Round ${COMPLETED}, ${esc(RACES[COMPLETED-1].name)}.`}${champDecided()?' <button type="button" class="tap-hint" data-celebrate>🏁 Tap the card to celebrate</button>':""}</div>`;
}

/* ================= TITLE MATHS ================= */
/* points a driver can still win after round n: 25 a race, 8 a sprint */
const ptsLeft=n=>RACES.slice(n).reduce((a,r)=>a+25+(r.sprint?8:0),0),nWins=n=>`${n||0} win${n===1?"":"s"}`;
function isClinched(table,leaderCode,n,winsMap){  // after round n
  const L=table[leaderCode],left=ptsLeft(n);
  return Object.keys(table).every(c=>{
    if(c===leaderCode)return true;
    const max=table[c]+left;
    if(max<L)return true;
    if(max===L){return (winsMap[c]||0)+TOTAL-n < (winsMap[leaderCode]||0)}
    return false;
  });
}
function baseTable(){return Object.fromEntries(DRIVERS.map(d=>[d.code,d.pts]))}
function contenders(){const L=DRIVERS[0].pts,left=ptsLeft(COMPLETED);return DRIVERS.filter((d,i)=>i>0&&d.pts+left>=L)}

/* ================= WORLD CHAMPIONS ================= */
// a line for champions who set a record
const CHAMP_NOTE={"2026ANT":["At 20, he is the youngest champion in Formula 1 history.","youngest champion ever"]},champNote=(i=0)=>(CHAMP_NOTE[YEAR_NOW+DRIVERS[0].code]||["",""])[i];
const TROPHY_SVG=`<svg class="troph" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3a1 1 0 0 1 1 1v1.5A4.5 4.5 0 0 1 16.9 12 5.5 5.5 0 0 1 13 15.4V18h3v3H8v-3h3v-2.6A5.5 5.5 0 0 1 7.1 12 4.5 4.5 0 0 1 3 7.5V6a1 1 0 0 1 1-1h3V3Zm10 4v3.2A2.5 2.5 0 0 0 19 7.6V7h-2ZM5 7v.6A2.5 2.5 0 0 0 7 10.2V7H5Z" fill="currentColor"/></svg>`;
function champDecided(){return contenders().length===0}
function clinchRound(){ // first round after which the leader could no longer be caught
  const L=DRIVERS[0].code;const cum={};
  for(let k=1;k<=COMPLETED;k++){DRIVERS.forEach(d=>{cum[d.code]=(cum[d.code]||0)+((PER_RACE[d.code]||[])[k-1]||0)});
    const left=ptsLeft(k);if(DRIVERS.every(d=>d.code===L||cum[d.code]+left<cum[L]))return k}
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
      <span>${esc(ld.team)} · ${ld.pts} points · ${nWins(wins[ld.code])}${cr?` · clinched at the ${esc((LONG_NAMES[cr]||RACES[cr-1].name).replace(/ GP$/," Grand Prix"))}`:""}. ${champNote()}</span></div></div>`:""}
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
  wrap.innerHTML=`<canvas></canvas><div class="celebr-card" style="--team:${col}">${TROPHY_SVG}<div class="celebr-k">${YEAR_NOW} Formula 1 World Champion</div><div class="celebr-n">${esc(L.first)} <b>${esc(L.last)}</b></div><div class="celebr-s">${esc(L.team)} · ${L.pts} points · ${nWins(wins[L.code])}${champNote(1)?" · "+champNote(1):""}</div><div class="celebr-hint">Tap anywhere to close</div></div>`;
  document.body.appendChild(wrap);
  const cv=wrap.querySelector("canvas"),cx=cv.getContext("2d");
  const dpr=Math.min(2,window.devicePixelRatio||1);let W=0,H=0;
  const size=()=>{W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0)};size();addEventListener("resize",size);
  const EMO=["🏆","🏆","🎉","🎊","🏁","🏁","🍾","🥂","✨","🥇","👑","🏎️","🔥",...({"ITA":["🇮🇹"],"GBR":["🇬🇧"],"NED":["🇳🇱"],"MON":["🇲🇨"],"AUS":["🇦🇺"],"FRA":["🇫🇷"],"ESP":["🇪🇸"]}[L.nat]||[])];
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
  const L=DRIVERS[0],rivals=contenders();
  if(!rivals.length){const cr=clinchRound();return `<b>${esc(L.first)} ${esc(L.last)}</b> is the ${YEAR_NOW} world champion${cr?`, sealed at the ${esc(gpLong(RACES[cr-1]))}`:""}. ${champNote()} <a class="linkish" href="/f1-${YEAR_NOW}-season-review/">How he won it ›</a> · <button type="button" class="linkish" data-champions>Every champion since 1950 ›</button>`}
  const nx=RACES[COMPLETED],left=ptsLeft(COMPLETED),gap=L.pts-DRIVERS[1].pts,plain=`<b>${esc(L.last)}</b> leads ${esc(DRIVERS[1].last)} by ${gap} point${gap===1?"":"s"}, with ${left} still to win. Next: the ${esc(gpLong(nx))}. <a class="linkish" href="/title-fight">Who can still win it ›</a>`;
  if(rivals.length>3||nx.sprint)return plain;  // the sums below are for one race and a handful of rivals
  // for each rival winning the next race, find the worst finish that still clinches for the leader
  const parts=rivals.map(r=>{
    for(let p=11;p>=1;p--){ // 11 = no points
      const t=baseTable();t[r.code]+=25;t[L.code]+=(POINTS[p-1]||0);
      const w={...wins};w[r.code]=(w[r.code]||0)+1;
      if(p===11&&isClinched(t,L.code,COMPLETED+1,w))return null;
      if(isClinched(t,L.code,COMPLETED+1,w)){return {r,needP:p}}
    }
    return {r,needP:0};
  }).filter(Boolean);
  if(parts.some(x=>!x.needP))return plain;
  const at=esc(gpLong(nx)),rivalsText=rivals.map(r=>`<b>${esc(r.last)}</b>`).join(" and ");
  if(!parts.length)return `<b>${esc(L.last)}</b> will be champion at the ${at} whatever happens. Only ${rivalsText} can still catch him on paper.`;
  const cond=parts.map(x=>x.needP>=10?`${esc(x.r.last)} wins and ${esc(L.last)} scores nothing`:`${esc(x.r.last)} wins and ${esc(L.last)} finishes P${x.needP+1} or lower`).join(", or ");
  return `<b>${esc(L.last)}</b> becomes champion at the ${at} unless ${cond}. Only ${rivalsText} can still catch him.`;
}

/* ================= STANDINGS ================= */
let mode="drivers",gapMode="leader",boardY=0;
/* The board has a switch between the live season and the one before it. Until the live season's first result everybody is on zero. */
function boardYears(){
  const ys=$("#stYear");if(!boardY)boardY=LIVE.COMPLETED||tf27On()?LIVE.YEAR:PREV.YEAR;
  if(ys.hidden&&(LIVE.COMPLETED||tf27On())){ys.hidden=false;ys.innerHTML=[LIVE.YEAR,PREV.YEAR].map(y=>`<button type="button" data-y="${y}">${y}</button>`).join("");
    ys.addEventListener("click",e=>{const b=e.target.closest("[data-y]");if(b&&+b.dataset.y!==boardY){boardY=+b.dataset.y;pwTrack("home/board/"+boardY);renderTower()}})}
  ys.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.y===boardY));
  return boardY===LIVE.YEAR?LIVE:PREV;
}
function board27(B){
  const now=B===LIVE&&!LIVE.COMPLETED,S=SEED.season&&SEED.season.grid?SEED.season:board27.d;
  $("#stAfter").textContent=now?`Round 0 of ${LIVE.TOTAL} · nobody has scored yet`:B.COMPLETED<B.TOTAL?`After round ${B.COMPLETED} of ${B.TOTAL}`:`Final standings ${B.YEAR}`;
  $("#stNote").textContent=now?`Everyone starts on zero. Teams are listed in the order they finished ${PREV.YEAR} until the first points are scored.`:"Select a driver to open their season card.";
  $("#gapSeg").hidden=now;if(!now)return false;
  const t=$("#tower");
  if(!S){nextSeasonData().then(d=>{if(d&&d.grid){board27.d=d;if(boardY===LIVE.YEAR)renderTower()}});return true}
  const rank=x=>{const i=CONSTRUCTORS.findIndex(c=>c[0]===x);return i<0?99:i},G=S.grid.slice().sort((a,b)=>rank(a.team)-rank(b.team));
  const anim=i=>reduce?"":` anim" style="animation-delay:${i*25}ms`,head=c=>`<div class="${c}t-row head"${c?' style="padding-left:0"':""}><span class="pos">Pos</span><span></span>${c?"<span>Team</span>":'<span style="text-align:center">No</span><span>Driver</span><span class="tm">Team</span>'}<span class="barcell"></span><span style="text-align:right">Pts</span><span style="text-align:right">Gap</span></div>`;
  if(mode==="drivers"){
    const D=G.flatMap(g=>g.drivers.map(([n])=>{const k=DRIVERS.find(x=>fold27(x.first+" "+x.last)===fold27(n))||DRIVERS.find(x=>fold27(x.last)===fold27(n.split(" ").pop()));return{n,team:g.team,k,r:k?DRIVERS.indexOf(k):99}}).sort((a,b)=>a.r-b.r));
    t.innerHTML=head("")+D.map((x,i)=>{const k=x.k,no=(S.numbers||{})[x.n]||(k?k.no:""),name=k?k.first+" "+k.last:x.n;
      return `<a href="/drivers/${fold27(name).replace(/[^a-z0-9]+/g,"-")}/" class="t-row t0${anim(i)}" aria-label="${esc(name)}, ${esc(x.team)}, 0 points. Open driver page."><span class="pos">–</span><span class="stripe" style="background:${tc(x.team)}"></span><span class="carno" style="color:${tc(x.team)}">${no}</span>
        <span class="drv"><span class="code">${k?k.code:""}</span>${k?FLAG(NAT_FLAG[k.nat],20):""}<span class="full">${esc(name)}</span></span><span class="tm">${esc((TEAMS[x.team]||{short:x.team}).short)}</span><span class="barcell"><span class="bar"></span></span><span class="pts">0</span><span class="gap">–</span></a>`}).join("");
  }else t.innerHTML=head("c-row ")+G.map((g,i)=>`<div class="c-row t-row t0${anim(i)}"><span class="pos">–</span><span class="stripe" style="background:${tc(g.team)}"></span><span style="min-width:0"><div class="c-name">${esc(g.team)}</div><div class="c-drivers">${esc(g.drivers.map(([n])=>n).join(" · "))}</div></span><span class="barcell"><span class="bar"></span></span><span class="pts">0</span><span class="gap">–</span></div>`).join("");
  return true;
}
function renderTower(){
  const B=boardYears(),{DRIVERS,CONSTRUCTORS,wins}=B;if(board27(B))return;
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
      b.addEventListener("click",()=>openDriver(d.code,b,B));
      t.appendChild(b);
    });
  }else{
    t.appendChild(el("div",{className:"c-row t-row head",style:"padding-left:0"},`<span class="pos">Pos</span><span></span><span>Team</span><span class="barcell"></span><span style="text-align:right">Pts</span><span style="text-align:right">Gap</span>`));
    const max=CONSTRUCTORS[0][1];
    CONSTRUCTORS.forEach(([team,pts],i)=>{
      const ds=DRIVERS.filter(d=>d.team===team).map(d=>d.last).join(" · ");
      const r=el("div",{className:"c-row t-row"+(reduce?"":" anim")+(i===0?" p1":""),style:`--team:${tc(team)};animation-delay:${i*45}ms`});
      r.innerHTML=`<span class="pos">${i+1}</span><span class="stripe"></span><span style="min-width:0"><div class="c-name">${esc(team)}</div><div class="c-drivers">${esc(ds)}</div></span>
        <span class="barcell"><span class="bar"><i style="--w:${max?pts/max*100:0}%"></i></span></span>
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
function openDriver(code,from,S=NOW){
  const {DRIVERS,CONSTRUCTORS,PER_RACE,RACES,SPRINT_WIN,wins,byCode,COMPLETED,TOTAL}=S,left=RACES.slice(COMPLETED).reduce((a,r)=>a+25+(r.sprint?8:0),0);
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
    <p class="note" style="margin-top:18px">${i===0?(left?"Leads the championship.":`${S.YEAR} world champion.`):`${DRIVERS[0].pts-d.pts} points behind the ${left?"leader":"champion"}.${!left?"":d.pts+left>=DRIVERS[0].pts?" Still mathematically in the title fight.":" Out of the title fight on points."}`}</p>`;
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
  const meta=(RCX.idx||[]).find(x=>x.sk==sk)||{},R=meta.round||{},S=meta.S||NOW;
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
  const nm=R.rd?gpLong(R,S):d.loc;
  $("#drBody").innerHTML=`<div class="sr-head"><span class="sr-kind">${esc(d.type)}</span><h3>${R.short?FLAG(GP_FLAG[R.short],30):""}<span>${esc(nm)}</span></h3>
    <span class="note">${R.circuit?esc(R.circuit)+" · ":""}${new Date(d.date).toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})}${lead&&!d.note?` · ${isRace?"Winner":"Fastest"}: <b style="color:var(--fg)">${esc(lead.f)} ${esc(lead.l)}</b>`:""}</span></div>
    ${d.note?`<p class="note" style="margin:10px 0">${esc(d.note)}</p>`:""}
    <div class="sr-scroll"><table class="sr-tab"><thead><tr><th>Pos</th><th>Driver</th>${head}<th>Laps</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="sr-act"><a href="/race-centre" class="btn primary" data-replay="${sk}">Watch the replay</a>${R.rd?hlLink(R.rd,d.type,"hl-btn","Highlights",hlFor(R.rd,S.YEAR)):""}<span class="note">${d.note?"Laps run, from F1 timing via OpenF1.":"Official classification from F1 timing via OpenF1."}</span></div>`;
}
document.addEventListener("click",e=>{const b=e.target.closest("#sessions [data-sess]");if(!b)return;openSessionResults(+b.dataset.sess,b)});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches("#sessions [data-sess]")){e.preventDefault();openSessionResults(+e.target.dataset.sess,e.target)}});
document.addEventListener("click",e=>{if(e.target.closest("#drBody [data-replay]"))closeDriver()});
function closeDriver(){$("#drawer").classList.remove("open");$("#drawer").inert=true;$("#scrim").classList.remove("open");if(lastFocus)lastFocus.focus()}
$("#drClose").onclick=closeDriver;$("#scrim").onclick=closeDriver;
addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#drawer").classList.contains("open"))closeDriver()});

/* ================= REPLAY ================= */
let RS=NOW,TOP=[],CUM={},rowEls={};  // the season in the recap: the one on show, or last season from the switch
const area=$("#raceArea");
function recapSeason(S){
  RS=S;const {DRIVERS,PER_RACE,RACES,COMPLETED,byCode}=S;
  TOP=DRIVERS.slice(0,10).map(d=>d.code).filter(c=>PER_RACE[c]);CUM={};TOP.forEach(c=>{let s=0;CUM[c]=[0,...PER_RACE[c].map(p=>s+=p)]});
  area.innerHTML="";rowEls={};
  TOP.forEach(c=>{const d=byCode[c];const r=el("div",{className:"rr",style:`--team:${tc(d.team)}`});
    r.innerHTML=`<span class="c">${c}</span><div class="track"><div class="fill"></div><span class="val mono"></span></div>`;area.appendChild(r);rowEls[c]=r});
  $("#rpTicks").innerHTML=["",...RACES.slice(0,COMPLETED).map(r=>r.short)].map(s=>`<span>${s}</span>`).join("");$("#rpTicks").style.gridTemplateColumns=`repeat(${COMPLETED+1},minmax(0,1fr))`;
  const rr=$("#rpRange");rr.max=COMPLETED;rr.value=COMPLETED;$("#rpLast").textContent="R"+COMPLETED;
  const sp=RACES.filter(r=>r.sprint).length;
  $("#p-replay .yr").textContent=S.YEAR;$("#rpCalLab").textContent=`${RACES.length} rounds · ${sp} sprints · winners, highlights and replays`;$("#rpCalH").textContent=`${S.YEAR}, race by race`;
  $("#rpNote").innerHTML=(S.YEAR===2026?"The Saudi Arabian GP was cancelled. The Bahrain GP was relocated to Sepang, Malaysia, and run on 4 October. ":"")+`Times show in your local time zone. <a href="/subscribe/">Add every session to your calendar</a>. `+(S===LIVE?`Coming up: the <a href="/schedule">${LIVE.YEAR} schedule</a>.`:`Looking ahead: the <a href="/schedule">${LIVE.YEAR} schedule</a>.`);
  const sf=$("#p-replay .sf");if(sf)sf.hidden=S!==NOW;
  const ys=$("#rpYear");if(ys&&LIVE.COMPLETED){ys.hidden=false;ys.innerHTML=[LIVE,PREV].map(x=>`<button type="button" data-y="${x.YEAR}" aria-pressed="${x===S}">${x.YEAR}</button>`).join("")}
  const li=$("#rpOld");if(li){li.hidden=S!==PREV||NOW===PREV;li.innerHTML=`<a href="/f1-${PREV.YEAR}-season-review/">How the ${PREV.YEAR} title was won</a> · <a href="/formula-1-standings-${PREV.YEAR}/">Final standings</a> · <a href="/f1-stats-${PREV.YEAR}/">Season stats</a>`}
}
recapSeason(NOW);
$("#rpYear").addEventListener("click",e=>{const b=e.target.closest("[data-y]");if(!b||+b.dataset.y===RS.YEAR)return;stop();pwTrack("recap/season/"+b.dataset.y);recapSeason(+b.dataset.y===LIVE.YEAR?LIVE:PREV);rd=RS.COMPLETED;calFilter="all";hlYear(RS.YEAR).then(()=>renderCalendar(false));drawReplay();stop();renderCalendar(true)});
document.querySelectorAll(".nav-yr").forEach(x=>{x.textContent=YEAR_NOW});
$("#dataStamp").textContent=`Standings and results through Round ${COMPLETED}, ${RACES[COMPLETED-1].name} ${YEAR_NOW}. Sources: OpenF1, formula1.com.`;
let rd=COMPLETED,playing=false,playT=null;
function onSeen(e,k,f){if(!("IntersectionObserver" in window))return f();const o=new IntersectionObserver(x=>{if(x[0].isIntersecting){o.disconnect();f()}},{threshold:k});o.observe(e)}
function drawReplay(){
  const {DRIVERS,PER_RACE,RACES,byCode}=RS;
  const order=[...TOP].sort((a,b)=>CUM[b][rd]-CUM[a][rd]||DRIVERS.indexOf(byCode[a])-DRIVERS.indexOf(byCode[b]));
  const max=Math.max(25,...TOP.map(c=>CUM[c][rd]));const cap=area.clientWidth&&area.clientWidth<560?58:80;
  const race=rd>0?RACES[rd-1]:null;
  order.forEach((c,i)=>{const r=rowEls[c];r.style.transform=`translateY(${i*38}px)`;
    const v=CUM[c][rd];const w=v/max*cap;
    r.querySelector(".fill").style.width=w+"%";const val=r.querySelector(".val");val.style.left=w+"%";
    const gained=rd>0?PER_RACE[c][rd-1]:0;
    val.innerHTML=`${v}${rd>0?` <span style="color:var(--muted);font-weight:500">+${gained}</span>`:""}${race&&race.win===c?'<span class="won"><i class="chq"></i>WIN</span>':""}`;
  });
  $("#rpRound").innerHTML=race?`<small>Round ${rd} · ${race.dates}${race.sprint?" · Sprint":""}</small>${esc(race.name)}`:`<small>Start of season</small>${RACES[0].place==="Sakhir"?"Bahrain":esc(RACES[0].place)} awaits`;
  $("#rpRange").value=rd;
}
function step(n){rd=Math.min(RS.COMPLETED,Math.max(0,rd+n));drawReplay()}
function play(){
  if(playing){stop();return}
  if(rd>=RS.COMPLETED)rd=0;playing=true;$("#rpPlay").textContent="Pause";drawReplay();
  playT=setInterval(()=>{if(rd>=RS.COMPLETED){stop();return}step(1)},reduce?400:1100);
}
function stop(){playing=false;clearInterval(playT);$("#rpPlay").textContent=rd>=RS.COMPLETED?"Replay":"Play"}
$("#rpPlay").onclick=()=>{if(!playing)pwTrack("replay/season");play()};$("#rpBack").onclick=()=>{stop();step(-1)};$("#rpFwd").onclick=()=>{stop();step(1)};
$("#rpRange").oninput=e=>{stop();rd=+e.target.value;drawReplay()};

/* ================= CALENDAR ================= */
let calFilter="all";
let calRd=null;
function renderCalendar(animate){
  /* The recap's list: results, latest first (races still to come are in the Schedule).
     Each card: round, dates and status on one line; the Grand Prix; then either the winner (with the sprint
     winner, fastest lap and lap record underneath) or the countdown; and one replay button with the other
     sessions as small links. */
  const {RACES,COMPLETED}=RS,now=new Date();const box=$("#cal");box.innerHTML="";let i=0;
  const up=RS===LIVE?[]:RACES.filter(r=>r.rd>COMPLETED),past=RACES.filter(r=>r.rd<=COMPLETED).reverse();
  {const sg=$("#calSeg");if(sg){sg.hidden=!up.length;if(!up.length)calFilter="all"}}
  const order=[];
  if(calFilter!=="done"&&up.length)order.push(["Still to come",up.length+(up.length===1?" race":" races")],...up);
  if(calFilter!=="up"&&past.length)order.push(["Results",`${past.length} round${past.length===1?"":"s"} · latest first`],...past);
  order.forEach(r=>{
    if(Array.isArray(r)){box.appendChild(el("h3",{className:"sc-month",innerHTML:`${esc(r[0])} <small>${esc(r[1])}</small>`}));return}
    box.appendChild(raceCard(RS,r,now,animate,i++));
  });
}
function raceCard(S,r,now,animate,i){
  const {COMPLETED,byCode,SPRINT_WIN}=S,nr=S===LIVE?nextRound(now):null;
  const done=r.rd<=COMPLETED;const pendingResult=!done&&now>r.race;
  const isNext=nr&&nr.rd===r.rd;
  const c=el("article",{className:"sc"+(done?" sc-done":isNext?" sc-next":" sc-up"),style:(done?`--team:${tc(r.winTeam)};`:"")+(animate?`animation-delay:${(i%12)*30}ms`:"animation:none")});
  const day0=d=>new Date(d).setHours(0,0,0,0),days=Math.round((day0(r.race)-day0(now))/864e5);
  const state=done?'<span class="sc-state ok">Result</span>':isNext?'<span class="sc-state nx">Next</span>':pendingResult?'<span class="sc-state">Finished</span>':`<span class="sc-state">${days} days</span>`;
  const L=LAP_RECORD[r.track];
  const rec=L?`<div title="Fastest lap ever set in a Grand Prix at this circuit"><dt>Lap record${L[3]===S.YEAR?' <em>new</em>':""}</dt><dd><b class="mono">${L[0]}</b> ${esc(L[1].split(" ").slice(-1)[0])} ’${String(L[3]).slice(2)}</dd></div>`:"";
  let mid="";
  if(done){
    const w=byCode[r.win];const sp=SPRINT_WIN[r.rd];const s=sp&&byCode[sp[0]];
    mid=`<div class="sc-win">${helmet(r.winTeam,w.no,46)}<div class="sc-who"><span class="sc-lab">${r.sprint?"Grand Prix winner":"Winner"}</span><div><b>${w.code}</b> ${FLAG(NAT_FLAG[w.nat],15)} <span>${esc(w.first)} ${esc(w.last)}</span></div><div class="sc-sm">${esc(TEAMS[r.winTeam].short)} · <span class="mono">${r.time}</span></div></div></div>`+
      (s?`<div class="sc-spr" style="--t2:${tc(sp[1])}"><span class="sc-lab">Sprint winner</span><b>${s.code}</b> <span>${esc(s.last)} · ${esc(TEAMS[sp[1]].short)}</span></div>`:"")+
      `<dl class="sc-stats">${r.fl?`<div><dt>Fastest lap</dt><dd><b class="mono">${fmtLapRec(r.fl)}</b> ${esc(r.flBy||"")}</dd></div>`:""}${rec}</dl>`;
  }else if(pendingResult){
    mid=`<p class="sc-wait">Race finished. The result appears with the next data update.</p><dl class="sc-stats">${rec}</dl>`;
  }else{
    mid=`<div class="sc-cd"><b>${days<1?"Race day":days}</b>${days<1?"":` day${days===1?"":"s"} to go`}<div class="sc-sm">Lights out ${fmtDay.format(r.race)}, ${fmtTime.format(r.race)}</div></div><dl class="sc-stats">${rec}</dl>`;
  }
  const sl=sessionsFor(r.rd,S);
  const main=sl.find(x=>x.type==="Race")||sl.find(x=>x.type==="Sprint");
  const rest=sl.filter(x=>x!==main);
  const hb=hlBest(r.rd,S.YEAR);
  const hlb=hb?hlLink(r.rd,hb,"hl-btn sm",hb==="Race"?"Race highlights":(HL_SHORT[hb]||hb)+" highlights",hlFor(r.rd,S.YEAR)):"";
  const rp=sl.length||hb?`<div class="sc-rp">${hlb}${main?`<a href="/race-centre" class="sc-play" data-replay="${main.sk}">${main.type==="Race"?"Race replay":"Sprint replay"}</a>`:""}${rest.length?`<span class="sc-more">${main?"":"Replays: "}${rest.map(x=>`<a href="/race-centre" data-replay="${x.sk}" title="${esc(x.type)} replay">${esc(SESSION_CODE[x.type]||x.type)}</a>`).join("")}</span>`:""}</div>`:"";
  if(main){c.dataset.replay=main.sk;c.tabIndex=0;c.setAttribute("role","link");c.setAttribute("aria-label",`${r.name}: open the replay`);c.classList.add("has-replay")}
  c.innerHTML=`<div class="sc-top"><span class="sc-rd">R${String(r.rd).padStart(2,"0")}</span><span class="sc-date">${r.dates}</span>${r.sprint?'<span class="sc-tag">Sprint</span>':""}${state}</div>
    <h4>${FLAG(GP_FLAG[r.short],24)}<span>${esc(r.name)}</span></h4><div class="sc-cir">${esc(r.circuit)} · ${esc(r.place)}</div>${mid}${rp}`;
  return c;
}
$("#calSeg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;calFilter=b.dataset.f;$("#calSeg").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderCalendar(true)});

/* ---------- Schedule: the live season (data/season-<year>.json), card by card. A race that has been run moves below, as a result ---------- */
const S27={f:"all"};
const fold27=x=>String(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function nextSeasonData(){
  if(!nextSeasonData.p)nextSeasonData.p=fetch(`/data/season-${LIVE.YEAR}.json`).then(r=>r.ok?r.json():null).catch(()=>null);
  return nextSeasonData.p;
}
function renderSchedule27(animate){
  const box=$("#cal27");if(!box)return;
  nextSeasonData().then(d=>{
    if(!d||!d.rounds){box.innerHTML='<p class="note">The next season\'s calendar could not be loaded. See the <a href="/f1-calendar-2027/">2027 calendar page</a>.</p>';return}
    const R=d.rounds,T=(d.testing||[])[0],ny=d.year,day=new Intl.DateTimeFormat(undefined,{weekday:"short",day:"numeric",month:"short"});
    const mo=new Intl.DateTimeFormat(undefined,{month:"long"});
    $("#s27Lab").textContent=`${R.length} rounds · ${R.filter(r=>r.sprint).length} sprints · ${offDate(R[0].race,R[0].race)} to ${offDate(R[R.length-1].race,R[R.length-1].race)}`;
    const list=R.filter(r=>S27.f==="all"||(S27.f==="sprint"?r.sprint:!!r.new));
    let i=0,cur="",html="";
    const nowD=new Date(),nr=nextRound(nowD),run=r=>{const L=LIVE.RACES[r.rd-1];return!!L&&(r.rd<=LIVE.COMPLETED||nowD-L.race>2*3600e3)},past=list.filter(run).reverse(),soon=list.filter(r=>!run(r));
    const testing=S27.f==="all"&&T&&nowD<new Date(T.to+"T20:00:00Z"),items=testing?[{test:1,...T},...soon]:soon;
    if(past.length&&soon.length)html+=`<h3 class="sc-month">Still to come <small>${soon.length} race${soon.length===1?"":"s"}</small></h3>`;
    items.forEach(r=>{
      const m=(r.test?r.from:r.from).slice(0,7);
      const st=`style="${animate?`animation-delay:${(i++%12)*30}ms`:"animation:none"}"`;
      if(r.test){html+=`<article class="sc sc-up s27-test" ${st}><div class="sc-top"><span class="sc-rd">TEST</span><span class="sc-date">${offDate(r.from,r.to)}</span><span class="sc-state">${offDays(r.from)} days</span></div>
        <h4>${FLAG("bh",24)}<span>Pre-season testing</span></h4><div class="sc-cir">${esc(r.place)}</div>
        <div class="sc-cd"><b>${offDays(r.from)}</b> days to go<div class="sc-sm">${offDays(r.to)-offDays(r.from)+1} days of running before the season</div></div>
        <div class="sc-rp"><a class="s27-go" href="/f1-${ny}-testing/">Testing guide</a></div></article>`;return}
      const dd=offDays(r.race);
      html+=`<article class="sc sc-up${nr&&nr.rd===r.rd?" sc-next":""}" ${st}>
        <div class="sc-top"><span class="sc-rd">R${String(r.rd).padStart(2,"0")}</span><span class="sc-date">${offDate(r.from,r.race)}</span>${r.sprint?'<span class="sc-tag">Sprint</span>':""}${r.new?'<span class="sc-tag s27-back">Back</span>':""}<span class="sc-state${nr&&nr.rd===r.rd?" nx":""}">${r.rd===1?"Opener":nr&&nr.rd===r.rd?"Next":r.rd===R.length?"Finale":dd+" days"}</span></div>
        <h4>${FLAG(GP_FLAG[r.short],24)}${r.page?`<a href="${r.page}">${esc(r.gp.replace(/ Grand Prix$/," GP"))}</a>`:`<span>${esc(r.gp.replace(/ Grand Prix$/," GP"))}</span>`}</h4><div class="sc-cir">${esc(r.circuit)}${fold27(r.circuit).includes(fold27(r.place))?"":" · "+esc(r.place)}</div>
        <div class="sc-cd"><b>${dd||"Race day"}</b>${dd?dd===1?" day to go":" days to go":""}<div class="sc-sm">${r.sprint?"Sprint weekend":"Race weekend"}${r.new?" · "+esc(r.new.toLowerCase())+"":""}</div></div>
        ${r.sessions?`<ul class="s27-ss">${r.sessions.map(x=>{const t=new Date(x.t);return`<li${x.k==="GP"?' class="gp"':""}><span>${esc(x.k==="GP"?"Race":x.k==="SQ"?"Sprint Quali":x.k==="Q"?"Qualifying":x.k==="SPR"?"Sprint":x.n)}</span><time datetime="${x.t}">${fmtDay.format(t)} · ${fmtTime.format(t)}</time></li>`}).join("")}</ul>`:""}
        ${r.sessions&&r.page?`<div class="s27-act"><button type="button" data-act="cal" data-rd="${r.rd}" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.8V7M16 2.8V7M12 12.6v5M9.5 15.1h5"/></svg>Add to calendar</button><button type="button" data-act="share" data-rd="${r.rd}" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.8 20.2l1.2-4.1A8.4 8.4 0 1 1 8 19.1z"/><path class="f" d="M9 7.9c.6-.5 1-.3 1.3.4l.5 1.1c.1.4 0 .6-.6 1.3.8 1.5 1.9 2.4 3.3 3 .6-.8.9-1.1 1.3-.9l1.4.7c.5.3.5.5.3 1-.4 1-1.4 1.6-2.5 1.4-3-.6-5.700-3.200-6.100-6-.1-.9.300-1.500 1.100-2z"/></svg>Share</button></div><div class="s27-pop" hidden></div>`:""}
        <a class="s27-trip" href="/travel">Plan a trip to this race</a></article>`;
    });
    S27.R=Object.fromEntries(R.map(r=>[r.rd,r]));S27.y=ny;
    box.innerHTML=html;
    if(past.length){box.appendChild(el("h3",{className:"sc-month",innerHTML:`Results <small>${past.length} round${past.length===1?"":"s"} · latest first</small>`}));past.forEach(r=>box.appendChild(raceCard(LIVE,LIVE.RACES[r.rd-1],nowD,animate,i++)))}
    if(!items.length&&!past.length)box.innerHTML='<p class="note">No races match this filter.</p>';
    const n=$("#s27Note");if(n&&d.note&&!n.dataset.on){n.dataset.on=1;n.insertAdjacentHTML("afterbegin",esc(d.note)+" ")}
  });
}
$("#s27Seg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S27.f=b.dataset.f;$("#s27Seg").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderSchedule27(true)});

/* the two buttons on a card: put one race in a calendar, or send the weekend to friends (as a message or a picture) */
const s27Zone=r=>{const z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(/^Asia\/(Kolkata|Calcutta)$/.test(z))return"IST";
  return(new Intl.DateTimeFormat(undefined,{timeZoneName:"short"}).formatToParts(new Date(r.race)).find(p=>p.type==="timeZoneName")||{}).value||"your time"};
const s27Time=t=>fmtTime.format(t).replace(/^0(\d.*[ap]\.?m)/i,"$1");
const s27Name=x=>x.k==="GP"?"Race":x.k==="SQ"?"Sprint Qualifying":x.k==="SPR"?"Sprint":x.n;
function s27Text(r){
  const by=[];r.sessions.forEach(x=>{const t=new Date(x.t),d=fmtDay.format(t);let g=by.find(b=>b[0]===d);if(!g)by.push(g=[d,[]]);g[1].push(`${x.k==="GP"?"🏁 *Race":s27Name(x)}: ${s27Time(t)}${x.k==="GP"?"*":""}`)});
  return`🏎️ *F1 ${r.gp} ${S27.y}*: get ready for race weekend!\n\n${by.map(([d,l])=>`${d}\n${l.join("\n")}`).join("\n\n")}\n\nTimes in ${s27Zone(r)}. Countdown and where to watch:\n${location.origin}${r.page}`;
}
function s27Google(r){
  const g=r.sessions.find(x=>x.k==="GP"),z=ms=>new Date(ms).toISOString().replace(/[-:]|\.\d+/g,""),t=+new Date(g.t);
  return"https://calendar.google.com/calendar/render?action=TEMPLATE&"+new URLSearchParams({text:`F1: ${r.gp} ${S27.y}`,dates:`${z(t)}/${z(t+g.m*6e4)}`,location:`${r.circuit}, ${r.place}`,details:location.origin+r.page});
}
/* the card as a 1080×1350 picture, for WhatsApp Status and Instagram stories */
async function s27Picture(r){
  const W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  const css=getComputedStyle(document.documentElement),D=css.getPropertyValue("--f-display").trim()||"sans-serif",B=css.getPropertyValue("--f-body").trim()||"sans-serif";
  await Promise.all([`italic 900 100px ${D}`,`800 40px ${D}`,`700 40px ${B}`,`500 34px ${B}`].map(f=>document.fonts.load(f).catch(()=>{})));
  const bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#1A0608");bg.addColorStop(.45,"#0B0E15");bg.addColorStop(1,"#0A0C12");x.fillStyle=bg;x.fillRect(0,0,W,H);
  x.fillStyle="#E10600";x.fillRect(0,0,W,12);
  const O=await fetch("/data/outlines.json").then(q=>q.json()).catch(()=>({}));
  if(O[r.track]){x.save();x.translate(560,70);x.scale(2.05,2.05);const p=new Path2D(O[r.track].d);x.lineJoin="round";x.strokeStyle="rgba(225,6,0,.22)";x.lineWidth=9;x.stroke(p);x.strokeStyle="#fff";x.lineWidth=2.6;x.stroke(p);x.restore()}
  const T=(t,X,Y,f,col,al)=>{x.font=f;x.fillStyle=col;x.textAlign=al||"left";x.fillText(t,X,Y)};
  T("PIT WALL",64,112,`italic 900 44px ${D}`,"#fff");const pw=x.measureText("PIT WALL ").width;T("F1",64+pw,112,`italic 900 44px ${D}`,"#E10600");
  T(`ROUND ${r.rd} · ${offDate(r.from,r.race)} ${S27.y}`.toUpperCase(),64,300,`800 36px ${D}`,"#FFC93C");
  if(r.sprint)T("SPRINT WEEKEND",64,346,`800 30px ${D}`,"#A9B2C3");
  const L=r.gp.replace(/ Grand Prix$/,"").toUpperCase();let fs=138;do{x.font=`italic 900 ${fs}px ${D}`;fs-=4}while(x.measureText(L).width>W-128&&fs>60);
  T(L,64,496,x.font,"#fff");T("GRAND PRIX",64,590,`italic 900 84px ${D}`,"#E10600");
  const n=r.sessions.length,h=104,y0=652;
  r.sessions.forEach((q,i)=>{const t=new Date(q.t),y=y0+i*h,gp=q.k==="GP";x.fillStyle=gp?"#E10600":i%2?"rgba(255,255,255,.035)":"rgba(255,255,255,.07)";x.fillRect(64,y,W-128,h-8);
    T(s27Name(q),92,y+62,`700 40px ${B}`,"#fff");T(fmtDay.format(t),W-330,y+62,`500 34px ${B}`,gp?"#fff":"#A9B2C3","right");T(s27Time(t),W-92,y+62,`700 40px ${B}`,"#fff","right")});
  T(`Times in ${s27Zone(r)}`,64,y0+n*h+52,`500 32px ${B}`,"#A9B2C3");T("pitwallf1.in",W-64,y0+n*h+52,`800 40px ${D}`,"#fff","right");
  return new Promise(ok=>c.toBlob(b=>ok(new File([b],`f1-${r.page.split("/")[2]}.jpg`,{type:"image/jpeg"})),"image/jpeg",.9));
}
$("#cal27").addEventListener("click",e=>{
  const b=e.target.closest("[data-act]");if(!b)return;const r=S27.R[b.dataset.rd],act=b.dataset.act,box=b.closest(".sc"),pop=box.querySelector(".s27-pop"),slug=r.page.split("/")[2];
  const shut=()=>{pop.hidden=true;pop.dataset.on="";box.querySelectorAll("[data-act]").forEach(q=>q.setAttribute("aria-expanded","false"))};
  if(pop.dataset.on===act&&!pop.hidden){shut();return}
  document.querySelectorAll("#cal27 .s27-pop:not([hidden])").forEach(q=>{q.hidden=true;q.closest(".sc").querySelectorAll("[data-act]").forEach(z=>z.setAttribute("aria-expanded","false"))});
  pop.dataset.on=act;pop.hidden=false;b.setAttribute("aria-expanded","true");
  if(act==="cal"){
    const g=`<a href="${esc(s27Google(r))}" target="_blank" rel="noopener" data-k="google"><b>Google Calendar</b><small>Just the race</small></a>`,
      i=`<a href="/ics/${slug}-race.ics" data-k="ics-race"><b>Apple or Outlook</b><small>Just the race</small></a><a href="/ics/${slug}.ics" data-k="ics-weekend"><b>Apple or Outlook</b><small>All ${r.sessions.length} sessions</small></a>`;
    pop.innerHTML=/iPhone|iPad|Macintosh/.test(navigator.userAgent)?i+g:g+i;
    pop.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>pwTrack(`calendar/${a.dataset.k}/${slug}`)));
    return;
  }
  const text=s27Text(r);let pic=null;
  pop.innerHTML=`<a class="wa" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener"><b>Send on WhatsApp</b><small>Every session time, with a link</small></a><button type="button" data-k="pic"><b>Share as a picture</b><small>For Status or stories</small></button><button type="button" data-k="copy"><b>Copy the times</b><small>Paste them anywhere</small></button>`;
  const make=s27Picture(r).then(f=>pic=f).catch(()=>null);  // drawn now, so the phone's share sheet opens straight from the tap
  pop.querySelector(".wa").addEventListener("click",()=>pwTrack(`share/race-whatsapp/${slug}`));
  pop.querySelector('[data-k="copy"]').addEventListener("click",ev=>{const q=ev.currentTarget.querySelector("b");pwTrack(`share/race-copy/${slug}`);(navigator.clipboard?navigator.clipboard.writeText(text):Promise.reject()).then(()=>{q.textContent="Copied!";setTimeout(()=>q.textContent="Copy the times",1600)}).catch(()=>prompt("Copy this:",text))});
  pop.querySelector('[data-k="pic"]').addEventListener("click",async()=>{
    pwTrack(`share/race-picture/${slug}`);const f=pic||await make;if(!f)return;
    if(navigator.canShare&&navigator.canShare({files:[f]})&&matchMedia("(pointer:coarse)").matches){navigator.share({files:[f],text:`F1 ${r.gp} ${S27.y}: ${location.origin}${r.page}`}).catch(()=>{});return}
    const a=document.createElement("a"),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5e3);
  });
});

/* ================= TITLE FIGHT ================= */
function renderTitleDecided(){
  const L=DRIVERS[0];const cr=clinchRound();const box=$("#tfH").closest(".box");
  box.innerHTML=`<div class="ch-card" style="--team:${tc(L.team)}">${TROPHY_SVG}<div class="label">${YEAR_NOW} World Champion</div><h3>${esc(L.first)} ${esc(L.last)}</h3>
    <p>${esc(L.team)} · ${L.pts} points · ${wins[L.code]||0} Grand Prix wins${cr?` · clinched at the ${esc(gpLong(RACES[cr-1]))}, round ${cr} of ${TOTAL}`:""}.</p>
    <p class="note">${champNote()} ${TOTAL>COMPLETED?`${TOTAL-COMPLETED} race${TOTAL-COMPLETED===1?"":"s"} remain in the fight for second place.`:""}</p>
    <button type="button" class="btn primary" data-champions>Every world champion since 1950</button></div><span id="tfH" hidden></span>`;
}
function renderAlive(){
  const n=TOTAL-COMPLETED,left=ptsLeft(COMPLETED),ns=RACES.slice(COMPLETED).filter(r=>r.sprint).length,L=DRIVERS[0].pts,top=DRIVERS.slice(0,7),scale=Math.max(...top.map(d=>d.pts+left)),nx=RACES[COMPLETED];
  $("#tfLab").textContent=n?`${n} race${n===1?"":"s"}${ns?` and ${ns} sprint${ns===1?"":"s"}`:""} to go · 25 points for a win${ns?", 8 for a sprint":""}`:"The season is over";
  if(nx&&$("#tfH"))$("#tfH").textContent=`${nx.place}: what if?`;if(nx&&$("#tfNote"))$("#tfNote").textContent=`Pick where the top three finish at the ${gpLong(nx)} and see the standings after round ${COMPLETED+1}.${nx.sprint?" Sprint points are not counted here.":""}`;
  $("#aliveNote").textContent=!left?`${DRIVERS[0].last} finished on ${L} points. The bars show how the rest of the top seven compare.`:champDecided()?`${DRIVERS[0].last} can no longer be caught: no one can reach his ${L} points with ${left} still available. Striped bars show each driver's best possible total.`:`${left} points are still available to every driver. Striped bars show each driver's best possible total. The red line is ${DRIVERS[0].last}'s current score.`;
  $("#alive").innerHTML=top.map((d,i)=>{const max=d.pts+left;const ok=i===0||max>=L;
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
  const left=ptsLeft(COMPLETED+1);const order=Object.keys(t).sort((a,b)=>t[b]-t[a]||(w[b]||0)-(w[a]||0));const lead=order[0];
  const champ=isClinched(t,lead,COMPLETED+1,w);
  const ld=byCode[lead];const second=order[1];
  if(champ){v.className="verdict champ";v.innerHTML=`<div class="vh">${esc(ld.last)} is world champion</div><p>${t[lead]} points with ${left} left to play. ${esc(byCode[second].last)} can reach ${t[second]+left} at most${t[second]+left===t[lead]?", and would lose the tie on wins":""}.${CHAMPIONS.some(c=>c[1]===ld.first+" "+ld.last)?"":` First title for ${esc(ld.first)} ${esc(ld.last)}.`}</p>`;if(fx)flagFall()}
  else{v.className="verdict";const gap=t[lead]-t[second];const nx=RACES[COMPLETED+1];v.innerHTML=`<div class="vh">${nx?"The fight goes to "+esc(nx.place):"Decided at the finale"}</div><p>${esc(ld.last)} leads ${esc(byCode[second].last)} by ${gap} with ${left} points left.</p>`}
  $("#afterTable").innerHTML=`<tr><th>Pos</th><th>Driver</th><th style="text-align:right">Pts</th><th style="text-align:right">Max possible</th></tr>`+
    order.slice(0,5).map((c,i)=>`<tr><td class="mono">P${i+1}</td><td><span style="display:inline-block;width:4px;height:12px;background:${tc(byCode[c].team)};margin-right:6px;vertical-align:-1px"></span>${esc(byCode[c].first)} ${esc(byCode[c].last)}</td><td class="mono">${t[c]}</td><td class="mono">${t[c]+left}</td></tr>`).join("");
}
/* From 1 January 2027 (Indian time) the page starts again for the new season: everybody on zero, and a first race to
   predict. It stays like this until the first 2027 result is in. ?tf=2027 shows it early. */
function tf27On(){return !LIVE.COMPLETED&&(Date.now()>=Date.UTC(LIVE.YEAR-1,11,31,18,30)||/[?&]tf=2027/.test(location.search))}
const T27={pick:null};
function renderTitle27(){
  const sec=$("#p-title-fight"),old=sec.querySelector(".sec-about");if(old&&!/2027/.test(old.textContent.slice(0,80)))old.remove();
  nextSeasonData().then(d=>{
    if(!d||!d.grid||!d.rounds)return;
    const R=d.rounds,ns=R.filter(r=>r.sprint).length,max=R.length*25+ns*8,after=max-25-(R[0].sprint?8:0),days=offDays(R[0].race);
    const D=d.grid.flatMap(t=>t.drivers.map(([n])=>{const k=DRIVERS.find(x=>fold27(x.first+" "+x.last)===fold27(n))||DRIVERS.find(x=>fold27(x.last)===fold27(n.split(" ").pop()));return{n,team:t.team,last:k?k.last:n.split(" ").pop(),code:k?k.code:n.slice(0,3).toUpperCase()}}));
    if(!T27.pick)T27.pick=[-1,-1,-1];
    const opts=(sel)=>`<option value="-1">Choose a driver</option>`+D.map((x,i)=>`<option value="${i}"${i===sel?" selected":""}>${esc(x.n)}</option>`).join("");
    sec.querySelector(".p-head").innerHTML=`<div><div class="label">${R.length} races · ${ns} sprints · nobody has scored yet</div><h2 class="yr-h">Title fight <span class="yr">2027</span></h2></div>`;
    sec.querySelector(".tf").innerHTML=`<div class="box"><h3 class="t27-h">Who can still win it? Everyone.</h3>
      <p class="note">All ${D.length} drivers start on zero with <b>${max} points</b> to win: 25 at each of the ${R.length} races and 8 at each of the ${ns} sprints.</p>
      <div class="t27-g">${D.map(x=>`<div class="t27-d" style="--team:${tc(x.team)}"><b>${esc(x.code)}</b><span>${esc(x.n)}<small>${esc(x.team)}</small></span><em>0</em></div>`).join("")}</div></div>
      <div class="box"><h3 class="t27-h">Call the first podium</h3><p class="note">${esc(R[0].gp)}, ${esc(offDate(R[0].race,R[0].race))}${days>0?`, ${days} days away`:""}. Pick your top three and see the first standings of 2027.</p>
      <div class="picks">${[0,1,2].map(i=>`<div class="pick t27-p"><span class="stripe"></span><label for="t27-${i}">P${i+1}<small>${POINTS[i]} points</small></label><select id="t27-${i}" data-i="${i}">${opts(T27.pick[i])}</select></div>`).join("")}</div>
      <div class="verdict" id="t27v" aria-live="polite"></div><table class="pts-table" id="t27t"></table>
      <p class="note t27-l"><a href="${esc(R[0].page)}">${esc(R[0].gp)} times</a> · <a href="/schedule">2027 schedule</a> · <a href="/f1-2027-grid/">2027 grid</a> · <a href="/replay">How 2026 was won</a></p></div>`;
    const upd=()=>{const P=T27.pick,v=$("#t27v"),t=$("#t27t"),got=P.filter(x=>x>=0);
      sec.querySelectorAll(".t27-p").forEach((e,i)=>e.style.setProperty("--team",P[i]>=0?tc(D[P[i]].team):"var(--line)"));
      if(new Set(got).size!==got.length){v.className="verdict err";v.innerHTML='<div class="vh">Same driver twice</div><p>One driver can only finish in one place. Change one of the picks.</p>';t.innerHTML="";return}
      if(got.length<3){v.className="verdict";v.innerHTML=`<div class="vh">Lights out in ${days>0?days+" days":"Bahrain"}</div><p>Choose all three drivers to see the table.</p>`;t.innerHTML="";return}
      const W=D[P[0]],S=D[P[1]];v.className="verdict champ";v.innerHTML=`<div class="vh">${esc(W.last)} leads the championship</div><p>7 points clear of ${esc(S.last)}, with ${after} still to win after the ${esc(R[0].gp.replace(/ Grand Prix$/,""))} weekend.${R[0].sprint?" Sprint points are not counted here.":""}</p>`;
      t.innerHTML='<tr><th>Pos</th><th>Driver</th><th style="text-align:right">Pts</th><th style="text-align:right">Max possible</th></tr>'+P.map((k,i)=>`<tr><td class="mono">P${i+1}</td><td><span style="display:inline-block;width:4px;height:12px;background:${tc(D[k].team)};margin-right:6px;vertical-align:-1px"></span>${esc(D[k].n)}</td><td class="mono">${POINTS[i]}</td><td class="mono">${POINTS[i]+after}</td></tr>`).join("")};
    sec.querySelectorAll(".t27-p select").forEach(e=>e.addEventListener("change",()=>{T27.pick[+e.dataset.i]=+e.value;upd()}));upd();
  });
}
function flagFall(){
  if(reduce)return;const f=el("div",{className:"flagfall"});document.body.appendChild(f);
  for(let i=0;i<46;i++){const s=el("i",{style:`left:${Math.random()*100}%;animation-duration:${1.6+Math.random()*1.8}s;animation-delay:${Math.random()*.6}s;--rot:${(Math.random()*720-360)|0}deg;transform:scale(${.6+Math.random()*.9})`});f.appendChild(s)}
  setTimeout(()=>f.remove(),4200);
}

/* ================= RACE TRAVEL ================= */
/* the page lives in assets/travel/ and is loaded when the section opens */
let txOn=false;
function txInit(){
  txOn=true;const go=()=>{if(txOn&&window.PWTravel&&window.PWScene)PWTravel.mount($("#p-travel"))};if(window.PWTravel&&window.PWScene)return go();if(document.getElementById("txJs"))return;
  [["txSc","scenes"],["txJs","travel"]].forEach(([id,f])=>{const j=document.createElement("script");j.id=id;j.src="/assets/travel/"+f+".js";j.onload=go;j.onerror=()=>j.remove();document.head.appendChild(j)});
}
function txLeave(){txOn=false;if(window.PWTravel)PWTravel.leave()}

/* ================= RACE CENTRE (replay from OpenF1 timing data) ================= */
const RCX={idx:null,cache:{},d:null,t:0,playing:false,speed:8,lastTs:0,pending:null,radioAuto:false,feed:"rc",lastFeedKey:"",lastTowerTs:0,audioOK:true,playingRadio:null};
const fmtLap=s=>{if(s==null||!isFinite(s))return "—";const m=Math.floor(s/60);const r=(s-m*60).toFixed(3);return m?`${m}:${r.padStart(6,"0")}`:r};
const fmtSec=s=>s==null||!isFinite(s)?"—":s.toFixed(3);
const fmtClock=s=>{const neg=s<0;s=Math.abs(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=Math.floor(s%60);return (neg?"−":"")+(h?`${h}:${String(m).padStart(2,"0")}`:`${m}`)+`:${String(x).padStart(2,"0")}`};
const TYRE={S:["S","#E10600","Soft"],M:["M","#FFC93C","Medium"],H:["H","#E8EAEE","Hard"],I:["I","#2FD480","Intermediate"],W:["W","#3C8DFF","Wet"],U:["?","#8C94A6","Unknown"]};
const tyreChip=(c,age,size=22)=>{const [l,col,name]=TYRE[c]||TYRE.U;return `<span class="tyre" style="--ty:${col};width:${size}px;height:${size}px" title="${name}${age!=null?`, ${age} laps old`:""}">${l}</span>`};
const bs=(arr,t,key=x=>x[0])=>{let lo=0,hi=arr.length-1,ans=-1;while(lo<=hi){const m=(lo+hi)>>1;if(key(arr[m])<=t){ans=m;lo=m+1}else hi=m-1}return ans};

function roundForSession(s){  // sets s.S, the season it belongs to, and returns its round
  const dt=new Date(s.date);let best=null,bd=1e15;
  [LIVE,PREV].forEach(S=>S.RACES.forEach(r=>{const diff=r.race-dt;if(diff>-6*3600e3&&diff<4*864e5&&diff<bd){bd=diff;best=r;s.S=S}}));
  return best;
}
async function rcLoadIndex(){
  if(RCX.idx)return RCX.idx;
  const res=await fetch("/data/index.json",{cache:"no-cache"});RCX.idx=await res.json();RCX.all=RCX.idx.slice();  // .all is every season, .idx the live one and the one before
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
  const info=d.drivers.map(x=>{const s=S[x.n];const done=s.out||s.fin?(s.done||0):Math.max(0,(s.lap||1)-1);const l=done>0&&d.byLap[x.n]?d.byLap[x.n][done]:null;return {n:x.n,out:!!s.out,fin:!!s.fin,done,c:l?(l.ord??l.end):0,g:d.grid[x.n]||99,rp:(d.status_[x.n]&&d.status_[x.n].pos)||99}});
  info.sort((a,b)=>(a.out-b.out)||(a.fin&&b.fin?a.rp-b.rp:0)||(b.done-a.done)||(a.done===0?a.g-b.g:a.c-b.c));
  return info.map(i=>i.n);
}
function posAt(d,n,t){const a=d.P[n];if(!a)return 99;const i=bs(a,t);return i>=0?a[i][1]:a[0][1]}
/* a stop is logged at the moment the car leaves the pit lane, so it came in p[3] seconds earlier */
function inPit(d,n,t){const ps=d.pitsBy[n];if(!ps)return false;return ps.some(p=>t>=p[0]-(p[3]||22)&&t<=p[0])}
function pitCount(d,n,t){const ps=d.pitsBy[n];return ps?ps.filter(p=>p[0]-(p[3]||22)/2<=t).length:0}
function stintAt(d,n,lap){const s=d.stints[n];if(!s||!s.length)return null;let cur=s[0];for(const x of s){if((x[0]||1)<=Math.max(1,lap))cur=x}return cur}

const SESSION_CODE={"Practice 1":"FP1","Practice 2":"FP2","Practice 3":"FP3","Qualifying":"Quali","Sprint Qualifying":"SQ","Sprint":"Sprint","Race":"Race"};
/* the page itself lives in assets/race-centre/ and is loaded when the section opens */
let rcOn=false;
function rcInit(){
  rcOn=true;window.PWApp={RCX,rcLoad,rcLoadIndex,roundForSession,carState,orderAt,trackPoint,inPit,pitCount,bs,fmtLap,fmtClock,tyreChip,helmet,FLAG,GP_FLAG,LONG_NAMES,YEAR_NOW,hlFor,hlYear,hlLink,esc,SITE,pwTrack};
  const el=$("#p-race-centre"),ok=()=>window.PWStats&&window.PWDig&&window.PWCentre,go=()=>{if(rcOn&&ok()){if(RCX.want){PWCentre.want(RCX.want);RCX.want=null}PWCentre.mount(el)}};if(ok())return go();if(document.getElementById("rcJs1"))return;
  ["stats","charts","centre"].forEach((f,i)=>{const j=document.createElement("script");j.id="rcJs"+i;j.src="/assets/race-centre/"+f+".js";j.async=false;j.onload=go;j.onerror=()=>j.remove();document.head.appendChild(j)});
}
function rcPause(){rcOn=false;if(window.PWCentre)PWCentre.leave()}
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
if(SITE.goatcounter&&!document.documentElement.classList.contains("embed")){SITE.analytics="GoatCounter";
  window.goatcounter={path:()=>location.pathname};
  const g=document.createElement("script");g.async=true;g.src="https://gc.zgo.at/count.js";g.dataset.goatcounter=`https://${SITE.goatcounter}.goatcounter.com/count`;document.head.appendChild(g);}
/* count an action (share, retry, replay play) as a GoatCounter event: it shows under "Events" on the dashboard */
function pwTrack(name){try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:name,title:name,event:true})}catch(e){}}
window.pwTrack=pwTrack;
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
<h3>The reaction test and its leaderboard</h3>
<p>When you finish a go, your browser sends us your reaction time and a random number it made up for itself, so we can count each player once and tell you how you compare. We store the time with a scrambled copy of that number. If your time makes the top 20 and you choose to add a name, we store the name, your time and the date, and show them to everyone on the leaderboard until 20 quicker players push you off. Please use a nickname. To have a name removed, email us at ${ph(SITE.email)}. The scores are kept with our host, Netlify. Your personal best and the name you typed also stay in your own browser.</p>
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
<li><b>Standings and title fight.</b> Live championship tables, a season recap and a calculator showing who can still win it.</li>
<li><b>Race centre.</b> Every 2026 race and sprint replayed lap by lap, with a timing tower, track map, race control messages and team radio.</li>
<li><b>Calendar.</b> Every round with results, sprint winners, lap records and countdowns in your time zone.</li>
<li><b>Race travel.</b> Find a race by budget and mood, with ticket prices from official circuit price lists (compiled by GP Destinations, Behind the Paddock, Lotso Travel and PlanetF1). Flight, hotel and food costs are planning estimates.</li>
</ul>
<p><b>No ads, no affiliate links, no paywall.</b> Pit Wall F1 earns nothing from what it shows you or where it sends you.</p>
<h2>Who runs it</h2>
<p>${esc(SITE.name)} is built and run by ${ph(SITE.owner)}, an independent F1 fan. It's not affiliated with Formula 1, the FIA or any team.</p>
<h2>Where the data comes from</h2>
<ul>
<li>Timing, positions, tyres, pit stops, race control and team radio: <a href="https://openf1.org" target="_blank" rel="noopener">OpenF1</a>, an open-source project that publishes Formula 1 live timing data</li>
<li>Standings and results: formula1.com</li>
<li>Lap records: <a href="https://www.lightsoutblog.com/f1-lap-records/" target="_blank" rel="noopener">Lights Out</a></li>
<li>Ticket prices: official circuit price lists compiled by <a href="https://gpdestinations.com/the-definitive-ranking-of-2026-formula-1-ticket-prices/" target="_blank" rel="noopener">GP Destinations</a>, <a href="https://behindthepaddock.com/articles/cheapest-f1-races-to-attend-2027/" target="_blank" rel="noopener">Behind the Paddock</a>, <a href="https://lotsotravel.com/blog/cheapest-f1-tickets-2027" target="_blank" rel="noopener">Lotso Travel</a> and <a href="https://www.planetf1.com/features/f1-ticket-prices-cheapest-grand-prix-ranked" target="_blank" rel="noopener">PlanetF1</a></li>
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
/* the reaction test and its leaderboard live in assets/games/reaction.js (also used by /f1-reaction-test/); loaded when the section opens */
let gmOn=false;
function gmInit(){
  gmOn=true;
  if(!document.documentElement.classList.contains("embed")&&/^\/games(\/|$)/.test(location.pathname)&&location.pathname!=="/games/reaction-test")history.replaceState(null,"","/games/reaction-test"+location.search);
  const go=()=>{if(gmOn&&window.PWReaction)PWReaction.mount($("#gmRx"))};if(window.PWReaction)return go();
  if(document.getElementById("rxJs"))return;const j=document.createElement("script");j.id="rxJs";j.src="/assets/games/reaction.js";j.onload=go;j.onerror=()=>{j.remove();$("#gmRx").innerHTML='<p class="note">The game didn\'t load. Check your connection and refresh the page.</p>'};document.head.appendChild(j);
}
function gmLeave(){gmOn=false;if(window.PWReaction)PWReaction.stop()}

/* ================= TRACKS: 3D / 2D circuit explorer ================= */
/* circuit facts; shape, height and telemetry come from data/tracks/<slug>.json (scripts/build_track.py).
   Lengths, corner counts and first-race years: Wikipedia's list of Formula One circuits (Albert Park's corner count: F1/Autosport).
   {ELEV} {VMAX} {VMIN} {FT} {DRV} {YEAR} are filled in from the lap data. */
const TRACK_INFO={
  "albert-park":{name:"Albert Park",full:"Albert Park Circuit",city:"Melbourne",flag:"au",length:5.278,turns:14,firstGP:1996,bits:[
    "<b>A race track in a city park.</b> The circuit runs on Albert Park's everyday roads and loops around Albert Park Lake. It's a temporary street circuit, built up for race week.",
    "<b>The season opener's home since 1996,</b> when the Australian Grand Prix moved to Melbourne from Adelaide.",
    "<b>Rebuilt for speed in 2022.</b> The old Turn 9–10 chicane was removed and Turn 6 widened by more than 7.5 m, worth about 70 km/h there. The changes were expected to cut lap times by around five seconds, and the corner count dropped from 16 to 14.",
    "<b>Almost pancake flat.</b> On the pole lap, the highest and lowest points of the track are only {ELEV} m apart, so the 3D view exaggerates the height to make it visible.",
    "<b>Michael Schumacher won here four times,</b> more than any other driver."]},
  "shanghai":{name:"Shanghai",full:"Shanghai International Circuit",city:"Shanghai",flag:"cn",length:5.451,turns:16,firstGP:2004,bits:[
    "<b>Shaped like a word.</b> The layout follows the Chinese character 上 (shàng), meaning \"above\" or \"rise\", the first character of Shanghai's name.",
    "<b>A first corner that never seems to end.</b> Turns 1 and 2 keep tightening as they curl back on themselves, so drivers brake and turn at the same time for a long way.",
    "<b>Built on marshland.</b> The track sits on a foundation of polystyrene blocks to stop it sinking into the soft ground.",
    "<b>A huge back straight</b> of around 1.2 km into the Turn 14 hairpin, the best overtaking spot on the lap."]},
  "suzuka":{name:"Suzuka",full:"Suzuka International Racing Course",city:"Suzuka",flag:"jp",length:5.807,turns:18,firstGP:1987,bits:[
    "<b>A figure of eight.</b> It's the only track on the calendar that crosses over itself, with the back straight running over a bridge above the first part of the lap.",
    "<b>Built by Honda</b> in 1962 as a test track, and still owned by a Honda company.",
    "<b>The S Curves and 130R.</b> The flowing first sector and the near-flat-out 130R left-hander are among the most respected corners in racing.",
    "<b>Where titles are won.</b> Suzuka has settled many world championships, including the Senna–Prost collisions of 1989 and 1990.",
    "<b>Real hills.</b> The pole lap climbs and falls {ELEV} m between its lowest and highest points."]},
  "miami":{name:"Miami",full:"Miami International Autodrome",city:"Miami Gardens",flag:"us",length:5.412,turns:19,firstGP:2022,bits:[
    "<b>Built around a stadium.</b> The track winds around Hard Rock Stadium, home of the NFL's Miami Dolphins, in Miami Gardens.",
    "<b>The famous fake marina.</b> The yachts in the \"marina\" sit on a painted deck with no water underneath.",
    "<b>A tight, twisty chicane</b> at Turns 14–15 sits beside very fast sections, so the cars need to be good at both.",
    "<b>Flat out for top speed.</b> The pole lap peaked at {VMAX} km/h on the long back straight."]},
  "montreal":{name:"Montréal",full:"Circuit Gilles Villeneuve",city:"Montréal",flag:"ca",length:4.361,turns:14,firstGP:1978,bits:[
    "<b>On an island.</b> The circuit is on Île Notre-Dame, a man-made island in the St Lawrence River built for the Expo 67 world's fair.",
    "<b>The Wall of Champions.</b> The wall at the exit of the final chicane got its name in 1999, when Damon Hill, Michael Schumacher and Jacques Villeneuve all crashed into it.",
    "<b>Named after Gilles Villeneuve,</b> who won the first Grand Prix held here in 1978.",
    "<b>Stop, go, stop, go.</b> Long straights into slow chicanes make it hard on brakes: the slowest point of the pole lap was {VMIN} km/h."]},
  "monaco":{name:"Monaco",full:"Circuit de Monaco",city:"Monte Carlo",flag:"mc",length:3.337,turns:19,firstGP:1950,bits:[
    "<b>The shortest and slowest lap of the season,</b> squeezed between the barriers on the streets of Monte Carlo.",
    "<b>The slowest corner in F1.</b> The Fairmont hairpin dropped the pole lap to just {VMIN} km/h.",
    "<b>A tunnel on the track.</b> Cars race through the tunnel under the Fairmont hotel, the only one on the calendar, flat out from darkness into daylight.",
    "<b>On the calendar since 1950,</b> the first season of the world championship.",
    "<b>Up and down the hill.</b> From the harbour up to Casino Square and back, the lap covers {ELEV} m of height."]},
  "barcelona":{name:"Barcelona",full:"Circuit de Barcelona-Catalunya",city:"Montmeló",flag:"es",length:4.657,turns:14,firstGP:1991,bits:[
    "<b>Opened in 1991,</b> in time for the Barcelona Olympics the following year.",
    "<b>Teams know every bump.</b> It has long been a favourite pre-season testing venue, so car set-ups here are rarely a surprise.",
    "<b>The final chicane is gone.</b> The slow chicane before the last corner was removed in 2023, bringing back the fast sweep onto the main straight.",
    "<b>Now its own Grand Prix.</b> With the Spanish Grand Prix moving to Madrid in 2026, Barcelona races as the Barcelona-Catalunya Grand Prix."]},
  "red-bull-ring":{name:"Red Bull Ring",full:"Red Bull Ring",city:"Spielberg",flag:"at",length:4.318,turns:10,firstGP:1970,bits:[
    "<b>One lap, about a minute.</b> With just 10 corners, the pole lap took barely over a minute, one of the shortest laps of the year.",
    "<b>Up the mountain and back.</b> Set in the hills of Styria, the lap climbs and falls {ELEV} m.",
    "<b>Three names, one place.</b> It was the Österreichring from 1970, the shorter A1-Ring from 1997, and the Red Bull Ring since F1 returned in 2014."]},
  "silverstone":{name:"Silverstone",full:"Silverstone Circuit",city:"Silverstone",flag:"gb",length:5.891,turns:18,firstGP:1950,bits:[
    "<b>Where it all began.</b> Silverstone hosted the first ever Formula 1 World Championship race, on 13 May 1950.",
    "<b>An old airfield.</b> The track was built on a Second World War RAF bomber base, and the first layouts used its runways.",
    "<b>Maggotts, Becketts and Chapel.</b> This flick left-right-left-right is one of the fastest series of direction changes in F1.",
    "<b>Fast and flowing.</b> Most of the lap is at high speed: the slowest point of the pole lap was {VMIN} km/h."]},
  "spa":{name:"Spa",full:"Circuit de Spa-Francorchamps",city:"Stavelot",flag:"be",length:7.004,turns:20,firstGP:1950,bits:[
    "<b>The longest lap of the year,</b> at just over 7 km through the forests of the Ardennes.",
    "<b>Eau Rouge and Raidillon.</b> Cars plunge into a dip and then climb steeply uphill through this left-right-left, almost flat out.",
    "<b>Rain on one side, sun on the other.</b> The lap is so long that it can be raining on one part of the track and dry on another.",
    "<b>A real roller coaster.</b> The pole lap covers {ELEV} m between its lowest and highest points, the most of any track here.",
    "<b>Flat out for {FT}% of the lap</b> on the pole lap."]},
  "hungaroring":{name:"Hungaroring",full:"Hungaroring",city:"Mogyoród",flag:"hu",length:4.381,turns:14,firstGP:1986,bits:[
    "<b>Behind the Iron Curtain.</b> In 1986 it hosted the first Formula 1 race in a communist country.",
    "<b>\"Monaco without the walls\".</b> It's tight and twisty, so overtaking is hard and qualifying matters a lot.",
    "<b>Built in a valley.</b> Fans on the hillsides can see much of the lap from one spot.",
    "<b>Busy on the pedals.</b> The pole lap was at full throttle for only {FT}% of the lap, one of the lowest figures of the year."]},
  "zandvoort":{name:"Zandvoort",full:"Circuit Zandvoort",city:"Zandvoort",flag:"nl",length:4.259,turns:14,firstGP:1952,bits:[
    "<b>In the dunes.</b> The circuit winds through the sand dunes just behind the North Sea beach.",
    "<b>Back after 36 years.</b> F1 returned in 2021 after last racing here in 1985.",
    "<b>Banked corners.</b> Turn 3 and the final corner are banked at up to 19 degrees, far steeper than most F1 corners.",
    "<b>A sea of orange.</b> Packed with Max Verstappen's fans, it's one of the loudest crowds of the season."]},
  "monza":{name:"Monza",full:"Autodromo Nazionale Monza",city:"Monza",flag:"it",length:5.793,turns:11,firstGP:1950,bits:[
    "<b>The Temple of Speed.</b> On the pole lap the car was at full throttle for {FT}% of the lap, the most of any track here.",
    "<b>More world championship Grands Prix than anywhere else.</b> Monza has been on the calendar almost every year since 1950.",
    "<b>Built in 1922</b> inside the royal park of Monza. The old banked oval still stands next to the modern track.",
    "<b>Low downforce.</b> Teams bring their slimmest wings here, and the pole lap reached {VMAX} km/h."]},
  "madring":{name:"Madring",full:"Madring",city:"Madrid",flag:"es",length:5.414,turns:22,firstGP:2026,bits:[
    "<b>Brand new for 2026.</b> Part street circuit, part purpose-built, it runs around the IFEMA exhibition centre in Madrid.",
    "<b>The Spanish Grand Prix comes to Madrid</b> for the first time since 1981, when it was held at Jarama.",
    "<b>La Monumental.</b> Its signature corner is a long, banked turn.",
    "<b>Lots of corners.</b> With 22 turns, it has more corners than any other track on the 2026 calendar."]},
  "baku":{name:"Baku",full:"Baku City Circuit",city:"Baku",flag:"az",length:6.003,turns:20,firstGP:2016,bits:[
    "<b>Two tracks in one.</b> A flat-out run of about 2.2 km along the seafront meets a tight, twisty section past the old city walls.",
    "<b>The castle section.</b> At its narrowest, near Turn 8, the track is only about 7.6 m wide.",
    "<b>First race in 2016,</b> when it hosted the European Grand Prix, before becoming the Azerbaijan Grand Prix in 2017.",
    "<b>Top speed.</b> The pole lap hit {VMAX} km/h on the long run to the finish line."]},
  "sepang":{name:"Sepang",full:"Sepang International Circuit",city:"Sepang",flag:"my",length:5.543,turns:15,firstGP:1999,bits:[
    "<b>The first of a new generation.</b> Opened in 1999, it was the first F1 track designed by Hermann Tilke, who went on to design many more.",
    "<b>Home of the Malaysian Grand Prix</b> from 1999 to 2017.",
    "<b>Heat, humidity and sudden storms.</b> Tropical downpours can soak the track within minutes.",
    "<b>Two long straights</b> meet at the tight final hairpin, side by side in front of the main grandstand."]},
  "marina-bay":{name:"Marina Bay",full:"Marina Bay Street Circuit",city:"Singapore",flag:"sg",length:4.940,turns:19,firstGP:2008,bits:[
    "<b>F1's first night race,</b> held in 2008 under floodlights through the city centre.",
    "<b>Brutal on drivers.</b> Heat, humidity and a long race make it one of the most physically demanding of the year.",
    "<b>A new layout in 2023.</b> The tight section under a grandstand at the old Turns 16–19 was replaced by a straight, shortening the lap.",
    "<b>Corner after corner.</b> {DRV}'s pole lap used {GEARS} gear changes."]},
  "cota":{name:"Austin",full:"Circuit of the Americas",city:"Austin",flag:"us",length:5.513,turns:20,firstGP:2012,bits:[
    "<b>A wall of a first corner.</b> Turn 1 is a blind hairpin at the top of a steep climb from the start line.",
    "<b>Greatest hits.</b> The fast esses in the first sector were inspired by famous corners elsewhere, such as Silverstone's Maggotts and Becketts.",
    "<b>F1 back in America.</b> Opened in 2012, it gave the United States Grand Prix a permanent home.",
    "<b>Up and down.</b> The pole lap covers {ELEV} m from lowest to highest point."]},
  "mexico-city":{name:"Mexico City",full:"Autódromo Hermanos Rodríguez",city:"Mexico City",flag:"mx",length:4.304,turns:17,firstGP:1963,bits:[
    "<b>Thin air.</b> At about 2,200 m above sea level, there's less drag and less downforce. The pole lap hit {VMAX} km/h, the highest top speed of any track here.",
    "<b>Through a stadium.</b> The lap passes through the Foro Sol, a former baseball stadium, in front of a huge grandstand.",
    "<b>Named after two brothers,</b> Ricardo and Pedro Rodríguez, Mexico's racing heroes of the 1960s.",
    "<b>Engines and brakes struggle to stay cool</b> in the thin air, so teams open up their cooling."]},
  "interlagos":{name:"Interlagos",full:"Autódromo José Carlos Pace",city:"São Paulo",flag:"br",length:4.309,turns:15,firstGP:1973,bits:[
    "<b>\"Between lakes\".</b> That's what Interlagos means; the circuit sits between two reservoirs in São Paulo.",
    "<b>Anti-clockwise,</b> one of the few tracks on the calendar to run that way, which tests drivers' necks.",
    "<b>Named after José Carlos Pace,</b> the Brazilian driver who won here in 1975.",
    "<b>A natural bowl.</b> The lap rises and falls {ELEV} m, from the Senna S down to the Juncão and back up the hill."]},
  "las-vegas":{name:"Las Vegas",full:"Las Vegas Strip Circuit",city:"Las Vegas",flag:"us",length:6.201,turns:17,firstGP:2023,bits:[
    "<b>Down the Strip at night.</b> Cars race on public roads, past the casinos of the Las Vegas Strip.",
    "<b>Not Vegas's first F1 race.</b> In 1981 and 1982, the Caesars Palace Grand Prix was held in a hotel car park.",
    "<b>A very long lap,</b> second only to Spa, with a long flat-out run down the Strip.",
    "<b>Wet in 2025.</b> This lap is Lando Norris's 2025 pole, set on a wet track, so it's slower than a dry lap would be."]},
  "lusail":{name:"Lusail",full:"Lusail International Circuit",city:"Lusail",flag:"qa",length:5.419,turns:16,firstGP:2021,bits:[
    "<b>Built for motorbikes.</b> The circuit opened in 2004 for MotoGP and first hosted F1 in 2021.",
    "<b>A floodlit night race</b> in the desert north of Doha.",
    "<b>Fast, flowing corners</b> one after another make it very hard on tyres and on drivers' necks.",
    "<b>Hardly any slow corners.</b> The slowest point of the pole lap was {VMIN} km/h."]},
  "yas-marina":{name:"Yas Marina",full:"Yas Marina Circuit",city:"Abu Dhabi",flag:"ae",length:5.281,turns:16,firstGP:2009,bits:[
    "<b>Day into night.</b> The race starts in daylight and finishes under floodlights.",
    "<b>A tunnel for the pit lane.</b> The pit exit dives under the track before rejoining.",
    "<b>The finale.</b> It has hosted the last race of the season most years, including the 2021 title decider between Max Verstappen and Lewis Hamilton.",
    "<b>Redesigned in 2021</b> to remove slow corners and give more chances to overtake."]},
  /* rd:0 = not on the 2026 calendar: returning in 2027, or a recent circuit. The rest of their facts are in #wallData. */
  "bahrain":{name:"Bahrain",full:"Bahrain International Circuit",city:"Sakhir",flag:"bh",length:5.412,turns:15,firstGP:2004,bits:[
    "<b>First in the Middle East.</b> Bahrain hosted the region's first Grand Prix in 2004, and Michael Schumacher won it.",
    "<b>A race under lights since 2014.</b> It starts around sunset, so the track cools as the race goes on.",
    "<b>Hard on tyres and brakes.</b> The rough surface wears the rear tyres, desert sand blows onto the track, and long straights end in heavy braking zones.",
    "<b>A second, much shorter F1 lap.</b> The 2020 Sakhir Grand Prix used the 3.543 km outer circuit. Sergio Pérez won it, his first F1 victory.",
    "<b>Not as flat as it looks.</b> The pole lap rises and falls {ELEV} m."]},
  "jeddah":{name:"Jeddah",full:"Jeddah Corniche Circuit",city:"Jeddah",flag:"sa",length:6.174,turns:27,firstGP:2021,bits:[
    "<b>27 corners,</b> more than any other circuit on the calendar.",
    "<b>A street circuit at racetrack speed.</b> {DRV}'s {YEAR} pole lap topped out at {VMAX} km/h and never dropped below {VMIN} km/h.",
    "<b>Flat out between the walls.</b> The car was at full throttle for {FT}% of the lap, through long runs of fast, blind bends.",
    "<b>Beside the Red Sea.</b> The track follows Jeddah's waterfront, the Corniche, and climbs only {ELEV} m from its lowest to its highest point.",
    "<b>First raced in December 2021,</b> when Lewis Hamilton beat Max Verstappen to arrive at the final round level on points."]},
  "portimao":{name:"Portimão",full:"Algarve International Circuit",city:"Portimão",flag:"pt",length:4.653,turns:15,firstGP:2020,bits:[
    "<b>The rollercoaster.</b> The lap rises and falls {ELEV} m over crests and blind drops, all the way round.",
    "<b>Record breaker.</b> Lewis Hamilton won here in 2020 for his 92nd victory, passing Michael Schumacher's record of 91.",
    "<b>It joined F1 in the pandemic.</b> Portugal had been off the calendar since 1996 when Portimão stepped in for 2020 and 2021.",
    "<b>Back in 2027,</b> as round 9 of the season.",
    "<b>A plunge onto the straight.</b> The last corner is a long, fast right-hander that drops downhill towards the finish line."]},
  "istanbul":{name:"Istanbul",full:"Istanbul Park",city:"Istanbul",flag:"tr",length:5.338,turns:14,firstGP:2005,bits:[
    "<b>Turn 8.</b> One long left-hander with four apexes, taken at high speed. It's one of the most famous corners of modern F1.",
    "<b>Felipe Massa's track.</b> He won here three years in a row, from 2006 to 2008.",
    "<b>Where Hamilton matched Schumacher.</b> His 2020 win in the wet sealed a seventh world title.",
    "<b>Anti-clockwise and hilly.</b> The lap turns the opposite way to most circuits and covers {ELEV} m from lowest to highest point.",
    "<b>Back in 2027,</b> for the first time since 2021."]},
  "imola":{name:"Imola",full:"Autodromo Enzo e Dino Ferrari",city:"Imola",flag:"it",length:4.909,turns:19,firstGP:1980,bits:[
    "<b>Named after Enzo Ferrari and his son Dino.</b> Ferrari's home, Maranello, is under 100 km away.",
    "<b>Three different Grands Prix.</b> It hosted the Italian Grand Prix in 1980, the San Marino Grand Prix from 1981 to 2006, and the Emilia Romagna Grand Prix from 2020.",
    "<b>The weekend that changed F1.</b> Roland Ratzenberger and Ayrton Senna lost their lives here in 1994. The Tamburello corner was rebuilt as a chicane, and safety rules changed across the sport.",
    "<b>Schumacher's seven.</b> Michael Schumacher won here seven times, more than anyone else.",
    "<b>Up into the hills.</b> The lap climbs and drops {ELEV} m."]},
  "paul-ricard":{name:"Paul Ricard",full:"Circuit Paul Ricard",city:"Le Castellet",flag:"fr",length:5.842,turns:15,firstGP:1971,bits:[
    "<b>The stripes have a job.</b> The blue and red bands beside the track are abrasive, to slow down cars that run wide.",
    "<b>The Mistral straight.</b> Named after the strong local wind, it's split by a chicane in the F1 layout.",
    "<b>Built by a drinks maker.</b> Paul Ricard, who made his name with pastis, opened the circuit in 1970.",
    "<b>Alain Prost's home win record.</b> He won here four times.",
    "<b>Last raced in 2022,</b> when Max Verstappen won the French Grand Prix."]},
  "sochi":{name:"Sochi",full:"Sochi Autodrom",city:"Sochi",flag:"ru",length:5.848,turns:18,firstGP:2014,bits:[
    "<b>An Olympic park with a race track.</b> The lap winds around the venues of the 2014 Winter Olympics.",
    "<b>Mercedes won every race here,</b> eight out of eight from 2014 to 2021.",
    "<b>Hamilton's 100th.</b> Lewis Hamilton took his 100th Grand Prix win here in 2021, after late rain caught out leader Lando Norris.",
    "<b>Pancake flat.</b> The lap changes height by only {ELEV} m.",
    "<b>Off the calendar.</b> F1 cancelled the 2022 race and ended its contract with Russia's promoter."]}
};
// which round of the season on show each circuit hosts (0: not on its calendar; the facts are in #wallData)
Object.keys(TRACK_INFO).forEach(k=>{TRACK_INFO[k].rd=(RACES.find(r=>r.track===k)||{rd:0}).rd});
const TRACK_SOURCES=[["Wikipedia: List of Formula One circuits","https://en.wikipedia.org/wiki/List_of_Formula_One_circuits"],["Sky Sports Albert Park guide","https://www.skysports.com/f1/grandprix/australia/circuit-guide"],["Autosport on Albert Park's 2022 changes","https://www.autosport.com/f1/news/f1-australian-gp-track-changes-albert-park/9517500/"]];
const TK={ready:false,slug:"albert-park",data:null,mode:"3d",cam:"orbit",t:0,rate:1,playing:!reduce,speedMap:true,night:(()=>{try{return localStorage.getItem("pw-tk-day")!=="1"}catch(e){return true}})(),ex:10,raf:0,last:0,
  three:null,v2:{s:1,rot:0,ox:0,oy:0},labels:[],hintT:0};
const TK_W=13; /* track width in metres */
function tkVisible(){return !$("#p-tracks").hidden&&!$("#tkDetail").hidden&&!document.hidden}
function tkSpeedCol(v){ /* red slow → amber → yellow → green → blue fast */
  const st=[[90,[225,6,0]],[150,[255,138,0]],[210,[255,201,60]],[270,[47,212,128]],[330,[56,182,255]]];
  if(v<=st[0][0])return st[0][1];for(let i=1;i<st.length;i++)if(v<=st[i][0]){const f=(v-st[i-1][0])/(st[i][0]-st[i-1][0]);return st[i-1][1].map((c,k)=>Math.round(c+(st[i][1][k]-c)*f))}
  return st[st.length-1][1];
}
function tkSlugFromHash(){const m=location.pathname.match(/^\/tracks\/([\w-]+)/);return m&&TRACK_INFO[m[1]]?m[1]:null}
/* /tracks is the wall of circuits; /tracks/<circuit> opens the 3D explorer, or a page of facts where there is no telemetry */
const WALL_FACTS=(()=>{try{return JSON.parse($("#wallData").textContent)}catch(e){return{}}})();
function tkRoute(){
  const s=(location.pathname.match(/^\/tracks\/([\w-]+)/)||[])[1],has=o=>Object.prototype.hasOwnProperty.call(o,s||"");
  const view=has(TRACK_INFO)?"3d":has(WALL_FACTS)?"flat":"wall";
  if(view!=="3d"&&TK.full)tkExitFull();
  $("#tkWall").hidden=view!=="wall";$("#tkFlat").hidden=view!=="flat";$("#tkDetail").hidden=view!=="3d";
  if(view==="3d")tkInit();else if(view==="flat")cwFlat(s);
  cwInit();
}
let cwIO=null;
function cwInit(){  // each outline draws itself when it scrolls into view; the car only runs while it can be seen
  const cards=[...document.querySelectorAll("#tkWall .cw,#tkFlat .cw-big")];
  if(reduce||!("IntersectionObserver" in window)){cards.forEach(c=>c.classList.add("in"));return}
  if(!cwIO)cwIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add("in");e.target.classList.toggle("run",e.isIntersecting)}),{rootMargin:"40px 0px",threshold:.15});
  cards.forEach(c=>{if(!c.dataset.io){c.dataset.io=1;c.classList.add("draw");cwIO.observe(c)}});
}
function cwFlat(s){
  const f=WALL_FACTS[s],a=$(`#tkWall .cw[href="/tracks/${s}"]`),box=$("#tkFlat");if(cwIO)box.querySelectorAll(".cw-big").forEach(x=>cwIO.unobserve(x));
  const cell=(k,v,sub)=>`<div><span>${k}</span><b>${v}</b>${sub?`<small>${sub}</small>`:""}</div>`;
  box.innerHTML=`<a class="cw-back" href="/tracks">‹ All F1 circuits</a>
    <div class="cw-fh"><h2>${esc(f.full)}</h2><p>${a.querySelector(".flag").outerHTML} ${esc(f.place)}${f.rd?` · Round ${f.rd} of 2027, ${esc(offDate(f.weekend[0],f.weekend[1]))}`:" · not on the 2027 calendar"}</p></div>
    <div class="cw-big" style="${a.getAttribute("style")}">${a.querySelector("svg").outerHTML.replace(/<defs>.*?<\/defs>/s,"")}</div>
    <div class="cw-facts">${cell("Lap",f.length+" km")}${cell("Corners",f.turns)}${cell("Race laps",f.laps)}${cell("Direction",f.dir)}${cell("First race",f.first)}${cell("Races held",f.races)}${cell("Last winner",esc(f.last[1]),f.last[0])}${cell("Most wins",esc(f.most[0]),f.most[1]===1?"1 win each":f.most[1]+" wins")}</div>
    <p class="cw-src">There's no 3D lap for this circuit yet.${f.rd?` See the <a href="${esc(f.page)}">${esc(f.gp)} times in India and past winners</a>.`:""}</p>`;
}
function tkDefaultSlug(){return(LIVE.RACES.find(r=>r.rd===LIVE.COMPLETED+1)||LIVE.RACES[0]).track}  // where F1 goes next
function tkInit(){
  if(TK.ready){const want=tkSlugFromHash();if(want&&want!==TK.slug)tkLoad(want);else{tkResize();tkLoop()}return}
  TK.ready=true;
  const pick=$("#tkPick");
  const grids=[...document.querySelectorAll("#tkWall .cw-grid")].map(g=>[...g.querySelectorAll(".cw")].map(a=>a.getAttribute("href").split("/").pop()));
  const order=[...(grids[0]||[]),...(grids[1]||[])],at=k=>{const i=order.indexOf(k);return i<0?99:i},next=tkDefaultSlug();
  pick.innerHTML=Object.entries(TRACK_INFO).sort((a,b)=>at(a[0])-at(b[0])).map(([k,t])=>{const rd=(grids[0]||[]).indexOf(k)+1;return`<button type="button" role="tab" data-track="${k}" aria-selected="false"><svg class="tk-th" viewBox="0 0 240 150" aria-hidden="true"><use href="#cw-${k}"/></svg><span><b>${FLAG(t.flag,20)}${esc(t.name)}</b><small>${rd?"2027 · Round "+rd:"Not in 2027"}${k===next?'<i class="nx">NEXT</i>':""}</small></span></button>`}).join("");
  TK.order=[...pick.querySelectorAll("[data-track]")].map(b=>b.dataset.track);
  const hop=k=>{const i=TK.order.indexOf(TK.slug);tkLoad(TK.order[(i+k+TK.order.length)%TK.order.length])};
  $("#tkPrev").addEventListener("click",()=>hop(-1));$("#tkNext").addEventListener("click",()=>hop(1));
  $("#tkNight").addEventListener("click",()=>{TK.night=!TK.night;try{localStorage.setItem("pw-tk-day",TK.night?"0":"1")}catch(e){}tkNightBtn();if(TK.three&&TK.data){TK.three.setNight(TK.night);tkFrame(0,true)}});tkNightBtn();
  $("#tkRide").addEventListener("click",()=>{pwTrack("circuits/ride/"+TK.slug);if(TK.mode!=="3d")tkMode("3d");TK.t=0;TK.playing=true;tkPlayBtn();tkCam("chase");tkFrame(0,true)});
  const prof=$("#tkProfile"),seek=e=>{const d=TK.data,pr=TK.prof;if(!d||!pr)return;const r=prof.getBoundingClientRect(),s=pr.S(e.clientX-r.left);let i=d.cum.findIndex(c=>c>=s);if(i<0)i=d.n-1;TK.t=Math.min(d.lapTime-.01,Math.max(0,d.T[i]));tkFrame(0,true)};
  prof.addEventListener("pointerdown",e=>{prof.setPointerCapture(e.pointerId);TK.seek=true;seek(e)});prof.addEventListener("pointermove",e=>{if(TK.seek)seek(e)});["pointerup","pointercancel"].forEach(t=>prof.addEventListener(t,()=>{TK.seek=false}));
  pick.addEventListener("click",e=>{const b=e.target.closest("[data-track]");if(b&&b.dataset.track!==TK.slug)tkLoad(b.dataset.track)});
  $("#tk3dBtn").addEventListener("click",()=>tkMode("3d"));$("#tk2dBtn").addEventListener("click",()=>tkMode("2d"));
  document.querySelectorAll("#tkCamSeg [data-cam]").forEach(b=>b.addEventListener("click",()=>tkCam(b.dataset.cam)));
  document.querySelectorAll("#tkRate [data-rate]").forEach(b=>b.addEventListener("click",()=>{TK.rate=+b.dataset.rate;document.querySelectorAll("#tkRate [data-rate]").forEach(x=>x.setAttribute("aria-pressed",x===b))}));
  $("#tkPlay").addEventListener("click",()=>{TK.playing=!TK.playing;tkPlayBtn()});
  $("#tkScrub").addEventListener("input",e=>{if(!TK.data)return;TK.t=e.target.value/1000*TK.data.lapTime;tkFrame(0,true)});
  $("#tkSpeedMap").addEventListener("change",e=>{TK.speedMap=e.target.checked;$("#tkLegend").hidden=!TK.speedMap;if(TK.three)TK.three.setSpeed(TK.speedMap);tkFrame(0,true)});
  $("#tkEx").addEventListener("input",e=>{TK.ex=+e.target.value;$("#tkExV").textContent=TK.ex+"×";clearTimeout(TK.exT);TK.exT=setTimeout(()=>{if(TK.three&&TK.data){TK.three.setEx(TK.ex);tkFrame(0,true)}},140)});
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
  document.querySelectorAll("#tkPick [data-track]").forEach(b=>{const on=b.dataset.track===slug;b.classList.toggle("on",on);b.setAttribute("aria-selected",on);if(on){const k=b.parentElement;k.scrollTo({left:b.offsetLeft-k.offsetLeft-(k.clientWidth-b.offsetWidth)/2,behavior:first||reduce?"auto":"smooth"})}});
  if(!first||tkSlugFromHash())history.replaceState(null,"","/tracks/"+slug);
  $("#tkLoading").hidden=false;$("#tkLoading").innerHTML=`<svg viewBox="0 0 240 150" aria-hidden="true"><use href="#cw-${slug}"/></svg><span>Building the circuit…</span>`;tkTitle(slug);
  fetch(`/data/tracks/${slug}.json`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{
    if(id!==TK.loadId)return;
    TK.data=d;TK.t=0;tkPrep(d);tkFacts();
    /* pick a height exaggeration that makes the hills readable without turning them into mountains */
    TK.ex=Math.max(1,Math.min(10,Math.round(d.span*0.022/Math.max(0.5,d.stats.elev))));$("#tkEx").value=TK.ex;$("#tkExV").textContent=TK.ex+"×";
    const go3d=()=>{TK.three.setSpeed(TK.speedMap);tkApply3d();tkMode(TK.mode==="2d"&&!first?"2d":"3d")};
    const p=TK.three?Promise.resolve(go3d()):tkLoadThree().then(go3d).catch(err=>{console.warn("3D unavailable",err);$("#tk3dBtn").disabled=true;$("#tk3dBtn").title="3D isn't available in this browser";tkMode("2d")});
    return p.then(()=>{tkFit2d();tkDrawProfile();$("#tkLoading").hidden=true;tkFrame(0,true);tkLoop()});
  }).catch(err=>{console.error(err);if(id===TK.loadId)$("#tkLoading").textContent="Couldn't load this circuit. Please try again."});
}
function tkLoadThree(){  // the 3D scene lives in assets/circuits/scene.js and loads the first time a circuit is opened
  if(TK.three)return Promise.resolve();
  const gl=(()=>{try{return !!document.createElement("canvas").getContext("webgl2")}catch(e){return false}})();
  if(!gl)return Promise.reject(new Error("no webgl2"));
  return import("/assets/circuits/scene.js").then(m=>m.create($("#tk3d"),{reduced:reduce})).then(x=>{TK.three=x;x.onTouch(()=>{$("#tkHint").style.opacity=0});if(TK.drag==="move")x.drag(true);tkResize()});
}
function tkNightBtn(){const b=$("#tkNight");b.setAttribute("aria-pressed",TK.night);$("#tkStage").classList.toggle("day",!TK.night)}
function tkTitle(slug){
  const I=TRACK_INFO[slug],a=$(`#tkWall .cw[href="/tracks/${slug}"]`),n=TK.order?TK.order.indexOf(slug)+1:0,on27=a&&a.closest(".cw-grid")===$("#tkWall .cw-grid");
  $("#tkKick").innerHTML=`${FLAG(I.flag,28)}<span>${on27?`Round ${n} of 2027`:"Not on the 2027 calendar"} · ${esc(I.city)}</span>`;
  $("#tkName").textContent=I.name;$("#tkFull").textContent=I.full;
  $("#tkChips").innerHTML=`<span><b>${I.length.toFixed(3)}</b> km</span><span><b>${I.turns}</b> corners</span>`;
}
function tkPrep(d){
  const P=d.pts;d.n=P.length;d.T=P.map(p=>p[3]);
  d.span=Math.max(...P.map(p=>Math.abs(p[0])),...P.map(p=>Math.abs(p[1])))*2;
  d.cum=[0];for(let i=1;i<d.n;i++)d.cum.push(d.cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  /* labels only for the corners drivers brake for */
  d.labelCorners=d.corners.filter(c=>c.v<250);
  const slowest=d.corners.reduce((a,c)=>c.v<a.v?c:a,d.corners[0]);
  $("#tkLabels").innerHTML=d.labelCorners.map(c=>`<div class="tk-lab${c===slowest?" slow":""}" style="--c:rgb(${tkSpeedCol(c.v).join(",")})"><b>${c.v}</b><small>${["","1st","2nd","3rd","4th","5th","6th","7th","8th"][c.gear]||c.gear}</small></div>`).join("");
  TK.labels=[...$("#tkLabels").children];TK.labelOrder=d.labelCorners.map((c,j)=>j).sort((a,b)=>d.labelCorners[a].v-d.labelCorners[b].v);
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
  $("#tk3d").hidden=m!=="3d";$("#tk2d").hidden=m!=="2d";$("#tkCamSeg").hidden=m!=="3d";$("#tkNight").hidden=m!=="3d";$("#tkRide").hidden=m!=="3d";$("#tkStage").classList.toggle("flat",m!=="3d");if(m!=="3d")TK.labels&&TK.labels.forEach(l=>l.style.opacity=1);$("#tkExWrap").hidden=m!=="3d";$("#tkDragSeg").hidden=m!=="3d";
  const touch=matchMedia("(pointer:coarse)").matches;$("#tkHint").textContent=touch?(m==="3d"?(TK.drag==="move"?"Drag to move · Pinch to zoom · Tap Rotate to tilt again":"Drag to rotate · Pinch to zoom"):"Drag to move · Pinch to zoom · Twist to rotate"):(m==="3d"?(TK.drag==="move"?"Drag to move · Scroll to zoom · Shift-drag to rotate":"Drag to rotate · Scroll to zoom · Shift-drag to slide"):"Drag to move · Scroll to zoom · Shift-drag to rotate");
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
  const w=$("#tkWinBtn");w.title=TK.full?"Exit full view (Esc)":"Fill this browser window (Esc to exit)";w.setAttribute("aria-label",TK.full?"Exit full view":"Full window")}
function tkSideTitle(){const d=TK.data;if(!d||typeof TRACK_INFO==="undefined")return;const I=TRACK_INFO[d.slug];if(!I)return;
  $("#tkSideKick").textContent=`${I.city||""}${I.length?" · "+I.length.toFixed(3)+" km":""}`;$("#tkSideName").textContent=I.full||I.name||d.slug}
function tkResize(){
  const st=$("#tkStage");if(!st)return;const w=st.clientWidth,h=st.clientHeight;if(!w||!h)return;
  const dpr=Math.min(devicePixelRatio||1,2);
  const c=$("#tk2d");c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);TK.v2.dpr=dpr;
  if(TK.three){TK.three.size(w,h);if(TK.three.S.d&&TK.cam==="orbit"&&!TK.three.S.touched&&!TK.three.S.intro)TK.three.setCam("orbit")}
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
  $("#tkSpd").textContent=c.spd;$("#tkGear").textContent=c.gear||"N";$("#tkThr").style.width=Math.round(c.thr)+"%";$("#tkBrk").style.width=c.brk?"100%":"0";{const a=$("#tkArc"),v=Math.min(1,c.spd/350);a.style.strokeDasharray=`${(v*100).toFixed(1)} 200`;a.style.stroke=`rgb(${tkSpeedCol(c.spd).join(",")})`}
  if(dt||force)$("#tkScrub").value=Math.round(TK.t/d.lapTime*1000);
  if(TK.mode==="3d")tkRender3d(c,dt);else tkDraw2d(c);
  tkProfileMarker(c);
}

/* ---------- 3D (assets/circuits/scene.js) ---------- */
function tkApply3d(){TK.three.set(TK.data,{ex:TK.ex,night:TK.night});tkCam(TK.cam,true,true)}
/* what a one-finger / left-button drag does in 3D: rotate (default) or move the map; the other gesture stays on Shift / right-drag */
function tkDrag(mode){
  TK.drag=mode;document.querySelectorAll("#tkDragSeg [data-drag]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.drag===mode));
  if(TK.three){TK.three.drag(mode==="move");if(mode==="move"&&TK.cam!=="orbit")tkCam("orbit")}  // following the car would pull the view straight back
  if(TK.mode)tkMode(TK.mode);
}
function tkCam(mode,reset,intro){
  TK.cam=mode;document.querySelectorAll("#tkCamSeg [data-cam]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.cam===mode));
  $("#tkStage").classList.toggle("riding",mode!=="orbit");
  if(TK.three&&TK.data){TK.three.S.s=tkAt(TK.t).dist;TK.three.setCam(mode,{intro})}
}
function tkRender3d(c,dt){
  const g=TK.three;if(!g||!g.S.d)return;g.frame(c,dt);
  /* corner speeds: the slowest corners first, and only where there is room */
  const st=$("#tkStage"),W=st.clientWidth,H=st.clientHeight,show=TK.cam==="orbit"||TK.cam==="follow",used=[];
  if(show&&!TK.full){const o=st.getBoundingClientRect();for(const q of ["#tkTitle","#tkHud"]){const r=$(q).getBoundingClientRect();if(r.width)used.push([r.left-o.left-4,r.top-o.top-4,r.right-o.left+4,r.bottom-o.top+4])}}
  TK.labelOrder.forEach(j=>{const el=TK.labels[j],v=show&&g.project(TK.data.labelCorners[j].i);let ok=!!v;
    if(ok){const x=(v[0]+1)/2*W,y=(1-v[1])/2*H,b=[x-29,y-44,x+29,y];ok=x>26&&x<W-26&&y>44&&y<H-6&&!used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]);
      if(ok){used.push(b);el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`}}
    el.style.opacity=ok?1:0});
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
  if(TK.speedMap){ctx.lineCap="butt";ctx.globalAlpha=.16;ctx.lineWidth=w+26;for(let i=0;i<n;i+=3){const a=S[i],b=S[(i+3)%n];ctx.strokeStyle=`rgb(${tkSpeedCol(P[i][4]).join(",")})`;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}ctx.globalAlpha=1;ctx.lineCap="round"}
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
function tkDrawProfile(){  // speed on top, height below, both along the lap; drag on it to move the car
  const cv=$("#tkProfile"),d=TK.data;if(!cv||!d)return;const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;
  const dpr=Math.min(devicePixelRatio||1,2);cv.width=W*dpr;cv.height=H*dpr;const ctx=cv.getContext("2d",{willReadFrequently:true});ctx.setTransform(dpr,0,0,dpr,0,0);
  const L=d.cum[d.n-1],zs=d.pts.map(p=>p[2]),V=d.pts.map((p,i)=>{let q=0;for(let k=-3;k<=3;k++)q+=d.pts[(i+k+d.n)%d.n][4];return q/7}),zmax=Math.max(.5,...zs),l=46,r=14,mid=Math.round(H*.64),X=s=>l+s/L*(W-l-r),Y=v=>mid-8-(v-50)/300*(mid-26),Z=z=>H-7-(z/zmax)*(H-mid-22);
  ctx.clearRect(0,0,W,H);ctx.font='600 10.5px "JetBrains Mono",monospace';
  [100,200,300].forEach(v=>{ctx.fillStyle="#8C94A6";ctx.textAlign="right";ctx.fillText(v,l-8,Y(v)+4);ctx.fillStyle="rgba(140,150,175,.14)";ctx.fillRect(l,Y(v),W-l-r,1)});
  ctx.fillStyle="#8C94A6";ctx.textAlign="right";ctx.fillText(zmax.toFixed(0)+" m",l-8,Z(zmax)+7);
  for(let i=1;i<d.n;i++){const x0=X(d.cum[i-1]),x1=X(d.cum[i])+.6,c=tkSpeedCol(V[i]).join(",");
    ctx.fillStyle=`rgba(${c},.16)`;ctx.beginPath();ctx.moveTo(x0,mid-8);ctx.lineTo(x0,Y(V[i-1]));ctx.lineTo(x1,Y(V[i]));ctx.lineTo(x1,mid-8);ctx.fill();
    ctx.strokeStyle=`rgb(${c})`;ctx.lineWidth=2.2;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x0,Y(V[i-1]));ctx.lineTo(x1,Y(V[i]));ctx.stroke()}
  const g=ctx.createLinearGradient(0,Z(zmax),0,H);g.addColorStop(0,"rgba(130,150,190,.5)");g.addColorStop(1,"rgba(130,150,190,.08)");
  ctx.beginPath();ctx.moveTo(X(0),H);d.pts.forEach((p,i)=>ctx.lineTo(X(d.cum[i]),Z(p[2])));ctx.lineTo(X(L),H);ctx.closePath();ctx.fillStyle=g;ctx.fill();
  ctx.textAlign="left";ctx.fillStyle="#A9B2C3";ctx.font='700 10.5px "JetBrains Mono",monospace';ctx.fillText("SPEED, KM/H",l+2,12);ctx.fillText("HEIGHT",l+2,mid+7);
  TK.prof={X,Y,Z,S:x=>Math.max(0,Math.min(L,(x-l)/(W-l-r)*L)),img:ctx.getImageData(0,0,cv.width,cv.height)};
}
function tkProfileMarker(c){
  const cv=$("#tkProfile"),pr=TK.prof;if(!pr)return;const ctx=cv.getContext("2d");ctx.putImageData(pr.img,0,0);
  const dpr=cv.width/cv.clientWidth;ctx.setTransform(dpr,0,0,dpr,0,0);const x=pr.X(c.dist);
  ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,16);ctx.lineTo(x,cv.clientHeight);ctx.stroke();
  [pr.Y(c.spd),pr.Z(c.z)].forEach(y=>{ctx.fillStyle=TK.data.source.colour;ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke()});
}

/* ---------- facts ---------- */
function tkFacts(){
  const d=TK.data,I=TRACK_INFO[d.slug],W=I.rd?null:WALL_FACTS[d.slug],race=RACES.find(r=>r.rd===I.rd),rec=LAP_RECORD[d.slug]||(W&&W.rec),st=d.stats;
  const lt=d.lapTime,lm=Math.floor(lt/60),lts=lm+":"+(lt-lm*60).toFixed(3).padStart(6,"0");
  const win=race&&race.win?DRIVERS.find(x=>x.code===race.win):null;
  const laps=W?W.laps:d.slug==="monaco"?78:Math.ceil(305/I.length);
  const avg=Math.round(d.cum[d.n-1]/d.lapTime*3.6);
  const raceCard=win?[`${YEAR_NOW} winner`,`${win.first[0]}. ${win.last}`,race.time||""]:race?[`${YEAR_NOW} race`,race.race.toLocaleDateString(undefined,{day:"numeric",month:"short"}),race.rd===COMPLETED+1?"Next race":"Coming up"]:W?["Last winner",W.last[1],`${W.last[0]} · ${W.races} F1 race${W.races>1?"s":""} held here`]:["Race","–",""];
  const cards=[["Length",I.length.toFixed(3)+" km",`${laps} laps · ${(I.length*laps).toFixed(3)} km race`],["Corners",I.turns,I.full],
    ["Race lap record",rec?rec[0]:"–",rec?`${rec[1]}, ${rec[3]}`:""],[`${d.source.year} pole`,lts,d.source.driverName],raceCard,["First F1 race here",I.firstGP,I.city]];
  if(TK.full)tkSideTitle();
  $("#tkStats").innerHTML=cards.map(([k,v,s])=>`<div class="tk-stat"><span class="label">${k}</span><b>${esc(String(v))}</b><small>${esc(s)}</small></div>`).join("");
  const fill=b=>b.replace(/{ELEV}/g,st.elev).replace(/{VMAX}/g,st.vmax).replace(/{VMIN}/g,st.vmin).replace(/{FT}/g,st.fullThrottle).replace(/{DRV}/g,esc(d.source.driverName)).replace(/{GEARS}/g,st.gearChanges).replace(/{YEAR}/g,d.source.year);
  $("#tkBits").innerHTML=I.bits.map(b=>`<li>${fill(b)}</li>`).join("");
  $("#tkLapTitle").textContent=`${d.source.driverName}'s ${d.source.year} pole lap in numbers`;
  $("#tkNums").innerHTML=[[st.vmax+" km/h","top speed"],[st.vmin+" km/h","slowest point"],[avg+" km/h","average speed"],[st.fullThrottle+"%","of the lap at full throttle"],[st.gearChanges,"gear changes"],[st.elev+" m","from lowest to highest point"]]
    .map(([b,s])=>`<div><b>${b}</b><span>${s}</span></div>`).join("");
  $("#tkSrc").innerHTML=`Circuit shape, height and telemetry come from ${esc(d.source.driverName)}'s ${d.source.year} qualifying lap in ${d.source.via==="TracingInsights"?'<a href="https://github.com/TracingInsights-Archive" target="_blank" rel="noopener">TracingInsights</a>':'<a href="https://openf1.org" target="_blank" rel="noopener">OpenF1</a>'} data, so they can differ slightly from the official map${W?`. F1 didn't race here in ${YEAR_NOW}, so this is the pole lap from ${d.source.year}`:d.source.year<YEAR_NOW&&!(race&&race.win)?`. This circuit hasn't raced in ${YEAR_NOW} yet, so the lap is from ${d.source.year}`:""}. Hills in the 3D view are exaggerated, and the scenery around the track is illustrative. Facts: ${TRACK_SOURCES.filter(([t])=>d.slug==="albert-park"||!t.includes("Albert Park")).concat(W?[["F1DB","https://github.com/f1db/f1db"]]:[]).map(([t,u])=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(", ")}.`;
}

/* ================= LEARN F1 =================
   the page lives in assets/learn/ (learn.js + one 3D set per episode, words in content.json) and is loaded when the section opens */
let lnOn=false,lnMod=null;
function lnInit(){
  lnOn=true;window.PWLearnApp={CHAMPIONS:typeof CHAMPIONS!=="undefined"?CHAMPIONS:[],TEAMS,POINTS,esc,pwTrack,go,meta:()=>setRouteMeta(location.pathname.split("/").filter(Boolean).join("/"))};
  if(!lnMod)lnMod=import("/assets/learn/learn.js").catch(e=>{lnMod=null;throw e});
  lnMod.then(m=>{if(lnOn)return m.mount($("#p-learn"))}).catch(e=>console.warn("Learn:",e));
}
function lnLeave(){if(!lnOn)return;lnOn=false;if(lnMod)lnMod.then(m=>{if(!lnOn)m.leave()})}

/* ================= HEAD TO HEAD (assets/h2h/) ================= */
let hhOn=false,hhMod=null;
function hhInit(){
  hhOn=true;window.PWH2HApp={esc,pwTrack,go};
  if(!hhMod)hhMod=import("/assets/h2h/h2h.js").catch(e=>{hhMod=null;throw e});
  hhMod.then(m=>{if(hhOn)return m.mount($("#p-head-to-head .hh-host"))}).catch(e=>console.warn("Head to head:",e));
}
function hhLeave(){if(!hhOn)return;hhOn=false;if(hhMod)hhMod.then(m=>{if(!hhOn)m.leave()})}

/* ================= NAV TABS: scroll hints ================= */
function navFades(){const n=document.querySelector("nav.tabs");if(!n)return;const max=n.scrollWidth-n.clientWidth;
  n.classList.toggle("nav-fl",n.scrollLeft>4);n.classList.toggle("nav-fr",max>4&&n.scrollLeft<max-4)}
function navCenter(r){const n=document.querySelector("nav.tabs"),a=n&&n.querySelector(`a[href="${r==="standings"?"/":"/"+r}"]`);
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
const ROUTES=["news","standings","race-centre","replay","schedule","tracks","title-fight","travel","head-to-head","games","learn"];
/* each section's title and description: the browser tab here, and each address's own <head> (scripts/build_pages.py reads this line) */
const ROUTE_META={"news":{"t":"F1 news today: the latest Formula 1 headlines","d":"The latest Formula 1 news, rumours and paddock stories from Autosport, Sky Sports, BBC Sport, Formula1.com, The Race and more, one card per story, updated every five minutes, with links to the original reporting.","h":"F1 news: the latest Formula 1 stories","og":"news","sm":1},"standings":{"t":"F1 2026 standings live: drivers' and constructors' table","d":"Live Formula 1 2026 drivers' and constructors' standings, the next race countdown in your time zone, and the 2026 world champion.","h":"F1 2026 standings, live","og":"standings","c":"/formula-1-standings-2026/"},"race-centre":{"t":"F1 race replays 2026: lap times, tyres, telemetry and data","d":"Watch every 2026 F1 session again on a track map with live timing, then compare lap times, tyre strategies, pit stops, overtakes and telemetry. Free data downloads.","h":"F1 race centre: every 2026 session replayed, with the data behind it","og":"results","sm":1},"replay":{"t":"F1 2026 season recap: champions, standings and every race","d":"How the 2026 Formula 1 season finished: the champions, the top ten, the title fight replayed race by race, and every round's winner, highlights and replay.","h":"F1 2026 season recap","og":"champion-2026","sm":1},"schedule":{"t":"F1 2027 schedule: all 24 races and 10 sprints","d":"The 2027 F1 schedule, round by round: every race weekend's dates, sprint weekends, the returning Portuguese and Turkish Grands Prix, and a countdown to each race.","h":"F1 2027 schedule","og":"calendar","c":"/f1-calendar-2027/"},"tracks":{"t":"F1 circuits: every track layout, with 3D maps","d":"Every Formula 1 circuit on one page: all 24 tracks of the 2027 calendar and six recent ones, with length and corners. Open a circuit to fly around it in 3D on a real pole lap.","h":"F1 circuits","og":"circuits","c":"/circuits/"},"title-fight":{"t":"F1 2026 title fight: championship maths and points left","d":"The 2026 Formula 1 title maths: how the championship was decided, points still available and the fights for second place in both championships.","h":"F1 2026 title fight","og":"champions","sm":1},"travel":{"t":"F1 2027 trip planner: find a race for your budget","d":"Which 2027 Formula 1 race can you afford? Set a budget and see all 24 races light up, with ticket prices, flights, hotels, the best seats and how to get there.","h":"F1 2027 race travel planner","og":"travel","sm":1},"head-to-head":{"t":"F1 2026 head to head: compare any two drivers","d":"Compare any two F1 drivers of 2026: races, qualifying, points, wins, podiums and poles, round by round. Every teammate battle, from Antonelli vs Russell to Bottas vs Pérez.","h":"F1 2026 head to head","og":"standings","c":"/head-to-head","sm":1},"games":{"t":"Free F1 reaction test: can you beat Bottas's 0.201s?","d":"A free Formula 1 game: the real five-light start. Beat Valtteri Bottas's famous 0.201s getaway and share your time.","h":"F1 games","og":"reaction","c":"/f1-reaction-test/"},"games/reaction-test":{"t":"F1 reaction test: can you beat Bottas's 0.201s?","d":"Free F1 reaction time test with the real five-light start. Beat Valtteri Bottas's famous 0.201s start and share your time.","h":"F1 reaction test","og":"reaction","c":"/f1-reaction-test/"},"learn":{"t":"Learn F1: Formula 1 explained for beginners in nine short episodes","d":"New to Formula 1? Follow one red car through a race weekend in nine short episodes with 3D pictures: qualifying, the car, a lap, tyres, pit stops, the steering wheel and more.","h":"Learn F1: Formula 1 explained for beginners","og":"learn","c":"/learn-f1/"},"learn/about":{"t":"What is Formula 1? F1 explained for beginners","h":"What is Formula 1?","og":"learn-about","c":"/learn-f1/what-is-formula-1/"},"learn/weekend":{"t":"F1 race weekend explained: practice, qualifying, sprint and points","h":"F1 race weekend explained","og":"learn-weekend","c":"/learn-f1/race-weekend-format/"},"learn/trophies":{"t":"F1 trophies and championships explained","h":"F1 trophies and championships","og":"learn-trophies","c":"/learn-f1/trophies-and-championships/"},"learn/track":{"t":"F1 terms explained: apex, kerbs, chicanes, VSC and flags","h":"F1 track terms explained","og":"learn-track","c":"/learn-f1/track-terms/"},"learn/tyres":{"t":"F1 tyres explained: soft, medium, hard, inters and wets","h":"F1 tyres explained","og":"learn-tyres","c":"/learn-f1/f1-tyres-explained/"},"learn/wheel":{"t":"F1 steering wheel explained: every button and dial in 3D","h":"F1 steering wheel explained","og":"learn-wheel","c":"/learn-f1/f1-steering-wheel-buttons/"},"learn/tech":{"t":"2026 F1 car tech explained: active aero, overtake mode and ERS","h":"2026 F1 car tech explained","og":"learn-tech","c":"/learn-f1/f1-car-technology-2026/"},"learn/people":{"t":"Who's who in F1: drivers, engineers, pit crews and marshals","h":"The people of F1","og":"learn-people","c":"/learn-f1/people-of-f1/"},"privacy":{"t":"Privacy Policy","h":"Privacy Policy"},"terms":{"t":"Terms and Conditions","h":"Terms and Conditions"},"contact":{"t":"Contact us","h":"Contact us"},"about":{"t":"About Pit Wall F1","h":"About Pit Wall F1"},"learn/history":{"t":"The history of Formula 1 in 19 turning points and 3D cars","h":"A brief history of Formula 1","og":"learn","c":"/learn-f1/history-of-f1/"}};
const HOME_TITLE="Pit Wall F1 · Every F1 Stat, Every Lap, Every Track",HOME_H1="Pit Wall F1: live Formula 1 2026 standings, stats, race replays and 3D tracks";
if(tf27On())Object.assign(ROUTE_META["title-fight"],{t:"F1 2027 title fight: every driver starts on zero",h:"F1 2027 title fight"});
function routeMeta(h){const m=ROUTE_META[h];if(m)return m;const t=h.match(/^tracks\/([\w-]+)/);if(t&&typeof TRACK_INFO!=="undefined"&&TRACK_INFO[t[1]]){const I=TRACK_INFO[t[1]];return{t:`${I.full} in 3D: F1 track map and pole lap`,h:`${I.full} in 3D`,c:`/circuits/${t[1]}/`}}if(t&&typeof WALL_FACTS!=="undefined"&&WALL_FACTS[t[1]]){const F=WALL_FACTS[t[1]];return{t:`${F.full}: F1 track layout and facts`,h:F.full,c:"/circuits/"}}return ROUTE_META[h.split("/")[0]]||null}
function setRouteMeta(h){const m=h?routeMeta(h):null;document.title=m?`${m.t} · Pit Wall F1`:HOME_TITLE;const e=document.querySelector(".pw-h1");if(e)e.textContent=m?m.h:HOME_H1;
  const c=document.querySelector('link[rel="canonical"]');if(c&&!/^(privacy|terms|contact|about)$/.test(h))c.href="https://pitwallf1.in"+(m?(m.c||"/"+h):"/")}

/* ---------- F1 News (data: /api/news, refreshed every 5 minutes by netlify/functions/news-ingest.mjs) ---------- */
const NW_TEAMS=[["mercedes","Mercedes","#00D7B6"],["ferrari","Ferrari","#ED1131"],["mclaren","McLaren","#F47600"],["red-bull","Red Bull","#4781D7"],
  ["aston-martin","Aston Martin","#229971"],["alpine","Alpine","#00A1E8"],["williams","Williams","#1868DB"],["racing-bulls","Racing Bulls","#6C98FF"],
  ["haas","Haas","#9C9FA2"],["audi","Audi","#C9CED3"],["cadillac","Cadillac","#D4B26A"]];
const NW={q:"",key:[],data:null,at:0,shown:18,f:"all",timer:0,pending:null,focus:null,busy:false};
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
// stories that matter for longer than a week: our own short list (data/news-key.json), then the ones most outlets covered
function nwBig(){
  const box=$("#nwBig");if(!box)return;const show=NW.f==="all"&&!NW.q,day=864e5,now=Date.now();
  const L=NW.key.concat(((NW.data&&NW.data.stories)||[]).filter(s=>s.src.length>=3&&now-Date.parse(s.t)>1.5*day&&now-Date.parse(s.t)<45*day).sort((a,b)=>b.src.length-a.src.length||Date.parse(b.t)-Date.parse(a.t))).slice(0,8);
  box.hidden=!show||!L.length;if(box.hidden)return;
  box.innerHTML=`<h3>Big stories you may have missed</h3><div class="nw-row">${L.map(s=>{const tm=NW_TEAMS.find(t=>t[0]===s.teams[0]),go=s.src[0]?nwHref(s.src[0].u):"",key=!!s.car;
    const pic=key?`<img class="nw-car" src="/assets/home/car-${nwEsc(s.car)}-s.webp" alt="" loading="lazy">`:s.img&&nwHref(s.img.u)?`<img src="${nwEsc(nwHref(s.img.u))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`:"";
    return `<article class="nw-b${key?" nw-key":""}" data-id="${nwEsc(s.id)}" style="--tc:${tm?tm[2]:"var(--red)"}"><div class="nw-bp"${s.bg?` style="background:${nwEsc(s.bg)}"`:""}>${pic}</div><div class="nw-bt"><small>${nwEsc(tm?tm[1]:"Formula 1")}${key?"":" · "+s.src.length+" outlets"}</small><h4><a href="${nwEsc(go)}" target="_blank" rel="noopener">${nwEsc(s.h)}</a></h4>${s.s?`<p>${nwEsc(s.s)}</p>`:""}${key?`<p class="nw-bs">${s.src.map(x=>`<a href="${nwEsc(nwHref(x.u))}" target="_blank" rel="noopener">${nwEsc(x.n)}</a>`).join("")}</p>`:""}</div></article>`}).join("")}</div>`;
}
const nwFold=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const nwHit=(s,q)=>{const t=nwFold([s.h,s.s,s.k,s.teams.join(" "),s.drivers.join(" "),s.src.map(x=>x.n+" "+x.u.replace(/^https?:\/\/[^/]+/,"").replace(/[^a-z0-9]+/gi," ")).join(" ")].join(" "));return q.split(/\s+/).every(w=>t.includes(w))};
function nwFilters(){
  const box=$("#nwFilters");if(!box)return;const L=(NW.data&&NW.data.stories)||[],n=f=>L.filter(s=>nwIs(s,f)).length;
  const chip=(f,label,c,cls)=>`<button type="button" class="nw-chip${cls?" "+cls:""}${NW.data&&!n(f)?" nw-zero":""}" data-f="${f}" aria-pressed="${NW.f===f}"${c?` style="--c:${c}"`:""}>${c?"<i></i>":""}${label}${NW.data?` <small>${n(f)}</small>`:""}</button>`;
  box.innerHTML=chip("all","All F1 news")+chip("top","Top stories")+chip("rumour","Rumours")+NW_TEAMS.map((t,i)=>chip(t[0],t[1],t[2],i?"":"nw-sep")).join("");
}
function nwRender(){
  const feed=$("#nwFeed");if(!feed)return;
  if(!NW.data){feed.innerHTML='<div class="nw-sk"></div>'.repeat(6);return}
  nwBig();
  const Q=nwFold(NW.q).trim(),L=(Q?NW.key.concat(NW.data.stories):NW.data.stories).filter(s=>nwIs(s,NW.f)&&(!Q||nwHit(s,Q)));
  // the biggest story of the last day and a half (three or more outlets) stays on top, however many small ones came after it
  if(NW.f==="all"&&!Q){const top=L.filter(s=>s.src.length>=3&&s.img&&Date.now()-Date.parse(s.t)<36*36e5).sort((a,b)=>b.src.length-a.src.length||Date.parse(b.t)-Date.parse(a.t))[0];if(top){L.splice(L.indexOf(top),1);L.unshift(top)}}
  if(NW.focus){const i=L.findIndex(s=>s.id===NW.focus);if(i>=NW.shown)NW.shown=i+6}
  feed.setAttribute("aria-busy","false");
  const label=(NW_TEAMS.find(t=>t[0]===NW.f)||[0,NW.f==="top"?"top":NW.f==="rumour"?"rumour":""])[1];
  feed.innerHTML=L.length?L.slice(0,NW.shown).map((s,i)=>nwCard(s,i===0&&NW.f==="all"&&!Q&&!!s.img)).join(""):`<div class="nw-empty">${Q?`Nothing about “${nwEsc(NW.q.trim())}” in the stories we have.`:`No ${nwEsc(label)} stories in the last few days.`} <button type="button" class="nw-chip" data-f="all" data-clear aria-pressed="false">Show all F1 news</button></div>`;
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
      if(c){if("clear" in c.dataset){NW.q="";$("#nwQ").value=""}NW.f=c.dataset.f;NW.shown=18;const qs=NW.f==="all"?"":NW_TEAMS.some(t=>t[0]===NW.f)?"?team="+NW.f:"?f="+NW.f;history.replaceState(null,"","/news"+qs);nwFilters();nwRender();
        c.blur();try{window.goatcounter&&goatcounter.count({path:"news/filter/"+NW.f,title:"news filter",event:true})}catch(x){}return}
      const a=e.target.closest(".nw-card a[href],.nw-b a[href]");
      if(a){const card=a.closest("[data-id]");try{window.goatcounter&&goatcounter.count({path:"news/open/"+(card&&card.dataset.id),title:"news open",event:true})}catch(x){}}
    });
    let qt;$("#nwQ").addEventListener("input",e=>{clearTimeout(qt);qt=setTimeout(()=>{NW.q=e.target.value;NW.shown=18;nwRender();if(NW.q.trim().length>2)pwTrack("news-search")},160)});
    fetch("/data/news-key.json").then(r=>r.json()).then(d=>{NW.key=d.stories.filter(s=>!s.until||Date.parse(s.until)>Date.now());if(NW.data)nwRender();else nwBig()}).catch(()=>{});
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
function showOnly(id,home){  // put this section in the page and park the rest
  const main=$("main"),end=$("#panelEnd"),hero=$(".hero"),p=$("#"+id);
  if(home){if(hero.parentNode!==main)main.insertBefore(hero,main.querySelector(".pw-h1").nextSibling)}else if(hero.parentNode!==PARK)PARK.appendChild(hero);
  if(p.parentNode!==main)main.insertBefore(p,end);
  main.querySelectorAll(":scope > section.panel").forEach(x=>{if(x!==p)PARK.appendChild(x)});
  document.documentElement.classList.toggle("is-home",home);if(home)document.dispatchEvent(new Event("pw:home"));
}
function route(){
  const h=location.pathname.split("/").filter(Boolean).join("/");
  setRouteMeta(h);
  const isLegal=Object.prototype.hasOwnProperty.call(LEGAL_ROUTES,h);
  $("#p-legal").hidden=!isLegal;
  if(isLegal){showOnly("p-legal",false);ROUTES.forEach(x=>{$("#p-"+x).hidden=true});document.querySelectorAll("nav.tabs a").forEach(a=>a.removeAttribute("aria-current"));renderLegal(h);gmLeave();rcPause();lnLeave();hhLeave();scrollTo(0,0);return}
  const hb=h.split("/")[0],r=ROUTES.includes(hb)?hb:"standings";
  ROUTES.forEach(x=>{$("#p-"+x).hidden=x!==r});
  showOnly("p-"+r,h==="");
  {const cta=$("#learnCta");if(cta){if(r==="learn")cta.setAttribute("aria-current","page");else cta.removeAttribute("aria-current")}}
  navCenter(r);
  const navHref=r==="standings"?"/":"/"+r;
  document.querySelectorAll("nav.tabs a").forEach(a=>{if(a.getAttribute("href")===navHref)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  if(r==="standings")renderTower();
  if(r==="replay"){if(!replayDrawn){replayDrawn=true;rd=0;drawReplay();const sf=$("#p-replay .sf");if(sf&&!reduce){sf.classList.add("pre");onSeen(sf,.08,()=>sf.classList.remove("pre"))}onSeen($("#p-replay .replay"),.35,()=>setTimeout(()=>{if(!playing&&rd===0)play()},300))}renderCalendar(true)}
  if(r==="schedule")renderSchedule27(true);
  if(r==="title-fight"&&tf27On())renderTitle27();else if(r==="title-fight"){renderAlive();if(champDecided())renderTitleDecided();else evalScenario(false)}
  if(r==="travel")txInit();else txLeave();
  if(r==="games")gmInit();else gmLeave();
  if(r==="tracks")tkRoute();else if(typeof TK!=="undefined"&&TK.full)tkExitFull();
  if(r==="head-to-head")hhInit();else hhLeave();
  if(r==="learn")lnInit();else lnLeave();
  if(r==="news")nwInit();else nwLeave();
  if(r==="race-centre")rcInit();else rcPause();
}
/* clean URLs: /calendar, /tracks/monza, /games/reaction-test … are the app's sections (Netlify serves index.html for them) */
const APP_PATH=new RegExp("^/(?:(?:"+[...ROUTES,...Object.keys(LEGAL_ROUTES)].join("|")+")(?:/[\\w-]*)?)?/?$");
/* a link such as /replay#rpCal goes to that part of the section */
function hashTo(h){const t=document.getElementById(h);if(!t||!t.offsetParent)return false;t.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});return true}
function go(path,opt){
  opt=opt||{};if(path===location.pathname+location.search){if(opt.hash)hashTo(opt.hash);else if(opt.top)scrollTo({top:0,behavior:reduce?"auto":"smooth"});return}
  history[opt.replace?"replaceState":"pushState"](null,"",path);route();
  try{window.goatcounter&&window.goatcounter.count&&window.goatcounter.count({path:location.pathname})}catch(e){}
  if(opt.hash&&hashTo(opt.hash))return;
  if(opt.top||opt.scroll!==false)scrollTo({top:0,behavior:"auto"});  // a section starts at the top of its own page
}
document.addEventListener("click",e=>{
  if(e.defaultPrevented||e.button>0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest&&e.target.closest("a[href^='/']");if(!a||a.target||a.hasAttribute("download"))return;
  const u=new URL(a.href,location.href);if(u.origin!==location.origin||!APP_PATH.test(u.pathname))return;
  e.preventDefault();go(u.pathname+u.search,{scroll:u.pathname!=="/",top:u.pathname==="/"&&!u.hash,hash:u.hash.slice(1)});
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
const HLY={[YEAR_NOW]:SEED.hl||{}},HLP={};  // season -> round -> session -> video
const hlFor=(rd,y=YEAR_NOW)=>(HLY[y]||{})[String(rd)]||{};
// data/highlights.json holds the newest season with videos; older ones are in data/highlights-<year>.json
const hlYear=y=>HLP[y]||(y===LIVE.YEAR?Promise.resolve():(HLP[y]=fetch(`/data/highlights-${y}.json`).then(r=>r.ok?r.json():null).then(d=>{if(d&&d.rounds)HLY[y]=d.rounds}).catch(()=>{})));
const hlBest=(rd,y)=>{const h=hlFor(rd,y);return ["Race","Sprint","Qualifying","Sprint Qualifying","Practice 3","Practice 2","Practice 1"].find(k=>h[k])};
const HL_ICON='<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" rx="4" fill="currentColor"/><path d="M8 4v6l5-3z" fill="#fff"/></svg>';
function hlLoad(){
  return fetch("/data/highlights.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(async d=>{
    if(!d||!d.rounds)return;HLY[d.year]=d.rounds;HLP[d.year]=Promise.resolve();if(d.year!==YEAR_NOW)await hlYear(YEAR_NOW);
    try{renderSessions(new Date())}catch(e){}
    if(!$("#p-replay").hidden)renderCalendar(false);
    if(window.PWCentre)PWCentre.highlights();
    renderLastRace();
  }).catch(()=>{});
}
/* F1 doesn't allow its highlights to play inside other websites, so every button is a plain link that
   opens the video on YouTube in a new tab. */
function hlLink(rd,k,cls,label,from){  // from: another season's highlights for that round
  const v=(from||hlFor(rd))[k];if(!v)return "";
  return `<a class="${cls}" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}" target="_blank" rel="noopener" data-hlt="r${rd}-${esc(k.toLowerCase().replace(/\s+/g,"-"))}" title="Watch the official ${esc(HL_SHORT[k]||k)} highlights on YouTube (opens a new tab)" aria-label="${esc(HL_SHORT[k]||k)} highlights on YouTube (opens a new tab)">${HL_ICON}<span>${esc(label)}</span></a>`;
}
document.addEventListener("click",e=>{const a=e.target.closest("[data-hlt]");if(a){e.stopPropagation();pwTrack("highlights/"+a.dataset.hlt)}},true);

/* ================= BOOT ================= */
renderLastRace();
hlLoad();
/* old #section links (shared before clean URLs) still work: #tracks/monza becomes /tracks/monza */
if(/^\/calendar\/?$/.test(location.pathname)||location.hash==="#calendar")history.replaceState(null,"","/schedule"+location.search);  // the section was renamed
{const m=(location.hash||"").match(/^#([\w-]+(?:\/[\w-]+)?)$/);if(m&&APP_PATH.test("/"+m[1])&&!document.documentElement.classList.contains("embed"))history.replaceState(null,"","/"+m[1]+location.search)}
renderFooter();renderPulse();champPicPlay();renderPicks();
try{const q=new URLSearchParams(location.search).get("replay");if(q&&/^\d+$/.test(q)){const p=new URLSearchParams(location.search);RCX.pending=+q;RCX.want={lap:p.get("lap"),t:p.get("t"),view:p.get("view"),d:p.get("d")};if(location.pathname!=="/race-centre")history.replaceState(null,"","/race-centre")}}catch(e){}
rcLoadIndex().then(idx=>{SESSIONS_BY_RD={};idx.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)).forEach(x=>{const Y=SESSIONS_BY_RD[x.S.YEAR]=SESSIONS_BY_RD[x.S.YEAR]||{};(Y[x.round.rd]=Y[x.round.rd]||[]).push(x)});if(!$("#p-schedule").hidden&&LIVE.COMPLETED)renderSchedule27(false);if(!$("#p-replay").hidden)renderCalendar(false);renderSessions(new Date())}).catch(()=>{});drawReplay();renderSessions(new Date());
route();tickCountdown();document.documentElement.classList.remove("boot","boot-s");if(location.hash==="#rpCal")setTimeout(()=>hashTo("rpCal"),300);setInterval(tickCountdown,1000);
if(!reduce)setTimeout(()=>runLights(false),400);
})();
