const SWITCHES = [
  { name: "theme", label: "Theme", choices: ["system", "light", "dark"] },
  { name: "dir", label: "Direction", choices: ["ltr", "rtl"] },
];

function changePage(name: string, choice: string) {
  const page = document.documentElement;
  if (name === "dir") page.dir = choice;
  else if (choice === "system") delete page.dataset.theme;
  else page.dataset.theme = choice;
}

// Plain radio buttons until step 2 brings our own components.
export function Switches() {
  return (
    <div className="flex flex-wrap gap-6">
      {SWITCHES.map(({ name, label, choices }) => (
        <fieldset key={name} className="flex flex-wrap items-center gap-4">
          <legend className="text-sm text-text-muted">{label}</legend>
          {choices.map((choice, index) => (
            <label key={choice} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name={name}
                defaultChecked={index === 0}
                onChange={() => changePage(name, choice)}
              />
              {choice}
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}
