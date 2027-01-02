import { plierBras, miroir, type Attitude, type Point, type Visage } from '@/lib/poses';

/* Dessins originaux. Les parties fixes sont du SVG en texte, écrit ici et nulle part ailleurs. */
const ENCRE = '#1b1424';
const trait = (d: string, fill = 'none', w = 4, stroke = ENCRE, plus = '') =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${plus}/>`;
const rond = (x: number, y: number, r: number, fill: string, w = 4, stroke = ENCRE) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const aplat = (d: string, opacite: number) => `<path d="${d}" fill="#000" opacity="${opacite}"/>`;
const reflet = (d: string) => trait(d, 'none', 4, '#fff', 'opacity=".35"');
const etoile = (x: number, y: number, r: number, w = 2) =>
  trait(`M${Array.from({ length: 10 }, (_, k) => {
    const angle = -Math.PI / 2 + (k * Math.PI) / 5;
    const rayon = k % 2 ? r * 0.45 : r;
    return `${(x + rayon * Math.cos(angle)).toFixed(1)} ${(y + rayon * Math.sin(angle)).toFixed(1)}`;
  }).join(' L')}Z`, '#ffd84d', w);
const nuage = (x: number, y: number, rx: number, ry: number, n: number, bosse: number, fill: string) => {
  const points = Array.from({ length: n + 1 }, (_, k) => {
    const angle = ((k % n) * 2 * Math.PI) / n;
    return `${(x + rx * Math.cos(angle)).toFixed(1)} ${(y + ry * Math.sin(angle)).toFixed(1)}`;
  });
  return trait(`M${points[0]} ${points.slice(1).map((point) => `A${bosse} ${bosse} 0 0 1 ${point}`).join(' ')}Z`, fill);
};
const jambe = (x: number, couleur: string, chaussure: string, w: number, haut = 222) =>
  trait(`M${x} ${haut} V276`, 'none', w + 8) + trait(`M${x} ${haut} V276`, 'none', w, couleur)
  + trait(`M${x - 15} 285 q0 -15 12 -15 h6 q12 0 12 15Z`, chaussure);

const VISAGE = 'M45 84 C43 38 157 38 155 84 C156 112 130 139 100 144 C70 139 44 112 45 84Z';

export interface Tenue {
  echelle: number;
  peau: string;
  iris: string;
  cils?: boolean;
  lunettes?: boolean;
  /** Épaisseur des sourcils. */
  sourcils?: number;
  barbe?: string;
  manche: { couleur: string; largeur: number; retrait: number };
  derriere?: string;
  jambes: [string, string];
  corps: string;
  coiffe: string;
  /** Mains au repos, gauche puis droite. */
  mains: [Point, Point];
  neutre: [Oeil, Oeil, number, number, Bouche];
}

type Oeil = 'grand' | 'normal' | 'lourd' | 'ferme' | 'plisse' | 'etoile' | 'rond';
type Bouche = 'sourire' | 'ouverte' | 'dents' | 'droite' | 'coin' | 'colere' | 'o' | 'moue';

export const TROUPE = {
  awa: {
    echelle: 0.95, peau: '#9a5f2c', iris: '#7c3a12', cils: true,
    manche: { couleur: '#9a5f2c', largeur: 13, retrait: 0 },
    mains: [[56, 200], [144, 200]],
    neutre: ['grand', 'grand', -3, -3, 'ouverte'],
    jambes: [jambe(85, '#9a5f2c', '#ffc93c', 13), jambe(115, '#9a5f2c', '#ffc93c', 13)],
    corps: trait('M70 152 Q100 140 130 152 L128 184 L150 236 Q100 252 50 236 L72 184Z', '#b3123f')
      + [[86, 168], [114, 166], [74, 208], [100, 206], [126, 208], [64, 230], [88, 236], [113, 236], [137, 230]].map(([x, y]) => rond(x, y, 7, '#ffc93c', 0) + rond(x, y, 3.5, '#1e3a8a', 0)).join('')
      + trait('M72 184 Q100 194 128 184', 'none', 7, '#ffc93c') + trait('M72 188 Q100 198 128 188', 'none', 2),
    derriere: nuage(42, 42, 27, 27, 10, 11, '#241318') + nuage(158, 42, 27, 27, 10, 11, '#241318') + reflet('M28 32 q6 -10 16 -10 M146 30 q6 -9 15 -9')
      + rond(57, 55, 6, '#ffc93c', 3) + rond(143, 55, 6, '#ffc93c', 3),
    coiffe: trait('M45 86 C40 34 72 24 100 30 C128 24 160 34 155 86 C150 62 132 50 102 46 L100 30 L98 46 C68 50 50 62 45 86Z', '#241318') + reflet('M62 46 q12 -9 24 -9'),
  },
  koffi: {
    echelle: 1.02, peau: '#6b3f1d', iris: '#3f6212', lunettes: true,
    manche: { couleur: '#0b7a53', largeur: 14, retrait: 6 },
    mains: [[58, 206], [142, 206]],
    neutre: ['lourd', 'lourd', 1, -5, 'droite'],
    jambes: [jambe(86, '#b45309', '#3b2a20', 13), jambe(114, '#b45309', '#3b2a20', 13)],
    corps: trait('M70 152 Q100 142 130 152 L134 232 Q100 240 66 232Z', '#0b7a53') + aplat('M114 148 L130 152 L134 232 L118 235Z', 0.16)
      + trait('M84 146 L100 164 L116 146 L110 176 L100 166 L90 176Z', '#fff', 3.5) + trait('M100 168 V234', 'none', 3)
      + trait('M126 150 L70 214', 'none', 13) + trait('M126 150 L70 214', 'none', 6, '#7c4a12')
      + trait('M44 206 h34 v34 q-17 7 -34 0Z', '#a8641c') + trait('M44 214 q17 12 34 0'),
    coiffe: trait('M44 82 L46 34 Q50 16 74 14 L140 10 Q156 12 157 32 L156 82 L148 62 L138 54 L124 58 L112 52 L98 58 L84 52 L70 58 L58 54 L52 64Z', '#17100e')
      + reflet('M64 26 L108 22') + trait('M146 30 L156 44', 'none', 3, '#6b3f1d'),
  },
  maitre: {
    echelle: 1.03, peau: '#7a4a25', iris: '#44403c', sourcils: 9, barbe: '#17100e',
    manche: { couleur: '#23233a', largeur: 25, retrait: 15 },
    mains: [[88, 200], [112, 200]],
    neutre: ['normal', 'normal', 6, 6, 'coin'],
    jambes: [trait('M62 288 q0 -14 15 -14 h15 v14Z', '#111'), trait('M108 288 v-14 h15 q15 0 15 14Z', '#111')],
    corps: trait('M62 150 Q100 138 138 150 Q160 196 168 274 Q100 292 32 274 Q40 196 62 150Z', '#23233a') + aplat('M128 148 Q150 196 155 277 L168 274 Q160 196 138 150Z', 0.35)
      + trait('M72 176 Q62 226 60 278 M130 178 Q138 226 140 278 M100 200 V284', 'none', 3, '#45456b')
      + trait('M90 146 H110 L117 196 L100 206 L83 196Z', '#fff') + trait('M94 160 V196 M100 160 V200 M106 160 V196', 'none', 2.5, '#b9b9cc')
      + trait('M70 148 L88 146 L74 222 L54 218Z', '#9f1239', 3.5) + trait('M55 210 L76 214 L74 222 L54 218Z', '#fff', 3),
    coiffe: trait('M44 88 C34 40 60 16 100 18 C142 14 166 42 156 88 C154 68 146 58 134 54 C116 58 90 56 74 44 C62 54 48 66 44 88Z', '#17100e')
      + reflet('M84 30 q20 -6 38 0') + trait('M50 74 q4 -12 12 -18 M150 74 q-4 -12 -10 -16', 'none', 4, '#9ca3af'),
  },
  nina: {
    echelle: 0.98, peau: '#ad6c3f', iris: '#0f766e', cils: true,
    manche: { couleur: '#2447a8', largeur: 15, retrait: 6 },
    mains: [[72, 198], [142, 206]],
    neutre: ['grand', 'grand', 4, -9, 'coin'],
    jambes: [jambe(85, '#3b2a20', '#7c2d12', 14), jambe(115, '#3b2a20', '#7c2d12', 14)],
    corps: trait('M70 152 Q100 142 130 152 L134 190 L150 246 Q124 256 104 250 L100 240 L96 250 Q76 256 50 246 L66 190Z', '#2447a8') + aplat('M118 148 L130 152 L134 190 L150 246 Q138 251 126 252Z', 0.16)
      + trait('M100 168 V244', 'none', 3) + trait('M84 146 L62 166 L84 184 L100 168Z', '#3b63d1', 3.5) + trait('M116 146 L138 166 L116 184 L100 168Z', '#3b63d1', 3.5) + trait('M90 146 L100 166 L110 146Z', '#fff', 3)
      + trait('M65 198 Q100 208 135 198', 'none', 15) + trait('M65 198 Q100 208 135 198', 'none', 8, '#ffc93c') + trait('M92 196 h16 v15 h-16Z', '#fff', 3),
    coiffe: trait('M44 88 C42 70 48 60 56 58 C50 66 51 78 50 86Z M156 88 C158 70 152 60 144 58 C150 66 149 78 150 86Z', '#2a1510', 3)
      + trait('M112 24 C104 -6 132 -14 138 4 C158 -6 168 16 146 26 C140 34 118 34 112 24Z', '#e0581a') + trait('M122 20 q2 -14 12 -14 M136 22 q10 -6 14 -8', 'none', 3)
      + trait('M42 72 C36 26 72 12 104 14 C142 14 164 34 158 72 C140 54 122 50 100 50 C78 50 60 54 42 72Z', '#e0581a') + trait('M54 52 Q92 30 142 26 M70 46 Q104 38 152 46', 'none', 2.5)
      + [[74, 30], [98, 24], [60, 42], [112, 40], [138, 38], [88, 40]].map(([x, y]) => rond(x, y, 3.6, '#ffc93c', 0)).join(''),
  },
  yao: {
    echelle: 1, peau: '#75441f', iris: '#9a3412',
    manche: { couleur: '#ffc93c', largeur: 18, retrait: 9 },
    mains: [[70, 200], [144, 206]],
    neutre: ['grand', 'grand', -4, -4, 'dents'],
    derriere: nuage(100, 60, 66, 58, 16, 15, '#15100e') + reflet('M58 24 q14 -14 32 -16'),
    jambes: [jambe(79, '#75441f', '#1e3a8a', 16), jambe(121, '#75441f', '#1e3a8a', 16)],
    corps: trait('M60 214 Q100 224 140 214 L146 248 L106 250 L100 240 L94 250 L54 248Z', '#fff') + trait('M60 246 l2 -24 M140 246 l-2 -24', 'none', 5, '#ffc93c')
      + trait('M62 152 Q100 140 138 152 Q156 190 146 222 Q100 236 54 222 Q44 190 62 152Z', '#ffc93c') + aplat('M126 148 L138 152 Q156 190 146 222 Q138 225 130 226 Q142 190 126 148Z', 0.14)
      + trait('M84 145 Q100 160 116 145', 'none', 7, '#1e3a8a')
      + trait('M100 176 a8 7 0 1 0 .1 0 M100 190 a10 9 0 1 0 .1 0', 'none', 6, '#1e3a8a'),
    coiffe: trait('M46 82 C48 54 66 44 78 46 Q90 36 102 45 Q116 37 126 47 C140 46 152 58 154 82 C146 66 130 60 100 60 C70 60 54 66 46 82Z', '#15100e', 3)
      + trait('M36 96 C30 -8 170 -8 164 96', 'none', 15) + trait('M36 96 C30 -8 170 -8 164 96', 'none', 8, '#e11d48')
      + [21, 151].map((x) => `<rect x="${x}" y="80" width="28" height="40" rx="8" fill="#e11d48" stroke="${ENCRE}" stroke-width="4"/>`).join('') + trait('M29 90 v18 M171 90 v18', 'none', 3.5, '#fff', 'opacity=".6"'),
  },
} satisfies Record<string, Tenue>;

export type Nom = keyof typeof TROUPE;

const Fixe = ({ svg, className }: { svg: string; className?: string }) => <g className={className} dangerouslySetInnerHTML={{ __html: svg }} />;

/** Yeux, sourcils (positif : froncés) et bouche. */
const EXPRESSIONS: Record<Exclude<Visage, 'neutre'>, [Oeil, Oeil, number, number, Bouche]> = {
  joie: ['grand', 'grand', -5, -5, 'ouverte'],
  rire: ['plisse', 'plisse', -4, -4, 'ouverte'],
  etoile: ['etoile', 'etoile', -5, -5, 'ouverte'],
  surpris: ['rond', 'rond', -7, -7, 'o'],
  fache: ['normal', 'normal', 13, 13, 'colere'],
  severe: ['normal', 'normal', 9, 9, 'droite'],
  doute: ['normal', 'normal', 6, -9, 'coin'],
  paisible: ['ferme', 'ferme', -2, -2, 'sourire'],
  las: ['lourd', 'lourd', 2, 2, 'droite'],
  clin: ['grand', 'ferme', -5, -1, 'dents'],
  gene: ['rond', 'rond', -8, -8, 'sourire'],
  triste: ['grand', 'grand', -10, -10, 'moue'],
  ailleurs: ['normal', 'normal', -6, -6, 'o'],
  baille: ['ferme', 'ferme', -6, -6, 'o'],
};

const OeilDessin = ({ x, cote, mode, tenue }: { x: number; cote: 1 | -1; mode: Oeil; tenue: Tenue }) => {
  const contour = { stroke: ENCRE, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  if (mode === 'ferme') return <path d={`M${x - 14} 99 Q${x} 83 ${x + 14} 99`} strokeWidth="5" {...contour} />;
  if (mode === 'plisse') return <path d={`M${x - 11 * cote} 85 L${x + 9 * cote} 95 L${x - 11 * cote} 105`} strokeWidth="5" {...contour} />;
  const haut = mode === 'normal' || mode === 'lourd' ? 15 : 18;
  return (
    <g>
      <ellipse cx={x} cy="95" rx="14.5" ry={haut} fill="#fff" stroke={mode === 'rond' ? ENCRE : 'none'} strokeWidth="4" />
      <g className="b-pupilles">
        {mode === 'rond' && <circle cx={x} cy="95" r="4.8" fill={ENCRE} />}
        {mode === 'etoile' && <g dangerouslySetInnerHTML={{ __html: etoile(x, 96, 12.5, 1.5) }} />}
        {mode !== 'rond' && mode !== 'etoile' && (
          <>
            <ellipse cx={x} cy="96" rx="11" ry={haut - 2} fill={tenue.iris} />
            <ellipse cx={x} cy="103" rx="7.5" ry="5.5" fill="#fff" opacity=".28" />
            <ellipse cx={x} cy="95" rx="6" ry="8" fill={ENCRE} />
            <ellipse cx={x - 4} cy="88.500" rx="4.4" ry="5.2" fill="#fff" />
            <circle cx={x + 4.5} cy="101" r="2.5" fill="#fff" />
          </>
        )}
      </g>
      {mode === 'lourd' && <path d={`M${x - 15} 90 Q${x} 68 ${x + 15} 90Z`} fill={tenue.peau} />}
      {mode !== 'rond' && <path d={mode === 'lourd' ? `M${x - 16} 90 H${x + 16}` : `M${x - 15} ${103 - haut} Q${x} ${88 - haut} ${x + 15} ${103 - haut}`} strokeWidth="6" {...contour} />}
      {tenue.cils && mode !== 'rond' && <path d={`M${x - 14 * cote} 84 l${-8 * cote} -6 M${x - 15 * cote} 91 l${-8 * cote} -2`} strokeWidth="4" {...contour} />}
    </g>
  );
};

const BoucheDessin = ({ type, barbe }: { type: Bouche; barbe: boolean }) => {
  const encre = barbe ? '#f2d5bd' : ENCRE;
  const ligne = { fill: 'none', stroke: encre, strokeWidth: 4, strokeLinecap: 'round' } as const;
  const y = barbe ? 6 : 0;
  return (
    <g transform={y ? `translate(0 ${y})` : undefined}>
      {type === 'sourire' && <path d="M86 122 Q100 134 114 122" {...ligne} />}
      {type === 'droite' && <path d="M90 126 L111 125" {...ligne} />}
      {type === 'coin' && <path d="M88 125 Q102 130 114 120" {...ligne} />}
      {type === 'moue' && <path d="M90 129 Q100 121 110 129" {...ligne} />}
      {type === 'o' && <ellipse cx="100" cy="127" rx="6" ry="8" fill="#7a1626" stroke={encre} strokeWidth="4" />}
      {type === 'colere' && <path d="M84 130 Q100 115 116 130 Q100 137 84 130Z" {...ligne} fill="#fff" stroke={ENCRE} />}
      {type === 'dents' && <path d="M80 118 Q100 124 122 115 Q120 136 101 137 Q84 136 80 118Z" {...ligne} fill="#fff" stroke={ENCRE} />}
      {type === 'ouverte' && (
        <>
          <path d="M82 119 Q100 124 118 119 Q115 139 100 139 Q85 139 82 119Z" fill="#7a1626" stroke={encre} strokeWidth="4" strokeLinejoin="round" />
          <path d="M90 135 Q100 127 110 135 Q100 139 90 135Z" fill="#ef7f8f" />
        </>
      )}
    </g>
  );
};

const LIVRE_FERME = trait('M52 74 L100 84 L148 74 V128 L100 139 L52 128Z', '#ffc93c') + trait('M100 84 V139') + trait('M62 88 l28 6 M62 100 l28 6 M110 94 l28 -6 M110 106 l28 -6', 'none', 3);
const MASQUES = {
  livre: LIVRE_FERME,
  bonnet: trait('M42 66 Q60 6 128 10 Q176 14 178 58 L170 62 Q160 40 142 40 Q156 50 158 66Z', '#3b63d1') + trait('M42 72 Q100 46 158 72', 'none', 15) + trait('M42 72 Q100 46 158 72', 'none', 8, '#fff') + rond(176, 64, 9, '#fff'),
  foulard: trait('M42 66 C36 26 72 12 104 14 C142 14 164 34 158 66 Q157 104 150 110 Q100 122 50 110 Q43 104 42 66Z', '#e0581a')
    + [[74, 34], [98, 26], [62, 60], [112, 48], [138, 44], [86, 62], [130, 74], [70, 90], [106, 88], [138, 98]].map(([x, y]) => rond(x, y, 3.8, '#ffc93c', 0)).join(''),
  maillot: trait('M40 150 Q36 92 62 84 Q100 72 138 84 Q164 92 160 150 Q100 166 40 150Z', '#ffc93c') + trait('M62 84 Q100 98 138 84', 'none', 7, '#1e3a8a'),
  soleil: trait('M50 82 H150 L146 102 Q140 114 124 112 Q108 110 106 94 H94 Q92 110 76 112 Q60 114 54 102Z', '#111827') + trait('M64 90 l8 12 M116 90 l8 12', 'none', 4, '#fff', 'opacity=".5"'),
};

const Tete = ({ nom, tenue, visage, masque }: { nom: Nom; tenue: Tenue; visage: Visage; masque?: Attitude['masque'] }) => {
  const [gauche, droite, sg, sd, bouche] = visage === 'neutre' ? tenue.neutre : EXPRESSIONS[visage];
  const epaisseur = tenue.sourcils ?? 6;
  const ouverts = !['ferme', 'plisse', 'etoile'].includes(gauche);
  if (masque === 'dos') {
    const cheveux = tenue.barbe ?? '#17100e';
    return (
      <Fixe svg={rond(46, 98, 9, tenue.peau) + rond(154, 98, 9, tenue.peau) + trait(VISAGE, tenue.peau)
        + trait('M44 92 C34 40 60 16 100 18 C142 14 166 42 156 92 C152 118 130 126 100 127 C70 126 48 118 44 92Z', cheveux) + reflet('M84 32 q20 -6 38 0')} />
    );
  }
  return (
    <>
      <circle cx="46" cy="98" r="9" fill={tenue.peau} stroke={ENCRE} strokeWidth="4" />
      <circle cx="154" cy="98" r="9" fill={tenue.peau} stroke={ENCRE} strokeWidth="4" />
      <path d={VISAGE} fill={tenue.peau} stroke={ENCRE} strokeWidth="4" />
      <path d="M45 84 C44 62 60 52 76 50 C130 62 148 62 155 84 C150 74 140 72 126 74 C104 78 74 70 45 90Z" opacity=".16" />
      {tenue.barbe && <path d="M52 108C58 136 80 152 100 153C120 152 142 136 148 108C142 122 128 131 118 127Q100 118 82 127C72 131 58 122 52 108Z" fill={tenue.barbe} stroke={ENCRE} strokeWidth="3" />}
      <g className={ouverts ? 'b-yeux' : undefined}>
        <OeilDessin x={74} cote={1} mode={gauche} tenue={tenue} />
        <OeilDessin x={126} cote={-1} mode={droite} tenue={tenue} />
      </g>
      <g stroke={ENCRE} strokeWidth={epaisseur} strokeLinecap="round" fill="none">
        <path className="b-sourcil" d={`M87 ${67 + sg} Q74 62 60 ${67 - sg * 0.6}`} />
        <path className="b-sourcil" d={`M113 ${67 + sd} Q126 62 140 ${67 - sd * 0.6}`} />
      </g>
      <path d="M99 110l3 3l-4 1" fill="none" stroke={ENCRE} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <BoucheDessin type={bouche} barbe={!!tenue.barbe} />
      {tenue.lunettes && masque !== 'soleil' && (
        <g stroke={ENCRE} strokeWidth="4" fill="#fff" fillOpacity=".14">
          <circle cx="74" cy="95" r="22" /><circle cx="126" cy="95" r="22" /><path d="M96 92q4-4 8 0" fill="none" />
          <path d="M60 84l8-7M112 84l8-7" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {masque !== 'foulard' && <Fixe svg={tenue.coiffe} />}
      {masque === 'foulard' && <Fixe svg={trait('M112 24 C104 -6 132 -14 138 4 C158 -6 168 16 146 26 C140 34 118 34 112 24Z', '#e0581a')} />}
      {masque && <Fixe svg={MASQUES[masque]} className={nom === 'yao' ? 'b-tire' : undefined} />}
    </>
  );
};

/** Dessinés autour de la main, à l'origine. */
const OBJETS = {
  marteau: trait('M0 8 V-46', 'none', 13) + trait('M0 8 V-46', 'none', 6, '#a8641c') + trait('M-26 -70 h52 v28 h-52Z', '#c27a2c') + trait('M-16 -70 v28 M16 -70 v28', 'none', 3),
  loupe: trait('M0 6 L6 -26', 'none', 12) + trait('M0 6 L6 -26', 'none', 5, '#a8641c') + `<circle cx="12" cy="-50" r="23" fill="#dbeafe" fill-opacity=".55" stroke="${ENCRE}" stroke-width="11"/>` + rond(12, -50, 23, 'none', 5, '#ffc93c') + trait('M1 -56 q4 -10 14 -11', 'none', 4, '#fff'),
  lampe: '<path d="M14 -10 L92 -46 V34Z" fill="#ffe57a" opacity=".55"/>' + trait('M-10 -7 H12 L20 -14 V14 L12 7 H-10Z', '#9f1239'),
  pancarte: trait('M0 10 V-30', 'none', 12) + trait('M0 10 V-30', 'none', 5, '#a8641c') + trait('M-36 -84 h72 v50 h-72Z', '#fff') + etoile(0, -58, 18, 3),
  crayon: trait('M-2 6 L-14 22', 'none', 10) + trait('M-2 6 L-12 19', 'none', 4, '#ffc93c'),
  pouce: trait('M-2 -6 V-20', 'none', 14) + trait('M-2 -4 V-20', 'none', 7, 'PEAU'),
};
const CENTRAUX = {
  livre: trait('M101 190 L70 180 V210 L101 221 L132 210 V180Z', '#ffc93c') + trait('M101 190 V221') + trait('M77 190 l16 6 M77 198 l16 6 M109 196 l16 -6 M109 204 l16 -6', 'none', 2),
  code: trait('M101 190 L68 179 V211 L101 223 L134 211 V179Z', '#b3123f') + trait('M101 190 V223') + trait('M77 192 l15 6 M77 200 l15 6 M110 198 l15 -6 M110 206 l15 -6', 'none', 3, '#fff'),
  carnet: trait('M68 178 l36 -8 l8 40 l-36 8Z', '#fff') + trait('M76 188 l22 -5 M78 197 l22 -5 M80 206 l12 -3', 'none', 2.5, '#9f1239'),
  pile: trait('M62 206 h76 v14 h-76Z', '#9f1239') + trait('M68 192 h66 v14 h-66Z', '#ffc93c') + trait('M64 178 h70 v14 h-70Z', '#1e3a8a') + trait('M72 164 h58 v14 h-58Z', '#fff'),
};
const coeur = (x: number, y: number, k: number, fill: string) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 12 C-22 -4 -12 -20 0 -9 C12 -20 22 -4 0 12Z" fill="${fill}" stroke="${ENCRE}" stroke-width="3.5"/>`;
const EFFETS = {
  coeurs: [coeur(34, 60, 1, '#e11d48'), coeur(170, 44, 1.25, '#fb7185'), coeur(152, 8, 0.8, '#e11d48')],
  etoiles: [etoile(26, 52, 13), etoile(176, 46, 15), etoile(160, 8, 9)],
  notes: ['<g transform="translate(176 40)">', '<g transform="translate(22 44)">'].map((debut) => `${debut}${trait('M0 12 V-14 L16 -18 V8', 'none', 4)}${rond(-5, 13, 5.5, ENCRE, 0)}${rond(11, 9, 5.5, ENCRE, 0)}</g>`),
  sueur: [trait('M166 36 q15 24 0 31 q-15 -7 0 -31Z', '#7cc7ff') + trait('M161 56 q1 5 5 6', 'none', 2.5, '#fff')],
  colere: [`<g transform="translate(164 30)">${trait('M-3 -15 Q-3 -3 -15 -3 M3 -15 Q3 -3 15 -3 M-3 15 Q-3 3 -15 3 M3 15 Q3 3 15 3', 'none', 6, '#e11d48')}</g>`],
  idee: [trait('M150 -4 a17 17 0 1 1 20 27 v9 h-16 v-9 a17 17 0 0 1 -4 -27Z', '#ffe57a') + trait('M156 38 h12', 'none', 5)],
  zzz: [trait('M156 22 h15 l-15 17 h15', 'none', 5), trait('M178 -4 h11 l-11 13 h11', 'none', 4)],
  points: [rond(160, 34, 5, ENCRE, 0), rond(174, 24, 6, ENCRE, 0), rond(190, 12, 7, ENCRE, 0)],
  joues: [],
};

