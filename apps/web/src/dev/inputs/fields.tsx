import { listTimeZones } from "@squirrel/i18n";
import {
  AmountInput,
  CopyField,
  FieldRow,
  ListGroup,
  PickerField,
  SearchField,
  Select,
  TextField,
} from "@squirrel/ui";
import { useState } from "react";
import { MEMBERS, type Member } from "../sample-data";

export function TextFields() {
  const [name, setName] = useState("Our home");
  const [shop, setShop] = useState("");
  const [note, setNote] = useState("");
  const [email, setEmail] = useState("alex@example.com");
  const [password, setPassword] = useState("invented-password");

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-2">
        <TextField
          label="Home name"
          value={name}
          onChange={setName}
          error={name ? undefined : "Enter a name"}
        />
        <TextField
          label="Shop"
          icon="edit_note"
          placeholder="Supermarket"
          help="Optional"
          value={shop}
          onChange={setShop}
        />
        <TextField label="Note" isMultiline value={note} onChange={setNote} />
        <TextField label="Email" kind="email" value={email} onChange={setEmail} />
        <TextField
          label="Password"
          kind="password"
          autoComplete="off"
          value={password}
          onChange={setPassword}
          error={password ? undefined : "Enter a password"}
        />
        <TextField label="Disabled" isDisabled value="Cannot be changed" onChange={() => {}} />
      </div>
    </div>
  );
}

export function AmountInputs() {
  const [amount, setAmount] = useState("34.20");
  const [budget, setBudget] = useState("400");

  return (
    <div className="grid gap-4">
      <AmountInput
        label="Amount"
        currencySymbol="€"
        placeholder="0.00"
        value={amount}
        onChange={setAmount}
        help="€900 now"
        error={amount.includes("-") ? "Enter an amount without a minus" : undefined}
      />
      <div className="flex items-center justify-between gap-4">
        Groceries
        <div className="w-32">
          <AmountInput
            size="small"
            label="Budget for Groceries"
            currencySymbol="€"
            placeholder="0"
            value={budget}
            onChange={setBudget}
          />
        </div>
      </div>
    </div>
  );
}

export function SearchFields() {
  const [search, setSearch] = useState("");

  return <SearchField label="Search expenses" value={search} onChange={setSearch} />;
}

export function Selects() {
  const [timeZone, setTimeZone] = useState("Europe/Berlin");
  const [member, setMember] = useState<Member>("alex");
  const [owner, setOwner] = useState<Member | "">("");

  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Select label="Paid by" value={member} onChange={setMember} options={MEMBERS} />
      <Select
        label="For whom"
        placeholder="Choose"
        value={owner}
        onChange={setOwner}
        options={MEMBERS}
        error={owner ? undefined : "Choose a person"}
      />
      <Select
        label="Time zone"
        value={timeZone}
        onChange={setTimeZone}
        options={listTimeZones("en", "Europe/Berlin")}
      />
      <Select label="Not now" isDisabled value="sam" onChange={() => {}} options={MEMBERS} />
    </div>
  );
}

export function CopyFields() {
  return (
    <CopyField
      label="Invite link"
      value="https://example.com/invite#invented-link-that-is-too-long-for-a-phone"
      help="Works once, until 23 January"
    />
  );
}

export function FieldRows() {
  const [note, setNote] = useState("");

  return (
    <ListGroup kind="fields">
      <FieldRow>
        <PickerField label="When" icon="calendar_today" value="Today" />
        <PickerField label="Who" icon="person" value="Sam" />
        <PickerField label="With" icon="group" value="Nobody" />
      </FieldRow>
      <TextField label="Anything else" icon="edit_note" value={note} onChange={setNote} />
    </ListGroup>
  );
}

export function PickerFields() {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <PickerField label="Date" icon="calendar_today" value="Today" />
      <PickerField label="Starts" value="January 2027" error="Choose a later month" />
      <PickerField label="Ends" value="Never" isDisabled />
    </div>
  );
}
