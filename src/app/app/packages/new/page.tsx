"use client";

import Link from "next/link";
import { Package } from "lucide-react";
import { PackageEditor } from "@/components/packages/PackageEditor";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useSession } from "@/providers/SessionProvider";

export default function NewPackagePage() {
  const { profile } = useSession();
  if (profile?.role !== "driver") {
    return (
      <Card>
        <EmptyState
          icon={<Package />}
          title="Packages are published by drivers"
          description="Your account is set up as a passenger. Browse packages that match your commute instead."
          action={
            <Link
              href="/app/packages"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Find a package
            </Link>
          }
        />
      </Card>
    );
  }
  return <PackageEditor />;
}
