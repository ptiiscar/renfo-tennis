/*
 * Données du programme "Renforcement tennis".
 * Reprend le JSON du document « Programme de renforcement tennis 2 séances ».
 *
 * Champs ajoutés pour l'appli (dans `catalog`) :
 *  - video       : recherche YouTube utilisée par le bouton « Voir la vidéo »
 *                  (remplaçable par un lien perso dans l'appli)
 *  - metric      : ce qu'on note en plus des reps (poids, hauteur, chrono). null = rien
 *  - progression : règle utilisée pour proposer la charge de la séance suivante
 *       load            -> +inc quand le haut de la plage est atteint sur toutes les séries
 *       reps_then_load  -> monter jusqu'à `target` reps, puis +inc
 *       time            -> +inc secondes quand tout est tenu, jusqu'à `max`
 *       speed           -> explosivité : pas de progression de charge automatique
 *  - suggest_from: reprendre la charge d'un autre exercice si aucune donnée
 *
 * Écarts volontaires par rapport au document (orientés performance) :
 *  - A1 : développé landmine avancé en 4e (poly-articulaire avant le gainage)
 *  - A2 : rowing haltère avancé en 3e (même logique)
 *  - B2 : pas chassés réactifs (qui remplacent le sprint 5-10-5, faute de place)
 *         avancés en 2e : effort de vitesse le plus exigeant, à faire frais
 *  - B1/B2 : repos 120 s sur lateral bounds, freinage et pas chassés réactifs,
 *            90 s sur les lancers
 *  - Transition entre deux exercices : le plus long des deux repos (voir app.js)
 *
 * Pour ajouter une séance plus tard : ajouter une entrée dans `sessions`
 * (et dans `schedule` si elle fait partie du cycle), puis les exercices
 * manquants dans `catalog`.
 */

const KG = { label: "Poids", unit: "kg", step: 2.5 };
const KG_DB = { label: "Poids / haltère", unit: "kg", step: 1 };
const KG_LIGHT = { label: "Poids", unit: "kg", step: 0.5 };
const KG_BALL = { label: "Ballon", unit: "kg", step: 1 };

