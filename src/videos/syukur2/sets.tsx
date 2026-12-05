// sets.tsx — set SVG lengkap memenuhi frame untuk rebuild Syukur2
// (gaya HashMicro: lingkungan utuh & detail rapi, tanpa bidang
// kosong raksasa). Semua digambar dari kode dalam koordinat panggung
// 720×1280, dilapis per bidang kedalaman CameraStage (parallax v7).
import React from "react";
import { Plane } from "../hiduptest2/CameraStage";
import { CamRef } from "./rig";

const SvgPlane: React.FC<{ z: number; haze?: boolean; children: React.ReactNode }> = ({ z, haze, children }) => {
  const cam = CamRef.cam;
  if (!cam) return null;
  return (
    <Plane z={z} cam={cam} haze={haze}>
      <svg viewBox="0 0 720 1280" style={{ position: "absolute", left: 0, top: 0, width: 720, height: 1280 }}>{children}</svg>
    </Plane>
  );
};
const SvgZ0: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <SvgPlane z={0}>{children}</SvgPlane>
);

// ================= DAPUR =================
export const DapurSet: React.FC<{ f: number; warm?: boolean }> = ({ f, warm }) => (
  <>
    <SvgPlane z={800} haze>
      <rect x={0} y={0} width={720} height={1280} fill="#f6e7ce" />
      {/* pemandangan lewat jendela */}
      <rect x={64} y={154} width={262} height={422} fill="#8ecdf0" />
      <rect x={64} y={380} width={262} height={196} fill="#bfe3f7" />
      <circle cx={130} cy={230} r={30} fill="#ffd94d" />
      <g fill="#ffffff" opacity={0.95}>
        <ellipse cx={210 + Math.sin(f / 200) * 8} cy={215} rx={52} ry={17} />
        <ellipse cx={255 + Math.sin(f / 200) * 8} cy={200} rx={36} ry={14} />
      </g>
      <rect x={92} y={472} width={78} height={104} fill="#e8dcc3" />
      <polygon points="84,474 131,426 178,474" fill="#b0563a" />
      <rect x={120} y={516} width={24} height={60} fill="#a9743f" />
      <rect x={214} y={498} width={62} height={78} fill="#dccfb2" />
      <polygon points="208,500 245,460 282,500" fill="#977950" />
    </SvgPlane>
    <SvgPlane z={460}>
      <path d="M0 0 H720 V1280 H0 Z M64 154 H326 V576 H64 Z" fill="#f3e3c8" fillRule="evenodd" />
      {/* kusen jendela */}
      <g stroke="#a9743f" strokeWidth={10} fill="none">
        <rect x={64} y={154} width={262} height={422} />
        <line x1={195} y1={154} x2={195} y2={576} /><line x1={64} y1={365} x2={326} y2={365} />
      </g>
      {/* kabinet atas kanan */}
      <g>
        <rect x={438} y={168} width={252} height={168} rx={10} fill="#c98d54" />
        <rect x={450} y={180} width={110} height={144} rx={8} fill="#dda96e" />
        <rect x={572} y={180} width={106} height={144} rx={8} fill="#dda96e" />
        <circle cx={548} cy={252} r={6} fill="#7a4d22" /><circle cx={584} cy={252} r={6} fill="#7a4d22" />
        <rect x={438} y={326} width={252} height={12} fill="#a9743f" />
      </g>
      {/* jam dinding */}
      <g>
        <circle cx={392} cy={120} r={44} fill="#ffffff" stroke="#5d4037" strokeWidth={6} />
        <line x1={392} y1={120} x2={392} y2={92} stroke="#37474f" strokeWidth={5} strokeLinecap="round" />
        <line x1={392} y1={120} x2={414} y2={132} stroke="#37474f" strokeWidth={5} strokeLinecap="round" />
        <circle cx={392} cy={120} r={5} fill="#e63946" />
      </g>
      {/* rak piring di atas wastafel */}
      <g>
        <rect x={330} y={392} width={180} height={10} fill="#a9743f" />
        {[0, 1, 2, 3].map((i) => (<g key={i}>
          <ellipse cx={362 + i * 42} cy={368} rx={17} ry={24} fill="#fdfdf8" stroke="#b0bec5" strokeWidth={2.5} />
          <ellipse cx={362 + i * 42} cy={368} rx={8} ry={13} fill="none" stroke="#cfd8dc" strokeWidth={2} />
        </g>))}
      </g>
      {/* rak bumbu kanan */}
      <g>
        <rect x={520} y={520} width={180} height={10} fill="#a9743f" />
        {[0, 1, 2].map((i) => (<g key={i}>
          <rect x={540 + i * 56} y={472} width={34} height={48} rx={7} fill={["#e63946", "#ffb703", "#2a9d8f"][i]} />
          <rect x={548 + i * 56} y={458} width={18} height={14} rx={4} fill="#5d4037" />
        </g>))}
      </g>
      {/* tanaman gantung */}
      <g transform={`rotate(${Math.sin(f / 90) * 2} 400 0)`}>
        <path d="M388 0 L412 0 L406 44 L394 44 Z" fill="#c96f4a" />
        <g stroke="#3f9e4d" strokeWidth={6} fill="none" strokeLinecap="round">
          <path d="M394 40 Q380 90 388 128" /><path d="M400 42 Q402 96 396 140" /><path d="M406 40 Q420 88 412 124" />
        </g>
      </g>
      {warm && <rect x={0} y={0} width={720} height={1280} fill="#ff9f1c" opacity={0.07} />}
    </SvgPlane>
    <SvgPlane z={60}>
      {/* lantai keramik perspektif */}
      <polygon points="0,972 720,972 720,1280 0,1280" fill="#e9dab9" />
      <g stroke="#c9b184" strokeWidth={3}>
        <line x1={90} y1={1280} x2={300} y2={972} /><line x1={270} y1={1280} x2={345} y2={972} />
        <line x1={450} y1={1280} x2={390} y2={972} /><line x1={630} y1={1280} x2={430} y2={972} />
        <line x1={0} y1={1046} x2={720} y2={1046} /><line x1={0} y1={1140} x2={720} y2={1140} /><line x1={0} y1={1230} x2={720} y2={1230} />
      </g>
      <ellipse cx={360} cy={1170} rx={200} ry={36} fill="#c96f4a" opacity={0.75} />
      <ellipse cx={360} cy={1170} rx={150} ry={25} fill="#dda05a" opacity={0.8} />
    </SvgPlane>
    <SvgPlane z={260}>
      {/* konter kompor kiri (tinggi konter = pinggang orang dewasa) */}
      <g>
        <rect x={26} y={664} width={176} height={24} rx={8} fill="#8a5a33" />
        <rect x={34} y={688} width={160} height={496} fill="#b08968" />
        <rect x={50} y={716} width={56} height={420} rx={8} fill="#c09a72" />
        <rect x={118} y={716} width={56} height={420} rx={8} fill="#c09a72" />
        <circle cx={98} cy={926} r={6} fill="#5d4037" /><circle cx={126} cy={926} r={6} fill="#5d4037" />
        <ellipse cx={112} cy={658} rx={46} ry={11} fill="#37474f" />
        {/* panci di kompor */}
        <path d="M58 552 L158 552 L150 658 L66 658 Z" fill="#90a4ae" />
        <rect x={50} y={540} width={116} height={16} rx={8} fill="#607d8b" />
        <rect x={92} y={526} width={32} height={14} rx={7} fill="#455a64" />
      </g>
      {/* konter kanan */}
      <g>
        <rect x={486} y={684} width={208} height={24} rx={8} fill="#8a5a33" />
        <rect x={494} y={708} width={192} height={476} fill="#b08968" />
        <rect x={512} y={736} width={72} height={400} rx={8} fill="#c09a72" />
        <rect x={598} y={736} width={72} height={400} rx={8} fill="#c09a72" />
      </g>
    </SvgPlane>
  </>
);
export const SinkUnit: React.FC = () => (
  <SvgZ0>
    <g>
      {/* kabinet wastafel setinggi pinggang dewasa; pusat x=288 */}
      <rect x={176} y={690} width={240} height={494} fill="#a8b6bd" />
      <rect x={192} y={716} width={92} height={420} rx={8} fill="#bfccd2" />
      <rect x={300} y={716} width={92} height={420} rx={8} fill="#bfccd2" />
      <rect x={164} y={640} width={264} height={54} rx={14} fill="#d7e0e4" />
      <rect x={182} y={650} width={228} height={34} rx={12} fill="#aebec5" />
      {/* keran — mulut di (336, 548) */}
      <path d="M282 652 L282 566 Q282 538 310 538 L330 538" stroke="#8fa3ad" strokeWidth={17} fill="none" strokeLinecap="round" />
      <rect x={322} y={528} width={18} height={22} rx={6} fill="#607d8b" />
      <rect x={246} y={552} width={34} height={13} rx={6.5} fill="#607d8b" />
      <circle cx={263} cy={546} r={8} fill="#e63946" />
    </g>
  </SvgZ0>
);
export const WaterFlow: React.FC<{ x: number; y0: number; y1: number; f: number; o?: number }> = ({ x, y0, y1, f, o = 0.92 }) => (
  <SvgZ0>
    <g opacity={o}>
      <rect x={x - 6} y={y0} width={12} height={y1 - y0} rx={6} fill="#4aa8e0" opacity={0.85} />
      <ellipse cx={x} cy={y1} rx={26 + Math.sin(f / 4) * 3} ry={8} fill="none" stroke="#4aa8e0" strokeWidth={3.5} opacity={0.75} />
    </g>
  </SvgZ0>
);
export const TableUnit: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <SvgZ0>
    <g>
      {/* meja — permukaan setinggi pinggul Anak (y 758) */}
      <rect x={452} y={758} width={248} height={24} rx={8} fill="#b08968" />
      <rect x={466} y={782} width={18} height={338} fill="#8a5a33" />
      <rect x={668} y={782} width={18} height={338} fill="#8a5a33" />
      {/* teko di meja */}
      <g>
        <path d="M520 758 Q512 708 552 702 Q592 708 584 758 Z" fill="#fdfdf8" stroke="#b0bec5" strokeWidth={3} />
        <path d="M584 720 Q606 724 600 742 Q594 752 582 746" fill="none" stroke="#b0bec5" strokeWidth={5} />
        <path d="M520 724 Q502 728 508 744" fill="none" stroke="#b0bec5" strokeWidth={5} />
        <rect x={540} y={690} width={24} height={12} rx={6} fill="#90a4ae" />
      </g>
    </g>
    {children}
  </SvgZ0>
);

