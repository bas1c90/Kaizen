/* KAIZEN – Stammdaten (Übungen, Varianten, Vorlagen, Muskeln, Ränge) */
'use strict';

const MUSCLES = {"chest":"Brust","shoulders":"Schultern","frontDelt":"Vordere Schulter","sideDelt":"Seitliche Schulter","rearDelt":"Hintere Schulter","biceps":"Bizeps","triceps":"Trizeps","forearms":"Unterarme","abs":"Bauch","obliques":"Seitlicher Bauch","upperBack":"Oberer Rücken","lats":"Latissimus","lowerBack":"Unterer Rücken","glutes":"Gesäß","quads":"Quadrizeps","hamstrings":"Beinbeuger","adductors":"Adduktoren","calves":"Waden"};
const MUSCLE_FILTERS = {
  alle: { label: 'Ganzkörper', muscles: Object.keys(MUSCLES) },
  ober: { label: 'Oberkörper', muscles: ["chest","frontDelt","sideDelt","rearDelt","shoulders","upperBack","lats","lowerBack"] },
  arme: { label: 'Arme', muscles: ["biceps","triceps","forearms","frontDelt","rearDelt","sideDelt","shoulders"] },
  unter: { label: 'Unterkörper', muscles: ["glutes","quads","hamstrings","adductors","calves"] },
  core: { label: 'Core', muscles: ["abs","obliques","lowerBack"] }
};
const GROUPS = ['Rücken', 'Brust', 'Schultern', 'Beine', 'Arme', 'Core'];
/* Equipment-Filter: Anzeigename -> Suchbegriffe im Equipment-Text der Übung */
const EQUIPMENT_FILTERS = {
  'Kabelzug': ['kabel'],
  'Maschine': ['maschine', 'presse', 'pec-deck', 'pec deck', 'pullover', 'hackenschmidt', 'rückenstreckerbank', 'beinpresse'],
  'Kurzhantel': ['kurzhantel'],
  'Langhantel': ['langhantel', 'landmine', 't-bar', 'rack'],
  'SZ-Stange': ['sz-stange'],
  'Körpergewicht': ['körpergewicht', 'klimmzugstange', 'matte'],
  'Kettlebell': ['kettlebell'],
  'Sonstiges': ['ab wheel', 'widerstandsband', 'fixierung', 'bank']
};
const EQUIPMENT = Object.keys(EQUIPMENT_FILTERS);
const EQUIPMENT_FREE = ['Kabelzug', 'Maschine', 'Kurzhanteln', 'Langhantel', 'SZ-Stange', 'Körpergewicht', 'Kettlebell', 'Sonstiges'];

