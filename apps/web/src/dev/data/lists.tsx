import {
  Amount,
  Avatar,
  Badge,
  Button,
  IconBadge,
  ListGroup,
  ListRow,
  SectionHeader,
} from "@squirrel/ui";
import { useState } from "react";
import { euros } from "../sample-data";

export function Lists() {
  const [opened, setOpened] = useState("nothing");
  const [home, setHome] = useState("Our home");

  return (
    <div className="grid gap-4">
      <p className="text-sm text-text-muted">Rows that open something when clicked</p>
      <ListGroup>
        <ListRow
          icon="shopping_cart"
          title="Supermarket"
          help="Groceries, Alex"
          value={<Amount money={euros(3420)} />}
          badge={<Badge>Waiting</Badge>}
          onClick={() => setOpened("Supermarket")}
        />
        <ListRow
          icon="shopping_bag"
          title="Returned shoes"
          help="Shopping, Alex"
          value={<Amount money={euros(-2500)} />}
          onClick={() => setOpened("Returned shoes")}
        />
        <ListRow
          icon="key"
          title="Rent"
          help="Day 1, monthly"
          value={<Amount money={euros(90000)} />}
          hasArrow
          onClick={() => setOpened("Rent")}
        />
        <ListRow icon="add" title="Add one" isCommand onClick={() => setOpened("A new one")} />
      </ListGroup>
      <output>Opened: {opened}</output>
      <p className="text-sm text-text-muted">Rows to choose one of</p>
      <ListGroup>
        {["Our home", "Beach house"].map((name) => (
          <ListRow
            key={name}
            leading={<Avatar name={name} />}
            title={name}
            help="Owner, 3 people"
            isChosen={name === home}
            onClick={() => setHome(name)}
          />
        ))}
      </ListGroup>
      <p className="text-sm text-text-muted">
        Rows that only show something; just “Invite” can be clicked
      </p>
      <ListGroup>
        <ListRow leading={<Avatar name="Alex" />} title="Alex" help="You, owner" />
        <ListRow
          leading={<Avatar name="Sam" />}
          title="Sam"
          help="Adult, not joined yet"
          action={<Button variant="text">Invite</Button>}
        />
        <ListRow
          leading={<IconBadge icon="group" variant="neutral" />}
          title="A very long name that needs more than one line on a small phone"
          value="3 people"
          isValueMuted
        />
        <ListRow
          icon="settings"
          title="Krankenversicherungskarte"
          value="America/Argentina/Buenos_Aires"
          isValueMuted
        />
      </ListGroup>
    </div>
  );
}

export function SectionHeaders() {
  return (
    <div className="grid gap-2">
      <SectionHeader title="Budgets" action={<Button variant="text">Edit</Button>} />
      <SectionHeader level={3} title="Today" value={<Amount money={euros(4620)} />} />
    </div>
  );
}

export function Avatars() {
  return (
    <div className="flex gap-3">
      <Avatar name="Alex" />
      <Avatar name="Mia" />
    </div>
  );
}

export function IconBadges() {
  return (
    <div className="flex gap-3">
      <IconBadge icon="savings" />
      <IconBadge icon="group" variant="neutral" />
    </div>
  );
}

export function Badges() {
  return (
    <div>
      <Badge>New</Badge>
    </div>
  );
}
