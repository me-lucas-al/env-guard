import { Suspense } from "react";
import { ProjectVaultContent } from "@/components/projects/project-vault-content";
import { ProjectVaultSkeleton } from "@/components/vault/vault-content-skeleton";

export default function ProjectVaultPage() {
  return (
    <Suspense fallback={<ProjectVaultSkeleton />}>
      <ProjectVaultContent />
    </Suspense>
  );
}