const BUILTIN_EXERCISES = [
  {"id":"latzug-am-kabel","name":"Latzug am Kabel","group":"Rücken","equipment":"Kabelzug · Maschine","tips":"","variants":[{"id":"breiter-obergriff","name":"Breiter Obergriff","muscles":"Latissimus · Bizeps","primary":["lats","biceps"],"secondary":[],"hint":"Breiter Obergriff: Ellbogen kontrolliert nach unten führen und den Oberkörper ruhig halten."},{"id":"enger-neutralgriff","name":"Enger Neutralgriff","muscles":"Latissimus · Bizeps","primary":["lats","biceps"],"secondary":[],"hint":"Enger Neutralgriff: Ellbogen nah am Körper Richtung Hüfte ziehen."},{"id":"einarmiger-griff","name":"Einarmiger Griff","muscles":"Latissimus · Rumpf","primary":["lats","abs"],"secondary":[],"hint":"Einarmig nach unten ziehen und den Oberkörper gegen Rotation stabilisieren."}]},
  {"id":"rudern-sitzend-am-kabel","name":"Rudern sitzend am Kabel","group":"Rücken","equipment":"Kabelzug · Maschine","tips":"","variants":[{"id":"breiter-griff-am-kabel","name":"Breiter Griff am Kabel","muscles":"Rhomboiden · Trapez (mittig)","primary":["upperBack"],"secondary":[],"hint":"Führe die Ellbogen etwas weiter außen und zieh die Schulterblätter zusammen."},{"id":"enger-v-griff","name":"Enger V-Griff","muscles":"Latissimus · Teres major","primary":["lats"],"secondary":[],"hint":"Halte die Ellbogen nah am Körper und zieh den Griff Richtung Bauchnabel."},{"id":"neutraler-griff","name":"Neutraler Griff","muscles":"Rücken gesamt · Bizeps","primary":["biceps"],"secondary":[],"hint":"Zieh kontrolliert zum unteren Brustbein und halte die Wirbelsäule neutral."}]},
  {"id":"brustpresse-maschine","name":"Brustpresse Maschine","group":"Brust","equipment":"Maschine","tips":"","variants":[{"id":"horizontale-brustpresse","name":"Horizontale Brustpresse","muscles":"Großer Brustmuskel (mittig)","primary":["chest"],"secondary":[],"hint":"Griffe auf Brusthöhe, Ellbogen leicht unter den Händen. Drück nach vorn ohne die Schultern hochzuziehen."},{"id":"schraegbrustpresse","name":"Schrägbrustpresse","muscles":"Großer Brustmuskel (oben) · vordere Schulter","primary":["chest","frontDelt"],"secondary":[],"hint":"Sitz tiefer einstellen, damit die Griffe leicht nach oben drücken. Kontrollierte Wiederholungen."},{"id":"enger-griff","name":"Enger Griff","muscles":"Trizeps · innere Brust","primary":["chest","triceps"],"secondary":[],"hint":"Griffe enger halten und Ellbogen nah am Körper führen."}]},
  {"id":"schraegbankdruecken-kurzhantel","name":"Schrägbankdrücken Kurzhantel","group":"Brust","equipment":"Kurzhanteln · Freihantel","tips":"","variants":[{"id":"kurzhantelbank-20-30","name":"Kurzhantelbank 20–30°","muscles":"Großer Brustmuskel (oben)","primary":["chest"],"secondary":[],"hint":"Bank auf etwa 20–30° einstellen. Hanteln über der oberen Brust zusammenführen."},{"id":"kurzhantelbank-30-45","name":"Kurzhantelbank 30–45°","muscles":"Großer Brustmuskel · Trizeps","primary":["chest","triceps"],"secondary":[],"hint":"Schulterblätter zurück, Hanteln kontrolliert bis auf Brusthöhe absenken."}]},
  {"id":"seitheben-kurzhantel","name":"Seitheben Kurzhantel","group":"Schultern","equipment":"Kurzhanteln · Freihantel","tips":"","variants":[{"id":"kurzhanteln","name":"Kurzhanteln","muscles":"Deltamuskel (seitlich)","primary":["sideDelt","shoulders"],"secondary":[],"hint":"Arme leicht gebeugt in einer sanften Kurve bis etwa Schulterhöhe heben."},{"id":"kabelzug","name":"Kabelzug","muscles":"Deltamuskel (seitlich)","primary":["sideDelt","shoulders"],"secondary":[],"hint":"Kabel hinter dem Körper starten lassen und ohne Schwung seitlich anheben."}]},
  {"id":"schulterdruecken-maschine","name":"Schulterdrücken Maschine","group":"Schultern","equipment":"Maschine","tips":"","variants":[{"id":"gewichtsblock-maschine","name":"Gewichtsblock-Maschine","muscles":"Deltamuskel (vorn) · Trizeps","primary":["frontDelt","shoulders","triceps"],"secondary":[],"hint":"Griffe auf Kinnhöhe starten. Drück nach oben, ohne die Schultern hochzuziehen."},{"id":"scheibenbeladene-maschine","name":"Scheibenbeladene Maschine","muscles":"Deltamuskel · Trizeps","primary":["shoulders","triceps"],"secondary":[],"hint":"Neutraler Griff und kontrollierte Bewegung im schmerzfreien Bereich."}]},
  {"id":"beinpresse","name":"Beinpresse","group":"Beine","equipment":"Maschine","tips":"","variants":[{"id":"45-schlitten","name":"45°-Schlitten","muscles":"Quadrizeps · Gesäß","primary":["quads","glutes"],"secondary":[],"hint":"45°-Schlitten: Füße etwa schulterbreit aufsetzen, kontrolliert absenken und ohne durchgedrückte Knie hochdrücken."},{"id":"horizontale-beinpresse","name":"Horizontale Beinpresse","muscles":"Quadrizeps · Gesäß","primary":["quads","glutes"],"secondary":[],"hint":"Horizontale Sitzpresse: Rücken und Becken am Polster halten, den Bewegungsweg schmerzfrei und kontrolliert ausführen."},{"id":"vertikale-beinpresse","name":"Vertikale Beinpresse","muscles":"Quadrizeps · Gesäß","primary":["quads","glutes"],"secondary":[],"hint":"Vertikale Beinpresse: Rücken sicher am Polster halten und den Schlitten kontrolliert bewegen."}]},
  {"id":"rumaenisches-kreuzheben","name":"Rumänisches Kreuzheben","group":"Beine","equipment":"Langhantel · Freihantel","tips":"","variants":[{"id":"langhantel-standard","name":"Langhantel · Standard","muscles":"Hamstrings · Gesäß","primary":["glutes","hamstrings"],"secondary":[],"hint":"Hüfte nach hinten schieben, Hantel nah an den Beinen führen. Knie leicht beugen."},{"id":"langhantel-gesaessbetont","name":"Langhantel · Gesäßbetont","muscles":"Großer Gesäßmuskel · Hamstrings","primary":["glutes","hamstrings"],"secondary":[],"hint":"Spannung im Gesäß halten und aus der Hüfte strecken, Rücken neutral."}]},
  {"id":"beinbeuger-sitzend","name":"Beinbeuger sitzend","group":"Beine","equipment":"Maschine","tips":"","variants":[{"id":"sitzende-maschine-beidbeinig","name":"Sitzende Maschine · beidbeinig","muscles":"Hinterer Oberschenkel","primary":["hamstrings"],"secondary":[],"hint":"Hüfte am Polster lassen und die Fersen kontrolliert nach unten ziehen."},{"id":"sitzende-maschine-einbeinig","name":"Sitzende Maschine · einbeinig","muscles":"Hamstrings (je Seite)","primary":["hamstrings"],"secondary":[],"hint":"Eine Seite nach der anderen trainieren, Becken ruhig halten."}]},
  {"id":"bizepscurl-am-kabel","name":"Bizepscurl am Kabel","group":"Arme","equipment":"Kabelzug","tips":"","variants":[{"id":"kabel-ellbogen-hinter-dem-koerper","name":"Kabel · Ellbogen hinter dem Körper","muscles":"Bizeps (langer Kopf)","primary":["biceps"],"secondary":[],"hint":"Ellbogen leicht hinter dem Oberkörper halten und den Arm vollständig strecken."},{"id":"kabel-ellbogen-vor-dem-koerper","name":"Kabel · Ellbogen vor dem Körper","muscles":"Bizeps (kurzer Kopf)","primary":["biceps"],"secondary":[],"hint":"Ellbogen etwas vor dem Körper halten und ohne Schwung curlen."}]},
  {"id":"trizepsdruecken-seil","name":"Trizepsdrücken Seil","group":"Arme","equipment":"Kabelzug","tips":"","variants":[{"id":"seil-nach-unten-druecken","name":"Seil · nach unten drücken","muscles":"Trizeps (äußerer Kopf)","primary":["triceps"],"secondary":[],"hint":"Ellbogen am Körper fixieren und das Seil unten leicht nach außen öffnen."},{"id":"seil-ueber-kopf-strecken","name":"Seil · über Kopf strecken","muscles":"Trizeps (langer Kopf)","primary":["triceps"],"secondary":[],"hint":"Überkopf-Variante: Oberarme neben dem Kopf halten und vollständig strecken."}]},
  {"id":"face-pull","name":"Face Pull","group":"Schultern","equipment":"Kabelzug","tips":"","variants":[{"id":"seilzug-zug-zur-stirn","name":"Seilzug · Zug zur Stirn","muscles":"Deltamuskel (hinten)","primary":["rearDelt","shoulders"],"secondary":[],"hint":"Seil Richtung Stirn ziehen, Ellbogen hoch und nach außen."},{"id":"seilzug-mit-aussenrotation","name":"Seilzug · mit Außenrotation","muscles":"Trapez · Außenrotatoren","primary":["upperBack"],"secondary":[],"hint":"Mit Außenrotation enden und die Schulterblätter kontrolliert zusammenführen."}]},
  {"id":"wadenheben-stehend","name":"Wadenheben stehend","group":"Beine","equipment":"Maschine","tips":"","variants":[{"id":"stehende-wadenmaschine","name":"Stehende Wadenmaschine","muscles":"Gastrocnemius · Soleus","primary":["calves"],"secondary":[],"hint":"Unten kurz dehnen, oben bewusst auf die Zehenspitzen drücken."},{"id":"multipresse-stehend","name":"Multipresse · stehend","muscles":"Gastrocnemius · Soleus","primary":["calves"],"secondary":[],"hint":"Unten kurz dehnen, oben bewusst auf die Zehenspitzen drücken."}]},
  {"id":"klimmzug","name":"Klimmzug","group":"Rücken","equipment":"Klimmzugstange · Körpergewicht","tips":"","variants":[{"id":"klimmzug-obergriff-schulterbreit","name":"Klimmzug · Obergriff schulterbreit","muscles":"Latissimus · Bizeps","primary":["biceps","lats"],"secondary":[],"hint":"Schulterblätter zuerst nach unten ziehen, dann Brust zur Stange."},{"id":"klimmzug-breiter-obergriff","name":"Klimmzug · breiter Obergriff","muscles":"Rhomboiden · Trapez","primary":["upperBack"],"secondary":[],"hint":"Etwas breiter greifen und Ellbogen seitlich nach unten führen."}]},
  {"id":"brustgestuetztes-rudern","name":"Brustgestütztes Rudern","group":"Rücken","equipment":"Maschine · Kurzhanteln","tips":"","variants":[{"id":"brustgestuetzt-weiter-griff","name":"Brustgestützt · weiter Griff","muscles":"Rhomboiden · Trapez","primary":["upperBack"],"secondary":["chest"],"hint":"Ellbogen weiter außen halten und Schulterblätter hinten zusammenführen."},{"id":"brustgestuetzt-enger-griff","name":"Brustgestützt · enger Griff","muscles":"Latissimus · Teres major","primary":["lats"],"secondary":["chest"],"hint":"Ellbogen nah am Oberkörper Richtung Hüfte ziehen."}]},
  {"id":"langhantelrudern","name":"Langhantelrudern","group":"Rücken","equipment":"Langhantel · Freihantel","tips":"","variants":[{"id":"langhantel-untergriff-eng","name":"Langhantel · Untergriff eng","muscles":"Latissimus · Bizeps","primary":["biceps","lats"],"secondary":[],"hint":"Oberkörper stabil, Ellbogen eng und Hantel zum unteren Bauch ziehen."},{"id":"langhantel-obergriff-weit","name":"Langhantel · Obergriff weit","muscles":"Rhomboiden · Trapez","primary":["upperBack"],"secondary":[],"hint":"Griff etwas weiter und Hantel Richtung Brustbein ziehen."}]},
  {"id":"kabelueberzuege","name":"Kabelüberzüge","group":"Rücken","equipment":"Kabelzug","tips":"","variants":[{"id":"kabel-gerade-stange","name":"Kabel · gerade Stange","muscles":"Latissimus · langer Trizepskopf","primary":["triceps","lats"],"secondary":[],"hint":"Arme leicht gebeugt lassen und den Griff in einem Bogen Richtung Oberschenkel führen."},{"id":"kabel-seil","name":"Kabel · Seil","muscles":"Latissimus · langer Trizepskopf","primary":["triceps","lats"],"secondary":[],"hint":"Arme leicht gebeugt lassen und den Griff in einem Bogen Richtung Oberschenkel führen."}]},
  {"id":"kreuzheben","name":"Kreuzheben","group":"Beine","equipment":"Langhantel · Freihantel","tips":"","variants":[{"id":"konventionelles-kreuzheben","name":"Konventionelles Kreuzheben","muscles":"Gesäß · Hamstrings · Rückenstrecker","primary":["lowerBack","glutes","hamstrings"],"secondary":[],"hint":"Hantel nah am Körper halten, Druck über den ganzen Fuß und Rücken neutral."},{"id":"kreuzheben-quadbetont","name":"Kreuzheben · quadbetont","muscles":"Quadrizeps · Gesäß","primary":["glutes","quads"],"secondary":[],"hint":"Hüfte etwas tiefer starten lassen und den Boden aktiv wegdrücken."}]},
  {"id":"kniebeuge","name":"Kniebeuge","group":"Beine","equipment":"Langhantel · Freihantel","tips":"","variants":[{"id":"kniebeuge-high-bar","name":"Kniebeuge · High-Bar","muscles":"Vorderer Oberschenkel · Gesäß","primary":["glutes","quads"],"secondary":[],"hint":"Aufrechter Oberkörper, Knie folgen der Fußrichtung."},{"id":"kniebeuge-hueftbetont","name":"Kniebeuge · hüftbetont","muscles":"Gesäß · Hamstrings","primary":["glutes","hamstrings"],"secondary":[],"hint":"Etwas breiterer Stand und kontrollierte Tiefe bei stabilem Rumpf."}]},
  {"id":"beinstrecker","name":"Beinstrecker","group":"Beine","equipment":"Maschine","tips":"","variants":[{"id":"beinstrecker-maschine","name":"Beinstrecker · Maschine","muscles":"Vorderer Oberschenkel","primary":["quads"],"secondary":[],"hint":"Knieachse passend zur Maschine einstellen und kontrolliert strecken."},{"id":"beinstrecker-einbeinig","name":"Beinstrecker · einbeinig","muscles":"Vorderer Oberschenkel","primary":["quads"],"secondary":[],"hint":"Knieachse passend zur Maschine einstellen und kontrolliert strecken."}]},
  {"id":"bulgarian-split-squat","name":"Bulgarian Split Squat","group":"Beine","equipment":"Kurzhanteln · Körpergewicht","tips":"","variants":[{"id":"aufrechter-oberkoerper","name":"Aufrechter Oberkörper","muscles":"Quadrizeps · Gesäß","primary":["glutes","quads"],"secondary":[],"hint":"Kürzerer Schritt und aufrechter Oberkörper betonen den vorderen Oberschenkel."},{"id":"leichte-oberkoerpervorlage","name":"Leichte Oberkörpervorlage","muscles":"Gesäß · Hamstrings","primary":["glutes","hamstrings"],"secondary":[],"hint":"Etwas längerer Schritt und leichte Vorlage, Becken gerade halten."}]},
  {"id":"hip-thrust","name":"Hip Thrust","group":"Beine","equipment":"Langhantel · Maschine","tips":"","variants":[{"id":"langhantel-hip-thrust","name":"Langhantel-Hip-Thrust","muscles":"Großer Gesäßmuskel","primary":["glutes"],"secondary":[],"hint":"Am oberen Punkt Becken leicht einrollen und Gesäß anspannen, nicht ins Hohlkreuz drücken."},{"id":"hip-thrust-maschine","name":"Hip-Thrust-Maschine","muscles":"Großer Gesäßmuskel","primary":["glutes"],"secondary":[],"hint":"Am oberen Punkt Becken leicht einrollen und Gesäß anspannen, nicht ins Hohlkreuz drücken."}]},
  {"id":"brustdruecken-langhantel","name":"Brustdrücken Langhantel","group":"Brust","equipment":"Langhantel · Freihantel","tips":"","variants":[{"id":"langhantel-standardgriff","name":"Langhantel · Standardgriff","muscles":"Großer Brustmuskel · Trizeps","primary":["chest","triceps"],"secondary":[],"hint":"Schulterblätter stabil, Hantel kontrolliert zum unteren Brustbereich führen."},{"id":"langhantel-enger-griff","name":"Langhantel · enger Griff","muscles":"Trizeps · innere Brust","primary":["chest","triceps"],"secondary":[],"hint":"Griff enger wählen und Ellbogen näher am Körper halten."}]},
  {"id":"butterfly-pec-deck","name":"Butterfly / Pec Deck","group":"Brust","equipment":"Maschine","tips":"","variants":[{"id":"pec-deck-standard","name":"Pec Deck · Standard","muscles":"Großer Brustmuskel","primary":["chest"],"secondary":[],"hint":"Arme leicht gebeugt halten und vor dem Körper zusammenführen."},{"id":"pec-deck-gedehnte-position","name":"Pec Deck · gedehnte Position","muscles":"Großer Brustmuskel","primary":["chest"],"secondary":[],"hint":"Nur so weit öffnen, wie die Schulter angenehm bleibt."}]},
  {"id":"cable-fly","name":"Cable Fly","group":"Brust","equipment":"Kabelzug","tips":"","variants":[{"id":"kabelzug-von-unten-nach-oben","name":"Kabelzug · von unten nach oben","muscles":"Großer Brustmuskel (oben)","primary":["chest"],"secondary":[],"hint":"Kabel von unten nach oben vor dem Körper zusammenführen."},{"id":"kabelzug-auf-brusthoehe","name":"Kabelzug · auf Brusthöhe","muscles":"Großer Brustmuskel (mittig)","primary":["chest"],"secondary":[],"hint":"Kabel auf Brusthöhe führen, Brustkorb ruhig halten."},{"id":"kabelzug-von-oben-nach-unten","name":"Kabelzug · von oben nach unten","muscles":"Großer Brustmuskel (unten)","primary":["chest"],"secondary":[],"hint":"Kabel von oben nach unten Richtung Hüfte führen."}]},
  {"id":"arnold-press","name":"Arnold Press","group":"Schultern","equipment":"Kurzhanteln · Freihantel","tips":"","variants":[{"id":"arnold-press-sitzend","name":"Arnold Press · sitzend","muscles":"Deltamuskel · Trizeps","primary":["shoulders","triceps"],"secondary":[],"hint":"Hanteln kontrolliert drehen und ohne Schwung über Kopf drücken."},{"id":"arnold-press-stehend","name":"Arnold Press · stehend","muscles":"Deltamuskel · Trizeps","primary":["shoulders","triceps"],"secondary":[],"hint":"Hanteln kontrolliert drehen und ohne Schwung über Kopf drücken."}]},
  {"id":"reverse-fly","name":"Reverse Fly","group":"Schultern","equipment":"Kurzhanteln · Maschine","tips":"","variants":[{"id":"reverse-fly-kurzhanteln","name":"Reverse Fly · Kurzhanteln","muscles":"Deltamuskel (hinten)","primary":["rearDelt","shoulders"],"secondary":[],"hint":"Arme in weitem Bogen öffnen, Nacken entspannt lassen."},{"id":"reverse-fly-maschine","name":"Reverse Fly · Maschine","muscles":"Rhomboiden · Trapez","primary":["upperBack"],"secondary":[],"hint":"Schulterblätter sanft zusammenführen und Bewegung kontrollieren."}]},
  {"id":"frontheben","name":"Frontheben","group":"Schultern","equipment":"Kurzhanteln · Kabelzug","tips":"","variants":[{"id":"frontheben-kurzhanteln","name":"Frontheben · Kurzhanteln","muscles":"Deltamuskel (vorn)","primary":["frontDelt","shoulders"],"secondary":[],"hint":"Bis etwa Schulterhöhe heben und den Oberkörper ruhig halten."},{"id":"frontheben-kabelzug","name":"Frontheben · Kabelzug","muscles":"Deltamuskel (vorn)","primary":["frontDelt","shoulders"],"secondary":[],"hint":"Bis etwa Schulterhöhe heben und den Oberkörper ruhig halten."}]},
  {"id":"hammer-curl","name":"Hammer Curl","group":"Arme","equipment":"Kurzhanteln · Kabelzug","tips":"","variants":[{"id":"hammer-curl-kurzhanteln","name":"Hammer Curl · Kurzhanteln","muscles":"Brachialis · Brachioradialis · Bizeps","primary":["biceps","forearms"],"secondary":[],"hint":"Neutralen Griff beibehalten und Ellbogen dicht am Oberkörper halten."},{"id":"hammer-curl-seil-am-kabel","name":"Hammer Curl · Seil am Kabel","muscles":"Brachialis · Brachioradialis · Bizeps","primary":["biceps","forearms"],"secondary":[],"hint":"Neutralen Griff beibehalten und Ellbogen dicht am Oberkörper halten."}]},
  {"id":"preacher-curl","name":"Preacher Curl","group":"Arme","equipment":"SZ-Stange · Maschine","tips":"","variants":[{"id":"preacher-curl-sz-griff","name":"Preacher Curl · SZ-Griff","muscles":"Bizeps (kurzer Kopf)","primary":["biceps"],"secondary":[],"hint":"Oberarme am Polster lassen und ohne Schwung curlen."},{"id":"preacher-curl-maschine","name":"Preacher Curl · Maschine","muscles":"Bizeps (langer Kopf)","primary":["biceps"],"secondary":[],"hint":"Griff etwas enger halten und die Abwärtsphase langsam kontrollieren."}]},
  {"id":"ueberkopf-trizepsstrecken","name":"Überkopf-Trizepsstrecken","group":"Arme","equipment":"Kabelzug · Kurzhantel","tips":"","variants":[{"id":"ueberkopf-seil-am-kabel","name":"Überkopf · Seil am Kabel","muscles":"Trizeps (langer Kopf)","primary":["triceps"],"secondary":[],"hint":"Oberarme neben dem Kopf stabilisieren und aus dem Ellbogen strecken."},{"id":"ueberkopf-kurzhantel","name":"Überkopf · Kurzhantel","muscles":"Trizeps (langer Kopf)","primary":["triceps"],"secondary":[],"hint":"Oberarme neben dem Kopf stabilisieren und aus dem Ellbogen strecken."}]},
  {"id":"dips","name":"Dips","group":"Arme","equipment":"Körpergewicht · Maschine","tips":"","variants":[{"id":"dips-aufrecht","name":"Dips · aufrecht","muscles":"Trizeps · vordere Schulter","primary":["frontDelt","triceps"],"secondary":[],"hint":"Aufrechter bleiben und Ellbogen eher nach hinten führen."},{"id":"dips-mit-oberkoerpervorlage","name":"Dips · mit Oberkörpervorlage","muscles":"Brust · vordere Schulter","primary":["chest","frontDelt"],"secondary":[],"hint":"Leichte Vorlage und angenehme Tiefe wählen."}]},
  {"id":"plank","name":"Plank","group":"Core","equipment":"Körpergewicht","tips":"","variants":[{"id":"unterarmstuetz","name":"Unterarmstütz","muscles":"Bauch · tiefer Rumpf","primary":["abs"],"secondary":["forearms"],"hint":"Rippen nach unten, Gesäß anspannen und den Körper in einer Linie halten."},{"id":"high-plank","name":"High Plank","muscles":"Bauch · tiefer Rumpf","primary":["abs"],"secondary":[],"hint":"Rippen nach unten, Gesäß anspannen und den Körper in einer Linie halten."}]},
  {"id":"cable-crunch","name":"Cable Crunch","group":"Core","equipment":"Kabelzug","tips":"","variants":[{"id":"kniend-am-kabelzug","name":"Kniend am Kabelzug","muscles":"Gerader Bauchmuskel","primary":["abs"],"secondary":[],"hint":"Rumpf einrollen, Hüfte möglichst ruhig lassen und kontrolliert zurückkehren."},{"id":"crunchmaschine","name":"Crunchmaschine","muscles":"Gerader Bauchmuskel","primary":["abs"],"secondary":[],"hint":"Rumpf einrollen, Hüfte möglichst ruhig lassen und kontrolliert zurückkehren."}]},
  {"id":"hanging-leg-raise","name":"Hanging Leg Raise","group":"Core","equipment":"Klimmzugstange · Körpergewicht","tips":"","variants":[{"id":"haengendes-knieheben","name":"Hängendes Knieheben","muscles":"Bauch · Hüftbeuger","primary":["abs"],"secondary":[],"hint":"Becken nach hinten kippen und Beine ohne Schwung anheben."},{"id":"haengendes-beinheben-gestreckt","name":"Hängendes Beinheben gestreckt","muscles":"Bauch · Hüftbeuger","primary":["abs"],"secondary":[],"hint":"Becken nach hinten kippen und Beine ohne Schwung anheben."}]},
  {"id":"hip-abduction","name":"Hip Abduction","group":"Beine","equipment":"Maschine · Kabelzug","tips":"","variants":[{"id":"abduktorenmaschine","name":"Abduktorenmaschine","muscles":"Mittlerer Gesäßmuskel","primary":["glutes"],"secondary":[],"hint":"Beine kontrolliert nach außen führen, Oberkörper ruhig halten."},{"id":"abduktion-am-kabelzug","name":"Abduktion am Kabelzug","muscles":"Mittlerer Gesäßmuskel","primary":["glutes"],"secondary":[],"hint":"Beine kontrolliert nach außen führen, Oberkörper ruhig halten."}]},
  {"id":"hip-adduction","name":"Hip Adduction","group":"Beine","equipment":"Maschine","tips":"","variants":[{"id":"adduktorenmaschine","name":"Adduktorenmaschine","muscles":"Innenschenkel","primary":["adductors"],"secondary":[],"hint":"Beine kontrolliert zusammenführen und die Rückbewegung langsam ausführen."},{"id":"einbeinige-adduktion-am-kabel","name":"Einbeinige Adduktion am Kabel","muscles":"Innenschenkel","primary":["adductors"],"secondary":[],"hint":"Beine kontrolliert zusammenführen und die Rückbewegung langsam ausführen."}]},
  {"id":"wadenheben-sitzend","name":"Wadenheben sitzend","group":"Beine","equipment":"Maschine","tips":"","variants":[{"id":"sitzende-wadenmaschine","name":"Sitzende Wadenmaschine","muscles":"Schollenmuskel · Waden","primary":["calves"],"secondary":[],"hint":"Knie gebeugt halten, unten kurz dehnen und oben kontrolliert anheben."},{"id":"sitzendes-wadenheben-kurzhantel","name":"Sitzendes Wadenheben · Kurzhantel","muscles":"Schollenmuskel · Waden","primary":["calves"],"secondary":[],"hint":"Knie gebeugt halten, unten kurz dehnen und oben kontrolliert anheben."}]},
  {"id":"rudern-am-kabelturm-eng-v-griff","name":"Rudern am Kabelturm – eng (V-Griff)","group":"Rücken","equipment":"Kabelzug · V-Griff","tips":"","variants":[{"id":"kabelturm-v-griff-eng","name":"Kabelturm · V-Griff eng","muscles":"Latissimus · Bizeps","primary":["biceps","lats"],"secondary":[],"hint":"Ellbogen eng am Körper halten und den V-Griff kontrolliert Richtung Bauchnabel ziehen."}]},
  {"id":"rudern-am-kabelturm-breit","name":"Rudern am Kabelturm – breit","group":"Rücken","equipment":"Kabelzug · breite Stange","tips":"","variants":[{"id":"kabelturm-breite-stange","name":"Kabelturm · breite Stange","muscles":"Rhomboiden · Trapez · hintere Schulter","primary":["rearDelt","upperBack"],"secondary":[],"hint":"Breit greifen, Ellbogen nach außen führen und die Schulterblätter hinten zusammenziehen."}]},
  {"id":"rudern-an-der-maschine-neutral","name":"Rudern an der Maschine – neutral","group":"Rücken","equipment":"Rudermaschine · neutraler Griff","tips":"","variants":[{"id":"rudermaschine-neutralgriff","name":"Rudermaschine · Neutralgriff","muscles":"Latissimus · Bizeps","primary":["biceps","lats"],"secondary":[],"hint":"Brust am Polster lassen, Ellbogen nah am Körper nach hinten ziehen."}]},
  {"id":"rudern-an-der-maschine-breit","name":"Rudern an der Maschine – breit","group":"Rücken","equipment":"Rudermaschine · breite Griffe","tips":"","variants":[{"id":"rudermaschine-breite-griffe","name":"Rudermaschine · breite Griffe","muscles":"Rhomboiden · Trapez · hintere Schulter","primary":["rearDelt","upperBack"],"secondary":[],"hint":"Brust am Polster halten und die Ellbogen schräg nach außen ziehen."}]},
  {"id":"einarmiges-kabelrudern","name":"Einarmiges Kabelrudern","group":"Rücken","equipment":"Kabelzug · Einzelgriff","tips":"","variants":[{"id":"kabel-einzelgriff-eng","name":"Kabel · Einzelgriff eng","muscles":"Latissimus · Rumpf","primary":["abs","lats"],"secondary":[],"hint":"Aus der Schulter nach vorn reichen, dann den Ellbogen Richtung Hüfte führen. Becken ruhig halten."},{"id":"kabel-ellbogen-weiter-aussen","name":"Kabel · Ellbogen weiter außen","muscles":"Rhomboiden · Trapez","primary":["upperBack"],"secondary":[],"hint":"Ellbogen etwas weiter außen führen und das Schulterblatt kontrolliert nach hinten ziehen."}]},
  {"id":"t-bar-rudern","name":"T-Bar-Rudern","group":"Rücken","equipment":"T-Bar · Langhantel","tips":"","variants":[{"id":"t-bar-brustpolster","name":"T-Bar · Brustpolster","muscles":"Oberer Rücken · hintere Schulter","primary":["upperBack","rearDelt"],"secondary":["chest"],"hint":"Brust am Polster lassen und die Ellbogen schräg nach außen ziehen."},{"id":"t-bar-freier-stand","name":"T-Bar · freier Stand","muscles":"Latissimus · oberer Rücken","primary":["lats","upperBack"],"secondary":[],"hint":"Hüfte nach hinten schieben, Rücken neutral halten und den Griff zum Bauch ziehen."}]},
  {"id":"klimmzug-assistiert","name":"Klimmzug assistiert","group":"Rücken","equipment":"Klimmzugmaschine","tips":"","variants":[{"id":"assistierte-maschine-obergriff","name":"Assistierte Maschine · Obergriff","muscles":"Latissimus · Bizeps","primary":["lats","biceps"],"secondary":[],"hint":"Unterstützungsgewicht passend wählen, Schulterblätter zuerst senken und kontrolliert hochziehen."},{"id":"assistierte-maschine-neutralgriff","name":"Assistierte Maschine · Neutralgriff","muscles":"Latissimus · Bizeps","primary":["lats","biceps"],"secondary":[],"hint":"Neutralgriffe verwenden und die Ellbogen nah am Körper nach unten führen."}]},
  {"id":"pullover-maschine","name":"Pullover-Maschine","group":"Rücken","equipment":"Pullovermaschine","tips":"","variants":[{"id":"maschine-breiter-griff","name":"Maschine · breiter Griff","muscles":"Latissimus · Brust","primary":["lats","chest"],"secondary":[],"hint":"Arme leicht gebeugt halten und die Griffe bogenförmig nach unten führen."},{"id":"maschine-neutraler-griff","name":"Maschine · neutraler Griff","muscles":"Latissimus · langer Trizepskopf","primary":["lats","triceps"],"secondary":[],"hint":"Rippen unten halten und die Bewegung kontrolliert aus dem Schultergelenk ausführen."}]},
  {"id":"straight-arm-pulldown","name":"Straight-Arm Pulldown","group":"Rücken","equipment":"Kabelzug · Seil oder Stange","tips":"","variants":[{"id":"kabel-gerade-stange","name":"Kabel · gerade Stange","muscles":"Latissimus · Rumpf","primary":["lats","abs"],"secondary":[],"hint":"Arme fast gestreckt lassen und die Stange bis zu den Oberschenkeln führen."},{"id":"kabel-seil","name":"Kabel · Seil","muscles":"Latissimus · Rumpf","primary":["lats","abs"],"secondary":[],"hint":"Seil am unteren Ende leicht auseinanderziehen, Oberkörper ruhig halten."}]},
  {"id":"kurzhantelrudern-einarmig","name":"Kurzhantelrudern einarmig","group":"Rücken","equipment":"Kurzhantel · Bank","tips":"","variants":[{"id":"ellbogen-eng-latissimus","name":"Ellbogen eng · Latissimus","muscles":"Latissimus · Bizeps","primary":["lats","biceps"],"secondary":[],"hint":"Freie Hand auf der Bank abstützen und den Ellbogen Richtung Hüfte ziehen."},{"id":"ellbogen-aussen-oberer-ruecken","name":"Ellbogen außen · oberer Rücken","muscles":"Oberer Rücken · hintere Schulter","primary":["upperBack","rearDelt"],"secondary":[],"hint":"Kurzhantel kontrolliert Richtung unteren Brustkorb ziehen, Schulterblatt mitnehmen."}]},
  {"id":"seal-row","name":"Seal Row","group":"Rücken","equipment":"Langhantel oder Kurzhanteln · erhöhte Bank","tips":"","variants":[{"id":"langhantel-obergriff","name":"Langhantel · Obergriff","muscles":"Oberer Rücken · hintere Schulter","primary":["upperBack","rearDelt"],"secondary":[],"hint":"Brust auf der Bank lassen und die Stange kontrolliert zum unteren Brustbein ziehen."},{"id":"kurzhanteln-neutral","name":"Kurzhanteln · neutral","muscles":"Oberer Rücken · Bizeps","primary":["upperBack","biceps"],"secondary":[],"hint":"Beide Hanteln gleichmäßig hochziehen und ohne Schwung absenken."}]},
  {"id":"rueckenstrecken","name":"Rückenstrecken","group":"Rücken","equipment":"Rückenstreckerbank · Maschine","tips":"","variants":[{"id":"45-bank-gesaessbetont","name":"45°-Bank · Gesäßbetont","muscles":"Gesäß · Beinbeuger · Rückenstrecker","primary":["glutes","hamstrings","lowerBack"],"secondary":[],"hint":"Aus der Hüfte beugen und aufrichten, ohne den Rücken am oberen Punkt zu überstrecken."},{"id":"maschine-rueckenstrecker","name":"Maschine · Rückenstrecker","muscles":"Unterer Rücken · Gesäß","primary":["lowerBack","glutes"],"secondary":[],"hint":"Becken stabil am Polster halten und den Oberkörper in kontrolliertem Umfang strecken."}]},
  {"id":"schraegbankdruecken-langhantel","name":"Schrägbankdrücken Langhantel","group":"Brust","equipment":"Langhantel · Schrägbank","tips":"","variants":[{"id":"bank-20-30","name":"Bank 20–30°","muscles":"Obere Brust · vordere Schulter · Trizeps","primary":["chest","frontDelt","triceps"],"secondary":[],"hint":"Schulterblätter stabilisieren und die Stange kontrolliert zur oberen Brust absenken."},{"id":"smith-maschine-schraegbank","name":"Smith-Maschine · Schrägbank","muscles":"Obere Brust · Trizeps","primary":["chest","triceps"],"secondary":[],"hint":"Bank so positionieren, dass die Stange zur oberen Brust geführt wird."}]},
  {"id":"kurzhantel-bankdruecken","name":"Kurzhantel-Bankdrücken","group":"Brust","equipment":"Kurzhanteln · Flachbank","tips":"","variants":[{"id":"neutralgriff","name":"Neutralgriff","muscles":"Brust · Trizeps","primary":["chest","triceps"],"secondary":[],"hint":"Handflächen zueinander drehen und die Hanteln kontrolliert absenken."},{"id":"obergriff","name":"Obergriff","muscles":"Brust · vordere Schulter · Trizeps","primary":["chest","frontDelt","triceps"],"secondary":[],"hint":"Unterarme unten senkrecht halten und ohne Hanteln zusammenzuschlagen drücken."}]},
  {"id":"brustpresse-konvergent","name":"Brustpresse konvergent","group":"Brust","equipment":"Konvergente Brustpresse","tips":"","variants":[{"id":"unabhaengige-arme-neutral","name":"Unabhängige Arme · neutral","muscles":"Brust · Trizeps","primary":["chest","triceps"],"secondary":[],"hint":"Griffe auf mittlerer Brusthöhe einstellen und beide Seiten gleichmäßig drücken."},{"id":"unabhaengige-arme-obergriff","name":"Unabhängige Arme · Obergriff","muscles":"Brust · vordere Schulter","primary":["chest","frontDelt"],"secondary":[],"hint":"Schultern tief halten und die Rückbewegung kontrolliert bremsen."}]},
  {"id":"liegestuetz","name":"Liegestütz","group":"Brust","equipment":"Körpergewicht · optional Zusatzgewicht","tips":"","variants":[{"id":"haende-schulterbreit","name":"Hände schulterbreit","muscles":"Brust · Trizeps · Rumpf","primary":["chest","triceps","abs"],"secondary":[],"hint":"Körper in einer Linie halten und die Brust kontrolliert Richtung Boden senken."},{"id":"enger-liegestuetz","name":"Enger Liegestütz","muscles":"Trizeps · Brust · Rumpf","primary":["triceps","chest","abs"],"secondary":[],"hint":"Hände etwas enger aufsetzen und Ellbogen nah am Körper führen."}]},
  {"id":"squeeze-press-kurzhantel","name":"Squeeze Press Kurzhantel","group":"Brust","equipment":"Kurzhanteln · Flachbank","tips":"","variants":[{"id":"flachbank-hanteln-zusammen","name":"Flachbank · Hanteln zusammen","muscles":"Brust · Trizeps","primary":["chest","triceps"],"secondary":[],"hint":"Hanteln während der gesamten Wiederholung leicht gegeneinander drücken."},{"id":"schraegbank-hanteln-zusammen","name":"Schrägbank · Hanteln zusammen","muscles":"Obere Brust · Trizeps","primary":["chest","triceps"],"secondary":[],"hint":"Bank leicht schräg stellen und den Druck gleichmäßig halten."}]},
  {"id":"seitheben-maschine","name":"Seitheben Maschine","group":"Schultern","equipment":"Seithebenmaschine","tips":"","variants":[{"id":"unterarm-polster","name":"Unterarm-Polster","muscles":"Seitliche Schulter","primary":["sideDelt"],"secondary":["forearms"],"hint":"Polster auf Höhe der Unterarme einstellen und ohne Schwung bis etwa Schulterhöhe heben."},{"id":"handgriffe","name":"Handgriffe","muscles":"Seitliche Schulter","primary":["sideDelt"],"secondary":[],"hint":"Ellbogen leicht beugen und die Abwärtsphase langsam kontrollieren."}]},
  {"id":"seitheben-am-kabel-einarmig","name":"Seitheben am Kabel einarmig","group":"Schultern","equipment":"Kabelzug · Einzelgriff","tips":"","variants":[{"id":"kabel-hinter-dem-koerper","name":"Kabel hinter dem Körper","muscles":"Seitliche Schulter","primary":["sideDelt"],"secondary":[],"hint":"Mit dem Kabel hinter dem Körper starten und den Arm leicht vor der Körperlinie heben."},{"id":"kabel-vor-dem-koerper","name":"Kabel vor dem Körper","muscles":"Seitliche Schulter · vordere Schulter","primary":["sideDelt","frontDelt"],"secondary":[],"hint":"Griff vor dem Körper starten und Schulter bewusst tief halten."}]},
  {"id":"reverse-pec-deck","name":"Reverse Pec Deck","group":"Schultern","equipment":"Reverse-Pec-Deck-Maschine","tips":"","variants":[{"id":"neutraler-griff","name":"Neutraler Griff","muscles":"Hintere Schulter · oberer Rücken","primary":["rearDelt","upperBack"],"secondary":[],"hint":"Brust am Polster lassen und die Arme in weitem Bogen nach hinten führen."},{"id":"obergriff","name":"Obergriff","muscles":"Hintere Schulter","primary":["rearDelt"],"secondary":[],"hint":"Ellbogen leicht gebeugt halten und die Bewegung aus der hinteren Schulter führen."}]},
  {"id":"y-raise","name":"Y-Raise","group":"Schultern","equipment":"Schrägbank oder Kabelzug","tips":"","variants":[{"id":"schraegbank-kurzhanteln","name":"Schrägbank · Kurzhanteln","muscles":"Hintere Schulter · oberer Rücken","primary":["rearDelt","upperBack"],"secondary":[],"hint":"Arme in einer Y-Form anheben, Daumen zeigen leicht nach oben."},{"id":"kabel-tief-gestartet","name":"Kabel · tief gestartet","muscles":"Seitliche Schulter · oberer Rücken","primary":["sideDelt","upperBack"],"secondary":[],"hint":"Kabel über Kreuz greifen und die Arme kontrolliert schräg nach oben führen."}]},
  {"id":"landmine-press","name":"Landmine Press","group":"Schultern","equipment":"Langhantel · Landmine-Aufsatz","tips":"","variants":[{"id":"einarmig-kniend","name":"Einarmig kniend","muscles":"Vordere Schulter · Brust · Rumpf","primary":["frontDelt","chest","abs"],"secondary":[],"hint":"Im Halbkniestand Becken stabil halten und die Stange schräg nach vorn oben drücken."},{"id":"beidarmig-stehend","name":"Beidarmig stehend","muscles":"Vordere Schulter · Trizeps","primary":["frontDelt","triceps"],"secondary":[],"hint":"Rumpf anspannen und die Stange ohne Hohlkreuz nach oben-vorn führen."}]},
  {"id":"schulter-aussenrotation-am-kabel","name":"Schulter-Außenrotation am Kabel","group":"Schultern","equipment":"Kabelzug · Einzelgriff","tips":"","variants":[{"id":"ellbogen-am-koerper","name":"Ellbogen am Körper","muscles":"Hintere Schulter · Außenrotatoren","primary":["rearDelt"],"secondary":["upperBack"],"hint":"Ellbogen am Körper lassen und den Unterarm nach außen drehen."},{"id":"seitlich-liegend-kurzhantel","name":"Seitlich liegend · Kurzhantel","muscles":"Hintere Schulter · Außenrotatoren","primary":["rearDelt"],"secondary":["upperBack"],"hint":"Leichtes Gewicht wählen und die Rotation langsam und schmerzfrei ausführen."}]},
  {"id":"schraegbank-curl","name":"Schrägbank-Curl","group":"Arme","equipment":"Kurzhanteln · Schrägbank","tips":"","variants":[{"id":"kurzhanteln-supiniert","name":"Kurzhanteln · supiniert","muscles":"Bizeps","primary":["biceps"],"secondary":[],"hint":"Arme lang hängen lassen und ohne Ellbogenschwung curlen."},{"id":"einarmig-abwechselnd","name":"Einarmig abwechselnd","muscles":"Bizeps · Unterarme","primary":["biceps","forearms"],"secondary":[],"hint":"Handfläche beim Hochcurlen nach oben drehen und kontrolliert absenken."}]},
  {"id":"konzentrationscurl","name":"Konzentrationscurl","group":"Arme","equipment":"Kurzhantel · sitzend","tips":"","variants":[{"id":"einarmig-oberschenkelstuetz","name":"Einarmig · Oberschenkelstütz","muscles":"Bizeps","primary":["biceps"],"secondary":[],"hint":"Oberarm am inneren Oberschenkel stabilisieren und den Arm vollständig beugen."},{"id":"kabel-tiefer-zug","name":"Kabel · tiefer Zug","muscles":"Bizeps · Unterarme","primary":["biceps","forearms"],"secondary":[],"hint":"Ellbogen stabil halten und das Handgelenk neutral führen."}]},
  {"id":"reverse-curl","name":"Reverse Curl","group":"Arme","equipment":"SZ-Stange · Kabelzug","tips":"","variants":[{"id":"sz-stange-obergriff","name":"SZ-Stange · Obergriff","muscles":"Unterarme · Brachialis","primary":["forearms","biceps"],"secondary":[],"hint":"Obergriff beibehalten und die Handgelenke während des Curlens gerade halten."},{"id":"kabel-gerade-stange","name":"Kabel · gerade Stange","muscles":"Unterarme · Bizeps","primary":["forearms","biceps"],"secondary":[],"hint":"Ellbogen am Körper fixieren und ohne Schwung curlen."}]},
  {"id":"handgelenkcurl","name":"Handgelenkcurl","group":"Arme","equipment":"Kurzhantel · Langhantel","tips":"","variants":[{"id":"handflaechen-oben","name":"Handflächen oben","muscles":"Unterarm-Beuger","primary":["forearms"],"secondary":[],"hint":"Unterarme auf den Oberschenkeln ablegen und nur die Handgelenke bewegen."},{"id":"handflaechen-unten","name":"Handflächen unten","muscles":"Unterarm-Strecker","primary":["forearms"],"secondary":[],"hint":"Leichtes Gewicht verwenden und die Handrücken kontrolliert anheben."}]},
  {"id":"scott-curl-maschine","name":"Scott-Curl Maschine","group":"Arme","equipment":"Bizepsmaschine","tips":"","variants":[{"id":"einarmige-maschine","name":"Einarmige Maschine","muscles":"Bizeps","primary":["biceps"],"secondary":[],"hint":"Oberarm am Polster halten und die Streckung kontrolliert begrenzen."},{"id":"beidarmige-maschine","name":"Beidarmige Maschine","muscles":"Bizeps","primary":["biceps"],"secondary":[],"hint":"Beide Seiten gleichmäßig bewegen und nicht in die Schulter ausweichen."}]},
  {"id":"skull-crusher","name":"Skull Crusher","group":"Arme","equipment":"SZ-Stange · Kurzhanteln","tips":"","variants":[{"id":"sz-stange-liegend","name":"SZ-Stange · liegend","muscles":"Trizeps","primary":["triceps"],"secondary":[],"hint":"Oberarme weitgehend ruhig halten und das Gewicht kontrolliert neben den Kopf senken."},{"id":"kurzhanteln-neutral","name":"Kurzhanteln · neutral","muscles":"Trizeps","primary":["triceps"],"secondary":[],"hint":"Handflächen zueinander drehen und die Ellbogen nicht unnötig weit öffnen."}]},
  {"id":"trizeps-kickback","name":"Trizeps-Kickback","group":"Arme","equipment":"Kurzhantel · Kabelzug","tips":"","variants":[{"id":"kurzhantel-einarmig","name":"Kurzhantel · einarmig","muscles":"Trizeps","primary":["triceps"],"secondary":[],"hint":"Oberarm parallel zum Oberkörper halten und den Ellbogen strecken."},{"id":"kabel-seil","name":"Kabel · Seil","muscles":"Trizeps","primary":["triceps"],"secondary":[],"hint":"Oberarm stabil halten und das Seil am Ende leicht auseinanderführen."}]},
  {"id":"enger-brustdruecker","name":"Enger Brustdrücker","group":"Arme","equipment":"Maschine · enger Griff","tips":"","variants":[{"id":"brustpresse-enger-griff","name":"Brustpresse · enger Griff","muscles":"Trizeps · Brust","primary":["triceps","chest"],"secondary":[],"hint":"Griffe eng halten und Ellbogen kontrolliert am Oberkörper vorbeiführen."},{"id":"smith-maschine-eng","name":"Smith-Maschine · eng","muscles":"Trizeps · Brust","primary":["triceps","chest"],"secondary":[],"hint":"Hände schulterbreit ansetzen und die Stange kontrolliert absenken."}]},
  {"id":"hackenschmidt-kniebeuge","name":"Hackenschmidt-Kniebeuge","group":"Beine","equipment":"Hackenschmidtmaschine","tips":"","variants":[{"id":"schulterpolster-maschine","name":"Schulterpolster-Maschine","muscles":"Quadrizeps · Gesäß","primary":["quads","glutes"],"secondary":[],"hint":"Rücken am Polster lassen und die Knie in Richtung der Zehen führen."},{"id":"reverse-hack-squat","name":"Reverse Hack Squat","muscles":"Gesäß · Beinbeuger · Quadrizeps","primary":["glutes","hamstrings","quads"],"secondary":[],"hint":"Mit Blick zur Maschine stehen, Hüfte nach hinten führen und kontrolliert aufrichten."}]},
  {"id":"frontkniebeuge","name":"Frontkniebeuge","group":"Beine","equipment":"Langhantel · Rack","tips":"","variants":[{"id":"langhantel-front-rack","name":"Langhantel · Front Rack","muscles":"Quadrizeps · Rumpf","primary":["quads","abs"],"secondary":[],"hint":"Ellbogen hoch halten und aufrecht in die Kniebeuge gehen."},{"id":"kreuzgriff","name":"Kreuzgriff","muscles":"Quadrizeps · Gesäß","primary":["quads","glutes"],"secondary":[],"hint":"Stange sicher auf den vorderen Schultern ablegen und die Bewegung kontrollieren."}]},
  {"id":"goblet-squat","name":"Goblet Squat","group":"Beine","equipment":"Kurzhantel · Kettlebell","tips":"","variants":[{"id":"kurzhantel-vor-der-brust","name":"Kurzhantel vor der Brust","muscles":"Quadrizeps · Gesäß · Rumpf","primary":["quads","glutes","abs"],"secondary":["chest"],"hint":"Hantel nah am Körper halten und die Knie kontrolliert nach außen führen."},{"id":"kettlebell-goblet","name":"Kettlebell · Goblet","muscles":"Quadrizeps · Gesäß","primary":["quads","glutes"],"secondary":[],"hint":"Aufrechter Oberkörper, stabile Fußsohle und schmerzfreie Tiefe."}]},
  {"id":"beinbeuger-liegend","name":"Beinbeuger liegend","group":"Beine","equipment":"Liegende Beinbeugermaschine","tips":"","variants":[{"id":"beidbeinig-maschine","name":"Beidbeinig · Maschine","muscles":"Beinbeuger","primary":["hamstrings"],"secondary":[],"hint":"Hüfte am Polster lassen und die Fersen kontrolliert Richtung Gesäß ziehen."},{"id":"einbeinig-maschine","name":"Einbeinig · Maschine","muscles":"Beinbeuger","primary":["hamstrings"],"secondary":[],"hint":"Eine Seite trainieren und das Becken ohne Verdrehen am Polster halten."}]},
  {"id":"nordic-hamstring-curl","name":"Nordic Hamstring Curl","group":"Beine","equipment":"Körpergewicht · Fixierung","tips":"","variants":[{"id":"assistiert-mit-band","name":"Assistiert mit Band","muscles":"Beinbeuger · Gesäß","primary":["hamstrings","glutes"],"secondary":[],"hint":"Körper von Knie bis Schulter in einer Linie halten und langsam nach vorn ablassen."},{"id":"freie-absenkung","name":"Freie Absenkung","muscles":"Beinbeuger","primary":["hamstrings"],"secondary":[],"hint":"Nur so weit absenken, wie du die Bewegung kontrollieren kannst; mit den Händen abfangen."}]},
  {"id":"glute-bridge","name":"Glute Bridge","group":"Beine","equipment":"Körpergewicht · Langhantel","tips":"","variants":[{"id":"koerpergewicht","name":"Körpergewicht","muscles":"Gesäß · Beinbeuger","primary":["glutes","hamstrings"],"secondary":[],"hint":"Fersen belasten und das Becken anheben, ohne ins Hohlkreuz zu gehen."},{"id":"langhantel","name":"Langhantel","muscles":"Gesäß · Beinbeuger","primary":["glutes","hamstrings"],"secondary":[],"hint":"Polster auf der Hüfte verwenden und oben kurz das Gesäß anspannen."}]},
  {"id":"kabel-kickback","name":"Kabel-Kickback","group":"Beine","equipment":"Kabelzug · Fußschlaufe","tips":"","variants":[{"id":"gestrecktes-bein","name":"Gestrecktes Bein","muscles":"Gesäß","primary":["glutes"],"secondary":[],"hint":"Becken ruhig halten und das Bein aus der Hüfte nach hinten führen."},{"id":"leicht-gebeugtes-knie","name":"Leicht gebeugtes Knie","muscles":"Gesäß · Beinbeuger","primary":["glutes","hamstrings"],"secondary":[],"hint":"Knie leicht beugen und die Bewegung klein und kontrolliert halten."}]},
  {"id":"adduktion-am-kabel-stehend","name":"Adduktion am Kabel stehend","group":"Beine","equipment":"Kabelzug · Fußschlaufe","tips":"","variants":[{"id":"standbein-stabil-arbeitsbein-innen","name":"Standbein stabil · Arbeitsbein innen","muscles":"Adduktoren","primary":["adductors"],"secondary":[],"hint":"Bein kontrolliert vor dem Standbein zur Körpermitte führen, Oberkörper aufrecht halten."},{"id":"seitlich-zur-saeule","name":"Seitlich zur Säule","muscles":"Adduktoren · Rumpf","primary":["adductors","abs"],"secondary":[],"hint":"Mit dem Arbeitsbein von der Säule weg stehen und das Bein über die Körpermitte ziehen."}]},
  {"id":"wadenheben-an-der-beinpresse","name":"Wadenheben an der Beinpresse","group":"Beine","equipment":"Beinpresse","tips":"","variants":[{"id":"beinpresse-knie-gestreckt","name":"Beinpresse · Knie gestreckt","muscles":"Waden","primary":["calves"],"secondary":[],"hint":"Nur den Vorfuß aufsetzen und die Fersen langsam unter die Plattform absenken."},{"id":"einbeinig-beinpresse","name":"Einbeinig · Beinpresse","muscles":"Waden","primary":["calves"],"secondary":[],"hint":"Eine Seite trainieren und den Bewegungsweg kontrolliert ausführen."}]},
  {"id":"donkey-calf-raise","name":"Donkey Calf Raise","group":"Beine","equipment":"Wadenmaschine · Körpergewicht","tips":"","variants":[{"id":"maschine-huefte-gebeugt","name":"Maschine · Hüfte gebeugt","muscles":"Waden","primary":["calves"],"secondary":[],"hint":"Knie leicht gebeugt lassen und die Fersen unten kurz dehnen."},{"id":"koerpergewicht-erhoeht","name":"Körpergewicht · erhöht","muscles":"Waden","primary":["calves"],"secondary":[],"hint":"Vorfuß auf eine Erhöhung stellen und ohne federn ganz nach oben drücken."}]},
  {"id":"ab-wheel-rollout","name":"Ab Wheel Rollout","group":"Core","equipment":"Ab Wheel · Knieunterlage","tips":"","variants":[{"id":"kniend-kurzer-weg","name":"Kniend · kurzer Weg","muscles":"Bauch · Rumpf","primary":["abs"],"secondary":[],"hint":"Rippen unten halten und nur so weit rollen, wie der untere Rücken stabil bleibt."},{"id":"kniend-voller-weg","name":"Kniend · voller Weg","muscles":"Bauch · Schultern","primary":["abs","shoulders"],"secondary":[],"hint":"Körper als Einheit nach vorn führen und kontrolliert zurückrollen."}]},
  {"id":"dead-bug","name":"Dead Bug","group":"Core","equipment":"Körpergewicht · Matte","tips":"","variants":[{"id":"gegengleiches-strecken","name":"Gegengleiches Strecken","muscles":"Bauch · tiefer Rumpf","primary":["abs"],"secondary":[],"hint":"Lendenwirbelsäule sanft am Boden halten und Arm und Gegenbein langsam strecken."},{"id":"fersen-taps","name":"Fersen-Taps","muscles":"Bauch · tiefer Rumpf","primary":["abs"],"secondary":[],"hint":"Abwechselnd eine Ferse zum Boden senken, ohne den Rücken abzuheben."}]},
  {"id":"pallof-press","name":"Pallof Press","group":"Core","equipment":"Kabelzug · Widerstandsband","tips":"","variants":[{"id":"kabel-im-stand","name":"Kabel · im Stand","muscles":"Seitlicher Bauch · Rumpf","primary":["obliques","abs"],"secondary":[],"hint":"Seitlich zum Zug stehen, Griff vor der Brust halten und gerade nach vorn drücken."},{"id":"halbkniend","name":"Halbkniend","muscles":"Seitlicher Bauch · Gesäß","primary":["obliques","glutes"],"secondary":["abs"],"hint":"Im Halbkniestand Becken gerade halten und der Rotation des Kabels widerstehen."}]},
  {"id":"seitstuetz","name":"Seitstütz","group":"Core","equipment":"Körpergewicht · Matte","tips":"","variants":[{"id":"unterarmstuetz-knie-gebeugt","name":"Unterarmstütz · Knie gebeugt","muscles":"Seitlicher Bauch","primary":["obliques"],"secondary":["forearms","abs"],"hint":"Hüfte anheben und Schulter, Hüfte und Knie in einer Linie halten."},{"id":"unterarmstuetz-beine-gestreckt","name":"Unterarmstütz · Beine gestreckt","muscles":"Seitlicher Bauch · Rumpf","primary":["obliques","abs"],"secondary":["forearms"],"hint":"Hüfte hoch halten und den Körper ohne Rotation stabilisieren."}]},
  {"id":"reverse-crunch","name":"Reverse Crunch","group":"Core","equipment":"Körpergewicht · Matte oder Bank","tips":"","variants":[{"id":"auf-der-matte","name":"Auf der Matte","muscles":"Bauch","primary":["abs"],"secondary":[],"hint":"Becken kontrolliert einrollen statt die Beine nur zu schwingen."},{"id":"schraegbank","name":"Schrägbank","muscles":"Bauch · Hüftbeuger","primary":["abs"],"secondary":[],"hint":"Am oberen Punkt das Becken anheben und die Abwärtsbewegung langsam bremsen."}]},
  {"id":"kabel-holzhacker","name":"Kabel-Holzhacker","group":"Core","equipment":"Kabelzug · Seil oder Griff","tips":"","variants":[{"id":"hoch-nach-tief","name":"Hoch nach tief","muscles":"Seitlicher Bauch · Rumpf","primary":["obliques","abs"],"secondary":[],"hint":"Kabel diagonal nach unten führen und die Hüfte kontrolliert mitdrehen."},{"id":"tief-nach-hoch","name":"Tief nach hoch","muscles":"Seitlicher Bauch · Schultern","primary":["obliques","shoulders"],"secondary":["abs"],"hint":"Aus tiefer Position diagonal nach oben ziehen, Becken stabil halten."}]},
  {"id":"bicycle-crunch","name":"Bicycle Crunch","group":"Core","equipment":"Körpergewicht · Matte","tips":"","variants":[{"id":"langsam-und-kontrolliert","name":"Langsam und kontrolliert","muscles":"Bauch · seitlicher Bauch","primary":["abs","obliques"],"secondary":[],"hint":"Gegenüberliegenden Ellbogen und Knie annähern, ohne am Kopf zu ziehen."},{"id":"isometrischer-wechsel","name":"Isometrischer Wechsel","muscles":"Bauch · seitlicher Bauch","primary":["abs","obliques"],"secondary":[],"hint":"Endposition kurz halten und die Rotation aus dem Rumpf führen."}]},
  {"id":"shrugs","name":"Shrugs","group":"Schultern","equipment":"Kurzhanteln · Langhantel","tips":"","variants":[{"id":"kurzhanteln","name":"Kurzhanteln","muscles":"Trapez · Unterarme","primary":["upperBack"],"secondary":["forearms"],"hint":"Schultern gerade nach oben ziehen, oben kurz halten, nicht kreisen."},{"id":"langhantel","name":"Langhantel","muscles":"Trapez · Unterarme","primary":["upperBack"],"secondary":["forearms"],"hint":"Stange nah am Körper führen, ruhig und kontrolliert bewegen."}]},
  {"id":"ausfallschritte","name":"Ausfallschritte","group":"Beine","equipment":"Kurzhanteln · Körpergewicht","tips":"","variants":[{"id":"rueckwaerts","name":"Rückwärts","muscles":"Gesäß · Quadrizeps","primary":["glutes","quads"],"secondary":["hamstrings"],"hint":"Wird oft als kniefreundlicher empfunden. Stabil stehen und kontrolliert absenken."},{"id":"vorwaerts","name":"Vorwärts","muscles":"Quadrizeps · Gesäß","primary":["quads","glutes"],"secondary":["adductors"],"hint":"Vorderes Knie möglichst über dem Fuß, auf das Gleichgewicht achten."},{"id":"gehend","name":"Gehend","muscles":"Quadrizeps · Gesäß","primary":["quads","glutes"],"secondary":["hamstrings","adductors"],"hint":"Gleichmäßige Schrittlänge, Oberkörper aufrecht."}]},
  {"id":"kettlebell-swing","name":"Kettlebell Swing","group":"Beine","equipment":"Kettlebell","tips":"","variants":[{"id":"beidhaendig","name":"Beidhändig","muscles":"Gesäß · Beinbeuger · Rumpf","primary":["glutes","hamstrings"],"secondary":["lowerBack","abs","forearms"],"hint":"Die Bewegung kommt aus der Hüfte, nicht aus den Armen. Mit moderatem Gewicht die Technik festigen."}]},
  {"id":"farmers-walk","name":"Farmer’s Walk","group":"Arme","equipment":"Kurzhanteln · Kettlebell","tips":"","variants":[{"id":"beidseitig","name":"Beidseitig","muscles":"Unterarme · Trapez · Rumpf","primary":["forearms","upperBack"],"secondary":["abs","obliques"],"hint":"Aufrecht gehen, Schultern stabil. Wiederholungen als Meter oder Sekunden eintragen."}]},
  {"id":"russian-twist","name":"Russian Twist","group":"Core","equipment":"Körpergewicht · Matte","tips":"","variants":[{"id":"mit-gewicht","name":"Mit Gewicht","muscles":"Seitlicher Bauch · Bauch","primary":["obliques"],"secondary":["abs"],"hint":"Rücken lang, Rotation aus dem Rumpf. Bei Rückenbeschwerden eher vorsichtig."}]}
];

