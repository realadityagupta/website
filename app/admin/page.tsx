import { Suspense } from "react";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import { CourseTable } from "@/components/admin/course-table";
import { PageHeader } from "@/components/admin/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/field";
import { Accent } from "@/components/ui/section";
import { Stat } from "@/components/ui/stat";
import { requireAdmin } from "@/lib/auth/admin";
import { imagekitEnv } from "@/lib/media/imagekit";
import { getAdminStats, listCoursesForAdmin } from "@/modules/courses/queries";

async function AdminOverviewPageContent() {
  const admin = await requireAdmin();
  const [stats, recent] = await Promise.all([getAdminStats(), listCoursesForAdmin(5)]);
  const uploadsReady = imagekitEnv() !== null;

  return (
    <>
      <PageHeader icon="dashboard"
        eyebrow="Overview"
        title={
          <>
            Welcome back, <Accent>{admin.name.split(" ")[0] || "Admin"}</Accent>
          </>
        }
        description="Create courses, organise their curriculum and upload lesson videos."
        actions={<ButtonLink href="/admin/courses/new">New Course</ButtonLink>}
      />

      {!uploadsReady && (
        <Card className="mb-6 border-signal/40">
          <p className="text-caption font-medium">Uploads aren&apos;t configured yet</p>
          <p className="mt-1 text-caption text-muted-foreground">
            Add IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT to .env.local to upload thumbnails
            and videos. Everything else works without them.
          </p>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Published" value={String(stats.published)}>Live in the catalog</Stat>
        <Stat label="Drafts" value={String(stats.drafts)}>Visible only to admins</Stat>
        <Stat label="Lessons" value={String(stats.lessons)}>Across every course</Stat>
        <Stat label="Media" value={String(stats.media)}>Files in ImageKit</Stat>
      </div>

      <section className="mt-12">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-heading">Recently Updated</h2>
          {recent.length > 0 && (
            <ButtonLink href="/admin/courses" variant="link">
              All courses
            </ButtonLink>
          )}
        </div>
        {recent.length > 0 ? (
          <CourseTable courses={recent} />
        ) : (
          <Card className="py-12 text-center">
            <p className="text-heading">No courses yet</p>
            <p className="mt-2 text-body text-muted-foreground">Create your first course to start adding lessons.</p>
            <ButtonLink href="/admin/courses/new" className="mt-6">
              Create a Course
            </ButtonLink>
          </Card>
        )}
      </section>
    </>
  );
}

// Reads the session and database at request time, so it streams behind its own
// boundary. Navigating between admin pages then shows the skeleton instantly.
export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminOverviewPageContent />
    </Suspense>
  );
}