// ================= HALAMAN + SUMUR =================
export const HalamanSet: React.FC<{ f: number; golden?: boolean; beranda?: boolean; jam?: { min: number; hour: number } }> = ({ f, golden, beranda, jam }) => (
  <>
    <SvgPlane z={800} haze>
      <defs>
        <linearGradient id="gHalSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6db9ec" /><stop offset="70%" stopColor="#cfeefb" /><stop offset="100%" stopColor="#e8f7fd" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={720} height={1280} fill="url(#gHalSky)" />
      <circle cx={96} cy={128} r={42} fill="#ffd94d" />
      <circle cx={96} cy={128} r={62} fill="#ffd94d" opacity={0.25} />
      <g fill="#ffffff" opacity={0.96}>
        <g transform={`translate(${Math.sin(f / 220) * 10} 0)`}>
          <ellipse cx={330} cy={150} rx={66} ry={20} /><ellipse cx={385} cy={136} rx={44} ry={17} />
        </g>
        <g transform={`translate(${Math.sin(f / 260 + 2) * 8} 0)`}>
          <ellipse cx={580} cy={250} rx={54} ry={17} /><ellipse cx={622} cy={238} rx={34} ry={13} />
        </g>
      </g>
      {/* siluet rumah & pohon jauh */}
      <g opacity={0.85}>
        <rect x={-10} y={660} width={150} height={170} fill="#a8bf9a" />
        <polygon points="-16,664 60,596 136,664" fill="#8a6a4a" />
        <rect x={520} y={640} width={210} height={190} fill="#b3c6a4" />
        <polygon points={beranda ? "520,640 720,640 720,700 520,700" : "512,644 625,566 738,644"} fill="#977950" />
        <ellipse cx={430} cy={700} rx={90} ry={110} fill="#8fbc7d" />
      </g>
      {golden && <rect x={0} y={0} width={720} height={1280} fill="#ffb703" opacity={0.08} />}
    </SvgPlane>
    <SvgPlane z={460}>
      {/* dinding rumah kanan (beranda) / pagar bambu */}
      {beranda ? (
        <g>
          <rect x={452} y={420} width={268} height={520} fill="#f1e2c4" />
          <rect x={486} y={486} width={88} height={120} fill="#bfe3f7" stroke="#a9743f" strokeWidth={8} />
          <rect x={606} y={500} width={92} height={440} rx={8} fill="#8a5a33" />
          <rect x={618} y={512} width={68} height={150} rx={6} fill="#a9743f" />
          <circle cx={676} cy={742} r={7} fill="#ffd94d" />
          <polygon points="440,424 720,424 720,470 440,470" fill="#b0563a" />
        </g>
      ) : (
        <g>
          <rect x={452} y={430} width={268} height={510} fill="#f1e2c4" />
          <rect x={492} y={492} width={84} height={116} fill="#bfe3f7" stroke="#a9743f" strokeWidth={8} />
          <rect x={606} y={576} width={88} height={364} rx={8} fill="#a9743f" />
          <rect x={618} y={592} width={64} height={150} rx={6} fill="#bd8850" />
          <circle cx={676} cy={772} r={6.5} fill="#ffd94d" />
          <polygon points="440,434 720,434 720,478 440,478" fill="#b0563a" />
        </g>
      )}
      {/* pagar bambu kiri-tengah (setinggi dada orang dewasa) */}
      <g>
        {Array.from({ length: 13 }, (_, i) => (
          <rect key={i} x={-6 + i * 37} y={540} width={30} height={400} rx={13} fill={i % 2 ? "#d9a45b" : "#cfa050"} />
        ))}
        <rect x={-6} y={606} width={486} height={16} fill="#a9743f" />
        <rect x={-6} y={806} width={486} height={16} fill="#a9743f" />
      </g>
      {jam && (
        <g>
          <circle cx={586} cy={330} r={54} fill="#ffffff" stroke="#5d4037" strokeWidth={7} />
          <line x1={586} y1={330} x2={586} y2={292} stroke="#37474f" strokeWidth={6} strokeLinecap="round" transform={`rotate(${jam.min} 586 330)`} />
          <line x1={586} y1={330} x2={586} y2={306} stroke="#37474f" strokeWidth={7} strokeLinecap="round" transform={`rotate(${jam.hour} 586 330)`} />
          <circle cx={586} cy={330} r={6} fill="#e63946" />
        </g>
      )}
    </SvgPlane>
    <SvgPlane z={260}>
      {/* pohon mangga kiri */}
      <g transform={`rotate(${Math.sin(f / 100) * 0.7} 130 980)`}>
        <path d="M104 990 Q118 760 96 560 L150 560 Q138 760 156 990 Z" fill="#8a5a33" />
        <g fill="#3f9e4d">
          <circle cx={66} cy={430} r={118} /><circle cx={196} cy={380} r={128} /><circle cx={300} cy={452} r={96} />
          <circle cx={140} cy={520} r={100} /><circle cx={262} cy={548} r={82} />
        </g>
        <g fill="#57b25e">
          <circle cx={110} cy={420} r={70} /><circle cx={238} cy={400} r={64} /><circle cx={180} cy={500} r={60} />
        </g>
        <g fill="#ffb703">
          <circle cx={92} cy={486} r={11} /><circle cx={212} cy={452} r={11} /><circle cx={282} cy={520} r={11} /><circle cx={150} cy={556} r={11} />
        </g>
      </g>
      {/* semak kanan */}
      <g fill="#4da657">
        <ellipse cx={640} cy={912} rx={110} ry={52} /><ellipse cx={560} cy={932} rx={70} ry={38} />
      </g>
    </SvgPlane>
    <SvgPlane z={60}>
      {/* tanah + jalan setapak + rumput */}
      <polygon points="0,884 720,884 720,1280 0,1280" fill="#cfa06b" />
      <polygon points="0,1108 720,1108 720,1280 0,1280" fill="#86b45c" />
      <g fill="#d8b47e">
        <ellipse cx={360} cy={1006} rx={86} ry={17} /><ellipse cx={352} cy={1064} rx={108} ry={20} />
        <ellipse cx={366} cy={1136} rx={132} ry={24} /><ellipse cx={356} cy={1222} rx={158} ry={28} />
      </g>
      <g stroke="#6f9a48" strokeWidth={5} strokeLinecap="round">
        <path d="M60 1150 l0 -16 M74 1152 l6 -14 M640 1180 l0 -16 M656 1182 l6 -14 M120 1240 l0 -16 M700 1246 l-6 -14" />
      </g>
    </SvgPlane>
  </>
);
export const WellUnit: React.FC = () => (
  <SvgZ0>
    <g>
      {/* tiang + engkol sumur (tanpa atap — skala manusia) */}
      <rect x={258} y={500} width={17} height={262} fill="#8a5a33" />
      <rect x={445} y={500} width={17} height={262} fill="#8a5a33" />
      <rect x={240} y={490} width={240} height={17} rx={8} fill="#a9743f" />
      <circle cx={360} cy={498} r={12} fill="#5d4037" />
      <rect x={462} y={490} width={12} height={44} rx={6} fill="#5d4037" />
      {/* badan sumur batu — bibir setinggi pinggang (y 742) */}
      <path d="M252 742 L468 742 L478 1184 L242 1184 Z" fill="#9aa3ab" />
      <g stroke="#7d868e" strokeWidth={3.5}>
        <line x1={246} y1={838} x2={474} y2={838} /><line x1={247} y1={934} x2={475} y2={934} /><line x1={248} y1={1030} x2={476} y2={1030} /><line x1={249} y1={1126} x2={477} y2={1126} />
        <line x1={306} y1={742} x2={302} y2={838} /><line x1={366} y1={742} x2={368} y2={838} /><line x1={424} y1={742} x2={420} y2={838} />
        <line x1={276} y1={838} x2={280} y2={934} /><line x1={338} y1={838} x2={336} y2={934} /><line x1={398} y1={838} x2={400} y2={934} />
        <line x1={310} y1={934} x2={308} y2={1030} /><line x1={370} y1={934} x2={372} y2={1030} />
        <line x1={282} y1={1030} x2={284} y2={1126} /><line x1={344} y1={1030} x2={342} y2={1126} /><line x1={404} y1={1030} x2={406} y2={1126} />
      </g>
      <ellipse cx={360} cy={742} rx={108} ry={25} fill="#6e787f" />
      <ellipse cx={360} cy={742} rx={88} ry={19} fill="#274b5e" />
    </g>
  </SvgZ0>
);
export const Timba: React.FC<{ y: number }> = ({ y }) => (
  <SvgZ0>
    <line x1={360} y1={498} x2={360} y2={y} stroke="#6d4c2f" strokeWidth={4.5} />
    <g transform={`translate(360 ${y})`}>
      <path d="M-24 -6 A 25 16 0 0 1 24 -6" stroke="#7d8590" strokeWidth={4.5} fill="none" />
      <path d="M-27 -4 L27 -4 L22 40 Q21 47 13 47 L-13 47 Q-21 47 -22 40 Z" fill="#a67c52" stroke="#7a5230" strokeWidth={3} />
      <ellipse cx={0} cy={-4} rx={26} ry={7} fill="#4aa8e0" />
    </g>
  </SvgZ0>
);
export const RockUnit: React.FC = () => (
  <SvgZ0>
    <path d="M548 1128 Q540 1006 586 950 Q622 908 664 922 Q706 936 710 1002 Q712 1070 706 1128 Z" fill="#a7aeb5" />
    <path d="M586 950 Q622 908 664 922 Q640 940 628 978 Q618 1010 624 1050 Q590 1010 586 950 Z" fill="#bcc3c9" />
  </SvgZ0>
);
export const StepsUnit: React.FC = () => (
  <SvgZ0>
    <g>
      <rect x={196} y={1010} width={300} height={174} fill="#cbb79a" />
      <rect x={224} y={912} width={244} height={98} fill="#dcc7a6" />
      <rect x={196} y={1010} width={300} height={14} fill="#b39d77" />
      <rect x={224} y={912} width={244} height={12} fill="#b39d77" />
    </g>
  </SvgZ0>
);

