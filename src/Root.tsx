import React from "react";
import { StarterCompositions } from "./starter/Compositions";
import { TemplateCompositions } from "./templates/Compositions";

// One Studio folder per video. A new video adds one import and one line here.
export const RemotionRoot: React.FC = () => (
  <>
    <StarterCompositions />
    <TemplateCompositions />
  </>
);