const PROGRAM = {
  program: "Renforcement tennis",
  cycle_weeks: 2,
  target_session_minutes: 90,
  schedule: [
    { week: 1, day: 1, session: "A1" },
    { week: 1, day: 2, session: "B1" },
    { week: 2, day: 1, session: "A2" },
    { week: 2, day: 2, session: "B2" }
  ],
  rules: {
    min_hours_between_sessions: 48,
    deload_every_weeks: [6, 8],
    deload: "diviser le nombre de séries par deux",
    force_progression: "charge augmentée quand toutes les séries atteignent le haut de la plage de reps à RIR 2 ou plus",
    explosive_rule: "arrêter la série dès que la vitesse baisse"
  },
  warmups: {
    WARMUP_A: { minutes: 10, items: [
      { order: 1, id: "WU_CARDIO", name: "Vélo ou corde à sauter", volume: "3 min", cue: "Intensité légère" },
      { order: 2, id: "WU_WGS", name: "World's greatest stretch", volume: "5 reps/côté", cue: "Lent et contrôlé", video: "world's greatest stretch" },
      { order: 3, id: "WU_BAND_ER", name: "Rotation externe à l'élastique, coude au corps", volume: "15 reps/bras", cue: "Élastique léger", video: "band external rotation elbow at side" },
      { order: 4, id: "WU_SQUAT_BW", name: "Squat au poids du corps", volume: "10 reps", cue: "Amplitude complète" },
      { order: 5, id: "WU_RAMP", name: "Séries d'approche du premier exercice", volume: "2-3 séries", cue: "Charges croissantes, non comptées" }
    ]},
    WARMUP_B: { minutes: 15, items: [
      { order: 1, id: "WU_CARDIO", name: "Vélo ou corde à sauter", volume: "3 min", cue: "Intensité légère" },
      { order: 2, id: "WU_WGS", name: "World's greatest stretch", volume: "5 reps/côté", cue: "Lent et contrôlé", video: "world's greatest stretch" },
      { order: 3, id: "WU_BAND_ER", name: "Rotation externe à l'élastique, coude au corps", volume: "15 reps/bras", cue: "Élastique léger", video: "band external rotation elbow at side" },
      { order: 4, id: "WU_SQUAT_BW", name: "Squat au poids du corps", volume: "10 reps", cue: "Amplitude complète" },
      { order: 5, id: "WU_SKIPS_PLACE", name: "Skips et montées de genoux sur place", volume: "2 x 20 appuis", cue: "Relâché, sur l'avant du pied", video: "high knees in place drill" },
      { order: 6, id: "WU_POGO", name: "Petits sauts sur place (pogo)", volume: "2 x 10 reps", cue: "Chevilles toniques, contact au sol court", video: "pogo jumps" },
      { order: 7, id: "WU_MB_LIGHT", name: "Lancers de médecine-ball légers", volume: "5 reps/côté", cue: "50-70 % de l'effort maximal" },
      { order: 8, id: "WU_SHUFFLE", name: "Pas chassés progressifs sur 3 m", volume: "2 x 3 allers-retours", cue: "Monter de 70 à 90 % de la vitesse" }
    ]}
  },
  cooldown: { id: "COOLDOWN", minutes: 8, items: [
    { order: 1, id: "CD_CROSS_ARM", name: "Étirement bras croisé", sets: 2, duration_s: 30, unit: "seconds_per_arm", cue: "Tirer le bras sous le menton, sans douleur", video: "cross body shoulder stretch" },
    { order: 2, id: "CD_SLEEPER", name: "Sleeper stretch", sets: 2, duration_s: 30, unit: "seconds_per_arm", cue: "Allongé sur le côté, pousser doucement l'avant-bras vers le sol", video: "sleeper stretch" },
    { order: 3, id: "CD_HIP_FLEXOR", name: "Étirement des fléchisseurs de hanche", sets: 2, duration_s: 30, unit: "seconds_per_side", cue: "Fente genou au sol, serrer le fessier arrière", video: "kneeling hip flexor stretch" },
    { order: 4, id: "CD_ADDUCTOR", name: "Étirement des adducteurs (grenouille ou papillon)", sets: 2, duration_s: 30, unit: "seconds", cue: "Respirer lentement, ne pas forcer", video: "frog stretch adductors" }
  ]},
  sessions: [
    { id: "A1", type: "force", title: "Force", week: 1, day: 1, warmup: "WARMUP_A", cooldown: "COOLDOWN", estimated_minutes: 85, exercises: [
      { order: 1, id: "TRAPBAR_DL", sets: 4, reps_min: 5, reps_max: 5, unit: "reps", rest_s: 180, intensity: "RIR 2" },
      { order: 2, id: "BULGARIAN_SPLIT_SQUAT", sets: 3, reps_min: 6, reps_max: 8, unit: "reps_per_side", rest_s: 120, intensity: "RIR 2" },
      { order: 3, id: "LATERAL_LUNGE", sets: 3, reps_min: 6, reps_max: 6, unit: "reps_per_side", rest_s: 90, intensity: "RIR 2-3" },
      { order: 4, id: "LANDMINE_PRESS", sets: 3, reps_min: 8, reps_max: 8, unit: "reps_per_arm", rest_s: 90, intensity: "RIR 2" },
      { order: 5, id: "PALLOF_PRESS", sets: 3, reps_min: 10, reps_max: 10, unit: "reps_per_side", rest_s: 60, intensity: "Charge modérée" },
      { order: 6, id: "BACK_EXTENSION", sets: 3, reps_min: 12, reps_max: 12, unit: "reps", rest_s: 60, intensity: "RIR 2" },
      { order: 7, id: "ER_90_90", sets: 3, reps_min: 15, reps_max: 15, unit: "reps_per_arm", rest_s: 45, intensity: "Légère" },
      { order: 8, id: "PRONE_YT", sets: 2, reps_min: 10, reps_max: 10, unit: "reps", rest_s: 45, intensity: "0 à 2 kg", note: "10 Y puis 10 T" }
    ]},
    { id: "A2", type: "force", title: "Force", week: 2, day: 1, warmup: "WARMUP_A", cooldown: "COOLDOWN", estimated_minutes: 85, exercises: [
      { order: 1, id: "TRAPBAR_DL", sets: 4, reps_min: 5, reps_max: 5, unit: "reps", rest_s: 180, intensity: "RIR 2" },
      { order: 2, id: "BULGARIAN_SPLIT_SQUAT", sets: 3, reps_min: 6, reps_max: 8, unit: "reps_per_side", rest_s: 120, intensity: "RIR 2" },
      { order: 3, id: "DB_ROW", sets: 3, reps_min: 8, reps_max: 10, unit: "reps_per_arm", rest_s: 90, intensity: "RIR 2" },
      { order: 4, id: "COPENHAGEN_PLANK", sets: 3, reps_min: 25, reps_max: 25, unit: "seconds_per_side", rest_s: 60, intensity: "Poids du corps" },
      { order: 5, id: "LANDMINE_ROTATION", sets: 3, reps_min: 8, reps_max: 8, unit: "reps_per_side", rest_s: 60, intensity: "Charge modérée" },
      { order: 6, id: "BACK_EXTENSION", sets: 3, reps_min: 12, reps_max: 12, unit: "reps", rest_s: 60, intensity: "RIR 2" },
      { order: 7, id: "ER_90_90", sets: 3, reps_min: 15, reps_max: 15, unit: "reps_per_arm", rest_s: 45, intensity: "Légère" },
      { order: 8, id: "SIDELYING_ER", sets: 3, reps_min: 12, reps_max: 12, unit: "reps_per_arm", rest_s: 45, intensity: "1 à 3 kg" }
    ]},
    { id: "B1", type: "explosivite", title: "Explosivité", week: 1, day: 2, warmup: "WARMUP_B", cooldown: "COOLDOWN", estimated_minutes: 88, exercises: [
      { order: 1, id: "CONTRAST_TRAPBAR_CMJ", sets: 3, reps_min: 3, reps_max: 3, unit: "reps", rest_s: 180, intra_rest_s: 60, intensity: "Deadlift à ~80 %, sauts à vitesse max", note: "Chaque série : 3 trap bar deadlifts, 60 s de pause, puis 3 countermovement jumps" },
      { order: 2, id: "LATERAL_BOUND", sets: 4, reps_min: 4, reps_max: 4, unit: "reps_per_side", rest_s: 120, intensity: "Vitesse max" },
      { order: 3, id: "BAND_DECEL", sets: 4, reps_min: 3, reps_max: 3, unit: "reps_per_side", rest_s: 120, intensity: "Vitesse max" },
      { order: 4, id: "MB_SIDE_THROW_OPEN", sets: 3, reps_min: 6, reps_max: 6, unit: "reps_per_side", rest_s: 90, intensity: "Ballon de 3 à 5 kg, vitesse max" },
      { order: 5, id: "MB_ROTATIONAL_SLAM", sets: 3, reps_min: 6, reps_max: 6, unit: "reps_per_side", rest_s: 90, intensity: "Ballon de 2 à 4 kg, vitesse max" },
      { order: 6, id: "MB_OVERHEAD_THROW", sets: 3, reps_min: 6, reps_max: 6, unit: "reps", rest_s: 90, intensity: "Ballon de 2 à 4 kg, vitesse max" },
      { order: 7, id: "ER_PLYO_PRONE", sets: 3, reps_min: 20, reps_max: 20, unit: "seconds_per_arm", rest_s: 60, intensity: "Balle de 0,5 à 1 kg" }
    ]},
    { id: "B2", type: "explosivite", title: "Explosivité", week: 2, day: 2, warmup: "WARMUP_B", cooldown: "COOLDOWN", estimated_minutes: 83, exercises: [
      { order: 1, id: "BOX_JUMP", sets: 4, reps_min: 4, reps_max: 4, unit: "reps", rest_s: 90, intensity: "Vitesse max" },
      { order: 2, id: "SHUFFLE_REACTIVE_3M", sets: 4, reps_min: 3, reps_max: 3, unit: "round_trips", rest_s: 120, intensity: "Vitesse max", note: "1 aller-retour = 2 changements de direction" },
      { order: 3, id: "LATERAL_BOUND", sets: 4, reps_min: 4, reps_max: 4, unit: "reps_per_side", rest_s: 120, intensity: "Vitesse max" },
      { order: 4, id: "BAND_DECEL", sets: 4, reps_min: 3, reps_max: 3, unit: "reps_per_side", rest_s: 120, intensity: "Vitesse max" },
      { order: 5, id: "MB_SIDE_THROW_CLOSED", sets: 3, reps_min: 6, reps_max: 6, unit: "reps_per_side", rest_s: 90, intensity: "Ballon de 3 à 5 kg, vitesse max" },
      { order: 6, id: "LANDMINE_ROT_PRESS", sets: 3, reps_min: 5, reps_max: 5, unit: "reps_per_side", rest_s: 90, intensity: "Charge légère, vitesse max" },
      { order: 7, id: "ER_PLYO_PRONE", sets: 3, reps_min: 20, reps_max: 20, unit: "seconds_per_arm", rest_s: 60, intensity: "Balle de 0,5 à 1 kg" }
    ]}
  ],
  catalog: {
    BACK_EXTENSION: { name: "Extensions lombaires à 45°", zone: "ceinture_abdominale", equipment: "Banc à lombaires 45°", cue: "Serrer les fessiers, ne pas cambrer en haut",
      execution: "Descendre le buste en gardant le dos droit, remonter jusqu'à l'alignement jambes-buste",
      video: "45 degree back extension glute focus technique", metric: KG, progression: { type: "load", inc: 2.5 } },
    BAND_DECEL: { name: "Freinage avec élastique", zone: "jambes", equipment: "Gros élastique fixé derrière soi, 5 m de libre", cue: "S'arrêter en 2 appuis maximum, centre de gravité bas",
      execution: "Sprinter 3 à 5 m en s'éloignant de l'ancrage, puis freiner net et se stabiliser. Alterner l'appui de freinage",
      video: "band resisted sprint deceleration drill", metric: null, progression: { type: "speed" } },
    BOX_JUMP: { name: "Box jump", zone: "jambes", equipment: "Box de 50 à 75 cm", cue: "Réception silencieuse, redescendre en marchant",
      execution: "Contre-mouvement rapide, sauter sur la box, réception jambes fléchies, redescendre en marchant",
      video: "box jump technique landing", metric: { label: "Hauteur box", unit: "cm", step: 5 }, progression: { type: "speed" } },
    BULGARIAN_SPLIT_SQUAT: { name: "Squat bulgare", zone: "jambes", equipment: "Banc, haltères", cue: "Genou avant aligné avec le pied",
      execution: "Pied arrière sur le banc, descendre jusqu'à ce que le genou arrière frôle le sol",
      video: "bulgarian split squat dumbbell technique", metric: KG_DB, progression: { type: "load", inc: 2 } },
    CONTRAST_TRAPBAR_CMJ: { name: "Contraste trap bar + countermovement jump", zone: "jambes", equipment: "Trap bar, disques", cue: "60 s exactement entre le deadlift et les sauts",
      execution: "3 deadlifts lourds, 60 s de pause, puis 3 sauts verticaux maximaux sans élan",
      video: "trap bar deadlift countermovement jump contrast training", metric: { label: "Poids deadlift", unit: "kg", step: 2.5 }, progression: { type: "speed" }, suggest_from: "TRAPBAR_DL" },
    COPENHAGEN_PLANK: { name: "Copenhagen plank", zone: "jambes", equipment: "Banc", cue: "Jambe du haut sur le banc, bassin aligné",
      execution: "Gainage latéral, jambe du haut posée sur le banc, jambe du bas libre",
      video: "copenhagen plank", metric: null, progression: { type: "time", inc: 5, max: 40 } },
    DB_ROW: { name: "Rowing haltère à un bras", zone: "epaules", equipment: "Banc, haltère", cue: "Tirer le coude vers la hanche",
      execution: "Main et genou sur le banc, tirer l'haltère vers la hanche",
      video: "one arm dumbbell row technique", metric: KG_DB, progression: { type: "load", inc: 2 } },
    ER_90_90: { name: "Rotation externe à 90/90", zone: "epaules", equipment: "Poulie ou élastique", cue: "Coude à hauteur d'épaule, tenir 1-2 s en haut",
      execution: "Bras levé à hauteur d'épaule, coude plié à 90°, faire pivoter l'avant-bras vers le haut",
      video: "90 90 external rotation cable shoulder", metric: KG_LIGHT, progression: { type: "reps_then_load", target: 20, inc: 0.5 } },
    ER_PLYO_PRONE: { name: "Rotation externe pliométrique à 90/90, allongé", zone: "epaules", equipment: "Banc, balle lestée de 0,5 à 1 kg", cue: "Lâcher et rattraper la balle le plus vite possible",
      execution: "Allongé sur le ventre, bras à 90/90 hors du banc, lâcher et rattraper la balle très vite",
      video: "prone 90 90 plyometric ball drops external rotation", metric: { label: "Balle", unit: "kg", step: 0.5 }, progression: { type: "speed" } },
    LANDMINE_PRESS: { name: "Développé au landmine à un bras", zone: "epaules", equipment: "Barre dans un landmine", cue: "À genoux ou debout, gainage serré",
      execution: "À genoux ou debout, pousser l'extrémité de la barre vers l'avant et le haut",
      video: "single arm landmine press technique", metric: KG, progression: { type: "load", inc: 2.5 } },
    LANDMINE_ROTATION: { name: "Rotation au landmine", zone: "ceinture_abdominale", equipment: "Barre dans un landmine", cue: "La rotation part des hanches, bras tendus",
      execution: "Bras tendus, amener l'extrémité de la barre d'une hanche à l'autre en pivotant les pieds",
      video: "landmine rotation", metric: KG, progression: { type: "load", inc: 2.5 } },
    LANDMINE_ROT_PRESS: { name: "Développé rotatif au landmine", zone: "epaules", equipment: "Barre dans un landmine", cue: "Pivoter le pied arrière et pousser en même temps",
      execution: "Barre à l'épaule, pivoter le pied arrière et pousser la barre de façon explosive",
      video: "landmine rotational press explosive", metric: KG, progression: { type: "speed" } },
    LATERAL_BOUND: { name: "Lateral bounds", zone: "jambes", equipment: "Aucun, 3 m de côté", cue: "Tenir la réception 1 s sur une jambe",
      execution: "Sauter latéralement d'une jambe sur l'autre, tenir la réception 1 s",
      video: "lateral bounds stick landing", metric: null, progression: { type: "speed" } },
    LATERAL_LUNGE: { name: "Fente latérale", zone: "jambes", equipment: "Haltère ou kettlebell", cue: "Fesses en arrière, jambe opposée tendue",
      execution: "Grand pas sur le côté, s'asseoir sur la jambe d'appui, l'autre reste tendue",
      video: "lateral lunge goblet dumbbell", metric: KG_DB, progression: { type: "load", inc: 2 } },
    MB_OVERHEAD_THROW: { name: "Lancer de médecine-ball au-dessus de la tête", zone: "epaules", equipment: "Médecine-ball de 2 à 4 kg, mur", cue: "Ne pas cambrer, finir bras tendus vers la cible",
      execution: "Ballon derrière la tête, lancer contre le mur comme une touche de foot",
      video: "medicine ball overhead throw against wall", metric: KG_BALL, progression: { type: "speed" } },
    MB_ROTATIONAL_SLAM: { name: "Slam rotatif au-dessus de la tête", zone: "ceinture_abdominale", equipment: "Médecine-ball de 2 à 4 kg", cue: "Monter sur la pointe des pieds, frapper au sol à l'extérieur du pied",
      execution: "Ballon au-dessus de la tête, frapper au sol en diagonale à l'extérieur du pied",
      video: "overhead rotational medicine ball slam", metric: KG_BALL, progression: { type: "speed" } },
    MB_SIDE_THROW_CLOSED: { name: "Lancer latéral, appuis fermés", zone: "ceinture_abdominale", equipment: "Médecine-ball de 3 à 5 kg, mur", cue: "Pied avant vers le mur, rotation des hanches",
      execution: "De profil, pied avant vers le mur, lancer en rotation",
      video: "medicine ball rotational side throw closed stance", metric: KG_BALL, progression: { type: "speed" } },
    MB_SIDE_THROW_OPEN: { name: "Lancer latéral, appuis ouverts", zone: "ceinture_abdominale", equipment: "Médecine-ball de 3 à 5 kg, mur", cue: "La rotation part des hanches, pas des bras",
      execution: "Face au filet imaginaire, pieds parallèles, lancer en rotation",
      video: "medicine ball side throw open stance tennis", metric: KG_BALL, progression: { type: "speed" } },
    PALLOF_PRESS: { name: "Pallof press", zone: "ceinture_abdominale", equipment: "Poulie ou élastique", cue: "Bras tendus 2 s, le buste ne tourne pas",
      execution: "De profil à la poulie, pousser les mains devant la poitrine sans laisser le buste tourner",
      video: "pallof press cable", metric: KG, progression: { type: "load", inc: 2.5 } },
    // Retiré du programme (pas assez de place pour courir) ; gardé pour afficher un éventuel ancien historique
    PRO_AGILITY_5105: { retired: true, name: "Sprint 5-10-5 (pro agility)", zone: "jambes", equipment: "3 cônes espacés de 5 m", cue: "Toucher la ligne avec la main à chaque changement",
      execution: "5 m d'un côté, 10 m de l'autre, 5 m retour au centre",
      video: "5-10-5 pro agility drill", metric: { label: "Chrono", unit: "s", step: 0.1, lowerIsBetter: true, noPrefill: true }, progression: { type: "speed" } },
    PRONE_YT: { name: "Y et T allongé sur le ventre", zone: "epaules", equipment: "Banc incliné, petits haltères", cue: "Omoplates serrées vers le bas, pouces vers le haut",
      execution: "Allongé sur le ventre, lever les bras en Y puis en T",
      video: "prone Y T raise incline bench", metric: KG_LIGHT, progression: { type: "reps_then_load", target: 20, inc: 0.5 } },
    SHUFFLE_REACTIVE_3M: { name: "Pas chassés réactifs sur 3 m", zone: "jambes", equipment: "2 cônes espacés de 3 m", cue: "Toucher le cône et freiner net à chaque changement",
      execution: "En position basse, pas chassés d'un cône à l'autre, toucher le cône, freiner net et repartir. 1 aller-retour = 2 changements de direction",
      video: "lateral shuffle cone touch drill", metric: { label: "Chrono", unit: "s", step: 0.1, lowerIsBetter: true, noPrefill: true }, progression: { type: "speed" } },
    SIDELYING_ER: { name: "Rotation externe allongé sur le côté", zone: "epaules", equipment: "Haltère de 1 à 3 kg, serviette", cue: "Serviette sous le coude, coude collé au corps",
      execution: "Allongé sur le côté, coude collé au corps, faire pivoter l'avant-bras vers le haut",
      video: "side lying external rotation dumbbell towel", metric: KG_LIGHT, progression: { type: "reps_then_load", target: 20, inc: 0.5 } },
    TRAPBAR_DL: { name: "Soulevé de terre à la trap bar", zone: "jambes", equipment: "Trap bar, disques", cue: "Dos neutre, pousser le sol avec les jambes",
      execution: "Dans la barre, dos neutre, pousser le sol pour se redresser",
      video: "trap bar deadlift technique", metric: KG, progression: { type: "load", inc: 5 } }
  }
};

