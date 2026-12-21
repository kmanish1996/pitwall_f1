"""/f1-data-journey/: the interactive 3D 'Journey of Data' explainer plus its research write-up.

The 3D experience lives in assets/data-journey/ (ES modules, three.js r170 in assets/vendor/three-r170/).
Sources are read from assets/data-journey/data.js so the page and the experience never disagree.
"""
import os, re

PATH = "/learn-f1/data-journey/"
OLD_PATH = "/f1-data-journey/"


def _sources(root):
    js = open(os.path.join(root, "assets", "data-journey", "data.js"), encoding="utf-8").read()
    block = js.split("export const SOURCES = {", 1)[1].split("\n};", 1)[0]
    return re.findall(r'^\s*(\w+): \{ t: "([^"]+)", u: "([^"]+)", k: "([^"]+)" \},?$', block, re.M)


def build(page, e, SITE, BRAND, ROOT):
    src = _sources(ROOT)
    num = {sid: i + 1 for i, (sid, *_r) in enumerate(src)}
    ref = lambda *ids: "".join(f'<sup><a href="#s-{i}">[{num[i]}]</a></sup>' for i in ids)
    stage = """<section class="dj is-tour" id="dj" aria-label="Interactive 3D model: how data travels in Formula 1">
<canvas tabindex="0" aria-label="3D scene of a circuit, team garage, race control, Biggin Hill and the cloud, with data moving between them"></canvas>
<div class="dj-loading">Building the circuit<span></span></div>
<div class="dj-labels"></div>
<div class="dj-head"><div class="dj-kick">Interactive · 2026 season</div><h1>The journey of data</h1><p>How a reading from a sensor on a Formula 1 car reaches engineers, race control, the broadcast and your screen.</p></div>
<div class="dj-tools">
 <div class="dj-row"><div class="dj-modes dj-glass" role="group" aria-label="View"><button type="button" data-mode="tour" aria-pressed="true">Guided tour</button><button type="button" data-mode="explore" aria-pressed="false">Explore</button><button type="button" data-mode="car" aria-pressed="false">The car</button></div>
 <button type="button" class="dj-iconbtn dj-glass" data-act="full" aria-label="Full screen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>
 <div class="dj-chips" role="group" aria-label="Show data flows"></div>
</div>
<div class="dj-card dj-glass" aria-live="polite">
 <div class="dj-cardtop"><span class="dj-count">1 / 14</span><div class="dj-dots"></div></div>
 <h2></h2><p></p><div class="dj-src"></div>
 <div class="dj-nav"><button type="button" data-act="prev" aria-label="Previous step"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-act="play" aria-label="Pause tour"><span class="pz">❚❚ Pause</span><span class="pl">▶ Play tour</span></button><button type="button" data-act="next" aria-label="Next step"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 5l7 7-7 7"/></svg></button><span class="sp"></span></div>
</div>
<div class="dj-navc" role="group" aria-label="Camera">
 <div class="dj-seg dj-glass" role="group" aria-label="Drag to"><button type="button" data-drag="move" aria-pressed="true" title="Drag moves the view"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>Move</button><button type="button" data-drag="rotate" aria-pressed="false" title="Drag rotates the view"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/></svg>Rotate</button></div>
 <div class="dj-zoom dj-glass"><button type="button" data-act="zin" aria-label="Zoom in">+</button><button type="button" data-act="zout" aria-label="Zoom out">−</button><button type="button" data-act="home" aria-label="Reset view"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-7 9 7M5 10v10h14V10"/></svg></button></div>
 <button type="button" class="dj-keybtn dj-glass" data-act="sources">Key &amp; sources</button>
</div>
<div class="dj-aero dj-glass" role="group" aria-label="Active aero" hidden><span>Active aero</span><button type="button" data-aero="auto" aria-pressed="true">Auto</button><button type="button" data-aero="0" aria-pressed="false">Corner mode</button><button type="button" data-aero="1" aria-pressed="false">Straight mode</button></div>
<button type="button" class="dj-resume dj-glass" data-act="resume">▶ <span class="full">Back to the guided tour</span><span class="short">Tour</span></button>
<div class="dj-hint">Drag to move · right-drag or two fingers to rotate · scroll or pinch to zoom</div>
<aside class="dj-info dj-glass" hidden></aside>
<aside class="dj-sources dj-glass" hidden><button type="button" class="dj-x" aria-label="Close">×</button><h3>Key</h3>
 <div class="dj-key"><div><span class="pin"></span>At the circuit</div><div><span class="pin w"></span>Elsewhere in the world (not to scale)</div><div><span class="sw"></span>Documented or reported route</div><div><span class="sw d"></span>Assumed route (not public)</div>
 <div class="dj-keycats"></div></div>
 <h3 style="margin-top:16px">Sources &amp; method</h3>
 <p style="font-size:13.5px;color:#cfd6e4">Each fact and route is tagged <span class="dj-conf c-doc">Documented</span> (FIA, Formula 1, a team or technology partner), <span class="dj-conf c-rep">Reported</span> (specialist press or reference sites) or <span class="dj-conf c-asm">Assumed</span> (our engineering assumption, drawn dashed). Places away from the circuit are drawn as islands and not to scale.</p>
 <ul class="dj-srclist"></ul></aside>
</section>
<script type="module" src="/assets/data-journey/app.js"></script>"""

    write = f"""<div class="djx">
<p class="lead" style="margin-top:28px">An F1 weekend runs on several data networks at once. They share some cables and radio spectrum, but they are run by different people for different purposes, and not everything passes through a team's garage. Here is what we found, and how the model above is built.</p>

<h2>Five journeys, not one</h2>
<div class="grid">
<div><b style="color:#38D2FF">Team telemetry</b><p>About 300 sensors feed the FIA standard ECU{ref("awsTP", "tag320")}. A transmitter built by an FIA-designated supplier sends selected channels one way, by radio, to antennas around the circuit that all teams share{ref("fia21", "f1i")}. Each team decodes its own cars in its garage and reads them in ATLAS{ref("f1i")}. The rest is downloaded by cable when the car comes in{ref("rbr")}.</p></div>
<div><b style="color:#FFC83D">Official timing</b><p>A transponder on each car trips wire loops set into the track at the line, the sectors, the pit lane and about every 200 m{ref("loops")}. The timing system in F1's Event Technical Centre processes 350,000 to 400,000 passings a weekend{ref("drive")}. It is independent of team telemetry.</p></div>
<div><b style="color:#FF5266">Race control</b><p>The FIA monitors around 200 audio and video signals{ref("racewatch")}. A GPS marshalling system carries flag signals from marshal posts to race control, trackside light panels and LEDs in each cockpit{ref("flags", "gpr")}. A Remote Operations Centre at Biggin Hill now supports it{ref("roc", "rocBH")}.</p></div>
<div><b style="color:#B98CFF">Broadcast</b><p>Cameras, microphones and onboards go to the ETC, then over a dedicated fibre backbone to the Media &amp; Technology Centre at Biggin Hill in 180–250 ms{ref("yahoo", "tata", "lenovo")}. From there, two AWS Direct Connect links feed F1 Insights, which return in under a second{ref("awsSA")}.</p></div>
<div><b style="color:#3DDC97">Team to factory</b><p>Teams send data home over their own private links, not F1's: McLaren timed 181 ms from car to Woking during Singapore, Mercedes sees about 10 ms at European races, and Aston Martin moves about 1.5 TB each way per week{ref("mcl", "merc", "amr")}.</p></div>
</div>

<h2>What stays at the circuit, and what leaves</h2>
<p><b>Stays:</b> the full-rate team telemetry and garage downloads (a team sends home what it chooses), the marshalling and light-panel network, and race control's own systems. <b>Leaves:</b> F1's fibre from the ETC to Biggin Hill (video, audio, timing and data), each team's private link to its factory, and the FIA's link to its Remote Operations Centre. From Biggin Hill, data goes to the AWS cloud and back, and the world feed goes to broadcasters in 180+ territories{ref("drive")}.</p>

<h2>Team, official and public data</h2>
<div class="tbl"><table><thead><tr><th>Data</th><th>Who sees it</th><th>How much</th></tr></thead><tbody>
<tr><td>Team telemetry</td><td>The team; the FIA has access to ECU data{ref("fia15")}</td><td>1,000–2,000 channels by radio, reported{ref("f1dict")}; more by cable</td></tr>
<tr><td>Official timing &amp; positions</td><td>FIA, F1, all teams, broadcasters</td><td>Every loop passing, GPS positions</td></tr>
<tr><td>Public live timing</td><td>Everyone, via F1's live timing service{ref("fastf1")}</td><td>Speed, RPM, gear, throttle, brake at about 3.7 Hz{ref("openf1")}</td></tr>
</tbody></table></div>

<h2>The 2026 car in the model</h2>
<p>The car is a generic 2026-regulation design built to the published dimensions: a 3400 mm maximum wheelbase and 1900 mm width, both down from 2025, with a 768 kg minimum weight{ref("fia26")}. Following the rules, it has movable front and rear wings with Corner Mode and Straight Mode (switch them in <b>Car</b> view){ref("xz26", "mcl26")}, a front wing 100 mm narrower with a two-element flap, a three-element rear wing and no beam wing{ref("xz26")}, no front wheel arches or “eyebrow” winglets, regulated in-wash boards ahead of the sidepods, and a flatter floor with a larger diffuser{ref("aero26", "race26")}. Front and rear tyres are 25 mm and 30 mm narrower than in 2025{ref("kite")}.</p>

<h2>Assumptions and limitations</h2>
<ul>
<li>How the shared antenna network is cabled to each garage, and where F1 takes its copy of car data, are not public. Those routes are drawn dashed.</li>
<li>Where the public live timing service is hosted is not public; we draw it leaving from Biggin Hill.</li>
<li>Positions of the ECU, telemetry antenna and transponder on the car differ by team; ours are representative.</li>
<li>Suspension layout, sidepod shape, livery and tyre diameter are generic. The car is not any team's design.</li>
<li>Places away from the circuit are islands at symbolic distances. Latencies come from the sources quoted, which were measured at different times.</li>
<li>Radio frequencies, link speeds and network architectures beyond those quoted are deliberately left out.</li>
</ul>

<h2>Sources</h2>
<ol class="srcs">{''.join(f'<li id="s-{sid}"><a href="{e(u)}" rel="noopener" target="_blank">{e(t)}</a> <small>· {e(k)}</small></li>' for sid, t, u, k in src)}</ol>
<p class="note">Pit Wall F1 is an unofficial fan site and is not associated with Formula 1, the FIA or any team or partner named here.</p>
</div>"""

    head = """<link rel="stylesheet" href="/assets/data-journey/dj.css">
<style>html,body{overflow-x:clip}</style>
<script type="importmap">{"imports":{"three":"/assets/vendor/three-r170/three.module.min.js","three/addons/":"/assets/vendor/three-r170/addons/"}}</script>
<link rel="modulepreload" href="/assets/vendor/three-r170/three.module.min.js">"""
    desc = "Interactive 3D explainer: how data travels from the sensors on a 2026 Formula 1 car to the garage, race control, Biggin Hill, the cloud, team factories and your screen. With sources."
    ld = {"@context": "https://schema.org", "@type": "LearningResource", "name": "The journey of data in Formula 1", "description": desc,
          "learningResourceType": "Interactive simulation", "educationalLevel": "Beginner", "url": f"{SITE}{PATH}",
          "about": ["Formula 1 telemetry", "Formula 1 timing", "Broadcast technology"]}
    return page(PATH, f"The journey of data in F1: interactive 3D explainer | {BRAND}", desc, stage + write,
                [("Learn F1", "/learn-f1/"), ("The journey of data", PATH)], ld, extra_head=head)
