// Computer rivals: they hold the leaderboard's places until real players take them. The page marks each one "CPU".
// They never count as players, so percentages and ranks stay real. To retire them, empty this list.
export const RIVALS = [["LightsOutLeo", 210], ["Apex Arjun", 218], ["Turbo Tara", 224], ["Kerb Kavya", 229], ["Slipstream Sam", 233], ["Undercut Uma", 238], ["BoxBox Ben", 242], ["Pole Pat", 247], ["Hairpin Hari", 253], ["Paddock Priya", 258],
  ["Chicane Charlie", 264], ["Downforce Dia", 269], ["Oversteer Om", 275], ["Pit Stop Pia", 283], ["Dirty Air Dev", 291], ["Marbles Maya", 298], ["Sector 3 Sid", 306], ["Tyre Tejas", 317], ["Gravel Greg", 329], ["Backmarker Bo", 345]].map(([name, ms]) => ({ id: "cpu", name, ms, cpu: 1 }));
