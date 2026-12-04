import React from "react";
import { AbsoluteFill, Audio, Composition, registerRoot, staticFile } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { KappaShort, KAPPA_FRAMES } from "./videos/kappa/Kappa";
import { KappaKonon, KONON_FRAMES } from "./konon/KappaKonon";
import { CicakKonon, CICAK_FRAMES } from "./konon/CicakKonon";
import { KitsuneAnime, ANIME_FRAMES } from "./anime/KitsuneAnime";
import { ParadeShort, PARADE_FRAMES } from "./videos/parade/Parade";
import { MoonShort, MOON_FRAMES } from "./videos/moon/Moon";
import { Phone45Short, PHONE45_FRAMES } from "./videos/phone45/Phone45";
import { BlackoutShort, BLACKOUT_FRAMES } from "./videos/blackout/Blackout";
import { PlanesShort, PLANES_FRAMES } from "./videos/planes/Planes";
import { PlanesVert, PLANES_VERT_FRAMES } from "./videos/planes/PlanesVert";
import { WheelShort, WHEEL_FRAMES } from "./videos/wheel/Wheel";
import { JamShort, JAM_FRAMES } from "./videos/jam/Jam";
import { MindreadShort, MINDREAD_FRAMES } from "./videos/mindread/Mindread";
import { LibraryShowcase, SHOWCASE_FRAMES } from "./library/Showcase";
import { CastLineup } from "./library/Lineup";
import { CityView } from "./library/CityView";
import { SoloMascot } from "./library/Solo";
import { IsoView } from "./library/IsoView";
import { Char3DStage, CHAR3D_FRAMES } from "./library/Char3D";
import { Char3DCombo, COMBO_FRAMES } from "./library/Char3DCombo";
import { Char3DCast, CAST_FRAMES } from "./library/Char3DCast";
import { Char3DExpr, EXPR_FRAMES } from "./library/Char3DExpr";
import { BrainIso, BRAIN_TOTAL } from "./videos/brain/Brain";
import { Fredi, FREDI_FRAMES } from "./videos/fredi/Fredi";
import { TechVideo, TECH_TOTAL } from "./videos/tech/Tech";
import { DcAcVideo, DCAC_TOTAL } from "./videos/dcac/DcAc";
import { RobotVideo, ROBOT_TOTAL } from "./videos/robot/Robot";
import { PressVideo, PRESS_TOTAL } from "./videos/press/Press";
import { ImmortalVideo, IMMORTAL_TOTAL } from "./videos/immortal/Immortal";
import { GlassVideo, GLASS_TOTAL } from "./videos/glass/Glass";
import { EiffelVideo, EIFFEL_TOTAL } from "./videos/eiffel/Eiffel";
import { ZeroVideo, ZERO_TOTAL } from "./videos/zero/Zero";
import { FotoVideo, FOTO_TOTAL } from "./videos/foto/Foto";
import { PapercutVideo, PAPERCUT_TOTAL } from "./videos/papercut/Papercut";
import { KertasVideo, KERTAS_TOTAL } from "./videos/kertas/Kertas";
import { KompasVideo, KOMPAS_TOTAL } from "./videos/kompas/Kompas";
import { ApiVideo, API_TOTAL } from "./videos/api/Api";
import { SyukurVideo, SYUKUR_TOTAL } from "./videos/syukur/Syukur";
import { TakrawVideo, TAKRAW_TOTAL } from "./videos/takraw/Takraw";
import { TakrawV2Video } from "./videos/takraw2/TakrawV2";
import { TOTAL as TAKRAW2_TOTAL } from "./videos/takraw2/story";
import { TakrawV3Video } from "./videos/takraw3/TakrawV3";
import { TOTAL as TAKRAW3_TOTAL } from "./videos/takraw3/story";
import { TakrawV4Video } from "./videos/takraw4/TakrawV4";
import { TOTAL as TAKRAW4_TOTAL } from "./videos/takraw4/story";
import { TakrawV5Video } from "./videos/takraw5/TakrawV5";
import { TOTAL as TAKRAW5_TOTAL } from "./videos/takraw5/story";
import { TakrawV6Video } from "./videos/takraw6/TakrawV6";
import { TOTAL as TAKRAW6_TOTAL } from "./videos/takraw6/story";
import { TakrawV7Video } from "./videos/takraw7/TakrawV7";
import { TOTAL as TAKRAW7_TOTAL } from "./videos/takraw7/story";
import { TakrawV8Video } from "./videos/takraw8/TakrawV8";
import { TakrawFullVideo } from "./videos/takrawfull/TakrawFull";
import { TOTAL as TAKRAW8_TOTAL } from "./videos/takraw8/story";
import { TOTAL as TAKRAWFULL_TOTAL } from "./videos/takrawfull/story";
import { Zero25DVideo, ZERO25D_TOTAL } from "./videos/zero/Zero25D";
import { ZeroIsoVideo, ZEROISO_TOTAL } from "./videos/zero/ZeroIso";
import { LibrarySetsVideo, LIBRARY_SETS_TOTAL } from "./library/LibrarySets";
import { HumanCastVideo, HUMAN_CAST_TOTAL } from "./library/HumanCast";
import { PeopleModelsVideo, PEOPLE_MODELS_TOTAL } from "./library/PeopleModels";
import { PeopleModelsBVideo, PEOPLE_MODELS_B_TOTAL } from "./library/PeopleModelsB";
import { PeopleRepairVideo, PEOPLE_REPAIR_TOTAL } from "./library/PeopleRepair";

