import Head from "next/head";
import AuthForm from "@/components/AuthForm";
export default function RegisterPage() {
  return <><Head><title>Create account · PingBoard</title></Head><AuthForm mode="register" /></>;
}