// ================= KAMAR MANDI =================
export const KamarMandiSet: React.FC<{ f: number }> = ({ f }) => (
  <>
    <SvgPlane z={800} haze>
      <rect x={0} y={0} width={720} height={1280} fill="#cfe8f5" />
      <g stroke="#a9cddd" strokeWidth={3}>
        {Array.from({ length: 12 }, (_, i) => (<line key={`v${i}`} x1={i * 64} y1={0} x2={i * 64} y2={1280} />))}
        {Array.from({ length: 21 }, (_, i) => (<line key={`h${i}`} x1={0} y1={i * 64} x2={720} y2={i * 64} />))}
      </g>
      {/* jendela kecil */}
      <rect x={66} y={120} width={168} height={212} fill="#8ecdf0" stroke="#ffffff" strokeWidth={12} />
      <ellipse cx={130} cy={190} rx={40} ry={13} fill="#ffffff" />
      <line x1={150} y1={120} x2={150} y2={332} stroke="#ffffff" strokeWidth={8} />
    </SvgPlane>
    <SvgPlane z={460}>
      {/* cermin */}
      <g>
        <rect x={466} y={186} width={204} height={248} rx={20} fill="#dff2fa" stroke="#8fa3ad" strokeWidth={7} />
        <polygon points="500,410 570,210 606,210 536,410" fill="#ffffff" opacity={0.55} />
      </g>
      {/* rak + botol */}
      <g>
        <rect x={452} y={492} width={232} height={12} rx={6} fill="#8fa3ad" />
        <rect x={472} y={428} width={34} height={64} rx={9} fill="#2a9d8f" />
        <rect x={522} y={442} width={28} height={50} rx={8} fill="#ffb703" />
        <rect x={566} y={420} width={38} height={72} rx={10} fill="#e63946" />
        <rect x={622} y={446} width={44} height={46} rx={9} fill="#fdfdf8" stroke="#b0bec5" strokeWidth={2.5} />
        <rect x={630} y={452} width={28} height={22} rx={5} fill="#ffd94d" />
      </g>
      {/* gantungan handuk */}
      <rect x={52} y={300} width={210} height={12} rx={6} fill="#8fa3ad" />
    </SvgPlane>
    <SvgPlane z={260}>
      <g transform={`rotate(${Math.sin(f / 95) * 1.6} 150 306)`}>
        <path d="M74 306 L226 306 L218 540 Q216 556 200 556 L100 556 Q84 556 82 540 Z" fill="#ffd94d" />
        <line x1={100} y1={330} x2={96} y2={540} stroke="#e0aa12" strokeWidth={5} />
        <line x1={196} y1={330} x2={200} y2={540} stroke="#e0aa12" strokeWidth={5} />
      </g>
    </SvgPlane>
    <SvgPlane z={60}>
      <polygon points="0,962 720,962 720,1280 0,1280" fill="#a9cddd" />
      <g stroke="#8fb8cc" strokeWidth={3}>
        <line x1={110} y1={1280} x2={290} y2={962} /><line x1={300} y1={1280} x2={350} y2={962} />
        <line x1={470} y1={1280} x2={410} y2={962} /><line x1={640} y1={1280} x2={470} y2={962} />
        <line x1={0} y1={1052} x2={720} y2={1052} /><line x1={0} y1={1160} x2={720} y2={1160} />
      </g>
      <circle cx={590} cy={1120} r={17} fill="#8fb8cc" />
    </SvgPlane>
  </>
);
export const BakUnit: React.FC = () => (
  <SvgZ0>
    <g>
      <path d="M66 850 L454 850 L438 1152 Q436 1184 408 1184 L112 1184 Q84 1184 82 1152 Z" fill="#3590dd" />
      <path d="M66 850 L454 850 L448 924 L72 924 Z" fill="#57aae8" />
      <ellipse cx={260} cy={850} rx={194} ry={27} fill="#2a68b0" />
      <ellipse cx={260} cy={848} rx={178} ry={22} fill="#7cc4ee" />
      <path d="M120 844 Q170 832 220 844 M250 854 Q300 842 350 854" stroke="#bfe6fb" strokeWidth={5} fill="none" strokeLinecap="round" />
    </g>
  </SvgZ0>
);
export const BenchUnit: React.FC = () => (
  <SvgZ0>
    <g>
      <rect x={238} y={912} width={228} height={24} rx={8} fill="#b08968" />
      <rect x={256} y={936} width={20} height={248} fill="#8a5a33" />
      <rect x={428} y={936} width={20} height={248} fill="#8a5a33" />
      <rect x={256} y={1096} width={192} height={16} fill="#8a5a33" />
    </g>
  </SvgZ0>
);

