import { DirectionProvider, ToastProvider } from "@squirrel/ui";
import { useState } from "react";
import { GroupView } from "./group-view";
import { GROUPS } from "./groups";
import { SideMenu } from "./side-menu";
import { type Direction, Switches } from "./switches";
import { useOpenGroupId } from "./use-address";

// For development only, so its texts are not translated.
export function KitchenSink() {
  const [direction, setDirection] = useState<Direction>("ltr");
  const openGroupId = useOpenGroupId();
  const shown = GROUPS.filter(({ id }) => openGroupId === "all" || id === openGroupId);

  function changeDirection(chosen: Direction) {
    setDirection(chosen);
    document.documentElement.dir = chosen;
  }

  return (
    <DirectionProvider direction={direction}>
      <ToastProvider>
        <div className="mx-auto grid max-w-7xl gap-8 p-4 md:p-8">
          <header className="grid items-center gap-4 lg:grid-cols-[15rem_1fr] lg:gap-8">
            <h1 className="text-3xl font-bold font-stretch-112%">Kitchen sink</h1>
            <Switches direction={direction} onDirectionChange={changeDirection} />
          </header>
          <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <SideMenu openGroupId={openGroupId} />
            <main className="grid min-w-0 gap-16">
              {shown.map((group) => (
                <GroupView key={group.id} group={group} />
              ))}
            </main>
          </div>
        </div>
      </ToastProvider>
    </DirectionProvider>
  );
}
