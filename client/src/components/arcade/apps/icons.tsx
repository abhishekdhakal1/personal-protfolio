import { ACCENT, Icon } from "../icons";
import type { IconProps } from "../icons";

/** A small graph with one highlighted route. */
export function GraphIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m22 17.8 7-5.6" />
      <path d="m11 12.2 7 5.6M20 23v5.5" stroke={ACCENT} />
      <circle cx={9} cy={10.5} r={3} />
      <circle cx={31} cy={10.5} r={3} />
      <circle cx={20} cy={20} r={3} />
      <circle cx={20} cy={31.5} r={3} fill={ACCENT} stroke={ACCENT} />
    </Icon>
  );
}

export function PromptIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x={5} y={7.5} width={30} height={25} rx={3} />
      <path d="m11.5 15 5 5-5 5" />
      <path d="M20.5 25.5h8" stroke={ACCENT} />
    </Icon>
  );
}

export function CubeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m20 5.5 12.5 7.25v14.5L20 34.5 7.5 27.25v-14.5Z" />
      <path d="M20 20v14.5M20 20l12.5-7.25M20 20 7.5 12.75" stroke={ACCENT} />
    </Icon>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x={11} y={5} width={18} height={30} rx={3.5} />
      <path d="M18 9h4" />
      <path d="M15.5 30h9" stroke={ACCENT} />
    </Icon>
  );
}
