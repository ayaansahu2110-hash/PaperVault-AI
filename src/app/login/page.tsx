import { AccountPanel } from "@/components/account/AccountPanel";
export const metadata = { title: "Sign in · PaperVault AI" };
export default function Login() {
  return (
    <section className="card account-page">
      <AccountPanel />
    </section>
  );
}
