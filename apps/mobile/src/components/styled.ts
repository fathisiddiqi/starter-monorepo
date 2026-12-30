import Ionicons from "@expo/vector-icons/Ionicons";
import { withUniwind } from "uniwind";

// Third-party components wrapped once for className support.
// Do NOT wrap react-native / react-native-reanimated components — they support className natively.
export const Icon = withUniwind(Ionicons);
