import type { ColorValue } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);
const ThemedCircle = withUniwind(Circle);

export function T3Wordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  return (
    <Svg
      accessibilityLabel="Convene"
      height={props.height}
      width={props.height}
      viewBox="0 0 64 64"
    >
      <ThemedPath
        d="M 57.20,40.19 A 26.50,26.50 0 0 1 40.19,57.20 L 37.41,48.64 A 17.50,17.50 0 0 0 48.64,37.41 Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
      <ThemedPath
        d="M 23.81,57.20 A 26.50,26.50 0 0 1 6.80,40.19 L 15.36,37.41 A 17.50,17.50 0 0 0 26.59,48.64 Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
      <ThemedPath
        d="M 6.80,23.81 A 26.50,26.50 0 0 1 23.81,6.80 L 26.59,15.36 A 17.50,17.50 0 0 0 15.36,26.59 Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
      <ThemedPath
        d="M 40.19,6.80 A 26.50,26.50 0 0 1 57.20,23.81 L 48.64,26.59 A 17.50,17.50 0 0 0 37.41,15.36 Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
      <ThemedCircle
        cx="32"
        cy="32"
        r="9.5"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
    </Svg>
  );
}
