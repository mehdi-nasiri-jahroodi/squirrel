import { DirectionProvider } from "@squirrel/ui";
import { useState } from "react";
import { ActionSection } from "./action-section";
import { AmountSection } from "./amount-section";
import { ChoiceSection } from "./choice-section";
import { ColorSection } from "./color-section";
import { FieldSection } from "./field-section";
import { IconSection } from "./icon-section";
import { OverlaySection } from "./overlay-section";
import { ShapeSection } from "./shape-section";
import { type Direction, Switches } from "./switches";
import { TypeSection } from "./type-section";

// For development only, so its texts are not translated.
export function KitchenSink() {
  const [direction, setDirection] = useState<Direction>("ltr");

  function changeDirection(chosen: Direction) {
    setDirection(chosen);
    document.documentElement.dir = chosen;
  }

  return (
    <DirectionProvider direction={direction}>
      <main className="mx-auto grid max-w-5xl gap-12 p-4 md:p-8">
        <header className="grid gap-4">
          <h1 className="text-4xl font-bold font-stretch-112%">Kitchen sink</h1>
          <Switches direction={direction} onDirectionChange={changeDirection} />
        </header>
        <ActionSection />
        <FieldSection />
        <ChoiceSection />
        <OverlaySection />
        <ColorSection />
        <TypeSection />
        <AmountSection />
        <ShapeSection />
        <IconSection />
      </main>
    </DirectionProvider>
  );
}
