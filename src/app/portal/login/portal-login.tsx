"use client";

import { AuthFormSplitScreen, type AuthFormValues } from "@/components/ui/login";
import { signIn } from "@/app/admin/login/actions";
import panelImage from "@/assets/showcase-frame-91.webp";

export function PortalLogin() {
  const handleLogin = async ({ email, password }: AuthFormValues) => {
    const formData = new FormData();
    formData.set("email", email);
    formData.set("password", password);
    formData.set("next", "/portal");
    const result = await signIn({}, formData);
    return result?.error;
  };

  return (
    <AuthFormSplitScreen
      logo={
     
        <img src="/brand/logo-horizontal-on-black.svg" alt="SekwatiCode" width={150} height={55} className="rounded-xl" />
      }
      title="Client portal"
      description="Sign in to follow your project, share files and send requests."
      imageSrc={panelImage.src}
      imageAlt=""
      panelClassName="bg-black"
      imageClassName="object-contain p-16 lg:p-24"
      onSubmit={handleLogin}
      showRememberMe={false}
      forgotPasswordHref="/contact"
      forgotPasswordLabel="Forgot your password?"
      createAccountHref="/contact"
      createAccountPrompt="Don't have a login yet?"
      createAccountLabel="Message us and we'll set you up"
      submitLabel="Sign in"
    />
  );
}