/*
 * Vidéo de démonstration par défaut de chaque exercice (bouton « Voir la vidéo »).
 * Choisies d'après leur titre ; remplaçables dans l'appli par un lien perso (✎).
 */
const REF_VIDEOS = {
  TRAPBAR_DL: "dfYIApfWS5o",
  BULGARIAN_SPLIT_SQUAT: "-IpkZv8tZYM",
  LATERAL_LUNGE: "eP-4bV7QHyE",
  LANDMINE_PRESS: "qofz4WVKrUQ",
  PALLOF_PRESS: "SY5lRzBPtM4",
  BACK_EXTENSION: "yj1y02fSkNQ",
  ER_90_90: "vvkPr6kQ3Qg",
  PRONE_YT: "F2HZmu9KyyU",
  DB_ROW: "fURsHPHgssI",
  COPENHAGEN_PLANK: "gsWpUFyVRyM",
  LANDMINE_ROTATION: "ZSkBWzDfB5U",
  SIDELYING_ER: "RyCYh7EUyMk",
  CONTRAST_TRAPBAR_CMJ: "Ko0JQZilQIQ",
  LATERAL_BOUND: "Biqvx8sMuvs",
  BAND_DECEL: "jCoft2v1BGA",
  MB_SIDE_THROW_OPEN: "7cDwKOWJRPY",
  MB_ROTATIONAL_SLAM: "-VseH2SJfjg",
  MB_OVERHEAD_THROW: "z1JiHB8a4PY",
  ER_PLYO_PRONE: "JogZRbIxrlQ",
  BOX_JUMP: "IV6mD_fya3Q",
  PRO_AGILITY_5105: "9TiLF0n6n-M",
  SHUFFLE_REACTIVE_3M: "6eco9dLjngM",
  MB_SIDE_THROW_CLOSED: "o9BC7lgN1bo",
  LANDMINE_ROT_PRESS: "sWmfv0elMPA"
};
Object.keys(REF_VIDEOS).forEach((id) => {
  if (PROGRAM.catalog[id]) PROGRAM.catalog[id].ref = "https://www.youtube.com/watch?v=" + REF_VIDEOS[id];
});

const ZONES = {
  jambes: "Jambes",
  ceinture_abdominale: "Ceinture abdominale",
  epaules: "Épaules"
};

const UNITS = {
  reps: { short: "reps", field: "Reps", seconds: false },
  reps_per_side: { short: "reps/côté", field: "Reps/côté", seconds: false },
  reps_per_arm: { short: "reps/bras", field: "Reps/bras", seconds: false },
  seconds: { short: "s", field: "Secondes", seconds: true },
  seconds_per_side: { short: "s/côté", field: "Sec./côté", seconds: true },
  seconds_per_arm: { short: "s/bras", field: "Sec./bras", seconds: true },
  round_trips: { short: "allers-retours", field: "Allers-retours", seconds: false }
};
