import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

export function T3Wordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  return (
    <Svg accessibilityLabel="Convene" height={props.height} width={props.height} viewBox="0 0 64 64">
      <ThemedPath
        d="M 16,32 A 16,16 0 0 1 32,16 L 32,24 A 8,8 0 0 0 24,32 Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
        opacity={0.72}
      />
      <ThemedPath
        d="M 48,16 L 16,48 L 32,48 Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
    </Svg>
  );
}
