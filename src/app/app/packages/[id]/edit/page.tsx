"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Lock, Package } from "lucide-react";
import { PackageEditor } from "@/components/packages/PackageEditor";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/providers/SessionProvider";

export default function EditPackagePage() {
  const { packages, packagesReady, profile } = useSession();
  const params = useParams<{ id: string }>();
  const pkg = packages.find((item) => item.id === params.id);

  if (!pkg && !packagesReady)
    return <Skeleton className="h-96 w-full rounded-xl" />;
  if (!pkg)
    return (
      <Card>
        <EmptyState
          icon={<Package />}
          title="Package not found"
          description="It may have been removed."
          action={
            <Link
              href="/app/packages"
              className={buttonVariants({ size: "sm" })}
            >
              Back to packages
            </Link>
          }
        />
      </Card>
    );
  if (profile?.uid !== pkg.riderId)
    return (
      <Card>
        <EmptyState
          icon={<Lock />}
          title="You can’t edit this package"
          description="Only the driver who published it can make changes."
          action={
            <Link
              href={`/app/packages/${pkg.id}`}
              className={buttonVariants({ size: "sm" })}
            >
              View package
            </Link>
          }
        />
      </Card>
    );
  if (pkg.status === "ended")
    return (
      <Card>
        <EmptyState
          icon={<Package />}
          title="This package has ended"
          description="Ended packages can’t be edited. Create a new package to offer this route again."
          action={
            <Link
              href="/app/packages/new"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Create package
            </Link>
          }
        />
      </Card>
    );
  return <PackageEditor key={pkg.id} initial={pkg} />;
}
