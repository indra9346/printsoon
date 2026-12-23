"use client";
import Link from "next/link";
import { useState } from "react";
import { changePassword, login, register, requestReset, resetPassword, updateProfile } from "@/app/actions/account";
import { SimpleForm } from "./forms";
const pw = (label: string, name = "password", auto = "new-password") => ({ name, label, type: "password", required: true, auto });
const email = { name: "email", label: "Email", type: "email", required: true, auto: "email" };
export function LoginForms({ next }: { next: string }) {
  const [tab, setTab] = useState<"in" | "up">("in");
  return (
    <div className="panel">
      <div role="tablist" className="mb-5 grid grid-cols-2 rounded-xl bg-mist p-1 text-sm font-bold">{(["in", "up"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-lg py-2.5 ${tab === t ? "bg-white shadow" : "text-muted"}`}>{t === "in" ? "Log in" : "Create account"}</button>)}</div>
      {tab === "in" ? <><SimpleForm key="in" action={login} hidden={{ next }} submit="Log in" fields={[email, pw("Password", "password", "current-password")]} /><Link href="/account/forgot" className="mt-4 block text-center text-sm font-semibold text-brand-dark underline">Forgot your password?</Link></> : <SimpleForm key="up" action={register} hidden={{ next }} submit="Create account" fields={[{ name: "name", label: "Full name", required: true, auto: "name" }, email, pw("Password (at least 8 characters)")]} />}
    </div>
  );
}
export const ForgotForm = () => <SimpleForm action={requestReset} submit="Send reset link" fields={[email]} />;
export const ResetForm = ({ token }: { token: string }) => <SimpleForm action={resetPassword} hidden={{ token }} submit="Save new password" fields={[pw("New password (at least 8 characters)")]} />;
export const ProfileForm = ({ name, phone }: { name: string; phone: string }) => <SimpleForm action={updateProfile} submit="Save details" fields={[{ name: "name", label: "Full name", required: true, value: name }, { name: "phone", label: "Mobile number", type: "tel", value: phone }]} />;
export const PasswordForm = () => <SimpleForm action={changePassword} submit="Change password" fields={[pw("Current password", "current", "current-password"), pw("New password (at least 8 characters)")]} />;
