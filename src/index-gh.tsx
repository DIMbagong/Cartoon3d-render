// GitHub Actions entry: the konon compositions with audio forced OFF.
// The Actions renderers have no mix WAVs in public/ (renders are silent by
// design; audio is muxed locally), and Remotion's asset pass downloads any
// mounted <Audio> src — a missing file fails the job. Wrapping the
// compositions with silent=true here avoids the props-through-renderer path.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { KappaKonon, KONON_FRAMES } from "./konon/KappaKonon";
import { CicakKonon, CICAK_FRAMES } from "./konon/CicakKonon";
import { KitsuneAnime, ANIME_FRAMES } from "./anime/KitsuneAnime";
import { PlanesShort, PLANES_FRAMES } from "./videos/planes/Planes";
import { PlanesVert, PLANES_VERT_FRAMES } from "./videos/planes/PlanesVert";
import { JamShort, JAM_FRAMES } from "./videos/jam/Jam";
import { MindreadShort, MINDREAD_FRAMES } from "./videos/mindread/Mindread";
import { WheelShort, WHEEL_FRAMES } from "./videos/wheel/Wheel";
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
import { HidupTestVideo, HIDUPTEST_TOTAL } from "./videos/hiduptest/HidupTest";
import { HidupTest2Video, HIDUPTEST2_TOTAL } from "./videos/hiduptest2/HidupTest2";
import { HidupTest3Video, HIDUPTEST3_TOTAL } from "./videos/hiduptest3/HidupTest3";
import { MingTestVideo, MINGTEST_TOTAL } from "./videos/mingtest/MingTest";
import { CoinDropVideo, COINDROP_TOTAL } from "./videos/coindrop/CoinDrop";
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
import { KopiVideo, KOPI_TOTAL } from "./videos/kopi/Kopi";
import { SabunVideo, SABUN_TOTAL } from "./videos/sabun/Sabun";
import { Syukur2Video, SYUKUR2_TOTAL } from "./videos/syukur2/Syukur2";
import { KasusVideo, KASUS_TOTAL } from "./videos/kasus/Kasus";

const KappaSilent: React.FC = () => <KappaKonon silent />;
const CicakSilent: React.FC = () => <CicakKonon silent />;
const KitsuneSilent: React.FC = () => <KitsuneAnime silent />;
const PlanesSilent: React.FC = () => <PlanesShort silent />;
const PlanesVertSilent: React.FC = () => <PlanesVert silent />;
const JamSilent: React.FC = () => <JamShort silent />;
const MindreadSilent: React.FC = () => <MindreadShort silent />;
const WheelSilent: React.FC = () => <WheelShort silent />;

const Root: React.FC = () => (
  <>
    <Composition
      id="KappaKonon720"
      component={KappaSilent}
      durationInFrames={KONON_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="KitsuneAnime720"
      component={KitsuneSilent}
      durationInFrames={ANIME_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="CicakKonon720"
      component={CicakSilent}
      durationInFrames={CICAK_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="PlanesIso1080"
      component={PlanesSilent}
      durationInFrames={PLANES_FRAMES}
      fps={30}
      width={1280}
      height={720}
    />
    <Composition
      id="PlanesVert720"
      component={PlanesVertSilent}
      durationInFrames={PLANES_VERT_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="JamIso1080"
      component={JamSilent}
      durationInFrames={JAM_FRAMES}
      fps={30}
      width={1280}
      height={720}
    />
    <Composition
      id="Mindread720"
      component={MindreadSilent}
      durationInFrames={MINDREAD_FRAMES}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="WheelIso720"
      component={WheelSilent}
      durationInFrames={WHEEL_FRAMES}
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
      id="HidupTest720"
      component={HidupTestVideo}
      durationInFrames={HIDUPTEST_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="HidupTest2-720"
      component={HidupTest2Video}
      durationInFrames={HIDUPTEST2_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="HidupTest3-720"
      component={HidupTest3Video}
      durationInFrames={HIDUPTEST3_TOTAL}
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
      id="MingTest720"
      component={MingTestVideo}
      durationInFrames={MINGTEST_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="CoinDrop720"
      component={CoinDropVideo}
      durationInFrames={COINDROP_TOTAL}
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
      id="PeopleModelsB720"
      component={PeopleModelsBVideo}
      durationInFrames={PEOPLE_MODELS_B_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Kopi720"
      component={KopiVideo}
      durationInFrames={KOPI_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Sabun720"
      component={SabunVideo}
      durationInFrames={SABUN_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition
      id="Syukur2-720"
      component={Syukur2Video}
      durationInFrames={SYUKUR2_TOTAL}
      fps={30}
      width={720}
      height={1280}
    />
    <Composition id="Kasus720" component={KasusVideo} durationInFrames={KASUS_TOTAL} fps={30} width={720} height={1280} />
  </>
);
registerRoot(Root);
