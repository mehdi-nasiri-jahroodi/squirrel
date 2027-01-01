// The secret of an invite, while its person signs in. Google and registering both lead back to the
// start of the app, and this leads from there to the invite. It belongs to this tab and leaves with
// it.
const WAITING_INVITE_KEY = "waiting-invite";

export const readWaitingInvite = () => sessionStorage.getItem(WAITING_INVITE_KEY);
export const rememberInvite = (secret: string) =>
  sessionStorage.setItem(WAITING_INVITE_KEY, secret);
export const forgetInvite = () => sessionStorage.removeItem(WAITING_INVITE_KEY);