// ================= PANGGUNG ANGKA =================
export const PanggungSet: React.FC = () => (
  <>
    <SvgPlane z={800} haze>
      <rect x={0} y={0} width={720} height={1280} fill="#fdf6e9" />
      <g fill="#d6bf92">
        <rect x={30} y={700} width={86} height={190} /><rect x={140} y={650} width={104} height={240} />
        <rect x={268} y={716} width={76} height={174} /><rect x={368} y={622} width={118} height={268} />
        <rect x={510} y={676} width={92} height={214} /><rect x={626} y={716} width={80} height={174} />
      </g>
      <g fill="#f4ead2">
        {Array.from({ length: 8 }, (_, i) => (<rect key={i} x={56 + (i % 4) * 150} y={700 + Math.floor(i / 4) * 60} width={26} height={34} />))}
      </g>
      <circle cx={620} cy={170} r={46} fill="#ffd94d" opacity={0.85} />
      <g fill="#ffffff">
        <ellipse cx={150} cy={180} rx={64} ry={20} /><ellipse cx={205} cy={166} rx={42} ry={16} />
      </g>
    </SvgPlane>
    <SvgPlane z={60}>
      <g fill="#e2d0a8">
        <rect x={20} y={706} width={70} height={186} /><rect x={120} y={664} width={88} height={228} />
        <rect x={232} y={726} width={64} height={166} /><rect x={330} y={646} width={96} height={246} />
        <rect x={452} y={700} width={74} height={192} /><rect x={556} y={676} width={84} height={216} />
        <rect x={664} y={730} width={56} height={162} />
      </g>
      <polygon points="0,890 720,890 720,1280 0,1280" fill="#efe3c8" />
      <line x1={0} y1={890} x2={720} y2={890} stroke="#d9c9a8" strokeWidth={5} />
    </SvgPlane>
  </>
);

