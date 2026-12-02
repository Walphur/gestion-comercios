import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
} from "remotion";
import { loadFont as loadSora } from "@remotion/google-fonts/Sora";
import { loadFont as loadDmSans } from "@remotion/google-fonts/DMSans";
import { BrandBackdrop } from "../components/BrandBackdrop";
import { Subtitles } from "../components/Subtitles";
import { sceneRange, TOTAL_FRAMES } from "../lib/theme";
import { SceneProblem } from "../scenes/SceneProblem";
import { ScenePresent } from "../scenes/ScenePresent";
import { SceneGeneral } from "../scenes/SceneGeneral";
import { SceneRubros } from "../scenes/SceneRubros";
import { SceneGastro } from "../scenes/SceneGastro";
import { SceneTech } from "../scenes/SceneTech";
import { SceneClose } from "../scenes/SceneClose";

loadSora("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
  ignoreTooManyRequestsWarning: true,
});
loadDmSans("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
  ignoreTooManyRequestsWarning: true,
});


const AudioLayer: React.FC = () => {
  // Archivos opcionales: si faltan al preview, Remotion avisará; generate-voice/music los crea.
  return (
    <>
      <Audio src={staticFile("audio/voice.wav")} volume={1} />
      <Audio src={staticFile("audio/music.wav")} volume={0.16} />
    </>
  );
};

export const WalqoInstitutional: React.FC<{ vertical?: boolean }> = ({ vertical = false }) => {
  const problem = sceneRange("problem");
  const present = sceneRange("present");
  const general = sceneRange("general");
  const rubros = sceneRange("rubros");
  const gastro = sceneRange("gastro");
  const tech = sceneRange("tech");
  const close = sceneRange("close");

  return (
    <AbsoluteFill>
      <BrandBackdrop accent={vertical ? "violet" : "blue"} />
      <Sequence from={problem.from} durationInFrames={problem.durationInFrames}>
        <SceneProblem vertical={vertical} />
      </Sequence>
      <Sequence from={present.from} durationInFrames={present.durationInFrames}>
        <ScenePresent vertical={vertical} />
      </Sequence>
      <Sequence from={general.from} durationInFrames={general.durationInFrames}>
        <SceneGeneral vertical={vertical} />
      </Sequence>
      <Sequence from={rubros.from} durationInFrames={rubros.durationInFrames}>
        <SceneRubros vertical={vertical} />
      </Sequence>
      <Sequence from={gastro.from} durationInFrames={gastro.durationInFrames}>
        <SceneGastro vertical={vertical} />
      </Sequence>
      <Sequence from={tech.from} durationInFrames={tech.durationInFrames}>
        <SceneTech vertical={vertical} />
      </Sequence>
      <Sequence from={close.from} durationInFrames={close.durationInFrames}>
        <SceneClose vertical={vertical} />
      </Sequence>
      <Subtitles vertical={vertical} />
      <AudioLayer />
    </AbsoluteFill>
  );
};

export const WALQO_DURATION = TOTAL_FRAMES;