const Bras = ({ cote, main, tenue, objet }: { cote: 'g' | 'd'; main: Point; tenue: Tenue; objet?: Attitude['objet'] }) => {
  const gauche = cote === 'g';
  const { epaule, coude, allonge } = plierBras(gauche ? main : miroir(main));
  const signe = gauche ? 1 : -1;
  const x = gauche ? 74 : 126;
  const l = 26 * allonge;
  const { couleur, largeur, retrait } = tenue.manche;
  const haut = { transform: `rotate(${(signe * epaule).toFixed(1)}deg)`, transformOrigin: `${x}px 160px` };
  const bas = { transform: `rotate(${(signe * coude).toFixed(1)}deg)`, transformOrigin: `${x}px ${160 + l}px` };
  const droit = { transform: `rotate(${(-signe * (epaule + coude)).toFixed(1)}deg)` };
  const ligne = { fill: 'none', strokeLinecap: 'round' } as const;
  const fin = 160 + 2 * l;
  const segment = (encre: boolean) => {
    const trace = { ...ligne, stroke: encre ? ENCRE : couleur, strokeWidth: encre ? largeur + 8 : largeur };
    return (
      <g className={`b-epaule b-${cote}`} style={{ transformOrigin: `${x}px 160px` }}>
        <g className="b-membre" style={haut}>
          <path d={`M${x} 160 V${160 + l}`} {...trace} />
          <g className={`b-coude b-${cote}`} style={{ transformOrigin: `${x}px ${160 + l}px` }}>
            <g className="b-membre" style={bas}>
              {retrait > 0 && !encre && <circle cx={x} cy={fin} r="9.5" fill={tenue.peau} stroke={ENCRE} strokeWidth="4" />}
              <path d={`M${x} ${160 + l} V${fin - retrait}`} {...trace} />
              {!retrait && !encre && <circle cx={x} cy={fin} r="9.5" fill={tenue.peau} stroke={ENCRE} strokeWidth="4" />}
              {objet && !encre && (
                <g transform={`translate(${x} ${fin})`}>
                  <g className="b-membre" style={droit}><Fixe svg={OBJETS[objet].replace('PEAU', tenue.peau)} /></g>
                  <circle r="9.5" fill={tenue.peau} stroke={ENCRE} strokeWidth="4" />
                </g>
              )}
            </g>
          </g>
        </g>
      </g>
    );
  };
  return <>{segment(true)}{segment(false)}</>;
};

