"""Stand-in Claude output for the preview and the test: one card per outlet headline, written only from that
article's headline and excerpt. "same" names the earlier article it should merge with."""
import json, os
C = {}
def c(title, headline, summary, teams=(), drivers=(), topic="other", same=None):
    C[title] = dict(headline=headline, summary=summary, teams=list(teams), drivers=list(drivers), topic=topic, **({"same": same} if same else {}))
TOG = "Key Ferrari F1 engineer Togninalli departs Maranello"
c(TOG, "Ferrari's track engineering chief Togninalli is leaving",
  "Matteo Togninalli, who has run Ferrari's track engineering for years, is leaving Maranello, Autosport reports. He is one of the longest-serving engineers in the team, and his exit adds to a period of upheaval at the top of the Scuderia.", ["ferrari"], [], "people")
c("Ferrari announce another senior departure after Vasseur exit", "", "", ["ferrari"], [], "people", TOG)
c("Ferrari axe long-time senior figure days after Vasseur exit", "", "", ["ferrari"], [], "people", TOG)
c("Cowell leaves Aston Martin as former Honda engineer joins", "Andy Cowell leaves Aston Martin as ex-Honda engineer arrives",
  "Andy Cowell has left Aston Martin, Autosport reports. The team has hired David George, who previously worked at Honda, to take charge of fitting the power unit into the car.", ["aston-martin"], [], "people")
c("Red Bull explains the key factors to its 2026 F1 turnaround", "Wache explains how Red Bull bounced back in 2026",
  "Red Bull technical director Pierre Wache has set out the reasons the team climbed from the midfield to third in the 2026 constructors' championship, in an interview with Autosport.", ["red-bull"], [], "tech")
c("F1 2027 pre-season testing: All dates, details and key information", "When and where F1's 2027 pre-season testing happens",
  "Autosport has put together a guide to pre-season testing for 2027: the dates, the venue and how the running is organised before the new season begins.", [], [], "feature")
c("Cadillac opens factory for F1 2030 V8 engines", "Cadillac opens its own F1 engine factory for 2030",
  "General Motors' engine company has opened a plant in North Carolina, Autosport reports. It is where Cadillac's own V8 Formula 1 engine for 2030 will be built.", ["cadillac"], [], "business")
c('Mercedes highlighted F1 2026 as "our year" during ground-effect struggles', "Wolff: Mercedes marked out 2026 while it was struggling",
  "Toto Wolff says Mercedes picked out 2026 as its season to target even while the team was struggling with the ground-effect cars of the previous rules, Autosport reports.", ["mercedes"], [], "feature")
WANT = 'What Ferrari wants in its next team principal: "We need leadership, not big names"'
c(WANT, "Ferrari want 'leadership, not big names' in their next boss",
  "Ferrari CEO Benedetto Vigna has explained what he is looking for in the team's next principal, Autosport reports. Leadership counts for more than a famous name, he says, as Ferrari begin the search for Fred Vasseur's successor.", ["ferrari"], [], "people")
c("Ferrari receive 'lots of approaches' to replace Vasseur", "", "", ["ferrari"], [], "people", WANT)
c("Ferrari reveals name and launch date for 2027 F1 car", "Ferrari's 2027 car is the SF-27, launching in February",
  "Ferrari have confirmed that their 2027 challenger will be called the SF-27 and that it will be revealed in February, according to Autosport.", ["ferrari"], [], "tech")
c("Cadillac F1 owners cleared from criminal investigation in United States", "Cadillac F1 owners cleared in US criminal investigation",
  "The owners behind Cadillac's Formula 1 team have been cleared in a criminal investigation in the United States, Autosport reports, with Mark Walter no longer under investigation.", ["cadillac"], [], "business")
c("Wolff on why he doesn't like F1 team orders: 'It puts a shadow onto a championship'", "Wolff: team orders 'put a shadow' over a title",
  "Toto Wolff has explained why he dislikes team orders, saying they can cast a shadow over a championship. Thinking back to Qatar, the Mercedes boss told Autosport why he avoids using them.", ["mercedes"], [], "people")
c("Cadillac F1 overhaul continues as Hynes and Symonds leave", "Hynes and Symonds leave as Cadillac's shake-up goes on",
  "Cadillac's reshuffle is continuing, Autosport reports: two senior figures at the new team, Marc Hynes and Pat Symonds, are leaving.", ["cadillac"], [], "people")
LAM = "McLaren reveal Lambiase start date as Red Bull confirm new racing structure"
c(LAM, "Lambiase starts at McLaren in July 2027 as Red Bull reshuffle",
  "Gianpiero Lambiase will begin as McLaren's chief racing officer in July 2027 after leaving Red Bull, Sky Sports reports. Red Bull have reorganised their race team following the exit of Max Verstappen's race engineer.", ["mclaren", "red-bull"], ["verstappen"], "people")
c("Lambiase to officially join McLaren in July during 2027 F1 season", "", "", ["mclaren"], [], "people", LAM)
c("Williams to unveil F1 2027 livery on date of 50th anniversary", "Williams will reveal its 2027 colours on its 50th birthday",
  "Williams will show its 2027 livery in London on the date of the team's 50th anniversary, with a fan event planned alongside it, Autosport reports.", ["williams"], [], "other")