const BridgeWithAudio: React.FC = () => (
  <AbsoluteFill>
    <BridgeShort />
    <Audio src={staticFile("mix.wav")} />
  </AbsoluteFill>
);

const KappaWithAudio: React.FC = () => (
  <AbsoluteFill>
    <KappaShort />
    <Audio src={staticFile("kappa-mix.wav")} />
  </AbsoluteFill>
);

const ParadeWithAudio: React.FC = () => (
  <AbsoluteFill>
    <ParadeShort />
    <Audio src={staticFile("parade-mix.wav")} />
  </AbsoluteFill>
);

const MoonWithAudio: React.FC = () => (
  <AbsoluteFill>
    <MoonShort />
    <Audio src={staticFile("moon-mix.wav")} />
  </AbsoluteFill>
);

const BlackoutWithAudio: React.FC = () => (
  <AbsoluteFill>
    <BlackoutShort />
    <Audio src={staticFile("blackout-mix.wav")} />
  </AbsoluteFill>
);
const Phone45WithAudio: React.FC = () => (
  <AbsoluteFill>
    <Phone45Short />
    <Audio src={staticFile("phone45-mix.wav")} />
  </AbsoluteFill>
);

const MindreadWithAudio: React.FC = () => (
  <AbsoluteFill>
    <MindreadShort />
    <Audio src={staticFile("mindread-mix.wav")} />
  </AbsoluteFill>
);

