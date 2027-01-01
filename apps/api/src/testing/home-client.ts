import type { createSignInClient } from "./sign-in-client";
import { readCookies, readId } from "./sign-in-client";

type Member = {
  id: string;
  displayName: string;
  type: string;
  role: string | null;
  isMe: boolean;
  invitedUntil: string | null;
};
type Invite = { memberId: string; secret: string; expiresAt: string };

// What an owner and the invited people do. Everyone gets a new login, so tests do not disturb each
// other.
export function createHomeClient(client: ReturnType<typeof createSignInClient>) {
  let logins = 0;

  async function signInAs(name: string) {
    logins += 1;
    return readCookies(await client.register(`${name}-${logins}@example.com`));
  }

  // Alex owns it. Sam is an adult without a login, Mika a child.
  async function createHome() {
    const owner = await signInAs("alex");
    const answer = await client.createHome(owner, {
      otherMembers: [
        { displayName: "Sam", type: "adult" },
        { displayName: "Mika", type: "child" },
      ],
    });
    const id = await readId(answer);
    const path = `/api/households/${id}`;

    async function readMembers(cookie = owner) {
      // Safe assertion: this is what the route answers to someone in the home.
      const home = (await (await client.get(path, cookie)).json()) as { members: Member[] };
      return home.members;
    }
    async function findMember(name: string) {
      const found = (await readMembers()).find(({ displayName }) => displayName === name);
      if (!found) throw new Error(`${name} is not in this home`);
      return found;
    }
    const sendInvite = (body: object, cookie = owner) =>
      client.post(`${path}/invites`, { cookie, body });
    async function invite(name: string) {
      const answer = await sendInvite({ memberId: (await findMember(name)).id });
      // Safe assertion: this is what the route answers.
      return (await answer.json()) as Invite;
    }
    return { id, path, owner, readMembers, findMember, sendInvite, invite };
  }

  const open = (secret: string, cookie = "") =>
    client.post("/api/invites/open", { cookie, body: { secret } });
  const accept = (secret: string, cookie = "") =>
    client.post("/api/invites/accept", { cookie, body: { secret } });

  // A home with Sam in it, as editor.
  async function createSharedHome() {
    const home = await createHome();
    const sam = await signInAs("sam");
    await accept((await home.invite("Sam")).secret, sam);
    return { ...home, sam };
  }

  return { signInAs, createHome, createSharedHome, open, accept };
}
