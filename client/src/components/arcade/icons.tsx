import type { SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement>;

export const ACCENT = "var(--primary)";

export function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      width={40}
      height={40}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function FolderIcon(props: IconProps) {
  return (
    <Icon width={24} height={24} viewBox="0 0 24 24" {...props}>
      <path d="M3.5 18V6.5A1.5 1.5 0 0 1 5 5h4.2l2 2.5H19A1.5 1.5 0 0 1 20.5 9v9a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18Z" />
      <path d="M7 15.5h4.5" stroke={ACCENT} />
    </Icon>
  );
}

/** A PCB trace that winds between two pads. */
export function SnakeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8.5 31H26l4-4v-3l-4-4H14l-4-4v-3l4-4h15.5" />
      <circle cx={6} cy={31} r={2.5} />
      <circle cx={32} cy={9} r={2.5} fill={ACCENT} stroke={ACCENT} />
    </Icon>
  );
}

export function TilesIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x={6} y={6} width={12.5} height={12.5} rx={3} />
      <rect x={21.5} y={6} width={12.5} height={12.5} rx={3} />
      <rect x={6} y={21.5} width={12.5} height={12.5} rx={3} />
      <rect x={21.5} y={21.5} width={12.5} height={12.5} rx={3} fill={ACCENT} stroke={ACCENT} />
    </Icon>
  );
}

export function CardsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12.5 29H10a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3" />
      <rect x={15.5} y={11.5} width={17.5} height={23} rx={3} />
      <path d="m24.25 18.5 4 4.5-4 4.5-4-4.5Z" stroke={ACCENT} />
    </Icon>
  );
}

export function PulseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx={20} cy={20} r={14} />
      <path d="M10.5 20h4l3-6.5 4.5 13 3-6.5h4.5" stroke={ACCENT} />
    </Icon>
  );
}
