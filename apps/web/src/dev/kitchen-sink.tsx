import { AmountSection } from "./amount-section";
import { ColorSection } from "./color-section";
import { IconSection } from "./icon-section";
import { ShapeSection } from "./shape-section";
import { Switches } from "./switches";
import { TypeSection } from "./type-section";

// For development only, so its texts are not translated.
export function KitchenSink() {
  return (
    <main className="mx-auto grid max-w-5xl gap-12 p-4 tablet:p-8">
      <header className="grid gap-4">
        <h1 className="text-4xl font-bold font-stretch-112%">Kitchen sink</h1>
        <Switches />
      </header>
      <ColorSection />
      <TypeSection />
      <AmountSection />
      <ShapeSection />
      <IconSection />
    </main>
  );
}
