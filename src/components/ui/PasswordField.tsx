"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { IconButton } from "./Button";
import { TextField, type TextFieldProps } from "./Field";

/** Polje za lozinku s dugmetom „prikaži/sakrij“. */
export function PasswordField(props: Omit<TextFieldProps, "type" | "trailing" | "icon"> & { below?: ReactNode }) {
  const [show, setShow] = useState(false);
  const t = useT();
  return (
    <TextField
      {...props}
      type={show ? "text" : "password"}
      icon={<Icon name="lock" size={18} />}
      trailing={
        <IconButton label={show ? t.auth.hidePassword : t.auth.showPassword} size={36} onClick={() => setShow((s) => !s)}>
          <Icon name={show ? "eye-off" : "eye"} size={18} />
        </IconButton>
      }
    />
  );
}