// ================= KARTU UI =================
const FONT = "\"Baloo 2\", sans-serif";
export const UICard: React.FC<{
  x: number; y: number; w: number; pop: number; accent?: string;
  icon: React.ReactNode; title: string; big?: string; rows?: string[];
}> = ({ x, y, w, pop, accent = "#2a9d8f", icon, title, big, rows }) => {
  const cam = CamRef.cam;
  if (!cam) return null;
  return (
    <Plane z={0} cam={cam}>
      <div style={{ position: "absolute", left: x, top: y, width: w, transform: `scale(${Math.max(0.01, pop)})`, transformOrigin: "50% 0%", opacity: pop, backgroundColor: "#ffffff", borderRadius: 18, boxShadow: "0 10px 28px rgba(38,50,56,0.22)", padding: "14px 18px 12px", fontFamily: FONT }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: "50%", backgroundColor: accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{icon}</div>
          <div style={{ fontWeight: 700, fontSize: 20, color: "#455a64", letterSpacing: 0.4 }}>{title}</div>
        </div>
        {big && <div style={{ fontWeight: 700, fontSize: 47, lineHeight: 1.08, color: "#263238", marginTop: 4 }}>{big}</div>}
        {rows && rows.map((r, i) => (<div key={i} style={{ fontSize: 17.5, color: "#78909c", lineHeight: 1.3 }}>{r}</div>))}
      </div>
    </Plane>
  );
};
// ikon SVG kecil untuk kartu (digambar, bukan emoji)
export const IcoDrop: React.FC = () => (<svg width={20} height={20} viewBox="0 0 24 24"><path d="M12 3 C12 3 5 11 5 15.5 A7 7 0 0 0 19 15.5 C19 11 12 3 12 3 Z" fill="#fff" /></svg>);
export const IcoClock: React.FC = () => (<svg width={20} height={20} viewBox="0 0 24 24"><circle cx={12} cy={12} r={9} fill="none" stroke="#fff" strokeWidth={2.6} /><path d="M12 7 V12 L16 14" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" /></svg>);
export const IcoGlobe: React.FC = () => (<svg width={20} height={20} viewBox="0 0 24 24"><circle cx={12} cy={12} r={9} fill="none" stroke="#fff" strokeWidth={2.6} /><path d="M3 12 H21 M12 3 C15 6 15 18 12 21 C9 18 9 6 12 3 Z" fill="none" stroke="#fff" strokeWidth={2.2} /></svg>);
export const IcoWarn: React.FC = () => (<svg width={20} height={20} viewBox="0 0 24 24"><path d="M12 4 L22 20 H2 Z" fill="#fff" /><rect x={11} y={10} width={2.4} height={6} fill="#e63946" /><circle cx={12.2} cy={18} r={1.5} fill="#e63946" /></svg>);
export const IcoHome: React.FC = () => (<svg width={20} height={20} viewBox="0 0 24 24"><path d="M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z" fill="#fff" /></svg>);