const BUILTIN_TEMPLATES = [
 {
  "id": "tpl-oberkoerper-a",
  "name": "Oberkörper A",
  "desc": "6 Übungen · ca. 55 min",
  "items": [
   {
    "exId": "brustpresse-maschine",
    "variantId": "horizontale-brustpresse",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "latzug-am-kabel",
    "variantId": "breiter-obergriff",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "rudern-sitzend-am-kabel",
    "variantId": "breiter-griff-am-kabel",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "schulterdruecken-maschine",
    "variantId": "gewichtsblock-maschine",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "trizepsdruecken-seil",
    "variantId": "seil-nach-unten-druecken",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "bizepscurl-am-kabel",
    "variantId": "kabel-ellbogen-hinter-dem-koerper",
    "sets": 3,
    "reps": 10
   }
  ]
 },
 {
  "id": "tpl-unterkoerper-a",
  "name": "Unterkörper A",
  "desc": "4 Übungen · ca. 50 min",
  "items": [
   {
    "exId": "beinpresse",
    "variantId": "45-schlitten",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "rumaenisches-kreuzheben",
    "variantId": "langhantel-standard",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "beinbeuger-sitzend",
    "variantId": "sitzende-maschine-beidbeinig",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "wadenheben-stehend",
    "variantId": "stehende-wadenmaschine",
    "sets": 3,
    "reps": 10
   }
  ]
 },
 {
  "id": "tpl-pull-ruecken-bizeps",
  "name": "Pull · Rücken & Bizeps",
  "desc": "4 Übungen · ca. 50 min",
  "items": [
   {
    "exId": "latzug-am-kabel",
    "variantId": "breiter-obergriff",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "rudern-sitzend-am-kabel",
    "variantId": "breiter-griff-am-kabel",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "face-pull",
    "variantId": "seilzug-zug-zur-stirn",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "bizepscurl-am-kabel",
    "variantId": "kabel-ellbogen-hinter-dem-koerper",
    "sets": 3,
    "reps": 10
   }
  ]
 },
 {
  "id": "tpl-push-brust-schulter",
  "name": "Push · Brust & Schulter",
  "desc": "4 Übungen · ca. 50 min",
  "items": [
   {
    "exId": "brustpresse-maschine",
    "variantId": "horizontale-brustpresse",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "schraegbankdruecken-kurzhantel",
    "variantId": "kurzhantelbank-20-30",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "seitheben-kurzhantel",
    "variantId": "kurzhanteln",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "trizepsdruecken-seil",
    "variantId": "seil-nach-unten-druecken",
    "sets": 3,
    "reps": 10
   }
  ]
 },
 {
  "id": "tpl-ganzkoerper-a",
  "name": "Ganzkörper A",
  "desc": "6 Übungen · ca. 60 min",
  "items": [
   {
    "exId": "kniebeuge",
    "variantId": "kniebeuge-high-bar",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "brustdruecken-langhantel",
    "variantId": "langhantel-standardgriff",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "rudern-sitzend-am-kabel",
    "variantId": "breiter-griff-am-kabel",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "rumaenisches-kreuzheben",
    "variantId": "langhantel-standard",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "seitheben-kurzhantel",
    "variantId": "kurzhanteln",
    "sets": 3,
    "reps": 10
   },
   {
    "exId": "cable-crunch",
    "variantId": "kniend-am-kabelzug",
    "sets": 3,
    "reps": 10
   }
  ]
 }
];

/* Ränge E bis SSS – die XP-Ziele steigen von Rang zu Rang */
const RANKS = [
  { rank: 'E', name: 'E-Rang', xp: 0, img: 'rank-e.png' },
  { rank: 'D', name: 'D-Rang', xp: 600, img: 'rank-d.png' },
  { rank: 'C', name: 'C-Rang', xp: 1600, img: 'rank-c.png' },
  { rank: 'B', name: 'B-Rang', xp: 3300, img: 'rank-b.png' },
  { rank: 'A', name: 'A-Rang', xp: 6100, img: 'rank-a.png' },
  { rank: 'S', name: 'S-Rang', xp: 10700, img: 'rank-s.png' },
  { rank: 'SS', name: 'SS-Rang', xp: 18300, img: 'rank-ss.png' },
  { rank: 'SSS', name: 'SSS-Rang', xp: 31000, img: 'rank-sss.png' }
];

