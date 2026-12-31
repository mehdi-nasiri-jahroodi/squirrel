import {
  Amount,
  Button,
  Card,
  ListGroup,
  ListRow,
  Stat,
  SummaryList,
  Switch,
  TextField,
} from "@squirrel/ui";
import { useState } from "react";
import { euros } from "../sample-data";

export function Cards() {
  return (
    <div className="grid items-start gap-3 md:grid-cols-3">
      <Card variant="brand">
        <Stat label="Left this month">
          <Amount hideZeroDecimals money={euros(104200)} />
        </Stat>
      </Card>
      <Card variant="tint">
        <Stat label="Savings target">
          <Amount hideZeroDecimals money={euros(50000)} />
        </Stat>
      </Card>
      <Card>
        <Stat label="Spent">
          <Amount hideZeroDecimals money={euros(1429400)} />
        </Stat>
      </Card>
      <CardWithControls />
    </div>
  );
}

function CardWithControls() {
  const [place, setPlace] = useState("");
  const [isOn, setIsOn] = useState(false);

  return (
    <div className="md:col-span-3">
      <Card variant="brand">
        <div className="grid gap-3">
          <p>Controls keep their own colors</p>
          <ListGroup>
            <ListRow icon="key" title="Row on a card" help="Help text" />
          </ListGroup>
          <TextField label="Place" help="Help on the card" value={place} onChange={setPlace} />
          <Switch label="Switch on a card" isOn={isOn} onChange={setIsOn} />
          <div>
            <Button disabled>Disabled on a card</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function Amounts() {
  return (
    <div className="grid gap-4">
      <Amount size="huge" hideZeroDecimals money={euros(104200)} />
      <Card variant="brand">
        <Amount size="huge" money={euros(-99999999999)} />
      </Card>
      <div className="flex flex-wrap items-baseline gap-4">
        <Amount size="large" money={euros(175000)} />
        <Amount size="medium" money={euros(70800)} />
        <Amount money={euros(-2500)} />
      </div>
    </div>
  );
}

export function Stats() {
  return (
    <div className="flex flex-wrap gap-x-8 gap-y-4">
      <Stat label="Highest">November</Stat>
      <Stat label="Average a month">
        <Amount hideZeroDecimals money={euros(247100)} />
      </Stat>
    </div>
  );
}

const CALCULATION = [
  { label: "Income", value: <Amount money={euros(300000)} /> },
  { label: "Spent", value: <Amount money={euros(-195800)} /> },
  { label: "Left", value: <Amount money={euros(104200)} />, isTotal: true },
];

export function SummaryLists() {
  return (
    <div className="grid items-center gap-6 md:grid-cols-2">
      <Card>
        <SummaryList rows={CALCULATION} />
      </Card>
      <Card variant="brand">
        <SummaryList rows={CALCULATION} />
      </Card>
    </div>
  );
}
