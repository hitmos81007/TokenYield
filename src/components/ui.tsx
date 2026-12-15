import type { ComponentPropsWithoutRef, ReactNode } from "react";

export function Container({ children }: { children: ReactNode }) {
  return <div className="container-shell">{children}</div>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

type ActionLinkProps = ComponentPropsWithoutRef<"a"> & {
  variant?: "primary" | "secondary";
};

export function ActionLink({ variant = "primary", className = "", ...props }: ActionLinkProps) {
  return <a className={`action action--${variant} ${className}`} {...props} />;
}
