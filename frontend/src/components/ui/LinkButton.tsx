"use client";

// Astryx Button that navigates with Next's Link. Server components can't pass Link (a function) across, so this does
import Link from "next/link";
import { Button, type ButtonProps } from "@astryxdesign/core/Button";

export default function LinkButton(props: ButtonProps & { href: string }) {
  return <Button as={Link} {...props} />;
}