const Root: React.FC = () => (
  <>
    <Composition
      id="BridgeShort"
      component={BridgeShort}
      durationInFrames={BRIDGE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="BridgeShort720"
      component={BridgeShort}
      durationInFrames={BRIDGE_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="BridgeFinal720"
      component={BridgeWithAudio}
      durationInFrames={BRIDGE_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="BridgeFinal1080"
      component={BridgeWithAudio}
      durationInFrames={BRIDGE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="KappaShort"
      component={KappaShort}
      durationInFrames={KAPPA_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="KappaShort720"
      component={KappaShort}
      durationInFrames={KAPPA_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="KappaFinal720"
      component={KappaWithAudio}
      durationInFrames={KAPPA_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="KappaFinal1080"
      component={KappaWithAudio}
      durationInFrames={KAPPA_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="MoonShort720"
      component={MoonShort}
      durationInFrames={MOON_FRAMES}
      fps={30}
      width={1280}
      height={720}
    />
    <Composition
      id="MoonFinal720"
      component={MoonWithAudio}
      durationInFrames={MOON_FRAMES}
      fps={30}
      width={1280}
      height={720}
    />
    <Composition
      id="Phone45Short720"
      component={Phone45Short}
      durationInFrames={PHONE45_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Phone45Final720"
      component={Phone45WithAudio}
      durationInFrames={PHONE45_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="BlackoutShort720"
      component={BlackoutShort}
      durationInFrames={BLACKOUT_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="BlackoutFinal720"
      component={BlackoutWithAudio}
      durationInFrames={BLACKOUT_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Mindread720"
      component={MindreadShort}
      durationInFrames={MINDREAD_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="MindreadFinal720"
      component={MindreadWithAudio}
      durationInFrames={MINDREAD_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="PlanesIso1080"
      component={PlanesShort}
      durationInFrames={PLANES_FRAMES}
      fps={30}
      width={1280}
      height={720}
    />
    <Composition
      id="PlanesVert720"
      component={PlanesVert}
      durationInFrames={PLANES_VERT_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="WheelIso720"
      component={WheelShort}
      durationInFrames={WHEEL_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="JamIso1080"
      component={JamShort}
      durationInFrames={JAM_FRAMES}
      fps={30}
      width={1280}
      height={720}
    />
    <Composition
      id="LibraryShowcase720"
      component={LibraryShowcase}
      durationInFrames={SHOWCASE_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="CastLineup1080"
      component={CastLineup}
      durationInFrames={30}
      fps={30}
      width={1280}
      height={720}
    />
    <Composition
      id="CityView1080"
      component={CityView}
      durationInFrames={30}
      fps={30}
      width={1280}
      height={720}
    />
    <Composition
      id="SoloMascot720"
      component={SoloMascot}
      durationInFrames={30}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="IsoView1080"
      component={IsoView}
      durationInFrames={30}
      fps={30}
      width={1280}
      height={720}
    />
    <Composition
      id="Char3D720"
      component={Char3DStage}
      durationInFrames={CHAR3D_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Char3DCombo720"
      component={Char3DCombo}
      durationInFrames={COMBO_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Char3DCast720"
      component={Char3DCast}
      durationInFrames={CAST_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Char3DExpr720"
      component={Char3DExpr}
      durationInFrames={EXPR_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="BrainIso720"
      component={BrainIso}
      durationInFrames={BRAIN_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Fredi720"
      component={Fredi}
      durationInFrames={FREDI_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Tech720"
      component={TechVideo}
      durationInFrames={TECH_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="DcAc720"
      component={DcAcVideo}
      durationInFrames={DCAC_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Robot720"
      component={RobotVideo}
      durationInFrames={ROBOT_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Press720"
      component={PressVideo}
      durationInFrames={PRESS_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Immortal720"
      component={ImmortalVideo}
      durationInFrames={IMMORTAL_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Glass720"
      component={GlassVideo}
      durationInFrames={GLASS_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Eiffel720"
      component={EiffelVideo}
      durationInFrames={EIFFEL_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Zero720"
      component={ZeroVideo}
      durationInFrames={ZERO_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Foto720"
      component={FotoVideo}
      durationInFrames={FOTO_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Kertas720"
      component={KertasVideo}
      durationInFrames={KERTAS_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Kompas720"
      component={KompasVideo}
      durationInFrames={KOMPAS_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Api720"
      component={ApiVideo}
      durationInFrames={API_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Syukur720"
      component={SyukurVideo}
      durationInFrames={SYUKUR_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Papercut720"
      component={PapercutVideo}
      durationInFrames={PAPERCUT_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Takraw720"
      component={TakrawVideo}
      durationInFrames={TAKRAW_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="TakrawV2"
      component={TakrawV2Video}
      durationInFrames={TAKRAW2_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="TakrawV3"
      component={TakrawV3Video}
      durationInFrames={TAKRAW3_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="TakrawV4"
      component={TakrawV4Video}
      durationInFrames={TAKRAW4_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="TakrawV5"
      component={TakrawV5Video}
      durationInFrames={TAKRAW5_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="TakrawV6"
      component={TakrawV6Video}
      durationInFrames={TAKRAW6_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="TakrawV7"
      component={TakrawV7Video}
      durationInFrames={TAKRAW7_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="TakrawV8"
      component={TakrawV8Video}
      durationInFrames={TAKRAW8_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="TakrawFull"
      component={TakrawFullVideo}
      durationInFrames={TAKRAWFULL_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Zero25D720"
      component={Zero25DVideo}
      durationInFrames={ZERO25D_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="ZeroIso720"
      component={ZeroIsoVideo}
      durationInFrames={ZEROISO_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="LibrarySets720"
      component={LibrarySetsVideo}
      durationInFrames={LIBRARY_SETS_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="HumanCast720"
      component={HumanCastVideo}
      durationInFrames={HUMAN_CAST_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="PeopleModels720"
      component={PeopleModelsVideo}
      durationInFrames={PEOPLE_MODELS_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="PeopleRepair720"
      component={PeopleRepairVideo}
      durationInFrames={PEOPLE_REPAIR_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="PeopleModelsB720"
      component={PeopleModelsBVideo}
      durationInFrames={PEOPLE_MODELS_B_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="ParadeShort720"
      component={ParadeShort}
      durationInFrames={PARADE_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="ParadeFinal720"
      component={ParadeWithAudio}
      durationInFrames={PARADE_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="KappaKonon720"
      component={KappaKonon}
      durationInFrames={KONON_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="KitsuneAnime720"
      component={KitsuneAnime}
      durationInFrames={ANIME_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="CicakKonon720"
      component={CicakKonon}
      durationInFrames={CICAK_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
  </>
);
registerRoot(Root);
