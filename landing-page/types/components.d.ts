type BoxedPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";

interface BoxedProps {
  positions?: BoxedPosition[];
  key: string;
}

interface DividerProps {
  position?: number;
}
