import { AccountPage } from "@/components/account/AccountPage";

/** `/account/settings`: the profile page with Language and calendar open. */
export function Settings() {
  return <AccountPage initialSection="language" />;
}

/** `/account/events`: the profile page with Events and calendar sync open (the app's "my events"). */
export function AccountEvents() {
  return <AccountPage initialSection="events" />;
}