c('Wolff: Antonelli being F1 champion should aid Russell\'s "mindset" in 2027', "Wolff: Antonelli's title can help Russell's mindset",
  "Toto Wolff thinks George Russell will go into 2027 in a better frame of mind now that his Mercedes team-mate Kimi Antonelli is world champion, Autosport reports.", ["mercedes"], ["russell", "antonelli"], "people")
HAM = "Hamilton releases statement after Vasseur exit at Ferrari"
c(HAM, "Hamilton thanks Vasseur after his Ferrari exit",
  "Lewis Hamilton has spoken for the first time since Fred Vasseur left Ferrari, Sky Sports reports, saying his career would have taken a different path without him.", ["ferrari"], ["hamilton"], "people")
c("Ferrari drivers react to Vasseur's exit", "", "", ["ferrari"], ["hamilton", "leclerc"], "people", HAM)
c("Ferrari must involve Hamilton in decision over Vasseur replacement", "Chandhok: give Hamilton a say in Vasseur's successor",
  "Sky Sports F1's Karun Chandhok believes Ferrari should involve Lewis Hamilton when they choose the person who replaces Fred Vasseur as team principal.", ["ferrari"], ["hamilton"], "people")
c("Brundle: Hamilton and Leclerc will be shocked Vasseur has gone", "Brundle: Vasseur's exit will have shocked Ferrari's drivers",
  "Martin Brundle says Lewis Hamilton and Charles Leclerc will have been caught by surprise by Fred Vasseur's sudden departure as Ferrari team principal.", ["ferrari"], ["hamilton", "leclerc"], "people")
c("Who could replace Vasseur at Ferrari?", "Horner, Stella and Rivola among names for the Ferrari job",
  "Ferrari are hunting for a team principal for the sixth time in 13 years. Sky Sports runs through the possible candidates, a list that includes Christian Horner, Andrea Stella and Massimo Rivola. None has been confirmed as a target.", ["ferrari"], [], "rumour")
VAS = "Vasseur resigns as Ferrari team principal"
c(VAS, "Fred Vasseur quits as Ferrari team principal",
  "Fred Vasseur has stepped down as Ferrari's team principal and general manager, effective straight away, Sky Sports reports. He gave personal reasons for leaving.", ["ferrari"], [], "people")
c("Vasseur resigns as Ferrari F1 team principal", "", "", ["ferrari"], [], "people", VAS)
c("Vasseur issues first reaction after Ferrari resignation", "", "", ["ferrari"], [], "people", VAS)
c("Antonelli collects F1 championship trophy", "Antonelli lifts his F1 title trophy at the FIA Awards",
  "Kimi Antonelli has formally received the 2026 drivers' championship trophy at the FIA Awards in Shanghai, Sky Sports reports, with Mercedes also honoured as constructors' champions.", ["mercedes"], ["antonelli"], "results")
REV = "Red Bull retains third in F1 standings as McLaren's right of review is rejected"
c(REV, "McLaren's Norris appeal fails, so Red Bull keep third",
  "McLaren's right of review over Lando Norris's Abu Dhabi time penalty has been rejected, Autosport reports. The penalty stands, which means Red Bull hold on to third place in the constructors' championship.", ["mclaren", "red-bull"], ["norris"], "rules")
c("McLaren bemoan 'unanswered questions' as Norris penalty review rejected", "", "", ["mclaren"], ["norris"], "rules", REV)
WH = "Aston Martin confirms Wheatley as new F1 team principal"
c(WH, "Aston Martin name Jonathan Wheatley as team principal",
  "Aston Martin have confirmed Jonathan Wheatley as their new Formula 1 team principal, Autosport reports.", ["aston-martin"], [], "people")
c("Aston Martin sign Wheatley as new team boss in Newey reunion", "", "", ["aston-martin"], [], "people", WH)
V8 = "FIA WMSC approves F1's return to V8s in 2030"
c(V8, "FIA confirms F1's switch back to V8 engines for 2030",
  "The FIA World Motor Sport Council has formally approved Formula 1's return to V8 engines from 2030, Autosport reports, signing off the next engine formula.", [], [], "rules")
c("Fresh details of future F1 engines revealed as V8 return made official", "", "", [], [], "rules", V8)
TST = "Abu Dhabi post-season F1 test: Red Bull quickest while Ferrari suffers engine issue"
c(TST, "Red Bull top the Abu Dhabi test as Ferrari hit engine trouble",
  "Red Bull set the pace at the post-season test in Abu Dhabi, Autosport reports, while Ferrari's running was interrupted by an engine problem.", ["red-bull", "ferrari"], [], "race")
c("Hadjar fastest as Ferrari suffer power unit issues in post-season F1 Test", "", "", ["red-bull", "ferrari"], ["hadjar"], "race", TST)
c("Who are pundits' F1 driver and team boss of the year?", "Sky pundits pick their driver and team boss of 2026",
  "Sky Sports' pundits debate which drivers stood out in 2026, from Max Verstappen to champion Kimi Antonelli, and name their team boss of the year.", [], ["verstappen", "antonelli"], "feature")
c("What Antonelli's breakthrough F1 title win means to Italy", "Why Antonelli's title means so much to Italy",
  "Formula1.com looks at why Kimi Antonelli's championship has struck such a chord with Italian fans.", ["mercedes"], ["antonelli"], "feature")
json.dump(C, open(os.path.join(os.path.dirname(__file__), "cards-preview.json"), "w"), indent=1, ensure_ascii=False)
print(len(C), "cards; longest", max(len(v["summary"].split()) for v in C.values()), "words")
