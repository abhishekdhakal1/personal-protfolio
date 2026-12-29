import { lazy } from "react";
import type { ComponentType, SVGProps } from "react";
import type { AppId } from "../types";
import { CubeIcon, GraphIcon, PhoneIcon, PromptIcon } from "./icons";

export interface AppEntry {
  id: AppId;
  caption: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  App: ComponentType;
}

export const APPS: AppEntry[] = [
  {
    id: "dsa_solver.app",
    caption: "algorithms",
    Icon: GraphIcon,
    App: lazy(() => import("./DsaSolver")),
  },
  {
    id: "terminal.sh",
    caption: "type help",
    Icon: PromptIcon,
    App: lazy(() => import("./InteractiveTerminal")),
  },
  {
    id: "cad_viewer.app",
    caption: "3D models",
    Icon: CubeIcon,
    App: lazy(() => import("./CadViewer")),
  },
  {
    id: "mobile_dev.app",
    caption: "app demo",
    Icon: PhoneIcon,
    App: lazy(() => import("./AppDevShowcase")),
  },
];