/** Le personnage entier dans une attitude donnée. */
export const Dessin = ({ nom, attitude }: { nom: Nom; attitude: Attitude }) => {
  const tenue: Tenue = TROUPE[nom];
  const { g = tenue.mains[0], d = tenue.mains[1], visage = 'neutre', objet, central, masque, effet } = attitude;
  return (
    <g transform={`translate(100 288) scale(${tenue.echelle}) translate(-100 -288)`}>
      <g className="b-tout">
        <Fixe svg={tenue.jambes[0]} className="b-jambe-g" />
        <Fixe svg={tenue.jambes[1]} className="b-jambe-d" />
        <g className="b-corps">
          {tenue.derriere && <g className="b-tete"><Fixe svg={tenue.derriere} /></g>}
          <Fixe svg={tenue.corps} />
          <g className="b-tete">
            <g className="b-regard">
              <Tete nom={nom} tenue={tenue} visage={visage} masque={masque} />
              {effet === 'joues' && <g fill="#f43f5e" opacity=".55"><ellipse cx="62" cy="116" rx="11" ry="6" /><ellipse cx="138" cy="116" rx="11" ry="6" /></g>}
            </g>
          </g>
          {central && <Fixe svg={CENTRAUX[central]} />}
          <Bras cote="g" main={g} tenue={tenue} />
          <Bras cote="d" main={d} tenue={tenue} objet={objet} />
        </g>
        {effet && EFFETS[effet].map((svg, index) => (
          <g key={`${effet}${index}`} className={`b-effet b-effet-${effet}`} style={{ animationDelay: `${index * 0.28}s` }} dangerouslySetInnerHTML={{ __html: svg }} />
        ))}
      </g>
    </g>
  );
};
