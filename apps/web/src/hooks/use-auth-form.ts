"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";
import { apiRequest, ClientApiError } from "@/shared/http/api-client";

export function useAuthForm(mode: "login" | "register") {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isRegister = mode === "register";

  const submitCredentials = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const body = isRegister ? { name, email, password } : { email, password };
      await apiRequest(endpoint, { method: "POST", body: JSON.stringify(body) });
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof ClientApiError ? error.message : "Falha na autenticação");
    } finally {
      setSubmitting(false);
    }
  };

  return {
    isRegister,
    name,
    setName,
    email,
    setEmail,
    password,
    setPassword,
    errorMessage,
    submitting,
    submitCredentials
  };
}
